// Netlify Function proxying /api/* to the Rick & Morty API.
//
// Replaces the plain redirect proxy that forwarded upstream 429s
// straight to the browser: cold bursts (a page load fires the list
// JSON plus a screenful of avatars at once) trip the API's per-IP
// limiter, and a forwarded 429 logs a console error for every failed
// request — including "CORS blocked" noise, because 429 responses
// carry no CORS headers. This function instead runs in parallel (no
// queue/cooldown like the dev proxy), rides out short limiter windows
// with per-request retries honoured against a deadline that stays
// inside the function timeout, and deduplicates concurrent identical
// requests (single-flight). Successful responses mirror the upstream
// immutable cache headers so Netlify's edge cache keeps them (the
// dataset is static), and images additionally live in a bounded
// in-memory LRU for repeat hits on warm instances. The ?retry=
// marker CharacterImage adds after a failed load is stripped before
// lookup so client retries reuse the same entry instead of
// multiplying cache keys. A search with no matches is also translated
// here: the upstream answers it with 404 {"error":"There is nothing
// here"}, which the browser network log would show as a failed
// request even though the UI treats it as an empty list — the
// function turns list-endpoint misses into a 200 empty list instead
// (a detail 404 for an unknown id still passes through as 404).

const UPSTREAM_API_BASE_URL = "https://rickandmortyapi.com/api";
const RETRY_DELAYS_MS = [400, 1000, 2500, 5000];
const RETRY_BUDGET_MS = 8500;
const MAX_RETRY_AFTER_MS = 10_000;
const MAX_IMAGE_CACHE_ENTRIES = 600;
const MAX_IMAGE_CACHE_BYTES = 32 * 1024 * 1024;

const inFlightRequests = new Map();
const imageCache = new Map();
let cachedImageBytes = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue) {
  if (!headerValue) {
    return undefined;
  }
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds)) {
    return Math.min(Math.max(seconds, 0) * 1000, MAX_RETRY_AFTER_MS);
  }
  const retryAtMs = Date.parse(headerValue);
  if (Number.isNaN(retryAtMs)) {
    return undefined;
  }
  return Math.min(Math.max(retryAtMs - Date.now(), 0), MAX_RETRY_AFTER_MS);
}

function isCacheableImage(result) {
  return result.status === 200 && result.contentType.startsWith("image/");
}

const EMPTY_LIST_BODY = Buffer.from(
  JSON.stringify({ info: { count: 0, pages: 0, next: null, prev: null }, results: [] }),
);

// A list search with no matches answers 404 "There is nothing here"
// upstream; to the browser that is a failed request in the network
// log even though the UI shows an empty list for it. Translate that
// one payload on the list endpoint into a 200 empty list. Detail
// 404s (unknown id) and any other 404 pass through untouched.
function asEmptyListIfSearchMiss(result, cacheKey) {
  if (result.status !== 404) {
    return result;
  }
  const pathname = cacheKey.split("?")[0];
  if (pathname !== "/character" && pathname !== "/character/") {
    return result;
  }
  if (!result.body.toString("utf8").includes("There is nothing here")) {
    return result;
  }
  return {
    status: 200,
    contentType: "application/json; charset=utf-8",
    body: EMPTY_LIST_BODY,
  };
}

function getCachedImage(key) {
  const cached = imageCache.get(key);
  if (!cached) {
    return undefined;
  }
  imageCache.delete(key);
  imageCache.set(key, cached);
  return cached;
}

function storeInImageCache(key, result) {
  if (!isCacheableImage(result) || result.body.length > MAX_IMAGE_CACHE_BYTES) {
    return;
  }
  const existing = imageCache.get(key);
  if (existing) {
    cachedImageBytes -= existing.body.length;
    imageCache.delete(key);
  }
  imageCache.set(key, result);
  cachedImageBytes += result.body.length;
  while (
    imageCache.size > MAX_IMAGE_CACHE_ENTRIES ||
    (cachedImageBytes > MAX_IMAGE_CACHE_BYTES && imageCache.size > 1)
  ) {
    const oldestKey = imageCache.keys().next().value;
    const oldest = imageCache.get(oldestKey);
    if (!oldest) {
      break;
    }
    imageCache.delete(oldestKey);
    cachedImageBytes -= oldest.body.length;
  }
}

