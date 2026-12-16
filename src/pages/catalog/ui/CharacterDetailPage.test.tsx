import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route, MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterDetailPage } from "./CharacterDetailPage";
import { createFetchMock } from "@/test/mockApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

function installFetchMock() {
  const { fetchMock } = createFetchMock();
  vi.stubGlobal("fetch", vi.fn(fetchMock));
}

describe("CharacterDetailPage", () => {
  it("renders nothing without a characterId param", () => {
    installFetchMock();
    const { container } = render(
      <MemoryRouter>
        <CharacterDetailPage />
      </MemoryRouter>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("closes back to page 1 of the list when the URL has no query", async () => {
    installFetchMock();
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/characters/1"]}>
        <Routes>
          <Route path="characters/:characterId" element={<CharacterDetailPage />} />
          <Route path="characters" element={<p>Plain list</p>} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", { name: "Rick Sanchez" });
    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.getByText("Plain list")).toBeInTheDocument());
  });
});
