import type { Character, CharactersResponse } from "../model/types";

const DEFAULT_API_BASE_URL = "https://rickandmortyapi.com/api";

// Direct API by default. On Netlify VITE_API_URL=/api and netlify.toml
// proxies /api/* to the real API, so requests leave from Netlify's
// egress IPs (same-origin: no CORS, and the visitor's own IP rate
// limit on the public API no longer applies).
const API_BASE_URL = import.meta.env.VITE_API_URL ?? DEFAULT_API_BASE_URL;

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
 * them through the same base as the API calls — otherwise images still
 * load (and get rate-limited) from the visitor's IP directly.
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

export async function fetchCharacters(
  { page, search }: FetchCharactersParams,
  signal?: AbortSignal,
): Promise<CharactersResponse> {
  const query = new URLSearchParams({ page: String(page) });
  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    query.set("name", trimmedSearch);
  }

  const response = await fetch(`${API_BASE_URL}/character/?${query.toString()}`, {
    signal,
  });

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
  const response = await fetch(`${API_BASE_URL}/character/${characterId}`, {
    signal,
  });

  return withApiImageUrl(await readJson<Character>(response));
}
