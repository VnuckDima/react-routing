# AGENTS.md — Character Catalog (Routing task)

Single-page character catalog built with Vite + React + TypeScript + React Router.
Data comes from the public Rick & Morty API (no key, no backend).

## Commands

```bash
pnpm dev            # dev server on http://localhost:5173
pnpm build          # typecheck + production build
pnpm preview        # production preview on http://localhost:4173
pnpm lint           # oxlint
pnpm format         # oxfmt (writes), pnpm format:check (CI)
pnpm test           # vitest run
pnpm test:coverage  # vitest run --coverage (thresholds in vitest.config.ts)
pnpm e2e            # playwright test (builds and previews the app itself)
```

## Architecture (Feature-Sliced Design)

Imports go only _downward_: `app → pages → widgets → features → entities → shared`.
Never import a higher layer from a lower one, and never reach into another
slice's internals — import through the slice's `index.ts` barrel.

```
src/
  app/
    router/AppRouter.tsx      route tree (declarative mode, nested Outlet routes)
    layout/AppLayout.tsx      shared layout: header + <Outlet/> + footer
    styles/index.css          global styles only (reset, body, page titles)
  pages/
    catalog/                  list + search + pagination; detail is a child route
      model/useCatalogParams.ts   URL is the source of truth for page/search
      ui/CatalogPage.tsx          fetches the list, renders <Outlet/> for details
      ui/CharacterDetailPage.tsx  child route; close = navigate back to the list
    about/                    static About page
    not-found/                404 page
  widgets/
    app-header/               site header with nav links
    character-list/           renders the character cards
    character-detail/         detail pane: loading / error / facts + Close button
    pagination/               Previous/Next controls driven by the URL page
  features/
    search-characters/        search input + name-suggestion dropdown (model/useCharacterSuggestions; ui/SearchSuggestions)
  entities/
    character/
      model/types.ts          Character, CharactersResponse
      api/charactersApi.ts    fetchCharacters / fetchCharacterById (AbortSignal-aware)
      ui/CharacterCard.tsx    a <Link> to the detail route, query string preserved
  shared/
    model/                  useDebouncedValue / useDebouncedCallback hooks
    ui/Spinner.tsx            loading indicator (role="status")
  test/
    mockApi.ts                deterministic fake of the Rick & Morty API for tests
    renderWithRouter.tsx      renders the app in a MemoryRouter + URL probe
    setup.ts                  jest-dom matchers + cleanup
```

## URL schema (source of truth for catalog state)

- `/characters?page=1` — page is **always** present, even page 1. A missing or
  invalid `page` is normalised to `page=1` with a `replace` navigation.
- `&search=rick` — present only while a search is typed; changing the search
  resets `page` to 1.
- `/characters/:characterId?page=2&search=rick` — detail is a child route of
  the catalog (master–detail via `Outlet`); the query string is preserved so
  closing the detail returns to exactly the same list position.
- `/` redirects to `/characters?page=1`; any unknown path renders the 404 page.

## Rules for anyone editing this code

- TypeScript strict, function components only. **No `any`, no `ts-ignore`,
  no class components, no component libraries** (no MUI/AntD).
- No direct DOM manipulation and no navigation outside the router
  (no `window.location`, no `document.querySelector` in app code).
- Navigation is done with `<Link>`/`<NavLink>` or `useNavigate` /
  `setSearchParams` — the URL always reflects what is on screen.
- Data fetching lives in the entity API layer (AbortSignal-aware) and is
  called from effects that ignore late responses via a cancellation flag —
  no `AbortController.abort()` in components, it only surfaced `AbortError`
  noise in the console. Stale responses must not overwrite newer ones, and
  an `AbortError` reaching a catch handler is swallowed, never shown.
  The API's 404 for a search with no matches is an empty list, not an error.
- Styles are plain CSS files next to their component (`ComponentName.css`),
  class names are BEM-ish (`character-card__name`, `is-selected`).
  Keep them plain and readable — no gradients/glassmorphism soup.
- Naming: components are nouns (`CharacterList`, `Pagination`), handlers are
  verbs (`onClose`, `onPageChange`), API functions are `fetchX`.
- Tests: Vitest + RTL for units (network always mocked via `src/test/mockApi.ts`),
  Playwright in `e2e/` for user journeys against the production build with the
  API stubbed through `page.route`. Prefer role-based locators
  (`getByRole`, `getByLabel`) over CSS selectors or visible text hacks.
- Coverage thresholds (statements 80 / branches 70 / functions 80 / lines 80)
  are enforced in `vitest.config.ts` — keep them green.
- Append a dated entry to `CHANGELOG.md` for every session: what was done,
  which decision was taken and why. Never rewrite history in the changelog.
- Work on branch `routing-VnukDima`; the PR targets the `routing` branch,
  never `main`.
