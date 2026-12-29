import type { Character } from "@/entities/character";

interface SearchSuggestionsProps {
  /** Base id for the listbox; option ids are `${id}-${characterId}`. */
  id: string;
  suggestions: Character[];
  /** Current (non-debounced) input text, highlighted inside names. */
  query: string;
  activeIndex: number;
  onSelect: (character: Character) => void;
  onHover: (index: number) => void;
}

/** Wraps the first case-insensitive match of `query` in a <mark>. */
function HighlightedName({ name, query }: { name: string; query: string }) {
  const matchIndex = name.toLowerCase().indexOf(query.toLowerCase());
  if (!query || matchIndex === -1) {
    return <>{name}</>;
  }
  return (
    <>
      {name.slice(0, matchIndex)}
      <mark className="character-search__match">
        {name.slice(matchIndex, matchIndex + query.length)}
      </mark>
      {name.slice(matchIndex + query.length)}
    </>
  );
}

/**
 * Dropdown under the search field: matching character names from the
 * API, or a "no matches" note when the settled query found nothing.
 */
export function SearchSuggestions({
  id,
  suggestions,
  query,
  activeIndex,
  onSelect,
  onHover,
}: SearchSuggestionsProps) {
  if (suggestions.length === 0) {
    return <div className="character-search__empty">No matches for “{query}”</div>;
  }

  return (
    <ul id={id} role="listbox" className="character-search__suggestions">
      {suggestions.map((character, index) => (
        <li
          key={character.id}
          id={`${id}-${character.id}`}
          role="option"
          aria-selected={index === activeIndex}
          className={
            index === activeIndex
              ? "character-search__option is-active"
              : "character-search__option"
          }
          onMouseEnter={() => onHover(index)}
          onMouseDown={(event) => {
            // Select before the input loses focus to the blur handler.
            event.preventDefault();
            onSelect(character);
          }}
        >
          <HighlightedName name={character.name} query={query} />
        </li>
      ))}
    </ul>
  );
}
