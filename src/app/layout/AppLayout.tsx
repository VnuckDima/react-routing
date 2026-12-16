import { Outlet } from "react-router-dom";
import { AppHeader } from "@/widgets/app-header";
import "./AppLayout.css";

export function AppLayout() {
  return (
    <div className="app-layout">
      <AppHeader />
      <main className="app-layout__main">
        <Outlet />
      </main>
      <footer className="app-layout__footer">
        <p>
          Data from the{" "}
          <a href="https://rickandmortyapi.com/" target="_blank" rel="noreferrer">
            Rick &amp; Morty API
          </a>
        </p>
      </footer>
    </div>
  );
}
