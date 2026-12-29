import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterDetail } from "./CharacterDetail";
import { createFetchMock, makeCharacter } from "@/test/mockApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

function installFetchMock() {
  const { fetchMock, state } = createFetchMock();
  vi.stubGlobal("fetch", vi.fn(fetchMock));
  return state;
}

describe("CharacterDetail", () => {
  it("shows a loading indicator while details load", async () => {
    const state = installFetchMock();
    let resolveGate: (response: Response) => void = () => undefined;
    state.detailGate = new Promise<Response>((resolve) => {
      resolveGate = resolve;
    });

    render(<CharacterDetail characterId="1" onClose={() => undefined} />);

    expect(screen.getByText("Loading character details…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();

    resolveGate(new Response(JSON.stringify(makeCharacter(1, "Rick Sanchez")), { status: 200 }));
    expect(await screen.findByRole("heading", { name: "Rick Sanchez" })).toBeInTheDocument();
  });

  it("renders the character facts once loaded", async () => {
    installFetchMock();

    render(<CharacterDetail characterId="2" onClose={() => undefined} />);

    expect(await screen.findByRole("heading", { name: "Morty Smith" })).toBeInTheDocument();
    expect(screen.getByText("Earth (C-137)")).toBeInTheDocument();
    expect(screen.getByText("Citadel of Ricks")).toBeInTheDocument();
    expect(screen.getByAltText("Morty Smith")).toBeInTheDocument();
  });

  it("shows an error and still offers a close button for an unknown id", async () => {
    installFetchMock();
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<CharacterDetail characterId="9999" onClose={onClose} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't load this character/);

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("swallows an AbortError instead of showing an error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Aborted", "AbortError")));

    render(<CharacterDetail characterId="1" onClose={() => undefined} />);

    expect(await screen.findByText("Loading character details…")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});
