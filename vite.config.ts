import { fileURLToPath, URL } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const API_PREFIX = "/api/";
const UPSTREAM_API_BASE_URL = "https://rickandmortyapi.com/api";
const UPSTREAM_RETRY_DELAYS_MS = [400, 1000, 2500, 5000];
const MAX_RETRY_AFTER_MS = 10_000;
const MAX_IMAGE_CACHE_ENTRIES = 600;
const MAX_IMAGE_CACHE_BYTES = 32 * 1024 * 1024;

interface UpstreamResponse {
  status: number;
  contentType: string;
  body: Buffer;
}

const badGatewayResponse: UpstreamResponse = {
  status: 502,
  contentType: "text/plain; charset=utf-8",
  body: Buffer.from("Bad gateway"),
};

// Dev/preview only. JSON is never cached: every list/detail call goes
// upstream so pagination and search always see fresh data. Avatars are
// immutable per character id, so successful images go into a bounded
// in-memory LRU cache (600 entries / 32 MB, least-recently-used
// evicted) — repeat visits, pagination back-and-forth and pages
// re-opening already-seen characters stop hitting the API host. There
// is deliberately no global concurrency queue or cooldown (those made
// images wait ~10 s behind JSON pacing): requests run in parallel and
// a 429 is absorbed by short per-request retries server-side instead
// of being forwarded to the browser. Concurrent identical requests
// still share one upstream fetch (single-flight).
const inFlightRequests = new Map<string, Promise<UpstreamResponse>>();
const imageCache = new Map<string, UpstreamResponse>();
let cachedImageBytes = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isImageResponse(result: UpstreamResponse): boolean {
  return result.status === 200 && result.contentType.startsWith("image/");
}

function getCachedImage(key: string): UpstreamResponse | undefined {
  const cached = imageCache.get(key);
  if (!cached) {
    return undefined;
  }
  // Refresh recency so frequently used avatars survive eviction.
  imageCache.delete(key);
  imageCache.set(key, cached);
  return cached;
}

function storeInImageCache(key: string, result: UpstreamResponse): void {
  if (!isImageResponse(result) || result.body.length > MAX_IMAGE_CACHE_BYTES) {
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
    const oldestKey = imageCache.keys().next().value as string;
    const oldest = imageCache.get(oldestKey);
    if (!oldest) {
      break;
    }
    imageCache.delete(oldestKey);
    cachedImageBytes -= oldest.body.length;
  }
}

function parseRetryAfterMs(headerValue: string | null): number | undefined {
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

/**
 * CharacterImage retries failed loads with a `?retry=N` marker; strip
 * it so retries share the single-flight slot and image-cache entry of
 * the original avatar URL instead of multiplying cache entries.
 */
function normalizeProxyPath(url: string): string {
  const queryIndex = url.indexOf("?");
  if (queryIndex === -1) {
    return url;
  }
  const path = url.slice(0, queryIndex);
  const params = new URLSearchParams(url.slice(queryIndex + 1));
  params.delete("retry");
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

async function fetchUpstream(url: string, cacheKey: string): Promise<UpstreamResponse> {
  for (let attempt = 0; attempt <= UPSTREAM_RETRY_DELAYS_MS.length; attempt++) {
    const backoffMs = UPSTREAM_RETRY_DELAYS_MS[attempt];
    try {
      const response = await fetch(url);
      const result: UpstreamResponse = {
        status: response.status,
        contentType: response.headers.get("content-type") ?? "application/octet-stream",
        body: Buffer.from(await response.arrayBuffer()),
      };
      if (response.ok || response.status !== 429) {
        storeInImageCache(cacheKey, result);
        return result;
      }
      if (attempt === UPSTREAM_RETRY_DELAYS_MS.length) {
        return result;
      }
      // A tiny Retry-After must not short-circuit the backoff: the
      // limiter window routinely outlasts what the header advertises.
      const retryAfterMs = parseRetryAfterMs(response.headers.get("retry-after")) ?? 0;
      await sleep(Math.max(backoffMs, retryAfterMs));
    } catch {
      if (attempt === UPSTREAM_RETRY_DELAYS_MS.length) {
        return badGatewayResponse;
      }
      await sleep(backoffMs);
    }
  }
  throw new Error("Unreachable upstream fetch state");
}

function sendResponse(response: ServerResponse, result: UpstreamResponse) {
  response.statusCode = result.status;
  response.setHeader("Content-Type", result.contentType);
  // Cached avatars are immutable per id; JSON must always be fresh.
  response.setHeader(
    "Cache-Control",
    isImageResponse(result) ? "public, max-age=7776000, immutable" : "no-store",
  );
  response.end(result.body);
}

// Local replacement for Netlify's /api proxy: same-origin from the
// browser (no CORS-blocked 429s in the console), parallel in the
// normal case, and 429s are ridden out server-side instead of
// surfacing in the browser. Production builds never run these hooks —
// Netlify keeps its edge proxy and GitHub Pages keeps calling the
// API directly.
function handleApiRequest(request: IncomingMessage, response: ServerResponse, next: () => void) {
  const url = request.url ?? "";
  if (!url.startsWith(API_PREFIX) || (request.method !== "GET" && request.method !== "HEAD")) {
    next();
    return;
  }

  const proxyPath = normalizeProxyPath(url);
  const cached = getCachedImage(proxyPath);
  if (cached) {
    sendResponse(response, cached);
    return;
  }

  let pending = inFlightRequests.get(proxyPath);
  if (!pending) {
    pending = fetchUpstream(
      `${UPSTREAM_API_BASE_URL}${proxyPath.slice("/api".length)}`,
      proxyPath,
    ).finally(() => {
      inFlightRequests.delete(proxyPath);
    });
    inFlightRequests.set(proxyPath, pending);
  }
  void pending.then(
    (result) => sendResponse(response, result),
    () => sendResponse(response, badGatewayResponse),
  );
}

function apiProxyPlugin(): Plugin {
  return {
    name: "api-proxy",
    configureServer(server) {
      server.middlewares.use(handleApiRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleApiRequest);
    },
  };
}

export default defineConfig({
  plugins: [react(), apiProxyPlugin()],
  // GitHub Pages serves the project under /<repo>/; local dev and the
  // production preview default to the root.
  base: process.env.VITE_BASE_PATH ?? "/",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
});
