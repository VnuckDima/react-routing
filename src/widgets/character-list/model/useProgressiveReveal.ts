import { useEffect, useState } from "react";

// Cards are ~98px tall with a 12px gap; the grid lays out in >=250px
// tracks. Used only to estimate how many cards fit the first screen.
const CARD_ROW_HEIGHT_PX = 110;
const CARD_TRACK_WIDTH_PX = 262;
const MAX_INITIAL_VISIBLE_COUNT = 12;
const CHUNK_SIZE = 6;

interface RevealState {
  items: unknown[];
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

/**
 * Progressive reveal for long lists: renders only an estimated first
 * screen, then yields to the browser (idle callback) to mount the
 * next chunk, until everything is shown. A new items array (new page,
 * new search) restarts the reveal from the first screen — so page
 * switches paint immediately and the rest, including image requests,
 * trickles in on idle frames instead of one synchronous burst.
 */
export function useProgressiveReveal<T>(items: T[]): T[] {
  const [revealState, setRevealState] = useState<RevealState>(() => ({
    items,
    visibleCount: estimateVisibleCount(items.length),
  }));

  // A new list restarts the progressive reveal.
  if (revealState.items !== items) {
    setRevealState({ items, visibleCount: estimateVisibleCount(items.length) });
  }

  useEffect(() => {
    if (revealState.visibleCount >= items.length) {
      return;
    }
    return scheduleIdleReveal(() => {
      setRevealState((previous) =>
        previous.items === items
          ? {
              ...previous,
              visibleCount: Math.min(previous.visibleCount + CHUNK_SIZE, items.length),
            }
          : previous,
      );
    });
  }, [items, revealState.visibleCount]);

  return items.slice(0, revealState.visibleCount);
}
