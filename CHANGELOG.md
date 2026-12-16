# Changelog

Append-only log of every work session: what was done, which decision was taken
and why. Newest entries at the bottom. Specific tooling choices for later tasks
(state/query libraries) are intentionally left open here — see the decisions below.

## 2026-12-16 — Session 1: project scaffold and FSD structure

Steps done:

- Created the Vite + React + TypeScript project, installed React Router,
  Vitest + React Testing Library, Playwright, Oxlint, Oxfmt and Husky; pinned
  `pnpm` via `packageManager`.
- Added a strict `.gitignore` (dependencies, build output, env/secrets, logs,
  coverage and Playwright artifacts, editor/OS files, `.husky/_` runtime files)
  so local-only files never reach the repository.
- Built the application by Feature-Sliced Design layers
  (`app → pages → widgets → features → entities → shared`, imports only through
  slice `index.ts` barrels): shared layout with header + `Outlet`, catalog page,
  search feature, character list / detail / pagination widgets, character entity
  with its API layer, and a shared `Spinner`.
- Implemented URL-driven catalog state, master–detail via a nested child route,
  an About page and a 404 page.
- Wrote the unit test suite (routing, pagination, detail view, search, API
  layer) with the network mocked through a fake fetch (`src/test/mockApi.ts`).

Decisions:

- **Router: React Router, declarative mode** (`BrowserRouter` + `<Routes>`,
  no data routers / loaders). Why: the task is about routing itself (nested
  layouts, params, URL state), and the declarative tree shows that most
  directly — data fetching stays visible in the components that own it
  (`useEffect` + `AbortController` in the entity API layer). TanStack Router
  offers stronger typed search params, but that is a second concept on top of
  the routing basics this task grades. The pick still pairs coherently with
  the later stack (React Router → Redux Toolkit / RTK Query, or → Zustand /
  TanStack Query); the state/query choice itself stays open for its own task.
- **URL schema**: `/characters?page=N` (page always present, normalised to
  `?page=1` with `replace` when missing/invalid), `&search=` only while a
  search is typed (changing it resets `page` to 1), and the detail as a child
  route `/characters/:characterId` that preserves the query string. Why: page
  and search are list state (query string), the selected character is a
  resource in the path — and closing the detail can then rebuild the exact
  list URL it came from.
- **No query/state library yet**: plain `fetch` in `entities/character/api`
  called from effects. Why: this task grades routing, not data caching;
  adding a query library now would hide the loading/error behaviour under test.
- **Styles**: plain CSS files next to each component, BEM-ish class names,
  one restrained green accent. Why: readable, diff-friendly, and no CSS
  framework decisions before they are needed.
- **Tests**: Vitest + RTL with fetch mocked (deterministic 9-character data
  set, 3 per page); coverage thresholds 80/70/80/80 live in `vitest.config.ts`.

Open TODOs from this session:

- Playwright E2E specs against the production build. — done below.
- Husky hooks. — done below.
- Deploy (GitHub Pages workflow) and the PR into the `routing` branch.

## 2026-12-16 — Session 1 (continued): E2E, hooks, CI and deploy

Steps done:

- Added Playwright E2E specs in `e2e/` (catalog pagination/search,
  master–detail open/close and direct-load, About/404 navigation) plus a
  shared `stubCharactersApi` helper that serves the same deterministic
  9-character data set through `page.route`, so runs are offline and repeatable.
- Added Husky hooks: `pre-commit` runs Oxlint + Oxfmt check, `pre-push`
  runs the unit tests.
- Added `AGENTS.md` — the project map (FSD layers, URL schema, commands and
  editing rules) for any assistant or reviewer opening the repo.
- Added GitHub Actions: CI (lint, format check, coverage tests, build, and a
  separate Playwright job against the production preview) and a GitHub Pages
  deploy workflow that builds under `/react-routing/` and ships an SPA
  fallback (`404.html`).

Decisions:

- **E2E structure**: specs grouped by user journey (`catalog`,
  `character-detail`, `navigation`) with one stub helper, role-based locators
  and web-first assertions only — no CSS selectors, no shared state between
  specs. Why: each journey reads top-to-bottom like the task's point list,
  and a broken flow points at exactly one file.
- **API stubbing in E2E** (not the live API): the specs assert behaviour
  (URL sync, open/close, 404), not the real data set, so a stub keeps them
  fast and deterministic on any machine.
