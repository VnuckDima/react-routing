import { fileURLToPath, URL } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const API_PREFIX = "/api/";
const UPSTREAM_API_BASE_URL = "https://rickandmortyapi.com/api";
const UPSTREAM_RETRY_DELAYS_MS = [500, 1500, 3000, 6000, 10000];
const MAX_CONCURRENT_UPSTREAM_REQUESTS = 2;
const MAX_RETRY_AFTER_MS = 15_000;

interface CachedUpstreamResponse {
  status: number;
  contentType: string;
  body: Buffer;
}

const badGatewayResponse: CachedUpstreamResponse = {
  status: 502,
  contentType: "text/plain; charset=utf-8",
  body: Buffer.from("Bad gateway"),
};

// Dev/preview only: successful upstream responses never change (the
// dataset is finished and the API marks them immutable), so keep them
// for the whole dev-server session — paginating back and forth, reloads
// and avatar loads then stop hitting the rate limiter at all. Cold
// bursts are smoothed by a small upstream concurrency cap plus a global
// cooldown: one 429 pauses every new upstream request until the window
// clears, instead of each request hammering the limiter on its own.
const upstreamCache = new Map<string, CachedUpstreamResponse>();
const inFlightRequests = new Map<string, Promise<CachedUpstreamResponse>>();

let activeUpstreamRequests = 0;
const upstreamSlotWaiters: Array<() => void> = [];
let upstreamCooldownUntil = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireUpstreamSlot(): Promise<void> {
  if (activeUpstreamRequests < MAX_CONCURRENT_UPSTREAM_REQUESTS) {
    activeUpstreamRequests += 1;
    return;
  }
  await new Promise<void>((resolve) => {
    upstreamSlotWaiters.push(resolve);
  });
  // The slot was handed over by releaseUpstreamSlot, so the active
  // count deliberately stays the same.
}

function releaseUpstreamSlot(): void {
  const nextWaiter = upstreamSlotWaiters.shift();
  if (nextWaiter) {
    nextWaiter();
  } else {
    activeUpstreamRequests -= 1;
  }
}

async function waitForUpstreamCooldown(): Promise<void> {
  const waitMs = upstreamCooldownUntil - Date.now();
  if (waitMs > 0) {
    await sleep(waitMs);
  }
}

function startUpstreamCooldown(delayMs: number): void {
  upstreamCooldownUntil = Math.max(upstreamCooldownUntil, Date.now() + delayMs);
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

async function fetchUpstream(url: string, cacheKey: string): Promise<CachedUpstreamResponse> {
  for (let attempt = 0; attempt <= UPSTREAM_RETRY_DELAYS_MS.length; attempt++) {
    const backoffMs = UPSTREAM_RETRY_DELAYS_MS[attempt];
    let delayMs = backoffMs;
    await waitForUpstreamCooldown();
    await acquireUpstreamSlot();
    try {
      const response = await fetch(url);
      const result: CachedUpstreamResponse = {
        status: response.status,
        contentType: response.headers.get("content-type") ?? "application/octet-stream",
        body: Buffer.from(await response.arrayBuffer()),
      };
      if (response.ok) {
        upstreamCache.set(cacheKey, result);
        return result;
      }
      if (response.status !== 429 || attempt === UPSTREAM_RETRY_DELAYS_MS.length) {
        return result;
      }
      delayMs = parseRetryAfterMs(response.headers.get("retry-after")) ?? backoffMs;
      startUpstreamCooldown(delayMs);
    } catch {
      if (attempt === UPSTREAM_RETRY_DELAYS_MS.length) {
        return badGatewayResponse;
      }
      startUpstreamCooldown(delayMs);
    } finally {
      releaseUpstreamSlot();
    }
    await sleep(delayMs);
  }
  throw new Error("Unreachable upstream fetch state");
}

function sendResponse(response: ServerResponse, result: CachedUpstreamResponse) {
  response.statusCode = result.status;
  response.setHeader("Content-Type", result.contentType);
  if (result.status >= 200 && result.status < 300) {
    response.setHeader("Cache-Control", "public, max-age=7776000, immutable");
  }
  response.end(result.body);
}

// Local replacement for Netlify's /api proxy: same-origin from the
// browser (no CORS-blocked 429s in the console), server-side retries on
// 429 (Retry-After-aware, behind a global cooldown and a concurrency
// cap so cold bursts cannot trip the limiter), one shared upstream
// request per URL while others wait, and the cache above. Production
// builds never run these hooks — Netlify keeps its edge proxy and
// GitHub Pages keeps calling the API directly.
function handleApiRequest(request: IncomingMessage, response: ServerResponse, next: () => void) {
  const url = request.url ?? "";
  if (!url.startsWith(API_PREFIX) || (request.method !== "GET" && request.method !== "HEAD")) {
    next();
    return;
  }

  const cached = upstreamCache.get(url);
  if (cached) {
    sendResponse(response, cached);
    return;
  }

  let pending = inFlightRequests.get(url);
  if (!pending) {
    pending = fetchUpstream(`${UPSTREAM_API_BASE_URL}${url.slice("/api".length)}`, url).finally(
      () => {
        inFlightRequests.delete(url);
      },
    );
    inFlightRequests.set(url, pending);
  }
  void pending.then(
    (result) => sendResponse(response, result),
    () => sendResponse(response, badGatewayResponse),
  );
}

function apiCacheProxyPlugin(): Plugin {
  return {
    name: "api-cache-proxy",
    configureServer(server) {
      server.middlewares.use(handleApiRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleApiRequest);
    },
  };
}

export default defineConfig({
  plugins: [react(), apiCacheProxyPlugin()],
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
