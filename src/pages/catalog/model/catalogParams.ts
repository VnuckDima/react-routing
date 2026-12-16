/** Parses the `page` param; missing or invalid values fall back to 1. */
export function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Returns a copy of the params with `page` set to the given value. */
export function withPageParam(previous: URLSearchParams, page: number): URLSearchParams {
  const next = new URLSearchParams(previous);
  next.set("page", String(page));
  return next;
}

/**
 * Returns a copy of the params for a new search: `search` set (or
 * removed when empty) and `page` reset to 1 — a new filter means a
 * new result set, so pagination always starts over.
 */
export function withSearchParam(previous: URLSearchParams, nextSearch: string): URLSearchParams {
  const next = new URLSearchParams(previous);
  next.set("page", "1");
  if (nextSearch) {
    next.set("search", nextSearch);
  } else {
    next.delete("search");
  }
  return next;
}
