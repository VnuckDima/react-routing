import { useId, useState } from "react";
import "./CharacterSearch.css";

interface CharacterSearchProps {
  /** Search currently reflected in the URL. */
  value: string;
  onChange: (value: string) => void;
}

export function CharacterSearch({ value, onChange }: CharacterSearchProps) {
  const inputId = useId();
  // The field keeps its own immediate state so typing never waits for
  // the debounced URL update (and a background re-render cannot snap
  // the typed text back). It re-syncs whenever the URL value changes
  // from outside — e.g. navigation or clearing the search elsewhere.
  const [inputValue, setInputValue] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);

  // Render-phase adjustment (React's recommended pattern for deriving
  // state when a prop changes): sync from the URL only when it moves
  // to a value we have not seen, never while the user is typing ahead
  // of the debounced update.
  if (value !== syncedValue) {
    setSyncedValue(value);
    setInputValue(value);
  }

  const handleChange = (nextValue: string) => {
    setInputValue(nextValue);
    onChange(nextValue);
  };

  return (
    <div className="character-search">
      <label htmlFor={inputId}>Search characters</label>
      <input
        id={inputId}
        type="search"
        value={inputValue}
        placeholder="e.g. Rick"
        onChange={(event) => handleChange(event.target.value)}
      />
    </div>
  );
}
