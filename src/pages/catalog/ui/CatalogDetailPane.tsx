import { Outlet } from "react-router-dom";

interface CatalogDetailPaneProps {
  /** Id of the character open in the Outlet, or null when none is. */
  selectedCharacterId: string | null;
}

/** Right-hand pane of the catalog layout: the detail Outlet plus its hint. */
export function CatalogDetailPane({ selectedCharacterId }: CatalogDetailPaneProps) {
  return (
    <aside className="catalog-detail-pane" aria-label="Character details">
      <Outlet />
      {!selectedCharacterId && (
        <p className="catalog-detail-hint">Select a character to see the details here.</p>
      )}
    </aside>
  );
}
