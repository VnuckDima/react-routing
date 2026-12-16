import { memo, useEffect, useState } from "react";
import { CharacterCard, type Character } from "@/entities/character";
import "./CharacterList.css";

interface CharacterListProps {
  characters: Character[];
  getDetailPath: (characterId: number) => string;
  selectedCharacterId: string | null;
}

// Cards are ~98px tall with a 12px gap; the grid lays out in >=250px
// tracks. Used only to estimate how many cards fit the first screen.
const CARD_ROW_HEIGHT_PX = 110;
const CARD_TRACK_WIDTH_PX = 262;
const MAX_INITIAL_VISIBLE_COUNT = 12;
const CHUNK_SIZE = 6;

interface ListRenderState {
  characters: Character[];
  visibleCount: number;
}

function estimateVisibleCount(totalCount: number): number {
  const rows = Math.max(1, Math.ceil(window.innerHeight / CARD_ROW_HEIGHT_PX));
  const columns = Math.max(1, Math.floor(window.innerWidth / CARD_TRACK_WIDTH_PX));
  return Math.min(rows * columns, MAX_INITIAL_VISIBLE_COUNT, totalCount);
}

/** Yield to the browser until it is idle (setTimeout where unsupported). */
function scheduleIdleReveal(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(callback, { timeout: 50 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(callback, 0);
  return () => clearTimeout(id);
}

export const CharacterList = memo(function CharacterList({
  characters,
  getDetailPath,
  selectedCharacterId,
}: CharacterListProps) {
  const [listState, setListState] = useState<ListRenderState>(() => ({
    characters,
    visibleCount: estimateVisibleCount(characters.length),
  }));

  // A new page/search result restarts the progressive reveal.
  if (listState.characters !== characters) {
    setListState({ characters, visibleCount: estimateVisibleCount(characters.length) });
  }

  // Yield between chunks: mount a few more cards only once the browser
  // is idle, so switching pages paints the first screen immediately
  // and the rest (including their image requests) trickles in after.
  useEffect(() => {
    if (listState.visibleCount >= characters.length) {
      return;
    }
    return scheduleIdleReveal(() => {
      setListState((previous) =>
        previous.characters === characters
          ? {
              ...previous,
              visibleCount: Math.min(previous.visibleCount + CHUNK_SIZE, characters.length),
            }
          : previous,
      );
    });
  }, [characters, listState.visibleCount]);

  const visibleCharacters = characters.slice(0, listState.visibleCount);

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
