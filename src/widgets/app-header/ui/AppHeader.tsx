import { Link, NavLink } from "react-router-dom";
import "./AppHeader.css";

function navigationClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? "app-header__link is-active" : "app-header__link";
}

export function AppHeader() {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <Link className="app-header__brand" to="/characters?page=1">
          Character Catalog
        </Link>
        <nav className="app-header__nav" aria-label="Main">
          <NavLink className={navigationClassName} to="/characters?page=1">
            Characters
          </NavLink>
          <NavLink className={navigationClassName} to="/about">
            About
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
