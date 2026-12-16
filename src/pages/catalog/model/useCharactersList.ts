import { useEffect, useState } from "react";
import { fetchCharacters, type CharactersResponse } from "@/entities/character";

interface ListState {
  /** Key of the request this state belongs to: `page|search|reload`. */
  requestKey: string;
  data: CharactersResponse | null;
  hasError: boolean;
}

interface CharactersListView {
  characters: CharactersResponse["results"];
  totalPages: number;
  hasData: boolean;
  isLoading: boolean;
  hasError: boolean;
}

/**
 * Fetches one catalog page for the given URL params. While the state
 * belongs to an older request, the new one counts as loading — no
 * synchronous setState in the effect is needed to tell the difference.
 * `reloadCount` is part of the request key, so bumping it refetches
 * the same page/search.
 */
export function useCharactersList(
  page: number,
  search: string,
  reloadCount: number,
): CharactersListView {
  const requestKey = `${page}|${search}|${reloadCount}`;
  const [state, setState] = useState<ListState>({
    requestKey: "",
    data: null,
    hasError: false,
  });

  const isLoading = state.requestKey !== requestKey;
  const hasError = !isLoading && state.hasError;

  useEffect(() => {
    // No AbortController here on purpose: aborting the in-flight fetch
    // on cleanup only surfaced AbortError noise in the console (worst on
    // Fast Refresh remounts). Late responses are ignored instead, and
    // the API layer stays AbortSignal-aware for direct callers.
    let cancelled = false;

    fetchCharacters({ page, search })
      .then((data) => {
        if (!cancelled) {
          setState({ requestKey, data, hasError: false });
        }
      })
      .catch((error: unknown) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setState((previous) => ({ ...previous, requestKey, hasError: true }));
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, requestKey]);

  return {
    characters: state.data?.results ?? [],
    totalPages: state.data?.info.pages ?? 0,
    hasData: state.data !== null,
    isLoading,
    hasError,
  };
}
