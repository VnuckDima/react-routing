import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../layout/AppLayout";
import { AboutPage } from "@/pages/about";
import { CatalogPage, CharacterDetailPage } from "@/pages/catalog";
import { NotFoundPage } from "@/pages/not-found";

/**
 * Declarative routing: the route tree is described with components.
 * The catalog is a layout route — the detail view is its child route
 * rendered into the Outlet beside the list (master-detail).
 */
export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/characters?page=1" replace />} />
        <Route path="characters" element={<CatalogPage />}>
          <Route path=":characterId" element={<CharacterDetailPage />} />
        </Route>
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
