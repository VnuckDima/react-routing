import { Spinner } from "@/shared/ui";
import { useCharacterDetail } from "../model/useCharacterDetail";
import { CharacterDetailContent } from "./CharacterDetailContent";
import { CharacterDetailToolbar } from "./CharacterDetailToolbar";
import "./CharacterDetail.css";

interface CharacterDetailProps {
  characterId: string;
  onClose: () => void;
}

export function CharacterDetail({ characterId, onClose }: CharacterDetailProps) {
  const { character, isLoading, hasError } = useCharacterDetail(characterId);

  return (
    <div className="character-detail">
      <CharacterDetailToolbar
        title={character ? character.name : "Character details"}
        onClose={onClose}
      />

      {isLoading && <Spinner label="Loading character details…" />}

      {hasError && (
        <p className="character-detail__error" role="alert">
          Couldn&apos;t load this character. It may not exist.
        </p>
      )}

      {character && <CharacterDetailContent character={character} />}
    </div>
  );
}
