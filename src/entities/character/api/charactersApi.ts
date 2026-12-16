import type { Character, CharactersResponse } from "../model/types";

const DEFAULT_API_BASE_URL = "https://rickandmortyapi.com/api";

// Direct API by default in production builds (GitHub Pages). On
// Netlify VITE_API_URL=/api and netlify.toml proxies /api/* to the real
// API, so requests leave from Netlify's egress IPs (same-origin: no
// CORS, and the visitor's own IP rate limit no longer applies). Local
// dev without an explicit VITE_API_URL also uses /api, served by the
// pass-through proxy in vite.config.ts — localhost gets the same treatment.
const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "/api" : DEFAULT_API_BASE_URL);

interface FetchCharactersParams {
  page: number;
  search: string;
}

const emptyCharactersResponse: CharactersResponse = {
  info: { count: 0, pages: 0, next: null, prev: null },
  results: [],
};

/**
 * Avatar URLs inside API payloads point at the public API host, so route
 * them through the same base as the API calls: in dev and on Netlify the
 * images then go through the /api proxy (parallel, with server-side
 * retries absorbing limiter bursts) instead of hitting the API host
 * directly from every visitor.
 */
function withApiImageUrl(character: Character): Character {
  return {
    ...character,
    image: character.image.replace(DEFAULT_API_BASE_URL, API_BASE_URL),
  };
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 429) {
    throw new Error("The API is rate-limiting requests — wait a moment and retry");
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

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
async function fetchWithRetry(url: string, signal?: AbortSignal): Promise<Response> {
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

export async function fetchCharacters(
  { page, search }: FetchCharactersParams,
  signal?: AbortSignal,
): Promise<CharactersResponse> {
  const query = new URLSearchParams({ page: String(page) });
  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    query.set("name", trimmedSearch);
  }

  const response = await fetchWithRetry(`${API_BASE_URL}/character/?${query.toString()}`, signal);

  // The API answers 404 when a search matches nothing — that is an empty
  // list for the user, not an error worth a whole error screen.
  if (response.status === 404) {
    return emptyCharactersResponse;
  }

  const body = await readJson<CharactersResponse>(response);
  return { ...body, results: body.results.map(withApiImageUrl) };
}

export async function fetchCharacterById(
  characterId: string,
  signal?: AbortSignal,
): Promise<Character> {
  const response = await fetchWithRetry(`${API_BASE_URL}/character/${characterId}`, signal);

  return withApiImageUrl(await readJson<Character>(response));
}
