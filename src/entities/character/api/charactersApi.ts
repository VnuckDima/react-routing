import type { Character, CharactersResponse } from "../model/types";

// Direct API by default. On Netlify VITE_API_URL=/api and netlify.toml
// proxies /api/* to the real API, so requests leave from Netlify's
// egress IPs (same-origin: no CORS, and the visitor's own IP rate
// limit on the public API no longer applies).
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "https://rickandmortyapi.com/api";

interface FetchCharactersParams {
  page: number;
  search: string;
}

const emptyCharactersResponse: CharactersResponse = {
  info: { count: 0, pages: 0, next: null, prev: null },
  results: [],
};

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
  if (response.status === 429) {
    throw new Error("The API is rate-limiting requests — wait a moment and retry");
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return (await response.json()) as CharactersResponse;
}

export async function fetchCharacterById(
  characterId: string,
  signal?: AbortSignal,
): Promise<Character> {
  const response = await fetch(`${API_BASE_URL}/character/${characterId}`, {
    signal,
  });

  if (response.status === 429) {
    throw new Error("The API is rate-limiting requests — wait a moment and retry");
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return (await response.json()) as Character;
}
