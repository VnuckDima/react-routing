import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { fetchCharacters, type CharactersResponse } from "@/entities/character";
import { CharacterSearch } from "@/features/search-characters";
import { Spinner } from "@/shared/ui";
import { CharacterList } from "@/widgets/character-list";
import { Pagination } from "@/widgets/pagination";
import { useCatalogParams } from "../model/useCatalogParams";
import "./CatalogPage.css";

interface ListState {
  /** Key of the request this state belongs to: `page|search|reload`. */
  requestKey: string;
  data: CharactersResponse | null;
  hasError: boolean;
}

export function CatalogPage() {
  const { page, search, setPage, setSearch, queryString } = useCatalogParams();
  const location = useLocation();
  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = `${page}|${search}|${reloadCount}`;
  const [state, setState] = useState<ListState>({
    requestKey: "",
    data: null,
    hasError: false,
  });

  // While the state belongs to an older request, the new one is loading —
  // no synchronous setState in the effect is needed to tell the difference.
  const isLoading = state.requestKey !== requestKey;
  const hasError = !isLoading && state.hasError;

  useEffect(() => {
    // No AbortController here on purpose: aborting the in-flight fetch
    // on cleanup only surfaced AbortError noise in the console (worst on
    // Fast Refresh remounts). Late responses are ignored instead, and
    // the API layer stays AbortSignal-aware for direct callers.
    let cancelled = false;

    fetchCharacters({ page, search })
      .then((data) => {
        if (!cancelled) {
          setState({ requestKey, data, hasError: false });
        }
      })
      .catch((error: unknown) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setState((previous) => ({ ...previous, requestKey, hasError: true }));
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, requestKey]);

  // /characters/:characterId — the id of the character open in the Outlet.
  const selectedCharacterId = location.pathname.split("/")[2] ?? null;
  const getDetailPath = useCallback(
    (characterId: number) =>
      queryString
        ? `/characters/${characterId}?${queryString}`
        : `/characters/${characterId}?page=${page}`,
    [page, queryString],
  );

  const characters = state.data?.results ?? [];
  const totalPages = state.data?.info.pages ?? 0;

  return (
    <section>
      <h1 className="page-title">Character catalog</h1>
      <p className="page-subtitle">Browse characters from the Rick &amp; Morty universe.</p>

      <CharacterSearch value={search} onChange={setSearch} />

      <div className="catalog-layout">
        <div>
          {isLoading && characters.length === 0 && <Spinner label="Loading characters…" />}

          {hasError && (
            <div className="catalog-status" role="alert">
              <p>Couldn&apos;t load characters. Please try again.</p>
              <button type="button" onClick={() => setReloadCount((count) => count + 1)}>
                Retry
              </button>
            </div>
          )}

          {!isLoading && !hasError && characters.length === 0 && state.data && (
            <p className="catalog-status">No characters found for this search.</p>
          )}

          {characters.length > 0 && (
            <CharacterList
              characters={characters}
              getDetailPath={getDetailPath}
              selectedCharacterId={selectedCharacterId}
            />
          )}

          {state.data && totalPages > 0 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>

        <aside className="catalog-detail-pane" aria-label="Character details">
          <Outlet />
          {!selectedCharacterId && (
            <p className="catalog-detail-hint">Select a character to see the details here.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
