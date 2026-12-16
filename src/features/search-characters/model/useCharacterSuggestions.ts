import { useEffect, useState } from "react";
import { fetchCharacters, type Character } from "@/entities/character";
import { useDebouncedValue } from "@/shared/model";

const MIN_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 6;
const DEBOUNCE_MS = 300;

interface SuggestionsState {
  /** Debounced query these suggestions belong to. */
  query: string;
  suggestions: Character[];
}

interface CharacterSuggestions {
  /** Matches for the latest resolved query (previous ones while refetching). */
  suggestions: Character[];
  /** The debounced query itself (trimmed, at least MIN_QUERY_LENGTH chars). */
  debouncedQuery: string;
  /** True once a fetch for the current debounced query has settled. */
  isSettled: boolean;
}

/**
 * Character-name suggestions for the search field: debounces the
 * typed query, then asks the API list endpoint for `name=` matches
 * (the same endpoint the catalog uses, via the entity API layer).
 * Results are deduplicated by name and capped; a query with no
 * matches settles to an empty list (the API layer already turns the
 * upstream 404 into one). Late responses are ignored via a
 * cancellation flag, like the catalog fetch.
 */
export function useCharacterSuggestions(query: string): CharacterSuggestions {
  const debouncedQuery = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const [state, setState] = useState<SuggestionsState>({ query: "", suggestions: [] });

  useEffect(() => {
    if (debouncedQuery.length < MIN_QUERY_LENGTH) {
      return;
    }
    let cancelled = false;

    fetchCharacters({ page: 1, search: debouncedQuery })
      .then((data) => {
        if (cancelled) {
          return;
        }
        const byName = new Map<string, Character>();
        for (const character of data.results) {
          if (!byName.has(character.name)) {
            byName.set(character.name, character);
          }
        }
        setState({
          query: debouncedQuery,
          suggestions: [...byName.values()].slice(0, MAX_SUGGESTIONS),
        });
      })
      .catch((error: unknown) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setState({ query: debouncedQuery, suggestions: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const isTooShort = debouncedQuery.length < MIN_QUERY_LENGTH;
  return {
    suggestions: isTooShort ? [] : state.suggestions,
    debouncedQuery,
    isSettled: !isTooShort && state.query === debouncedQuery,
  };
}
