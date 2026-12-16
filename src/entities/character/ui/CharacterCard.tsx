import { memo } from "react";
import { Link } from "react-router-dom";
import type { Character } from "../model/types";
import { CharacterImage } from "./CharacterImage";
import "./CharacterCard.css";

interface CharacterCardProps {
  character: Character;
  detailPath: string;
  isSelected: boolean;
}

export const CharacterCard = memo(function CharacterCard({
  character,
  detailPath,
  isSelected,
}: CharacterCardProps) {
  return (
    <li>
      <Link
        className={isSelected ? "character-card is-selected" : "character-card"}
        to={detailPath}
        aria-current={isSelected ? "true" : undefined}
      >
        <CharacterImage
          className="character-card__image"
          src={character.image}
          alt=""
          width={72}
          height={72}
        />
        <span className="character-card__body">
          <span className="character-card__name">{character.name}</span>
          <span className="character-card__meta">
            {character.species} · {character.status}
          </span>
        </span>
      </Link>
    </li>
  );
});
