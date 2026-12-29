import { memo } from "react";
import { CharacterCard, type Character } from "@/entities/character";
import { useProgressiveReveal } from "../model/useProgressiveReveal";
import "./CharacterList.css";

interface CharacterListProps {
  characters: Character[];
  getDetailPath: (characterId: number) => string;
  selectedCharacterId: string | null;
}

export const CharacterList = memo(function CharacterList({
  characters,
  getDetailPath,
  selectedCharacterId,
}: CharacterListProps) {
  const visibleCharacters = useProgressiveReveal(characters);

  return (
    <ul className="character-list">
      {visibleCharacters.map((character) => (
        <CharacterCard
          key={character.id}
          character={character}
          detailPath={getDetailPath(character.id)}
          isSelected={String(character.id) === selectedCharacterId}
        />
      ))}
    </ul>
  );
});
