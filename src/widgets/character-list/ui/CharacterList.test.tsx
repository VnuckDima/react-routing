import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CharacterList } from "./CharacterList";
import { makeCharacter } from "@/test/mockApi";

function makeCharacters(offset: number) {
  return Array.from({ length: 20 }, (_, index) => {
    const id = offset + index + 1;
    return makeCharacter(id, `Character ${id}`);
  });
}

function renderList(offset: number, page: number) {
  return (
    <MemoryRouter>
      <CharacterList
        characters={makeCharacters(offset)}
        getDetailPath={(characterId) => `/characters/${characterId}?page=${page}`}
        selectedCharacterId={null}
      />
    </MemoryRouter>
  );
}

describe("CharacterList", () => {
  it("mounts the first screen of cards, then reveals the rest in idle chunks", async () => {
    render(renderList(0, 1));

    // jsdom viewport 1024x768 fits 12 by the estimate cap, not all 20.
    expect(screen.getAllByRole("link")).toHaveLength(12);
    expect(screen.getByText("Character 1")).toBeInTheDocument();
    expect(screen.queryByText("Character 20")).toBeNull();

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(20);
    });
    expect(screen.getByText("Character 20")).toBeInTheDocument();
  });

  it("restarts the progressive reveal when the list changes", async () => {
    const { rerender } = render(renderList(0, 1));
    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(20);
    });

    rerender(renderList(100, 2));

    expect(screen.getAllByRole("link")).toHaveLength(12);
    expect(screen.getByText("Character 101")).toBeInTheDocument();
    expect(screen.queryByText("Character 1")).toBeNull();

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(20);
    });
    expect(screen.getByText("Character 120")).toBeInTheDocument();
  });
});
