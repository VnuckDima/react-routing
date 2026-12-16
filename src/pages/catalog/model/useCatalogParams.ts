import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

const SEARCH_DEBOUNCE_MS = 300;

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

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
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set("page", String(page));
          return next;
        },
        { replace: true },
      );
    }
  }, [page, searchParams, setSearchParams]);

  // Stable setters keep memoised children (search, pagination) from
  // re-rendering on every catalog render.
  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set("page", String(nextPage));
        return next;
      });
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
        setSearchParams((previous) => {
          const next = new URLSearchParams(previous);
          // A new filter means a new result set — always start from page 1.
          next.set("page", "1");
          if (nextSearch) {
            next.set("search", nextSearch);
          } else {
            next.delete("search");
          }
          return next;
        });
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
