import { useCallback, useState } from "react";
import { useLocation } from "react-router-dom";
import { CharacterSearch } from "@/features/search-characters";
import { CharacterList } from "@/widgets/character-list";
import { Pagination } from "@/widgets/pagination";
import { useCatalogParams } from "../model/useCatalogParams";
import { useCharactersList } from "../model/useCharactersList";
import { CatalogDetailPane } from "./CatalogDetailPane";
import { CatalogStatus } from "./CatalogStatus";
import "./CatalogPage.css";

export function CatalogPage() {
  const { page, search, deferredSearch, setPage, setSearch, queryString } = useCatalogParams();
  const location = useLocation();
  const [reloadCount, setReloadCount] = useState(0);
  // Fetching follows the deferred search: the input and URL update
  // right away, the result set catches up without blocking typing.
  const { characters, totalPages, hasData, isLoading, hasError } = useCharactersList(
    page,
    deferredSearch,
    reloadCount,
  );

  // /characters/:characterId — the id of the character open in the Outlet.
  const selectedCharacterId = location.pathname.split("/")[2] ?? null;
  const getDetailPath = useCallback(
    (characterId: number) =>
      queryString
        ? `/characters/${characterId}?${queryString}`
        : `/characters/${characterId}?page=${page}`,
    [page, queryString],
  );

  return (
    <section>
      <h1 className="page-title">Character catalog</h1>
      <p className="page-subtitle">Browse characters from the Rick &amp; Morty universe.</p>

      <CharacterSearch value={search} onChange={setSearch} />

      <div className="catalog-layout">
        <div>
          <CatalogStatus
            showSpinner={isLoading && characters.length === 0}
            hasError={hasError}
            showEmpty={!isLoading && !hasError && characters.length === 0 && hasData}
            onRetry={() => setReloadCount((count) => count + 1)}
          />

          {characters.length > 0 && (
            <CharacterList
              characters={characters}
              getDetailPath={getDetailPath}
              selectedCharacterId={selectedCharacterId}
            />
          )}

          {hasData && totalPages > 0 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>

        <CatalogDetailPane selectedCharacterId={selectedCharacterId} />
      </div>
    </section>
  );
}
