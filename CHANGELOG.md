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

## 2026-12-16 — Leaner memory and image loading (local, not pushed)

Optimisation pass over memory and load time. The dev proxy's session
cache now has hard caps — 500 entries / 32 MB, evicting least recently
used (hits refresh recency) — so a long session that browses most of
the catalog can no longer grow the Vite server's memory without limit
(avatars alone would reach ~25 MB for all 826 characters). A stress
check (520 parallel cold avatars) also exposed a retry flaw: the
upstream sends a tiny `Retry-After`, which short-circuited the backoff
and exhausted a request's retries in ~3 s while the limiter window ran
much longer. Retry delay is now `max(backoff, Retry-After)`, and avatar
requests get an extended budget (up to ~56 s of backoff behind the
global cooldown) so the browser waits instead of logging a 429 for a
failed `<img>`. Client side: `CharacterImage` now sends
`fetchPriority="high"` for the eager detail image and `"low"` for card
thumbnails, cards use `content-visibility: auto` (with a 98px intrinsic
size) to skip off-screen layout/paint work, and `index.html`
preconnects to the API origin. Checked and deliberately skipped:
forwarding `Accept: image/webp` upstream (the API serves the same JPEG
either way) and stripping unused JSON fields in the proxy (list pages
are ~10 KB; not worth coupling the generic proxy to the payload shape).
Verified locally: 45 unit tests (coverage 98.26/93.95/96.87/98.26),
8 Playwright E2E tests, lint/format/build clean; live eviction check
with a temporary 10-entry cap — the evicted avatar refetched upstream
(35 ms) while a cached one answered in 1 ms — and a normal 20-avatar
parallel burst fully served from cache/upstream in well under a second.

## 2026-12-16 — Cache removed: thin fast pass-through proxy (local, not pushed)

Per request, all caching and throttling came out of the dev proxy:
the session cache (and its caps/eviction), the immutable
`Cache-Control` header, the 2-request concurrency cap, the global
cooldown, `Retry-After` handling and the extended avatar retry budget
are gone. What remains is a thin same-origin pass-through: every
request goes straight upstream in parallel, responses carry
`Cache-Control: no-store`, 429/network failures get three short
retries (400/1000/2000 ms), and concurrent identical requests still
share one upstream fetch while in flight. The plugin was renamed
`apiCacheProxyPlugin` → `apiProxyPlugin` to match. Trade-off accepted
deliberately: cold bursts may again surface an occasional 429 (the
client-side fetch/image retries still absorb most of them), in
exchange for zero proxy memory and no artificial queueing/cooldown
latency — images now load at whatever speed the API itself answers.
Verified locally: 45 unit tests (coverage 98.26/93.95/96.87/98.26),
8 Playwright E2E tests, lint/format/build clean; live through a fresh
dev server — 20 parallel avatar requests all 200 in ~477 ms, a repeat
request took a real upstream ~58 ms (nothing cached), and responses
carry `Cache-Control: no-store`.

## 2026-12-16 — Cache-free but paced proxy (local, not pushed)

Removing every limiter instantly reproduced the 429 storm: a normal
page load (list JSON + card avatars + detail JSON + detail avatar)
fired in parallel trips the API's burst limiter, and with only short
retries the proxy forwarded 429s for avatars and the detail request
alike. Decision: keep the cache removal (`no-store`, zero retained
memory, nothing served from between-request storage) but restore
_pacing_ — it is not caching, it only spreads requests in time. At
most 4 upstream requests run at once, any 429 or network error starts
a global cooldown (`max(backoff, Retry-After)`, capped at 15 s) that
pauses new upstream requests, and retries run
500/1500/3000/6000/10000 ms behind that gate. In the normal case
nothing waits at all; only an actually rate-limited window is ridden
out server-side, so the browser sees a slow load instead of a broken
image and a 429 in the console. Verified locally: 45 unit tests
(coverage 98.26/93.95/96.87/98.26), 8 Playwright E2E tests,
lint/format/build clean; live page-load simulations through a fresh
dev server (list + 3 avatars + detail + its avatar in parallel, three
sequential loads) all answered 200 in 81-317 ms, and a 20-avatar
parallel burst taken while the limiter was active still completed
with twenty 200s (in ~10.6 s of queueing/cooldowns) and zero 429s
forwarded.

