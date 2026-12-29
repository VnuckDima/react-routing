import { useEffect, useState } from "react";
import { fetchCharacterById, type Character } from "@/entities/character";

interface DetailState {
  characterId: string;
  character: Character | null;
  hasError: boolean;
}

interface CharacterDetailView {
  character: Character | null;
  isLoading: boolean;
  hasError: boolean;
}

/**
 * Fetches the character for the current id. The state only describes
 * the details while it belongs to the current id, so switching ids
 * reads as loading until the new character arrives.
 */
export function useCharacterDetail(characterId: string): CharacterDetailView {
  const [state, setState] = useState<DetailState>({
    characterId: "",
    character: null,
    hasError: false,
  });

  const isLoading = state.characterId !== characterId;
  const character = isLoading ? null : state.character;
  const hasError = !isLoading && state.hasError;

  useEffect(() => {
    // Same cancellation approach as the catalog list: ignore late
    // responses via the flag instead of aborting (no AbortError noise).
    let cancelled = false;

    fetchCharacterById(characterId)
      .then((fetchedCharacter) => {
        if (!cancelled) {
          setState({ characterId, character: fetchedCharacter, hasError: false });
        }
      })
      .catch((error: unknown) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setState({ characterId, character: null, hasError: true });
      });

    return () => {
      cancelled = true;
    };
  }, [characterId]);

  return { character, isLoading, hasError };
}
