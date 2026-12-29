import { CharacterImage, type Character } from "@/entities/character";
import { CharacterFacts } from "./CharacterFacts";

interface CharacterDetailContentProps {
  character: Character;
}

/** Portrait plus fact grid for a loaded character. */
export function CharacterDetailContent({ character }: CharacterDetailContentProps) {
  return (
    <>
      <CharacterImage
        className="character-detail__image"
        src={character.image}
        alt={character.name}
        width={320}
        height={320}
        eager
      />
      <CharacterFacts character={character} />
    </>
  );
}
