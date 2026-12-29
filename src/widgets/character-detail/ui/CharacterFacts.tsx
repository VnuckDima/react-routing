import type { Character } from "@/entities/character";

interface CharacterFactsProps {
  character: Character;
}

/** The fact grid shown under the detail portrait. */
export function CharacterFacts({ character }: CharacterFactsProps) {
  const facts: Array<[label: string, value: string | number]> = [
    ["Status", character.status],
    ["Species", character.species],
    ["Gender", character.gender],
    ["Origin", character.origin.name],
    ["Last known location", character.location.name],
    ["Episodes", character.episode.length],
  ];

  return (
    <dl className="character-detail__facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
