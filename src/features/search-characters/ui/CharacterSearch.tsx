import { useId } from "react";
import "./CharacterSearch.css";

interface CharacterSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function CharacterSearch({ value, onChange }: CharacterSearchProps) {
  const inputId = useId();

  return (
    <div className="character-search">
      <label htmlFor={inputId}>Search characters</label>
      <input
        id={inputId}
        type="search"
        value={value}
        placeholder="e.g. Rick"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
