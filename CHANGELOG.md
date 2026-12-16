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

## 2026-12-16 — Bounded 429 retries for API calls and avatars (local, not pushed)

Proxied requests still intermittently answered 429: the limiter sits in
front of the public API per egress/population burst and clears within
seconds, while successful proxied responses are then cached immutable at
Netlify's edge. Both fetch functions now retry 429s twice with abort-aware
backoff (400/900 ms) before surfacing the rate-limit error, and avatars go
through a new `CharacterImage` entity component that retries a failed load
twice with growing delays and a `?retry=` marker (fresh request instead of
a cached failure), resetting when the src changes. Verified locally:
41 unit tests (coverage 98.93/96.92/96.87/98.93), 8 Playwright E2E tests,
lint/format/build clean.

## 2026-12-16 — Retry network-level fetch rejections, not only 429 responses (local, not pushed)

On localhost a direct (unproxied) request still failed hard in the console:
`GET …/api/character/?page=10` answered 429 without CORS headers, so the
browser blocked the response and `fetch()` rejected with
`TypeError: Failed to fetch` instead of resolving with a 429 Response.
The retry loop only inspected resolved Responses, so those failures were
never retried — the stack pointed straight at the first `fetch()` call.
`fetchWithRetry` now treats a `TypeError` rejection (network/CORS-level
failure) the same as a 429: same two retries with the 400/900 ms
abort-aware backoff, rethrowing the last error when attempts run out.
Aborts (`AbortError` / aborted signal) and non-`TypeError` failures are
not retried. Decision: fix the retry loop rather than add a Vite dev
proxy — the proxy would still egress from the same rate-limited IP, and
changing the default base URL would put the GitHub Pages deploy at risk.
Verified locally: 44 unit tests (coverage 98.59/95.74/96.87/98.59,
including retry-then-success, exhausted retries at 3 attempts, and
no-retry-on-abort cases), 8 Playwright E2E tests, lint/format/build clean.

## 2026-12-16 — Caching /api proxy for local dev and preview (local, not pushed)

Pagination on localhost still failed in practice: all three client
retries landed inside the same 429 window (the limiter outlasts the
400/900 ms backoff), avatars loaded straight from the API host and came
back broken, and every CORS-blocked 429 printed console errors — also
sometimes on the very first load. Fix, dev/preview only: an
`apiCacheProxyPlugin` in `vite.config.ts` serves `/api/` from the Vite
server itself. It proxies to the real API server-side (same-origin for
the browser, so no CORS failures in the console), retries upstream 429s
with 500/1500/3000 ms backoff before answering, shares one in-flight
upstream request between concurrent identical calls, and caches every
successful response (JSON and avatars) in memory for the server session,
additionally served with `Cache-Control: public, max-age=7776000,
immutable` so the browser HTTP cache keeps them too. The DEV default
API base is now `/api` when `VITE_API_URL` is unset; production builds
are unchanged (GitHub Pages still calls the API directly — `DEV` is
false there — and Netlify keeps its edge proxy/cache), and the vitest
config pins `VITE_API_URL` to the direct API so tests keep asserting
the production default. Decision: a custom plugin instead of Vite's
built-in `server.proxy`, because the plain proxy has no cache, no
single-flight and no server-side retry — the three things that absorb
the bursts. Verified locally: 44 unit tests (coverage
98.59/95.03/96.87/98.59), 8 Playwright E2E tests, lint/format/build
clean; live dev-server check — first `GET /api/character/?page=3` 200 in
~265 ms, repeat served from the server cache in ~5 ms, detail and
search endpoints 200, avatars proxied as `image/jpeg` with the immutable
cache header.

## 2026-12-16 — No AbortError noise from effect cleanups (local, not pushed)

The console showed `Uncaught (in promise) AbortError: signal is aborted
without reason` from `CatalogPage` whenever an in-flight fetch was
aborted on unmount/remount (pagination, navigation, Fast Refresh) —
even though the catch handlers already ignored aborted results for
state purposes, the browser still reported the aborted fetch.
Decision: components no longer abort requests at all. Both effects
(`CatalogPage` list, `CharacterDetail`) now guard stale responses with
a plain `cancelled` flag flipped in cleanup, and any `AbortError` that
still reaches a catch handler (e.g. from a direct API caller) is
swallowed by name instead of becoming an error state. In-flight
requests simply finish in the background — through the dev proxy they
even warm the cache. The entity API layer stays AbortSignal-aware
(retries still honour aborts and its tests still cover that); only the
component-side `AbortController.abort()` is gone, and `AGENTS.md` was
updated to say so. Verified locally: 45 unit tests (coverage
98.26/93.87/96.87/98.26, including a new CharacterDetail case asserting
an `AbortError` rejection stays quiet), 8 Playwright E2E tests,
lint/format/build clean, and a headless-Chromium run against the dev
server (abort during fetch, abort during retry backoff, and an HMR
remount mid-fetch) producing zero page errors and zero console errors.

## 2026-12-16 — Dev proxy rides out longer 429 windows (local, not pushed)

An avatar request through the dev proxy still reached the browser as a
429 (`GET /api/character/avatar/129.jpeg`): the limiter's window
outlasted the proxy's previous 500/1500/3000 ms retries, so the proxy
gave up and forwarded the 429, which the browser logs for every failed
`<img>` load. Direct checks at the time showed the same avatar
answering 200 from Cloudflare's cache (`cf-cache-status: HIT`) and 20
parallel upstream image requests all succeeding — the failures are
intermittent cold-burst windows, not a dead endpoint. Strengthened the
proxy in `vite.config.ts`: retries now run 500/1500/3000/6000/10000 ms
and honour the upstream `Retry-After` header (capped at 15 s); any 429
(or network error) starts a global cooldown that pauses all new
upstream requests until it expires, so requests stop stampeding the
limiter during a window; and at most 2 upstream requests run at once,
the rest queue. The browser therefore waits (spinner/placeholder)
instead of receiving a 429, and successes land in the session cache as
before. Verified locally: 45 unit tests (coverage
98.26/93.87/96.87/98.26), 8 Playwright E2E tests, lint/format/build
clean; live through a fresh dev server — 20 parallel avatar requests
all 200 in ~700 ms, the 129 avatar then served from the server cache in
~1 ms, and a genuine upstream 404 (page 44) still passed through
immediately without retries.
