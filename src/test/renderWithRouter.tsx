import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { AppRouter } from "@/app/router/AppRouter";

function LocationProbe() {
  const location = useLocation();
  return (
    <output data-testid="current-url">
      {location.pathname}
      {location.search}
    </output>
  );
}

export function renderWithRouter(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRouter />
      <LocationProbe />
    </MemoryRouter>,
  );
}

export function currentUrl(): string | null {
  return screen.getByTestId("current-url").textContent;
}
