import type { Character, CharactersResponse } from "../model/types";
import { fetchWithRetry } from "./fetchWithRetry";
import { readJson } from "./readJson";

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
