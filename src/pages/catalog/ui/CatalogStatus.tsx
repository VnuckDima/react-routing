import { Spinner } from "@/shared/ui";

interface CatalogStatusProps {
  showSpinner: boolean;
  hasError: boolean;
  showEmpty: boolean;
  onRetry: () => void;
}

/** Loading / error / empty placeholders above the character list. */
export function CatalogStatus({ showSpinner, hasError, showEmpty, onRetry }: CatalogStatusProps) {
  return (
    <>
      {showSpinner && <Spinner label="Loading characters…" />}

      {hasError && (
        <div className="catalog-status" role="alert">
          <p>Couldn&apos;t load characters. Please try again.</p>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {showEmpty && <p className="catalog-status">No characters found for this search.</p>}
    </>
  );
}
