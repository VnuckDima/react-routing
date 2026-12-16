import { useCallback, useDeferredValue, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebouncedCallback } from "@/shared/model";
import { parsePage, withPageParam, withSearchParam } from "./catalogParams";

const SEARCH_DEBOUNCE_MS = 300;

interface CatalogParams {
  page: number;
  /** Search straight from the URL (what the input shows). */
  search: string;
  /**
   * `search` lagged behind by React (`useDeferredValue`): the value
   * data fetching should use, so typing stays responsive while the
   * previous result set remains on screen.
   */
  deferredSearch: string;
  setPage: (nextPage: number) => void;
  /** Debounced by 300 ms — one request per finished search string. */
  setSearch: (nextSearch: string) => void;
  /** Current query string, page param included, kept for detail links. */
  queryString: string;
}

/**
 * The URL is the source of truth for the catalog: `?page=` is always
 * present (even page 1) and `?search=` is set while filtering.
 */
export function useCatalogParams(): CatalogParams {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));
  const search = searchParams.get("search") ?? "";
  const deferredSearch = useDeferredValue(search);

  // Normalise the URL so it always reflects the page being shown:
  // a missing or invalid `page` param is replaced with the parsed one.
  useEffect(() => {
    if (searchParams.get("page") !== String(page)) {
      setSearchParams((previous) => withPageParam(previous, page), { replace: true });
    }
  }, [page, searchParams, setSearchParams]);

  // Stable setters keep memoised children (search, pagination) from
  // re-rendering on every catalog render.
  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((previous) => withPageParam(previous, nextPage));
    },
    [setSearchParams],
  );

  // Debounce at the URL level: typing fires one request per keystroke
  // otherwise, and the public API rate-limits (429) long before a
  // search string is finished.
  const { debounced: debouncedSetSearch } = useDebouncedCallback((nextSearch: string) => {
    setSearchParams((previous) => withSearchParam(previous, nextSearch));
  }, SEARCH_DEBOUNCE_MS);

  return {
    page,
    search,
    deferredSearch,
    setPage,
    setSearch: debouncedSetSearch,
    queryString: searchParams.toString(),
  };
}
