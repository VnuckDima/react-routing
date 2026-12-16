import { useId, useState } from "react";
import type { Character } from "@/entities/character";
import { useCharacterSuggestions } from "../model/useCharacterSuggestions";
import { SearchSuggestions } from "./SearchSuggestions";
import "./CharacterSearch.css";

interface CharacterSearchProps {
  /** Search currently reflected in the URL. */
  value: string;
  onChange: (value: string) => void;
}

export function CharacterSearch({ value, onChange }: CharacterSearchProps) {
  const inputId = useId();
  const suggestionsId = useId();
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

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { suggestions, isSettled } = useCharacterSuggestions(inputValue);

  const showDropdown = isOpen && (suggestions.length > 0 || isSettled);
  const safeActiveIndex =
    suggestions.length > 0 ? Math.min(activeIndex, suggestions.length - 1) : -1;
  const activeSuggestion = safeActiveIndex >= 0 ? suggestions[safeActiveIndex] : undefined;

  const handleChange = (nextValue: string) => {
    setInputValue(nextValue);
    setActiveIndex(0);
    setIsOpen(true);
    onChange(nextValue);
  };

  const handleSelect = (character: Character) => {
    handleChange(character.name);
    setIsOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((previous) => Math.min(previous + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setActiveIndex((previous) => Math.max(previous - 1, 0));
    } else if (event.key === "Enter" && showDropdown && activeSuggestion) {
      event.preventDefault();
      handleSelect(activeSuggestion);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="character-search">
      <label htmlFor={inputId}>Search characters</label>
      <span className="character-search__field">
        <input
          id={inputId}
          type="search"
          value={inputValue}
          placeholder="e.g. Rick"
          autoComplete="off"
          aria-expanded={showDropdown}
          aria-controls={suggestionsId}
          aria-activedescendant={
            showDropdown && activeSuggestion ? `${suggestionsId}-${activeSuggestion.id}` : undefined
          }
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
        />
        {showDropdown && (
          <SearchSuggestions
            id={suggestionsId}
            suggestions={suggestions}
            query={inputValue.trim()}
            activeIndex={safeActiveIndex}
            onSelect={handleSelect}
            onHover={setActiveIndex}
          />
        )}
      </span>
    </div>
  );
}
