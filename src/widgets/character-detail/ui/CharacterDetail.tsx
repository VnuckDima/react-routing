import { useEffect, useState } from "react";
import { fetchCharacterById, type Character } from "@/entities/character";
import { Spinner } from "@/shared/ui";
import "./CharacterDetail.css";

interface CharacterDetailProps {
  characterId: string;
  onClose: () => void;
}

interface DetailState {
  characterId: string;
  character: Character | null;
  hasError: boolean;
}

export function CharacterDetail({ characterId, onClose }: CharacterDetailProps) {
  const [state, setState] = useState<DetailState>({
    characterId: "",
    character: null,
    hasError: false,
  });

  // The state only describes the details while it belongs to the current id.
  const isLoading = state.characterId !== characterId;
  const character = isLoading ? null : state.character;
  const hasError = !isLoading && state.hasError;

  useEffect(() => {
    const controller = new AbortController();

    fetchCharacterById(characterId, controller.signal)
      .then((fetchedCharacter) => {
        if (!controller.signal.aborted) {
          setState({ characterId, character: fetchedCharacter, hasError: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ characterId, character: null, hasError: true });
        }
      });

    return () => controller.abort();
  }, [characterId]);

  return (
    <div className="character-detail">
      <div className="character-detail__toolbar">
        <h2 id="character-detail-title">{character ? character.name : "Character details"}</h2>
        <button type="button" className="character-detail__close" onClick={onClose}>
          Close
        </button>
      </div>

      {isLoading && <Spinner label="Loading character details…" />}

      {hasError && (
        <p className="character-detail__error" role="alert">
          Couldn&apos;t load this character. It may not exist.
        </p>
      )}

      {character && (
        <>
          <img
            className="character-detail__image"
            src={character.image}
            alt={character.name}
            width={320}
            height={320}
            decoding="async"
          />
          <dl className="character-detail__facts">
            <div>
              <dt>Status</dt>
              <dd>{character.status}</dd>
            </div>
            <div>
              <dt>Species</dt>
              <dd>{character.species}</dd>
            </div>
            <div>
              <dt>Gender</dt>
              <dd>{character.gender}</dd>
            </div>
            <div>
              <dt>Origin</dt>
              <dd>{character.origin.name}</dd>
            </div>
            <div>
              <dt>Last known location</dt>
              <dd>{character.location.name}</dd>
            </div>
            <div>
              <dt>Episodes</dt>
              <dd>{character.episode.length}</dd>
            </div>
          </dl>
        </>
      )}
    </div>
  );
}