## 2026-12-16 — Progressive list reveal via idle yields (local, not pushed)

Switching pages felt slow because the whole 20-card page mounted (and
requested its images) in one synchronous burst. `CharacterList` now
reveals progressively: on mount — and again whenever the characters
array changes (pagination click, new search) — it first renders only
an estimated first screen (viewport rows/columns from the ~110px card
pitch and >=250px tracks, capped at 12), then yields to the browser
via `requestIdleCallback` (50 ms timeout, `setTimeout` fallback) to
mount the next 6 cards, until all are shown. Pagination clicks
therefore paint the new first screen immediately and the remaining
cards — with their image requests — trickle in on idle frames instead
of one 20-image burst. The reset uses the render-phase state-adjust
pattern keyed on the characters array identity. Verified locally:
47 unit tests (coverage 97.73/93.16/97.05/97.73), including a new
`CharacterList` suite asserting 12 cards first, all 20 after the idle
chunks, and a restart of the reveal on list change; 8 Playwright E2E
tests; lint/format/build clean; live in Chromium against the dev
server the card count sequence on load was 0 → 12 → 18 → 20 with no
page errors.

## 2026-12-16 — Avatars straight from the API; bundled-image attempt reverted (local, not pushed)

A bundled-avatars experiment (download all 826 images into
`public/avatars/` and serve them locally) was started and then
reverted at the user's request before any code landed: the partial
download (480 files) was deleted wholesale and nothing from it remains
in the tree. The actual 10-second image loads had a different cause:
every avatar was routed through the dev proxy, so images queued
behind its concurrency cap and sat out full 429 cooldowns (up to
15 s) that JSON pacing needs but images do not. Decision: avatar URLs
from API payloads are now used exactly as-is — images load directly
from `rickandmortyapi.com` in parallel, bypassing the proxy entirely,
while JSON keeps the paced same-origin proxy. `withApiImageUrl` and
its rewrite test are gone (the test now asserts the URL is kept
direct). Trade-off: cold direct bursts can still meet the limiter,
absorbed by the existing `CharacterImage` retries; in return the
normal case is a plain parallel CDN fetch with no queueing. Verified
locally: 47 unit tests (coverage 97.7/93.03/96.96/97.7),
8 Playwright E2E tests, lint/format/build clean; direct avatar loads
measured at ~150 ms each with 20 parallel requests all answering 200.

## 2026-12-16 — Avatars back through the proxy, bounded image-only cache (local, not pushed)

