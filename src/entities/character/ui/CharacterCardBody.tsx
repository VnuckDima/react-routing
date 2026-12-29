import type { Character } from "../model/types";

interface CharacterCardBodyProps {
  character: Character;
}

/** Name and species/status meta beside the card avatar. */
export function CharacterCardBody({ character }: CharacterCardBodyProps) {
  return (
    <span className="character-card__body">
      <span className="character-card__name">{character.name}</span>
      <span className="character-card__meta">
        {character.species} · {character.status}
      </span>
    </span>
  );
}
