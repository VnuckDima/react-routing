const RETRY_DELAYS_MS = [400, 900];

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * The public API (and the proxy in front of it) rate-limits bursts with
 * 429 responses that expire within seconds, so a couple of retries with
 * backoff turn most of those failures into successes. A 429 served
 * without CORS headers never reaches the status check — fetch() rejects
 * with a TypeError instead — so network-level rejections are retried
 * the same way. Aborts and other errors are not retried, and other
 * statuses are returned to the caller as-is.
 */
export async function fetchWithRetry(url: string, signal?: AbortSignal): Promise<Response> {
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      const response = await fetch(url, { signal });
      if (response.status !== 429 || attempt === RETRY_DELAYS_MS.length) {
        return response;
      }
    } catch (error) {
      const isAbortError =
        signal?.aborted || (error instanceof DOMException && error.name === "AbortError");
      if (isAbortError || !(error instanceof TypeError) || attempt === RETRY_DELAYS_MS.length) {
        throw error;
      }
    }
    await sleep(RETRY_DELAYS_MS[attempt], signal);
  }
  throw new Error("Request failed");
}
