import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { parsePage, withPageParam, withSearchParam } from "./catalogParams";

const SEARCH_DEBOUNCE_MS = 300;

interface CatalogParams {
  page: number;
  search: string;
  setPage: (nextPage: number) => void;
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
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    },
    [],
  );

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

  const setSearch = useCallback(
    (nextSearch: string) => {
      // Debounce: typing fires one request per keystroke otherwise, and the
      // public API rate-limits (429) long before a search string is finished.
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
      searchTimerRef.current = setTimeout(() => {
        setSearchParams((previous) => withSearchParam(previous, nextSearch));
      }, SEARCH_DEBOUNCE_MS);
    },
    [setSearchParams],
  );

  return {
    page,
    search,
    setPage,
    setSearch,
    queryString: searchParams.toString(),
  };
}