async function fetchUpstream(url, cacheKey) {
  const startedAt = Date.now();
  let lastResult;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    const backoffMs = RETRY_DELAYS_MS[attempt];
    let delayMs = backoffMs;
    try {
      const response = await fetch(url);
      lastResult = {
        status: response.status,
        contentType: response.headers.get("content-type") ?? "application/octet-stream",
        body: Buffer.from(await response.arrayBuffer()),
      };
      if (response.ok || response.status !== 429) {
        const finalResult = asEmptyListIfSearchMiss(lastResult, cacheKey);
        storeInImageCache(cacheKey, finalResult);
        return finalResult;
      }
      if (attempt === RETRY_DELAYS_MS.length) {
        return lastResult;
      }
      // A tiny Retry-After must not short-circuit the backoff: the
      // limiter window routinely outlasts what the header advertises.
      delayMs = Math.max(backoffMs, parseRetryAfterMs(response.headers.get("retry-after")) ?? 0);
    } catch {
      lastResult = {
        status: 502,
        contentType: "text/plain; charset=utf-8",
        body: Buffer.from("Bad gateway"),
      };
      if (attempt === RETRY_DELAYS_MS.length) {
        return lastResult;
      }
    }
    // Stay inside the synchronous function timeout: a 429 handed back
    // after the budget is still better than the invocation being
    // killed, and the client's own retries re-enter the function.
    if (Date.now() - startedAt + delayMs > RETRY_BUDGET_MS) {
      return lastResult;
    }
    await sleep(delayMs);
  }
  return lastResult;
}

// The request arrives as /.netlify/functions/api<upstream-path> after
// the /api/* rewrite in netlify.toml (the raw URL keeps the path and
// query). Normalise both spellings to the upstream /character/... path.
function getUpstreamPath(event) {
  let pathname = event.path ?? "";
  let query = "";
  try {
    const url = new URL(event.rawUrl ?? `http://placeholder${pathname}`);
    pathname = url.pathname;
    const params = new URLSearchParams(url.search);
    params.delete("retry");
    const normalized = params.toString();
    query = normalized ? `?${normalized}` : "";
  } catch {
    const params = new URLSearchParams(event.queryStringParameters ?? {});
    params.delete("retry");
    const normalized = params.toString();
    query = normalized ? `?${normalized}` : "";
  }
  pathname = pathname
    .replace(/^\/.netlify\/functions\/api(?=\/|$)/, "")
    .replace(/^\/api(?=\/|$)/, "");
  return `${pathname || "/"}${query}`;
}

function toFunctionResponse(result, method) {
  return {
    statusCode: result.status,
    headers: {
      "Content-Type": result.contentType,
      "Cache-Control": result.status === 200 ? "public, max-age=7776000, immutable" : "no-store",
    },
    body: method === "HEAD" ? "" : result.body.toString("base64"),
    isBase64Encoded: method !== "HEAD",
  };
}

export async function handler(event) {
  const method = event.httpMethod ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "Method not allowed",
    };
  }

  const upstreamPath = getUpstreamPath(event);
  const cached = getCachedImage(upstreamPath);
  if (cached) {
    return toFunctionResponse(cached, method);
  }

  let pending = inFlightRequests.get(upstreamPath);
  if (!pending) {
    pending = fetchUpstream(`${UPSTREAM_API_BASE_URL}${upstreamPath}`, upstreamPath).finally(() => {
      inFlightRequests.delete(upstreamPath);
    });
    inFlightRequests.set(upstreamPath, pending);
  }
  const result = await pending;
  return toFunctionResponse(result, method);
}