Direct-from-API avatars immediately reproduced the original complaint:
cold parallel bursts from the visitor's IP answered `429 Too Many
Requests` for every image (`avatar/39.jpeg?retry=1` and friends).
Decision: reverse the direct-avatar change and route avatar URLs
through the configured API base again (`withApiImageUrl` restored,
together with its rewrite test), but fix the proxy properly this
time. The dev/preview proxy in `vite.config.ts` now caches only
images: successful (200) `image/*` responses go into a bounded
in-memory LRU (600 entries / 32 MB, hits refresh recency) and are
served with `Cache-Control: public, max-age=7776000, immutable`;
JSON is never cached (`no-store`, every list/detail call goes
upstream fresh). The global concurrency queue and cooldown are gone —
they were what made images sit ~10 s behind JSON pacing — requests
run in parallel, single-flight still deduplicates concurrent
identical URLs, and 429/network failures are absorbed by short
per-request server-side retries (400/1000/2500/5000 ms,
`max(backoff, Retry-After)` capped at 10 s) instead of reaching the
browser. `CharacterImage`'s `?retry=N` marker is stripped by the
proxy before cache/upstream lookup, so client retries reuse the
same cache entry instead of multiplying entries. Netlify/edge and
GitHub Pages behaviour are unchanged. Verified locally: 47 unit
tests (coverage 97.73/93.16/97.05/97.73), 8 Playwright E2E tests,
lint/format/build clean; live through a fresh dev server a 20-avatar
parallel burst answered twenty 200s in ~765 ms, a repeat avatar came
from the image cache in ~4 ms (also with `?retry=1`), and a JSON
request that met the limiter was ridden out by server retries and
still answered 200 with `no-store`.

## 2026-12-16 — Netlify /api goes through a function with 429 absorption

On the deployed Netlify site every cold request answered 429
(`GET /api/character/71` and avatar bursts alike): the Vite dev
proxy does not exist in production, and `netlify.toml` was a plain
redirect proxy forwarding upstream responses — including limiter
429s — straight to the browser. Single warmed-up requests answered
200 from Netlify's edge cache, which masked the problem until a
burst of cache misses. Decision: replace the redirect proxy with a
Netlify Function (`netlify/functions/api.mjs`, `/api/*` rewritten to
`/.netlify/functions/api/:splat`) mirroring the dev proxy's policy
for the serverless runtime — parallel requests, single-flight for
concurrent identical URLs, per-request retries
(400/1000/2500/5000 ms, `max(backoff, Retry-After)` capped at 10 s)
bounded by an 8.5 s budget so a window is ridden out inside the
function timeout instead of surfacing as a browser 429, bounded
in-memory LRU image cache (600 entries / 32 MB, `?retry=` stripped
before lookup), and success responses carrying the upstream
immutable `Cache-Control` so Netlify's edge cache keeps serving
them. Verified locally against the handler with a stubbed upstream:
429→200 retry succeeds, image served from cache afterwards
(including with `?retry=1`), concurrent duplicates share one
upstream call, upstream 404 passes through immediately with
`no-store`, network failures exhaust into a 502 within budget;
8 Playwright E2E tests, lint/format/build clean.

## 2026-12-16 — Search misses no longer surface as network 404s

Searching for a string with no matches (e.g. `name=агг`) logged a
red `404 (Not Found)` in the browser console on the Netlify site:
the API answers such searches with 404 `{"error":"There is nothing
here"}`, and both proxies forwarded it as-is. The UI already treats
that payload as an empty list, so the failed-request noise was pure
cosmetic harm — but it reads as a bug. Decision: translate it at the
proxy layer, in both the Netlify function and the Vite dev proxy —
a 404 carrying the "nothing here" payload on the list endpoint
(`/character` or `/character/`) becomes a 200 empty list
(`count 0 / pages 0 / results []`); detail 404s for unknown ids and
any other 404 still pass through untouched, and the client's own
404-as-empty handling stays for direct-API builds (GitHub Pages).
Verified locally: handler stub test (search-miss 404 → 200 empty in
one upstream call, detail 404 unchanged), live dev-proxy curls
(search-miss 200 with the empty-list body, detail-miss 404, normal
list 200); 8 Playwright E2E tests, lint/format/build clean.

## 2026-12-16 — Components split into smaller pieces (local, not pushed)

Behaviour-preserving decomposition of the largest components/hooks;
no CSS file was touched, class names and DOM order are unchanged,
and every public export (barrels, component props, hook names/signatures)
stays in place. Data/effect logic moved into FSD `model/` hooks:
`useCharactersList` (catalog fetch formerly in `CatalogPage`),
`useCharacterDetail` (detail fetch formerly in `CharacterDetail`),
`useProgressiveReveal` (idle-chunk reveal formerly in
`CharacterList`), `catalogParams` pure helpers (`parsePage`,
`withPageParam`, `withSearchParam`) behind `useCatalogParams`, and
`useRetryingImageSrc` (retry state formerly in `CharacterImage`).
View pieces became their own components in the same `ui/` folders:
`CatalogStatus` + `CatalogDetailPane`, `CharacterDetailToolbar` +
`CharacterDetailContent` + `CharacterFacts`, `CharacterCardBody`,
and `PaginationButton`; CSS stays imported by the original parent
components, so styles load exactly as before. The entity API layer
split likewise: `fetchWithRetry` (+ its `sleep`) and `readJson` are
now their own modules under `entities/character/api`, with
`charactersApi` keeping the base URL, image-URL rewriting and the
two `fetchX` entry points. Verified locally: 47 unit tests
(coverage 97.95/93.71/97.87/97.95), 8 Playwright E2E tests,
lint/format/build clean; largest remaining source file is 73 lines.

## 2026-12-16 — Debounce hooks, deferred search, apply-arrow in the search field (local, not pushed)

Shared debounce hooks landed in `src/shared/model`: `useDebouncedValue`
(latest value after a quiet delay) and `useDebouncedCallback`
(collapses bursts to the latest args, with `flush`/`cancel`, pending
call dropped on unmount, latest callback invoked). `useCatalogParams`
now builds its search setter on `useDebouncedCallback` (300 ms, same
behaviour as the hand-rolled timer it replaced — including the
pending-call cleanup the old unmount effect did) and exposes
`flushSearch` plus `deferredSearch` (`useDeferredValue` over the URL
search). `CatalogPage` fetches with the deferred search, so typing
and the URL update immediately while the previous result set stays
responsive on screen; detail links still use the immediate query
string. `CharacterSearch` keeps immediate local input state synced
from the URL via the render-phase adjustment pattern (typing ahead
of the debounce can no longer be snapped back by a background
re-render), and gained an arrow button inside the field
(`cursor: pointer`, the only CSS change — additive rules in
`CharacterSearch.css`): clicking it (or pressing Enter) flushes the
pending debounced search instead of waiting out the 300 ms.
Verified locally: 58 unit tests (coverage 98.42/94.79/98.07/98.42;
new suites for both hooks, 7 tests, and `CharacterSearch`, 4 tests),
8 Playwright E2E tests, lint/format/build clean. Note: one full-suite
run flaked once on the pre-existing idle-reveal timing test under
parallel load; isolated and rerun suites are green.

## 2026-12-16 — Correction: pointer on the native clear ×, no arrow button (local, not pushed)

The previous entry added an arrow button inside the search field;
that was the wrong reading of the request. The requirement is only
that hovering the native clear "×" inside the `type="search"` input
shows a pointer cursor. The arrow button, its field wrapper and the
`onSubmit`/`flushSearch` wiring are removed again (the shared
`useDebouncedCallback.flush` stays in the hook itself); the only CSS
change is now one additive rule —
`.character-search input[type="search"]::-webkit-search-cancel-button { cursor: pointer; }`
— so the browser's own clear button shows `pointer` on hover, with
its native look and behaviour untouched. The local immediate input
state and the `useDeferredValue` wiring from the previous entry are
kept. Verified locally: updated `CharacterSearch` tests (no button
rendered; clearing the field still reports `""`), lint/format/build
clean.

## 2026-12-16 — Search suggestions dropdown by character name (local, not pushed)

Typing in the search field now offers what the API has for that
character name: after the usual 300 ms debounce (`useDebouncedValue`),
`useCharacterSuggestions` asks the entity list endpoint for `name=`
matches, deduplicates them by name and caps the list at six; late
responses are ignored via a cancellation flag, and a name with no
matches settles to the API layer's empty list. `SearchSuggestions`
renders the matches under the input (`role="listbox"/"option"`, the
typed substring highlighted in a `<mark>`, previous results kept on
screen while the next query refetches) or a "No matches" note; the
input wires ArrowUp/ArrowDown, Enter-to-apply, Escape/blur-to-close
and `aria-activedescendant`. Selecting a suggestion fills the input
with the full character name and runs it through the existing
debounced URL search, resetting the page to 1 as usual. Queries
shorter than two characters never fetch or open the dropdown. The
native clear-× pointer cursor is unchanged. Verified locally: 63
unit tests (coverage 97.97/94.84/94.91/97.97; `CharacterSearch`
suite now covers API-backed options, click, keyboard, Escape,
no-matches and the short-query gate), 9 Playwright E2E tests
including a type → click-suggestion → filtered-by-full-name flow,
lint/format/build clean. (Full-suite flakes seen during the session
traced to a stale Vite dev server from earlier burning CPU;
stopped, suites green.)