- **Deploy**: GitHub Pages from the `gh-pages` branch. Why: the repo already
  lives on GitHub, and the project-path build (`VITE_BASE_PATH`) plus the
  `404.html` fallback keep direct visits and reloads on nested routes working.

Open TODOs:

- Enable GitHub Pages on the `gh-pages` branch, verify the live link, and
  open the PR from `routing_VnukDima` into `routing` with the link included.

## 2026-12-16 — Session 1 (finished): deploy verified, PR opened

Steps done:

- Ran the full verification locally: `pnpm build`, `pnpm test:coverage`
  (35 tests, 99.77% statements / 98.93% branches / 100% functions / 99.77%
  lines), `pnpm e2e` (8 Playwright tests against the production build),
  `pnpm lint` and `pnpm format:check` — all green. The Husky pre-commit and
  pre-push hooks passed on the real commit/push.
- Enabled GitHub Pages (source: `gh-pages` branch produced by the deploy
  workflow) and verified the live site: the root URL answers 200 and a
  nested URL (`/characters/2?page=1`) is served the app shell through the
  SPA fallback with the correct `/react-routing/` asset base.
- Opened the pull request from `routing-VnukDima` into `routing`:
  https://github.com/VnuckDima/react-routing/pull/1 (the working branch is
  named with a hyphen in this repo; the PR target is `routing`, never `main`).

Live deploy: https://vnuckdima.github.io/react-routing/

## 2026-12-16 — Netlify deploy fix (prepared locally, not pushed yet)

The Netlify deployment served the repository root instead of `dist/`, so the
browser loaded the source `index.html` pointing at `/src/main.tsx`, which
Netlify serves as `application/octet-stream` — hence the strict MIME error
for module scripts. Added `netlify.toml`: build with `pnpm build`, publish
`dist`, `VITE_BASE_PATH=/` (the `/react-routing/` base is only for GitHub
Pages), and an SPA redirect of unknown paths to `index.html`. Kept local
until explicitly pushed, per instruction.

## 2026-12-16 — Search debounce against API rate limiting (local, not pushed)

On the deployed build the public API answered 429 while typing a search:
every keystroke fired a request (`mo`, `mog`, …), and the 429 response
carries no CORS headers, so the browser reported it as a CORS failure.
`useCatalogParams.setSearch` now debounces URL updates by 300 ms (clearing
the pending timer on each keystroke and on unmount), so one finished search
string costs one request. The API layer also recognises 429 explicitly
instead of a generic failure. Verified locally: 36 unit tests and 8
Playwright E2E tests pass. Decided: debounce at the URL-hook level rather
than inside the search input, so the input stays a plain controlled
component and the URL remains the single source of truth.

## 2026-12-16 — Netlify API proxy against per-IP rate limiting (local, not pushed)

Even a single detail request on the deployed build answered 429: the public
API rate-limits per client IP (from other networks the same endpoints answer
200 through Cloudflare's cache), and the 429 body carries no CORS headers, so
the browser reports it as a CORS block. Fix prepared locally: the API base
URL becomes env-driven (`VITE_API_URL`, default the direct API for local dev
and GitHub Pages), Netlify builds set it to `/api`, and `netlify.toml`
proxies `/api/*` to `https://rickandmortyapi.com/api/:splat` before the SPA
fallback. Requests then leave from Netlify's egress IPs and are same-origin,
so neither the visitor's rate limit nor CORS apply. Verified: a
`VITE_API_URL=/api` build inlines `/api` into the bundle; 36 unit tests and
8 Playwright E2E tests pass (the E2E stub pattern now matches
`**/api/character/**`, covering both direct and proxied URLs).

## 2026-12-16 — Avatar URLs through the proxy, memoisation pass (local, not pushed)

Avatar images kept failing on the deployed build with 429: payloads contain
absolute `rickandmortyapi.com` image URLs, which bypassed the `/api` proxy
that JSON requests use. The API layer now rewrites image URLs onto the
configured API base (`withApiImageUrl` in `charactersApi.ts`, identity when
the base is the direct API), and the duplicated status handling of both
fetch functions collapsed into one `readJson` helper. Optimisation pass:
card thumbnails load lazily (`loading="lazy"`, `decoding="async"`), and
`CharacterCard` / `CharacterList` / `Pagination` are memoised with stable
callbacks (`useCallback` for the catalog setters and `getDetailPath`), so
opening a detail or changing only the page no longer re-renders the whole
list. Verified locally: 37 unit tests (coverage 99.39/98.05/100/99.39),
8 Playwright E2E tests, lint/format/build clean.
