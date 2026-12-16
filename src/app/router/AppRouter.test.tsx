import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { currentUrl, renderWithRouter } from "@/test/renderWithRouter";
import { createFetchMock, type FetchMockState } from "@/test/mockApi";

let mockState: FetchMockState;

beforeEach(() => {
  const { fetchMock, state } = createFetchMock();
  mockState = state;
  vi.stubGlobal("fetch", vi.fn(fetchMock));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function searchInput(): HTMLInputElement {
  return screen.getByRole("searchbox", { name: "Search characters" });
}

describe("routing", () => {
  it("redirects the root route to the catalog with ?page=1", async () => {
    renderWithRouter("/");

    expect(await screen.findByRole("link", { name: /Rick Sanchez/ })).toBeInTheDocument();
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });

  it("normalises a bare /characters URL to ?page=1", async () => {
    renderWithRouter("/characters");

    await screen.findByRole("link", { name: /Rick Sanchez/ });
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });

  it("opens the About page from the nav and back via the brand link", async () => {
    const user = userEvent.setup();
    renderWithRouter("/characters?page=1");

    await screen.findByRole("link", { name: /Rick Sanchez/ });
    await user.click(screen.getByRole("link", { name: "About" }));

    expect(await screen.findByRole("heading", { name: "Author" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /RS School React course/ })).toHaveAttribute(
      "href",
      "https://rs.school/courses/reactjs",
    );
    expect(currentUrl()).toBe("/about");

    await user.click(screen.getByRole("link", { name: "Character Catalog" }));
    await screen.findByRole("link", { name: /Rick Sanchez/ });
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });

  it("shows a 404 page with a way back for unknown routes", async () => {
    const user = userEvent.setup();
    renderWithRouter("/totally-unknown-path");

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByText("404")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "back to the character catalog" }));
    await screen.findByRole("link", { name: /Rick Sanchez/ });
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });
});

describe("list, pagination and search synced with the URL", () => {
  it("loads the first page and paginates through the URL", async () => {
    const user = userEvent.setup();
    renderWithRouter("/characters?page=1");

    expect(await screen.findByRole("link", { name: /Rick Sanchez/ })).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Beth Smith/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next page" }));

    expect(await screen.findByRole("link", { name: /Beth Smith/ })).toBeInTheDocument();
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=2"));
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous page" }));
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });

  it("links straight to a page when opened with ?page=3", async () => {
    renderWithRouter("/characters?page=3");

    expect(await screen.findByRole("link", { name: /Unity/ })).toBeInTheDocument();
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(currentUrl()).toBe("/characters?page=3");
  });

  it("reflects the search in the URL and resets the page to 1", async () => {
    renderWithRouter("/characters?page=2");

    await screen.findByRole("link", { name: /Beth Smith/ });
    fireEvent.change(searchInput(), { target: { value: "rick" } });

    expect(await screen.findByRole("link", { name: /Rick Sanchez/ })).toBeInTheDocument();
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1&search=rick"));
    expect(screen.queryByRole("link", { name: /Morty Smith/ })).not.toBeInTheDocument();
  });

  it("clears the search param when the input is emptied", async () => {
    renderWithRouter("/characters?page=1&search=rick");

    await screen.findByRole("link", { name: /Rick Sanchez/ });
    fireEvent.change(searchInput(), { target: { value: "" } });

    await screen.findByRole("link", { name: /Morty Smith/ });
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });

  it("shows an empty state when nothing matches the search", async () => {
    renderWithRouter("/characters?page=1");

    await screen.findByRole("link", { name: /Rick Sanchez/ });
    fireEvent.change(searchInput(), { target: { value: "zzzzzz" } });

    expect(await screen.findByText("No characters found for this search.")).toBeInTheDocument();
    expect(screen.queryByText(/Page \d+ of/)).not.toBeInTheDocument();
  });

  it("shows an error and recovers on retry", async () => {
    const user = userEvent.setup();
    mockState.failNextListRequest = true;
    renderWithRouter("/characters?page=1");

    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't load characters/);

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("link", { name: /Rick Sanchez/ })).toBeInTheDocument();
  });

  it("keeps the search value from the URL in the input", async () => {
    renderWithRouter("/characters?page=1&search=morty");

    await screen.findByRole("link", { name: /Morty Smith/ });
    expect(searchInput()).toHaveValue("morty");
  });
});

describe("master-detail view", () => {
  it("selects nothing on first load", async () => {
    renderWithRouter("/characters?page=1");

    await screen.findByRole("link", { name: /Rick Sanchez/ });
    expect(screen.getByText("Select a character to see the details here.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("opens details beside the list, keeps page in the URL, and closes back", async () => {
    const user = userEvent.setup();
    renderWithRouter("/characters?page=2");

    await user.click(await screen.findByRole("link", { name: /Beth Smith/ }));

    expect(await screen.findByRole("heading", { name: "Beth Smith" })).toBeInTheDocument();
    await waitFor(() => expect(currentUrl()).toBe("/characters/4?page=2"));
    // The list stays visible next to the details.
    expect(screen.getByRole("link", { name: /Jerry Smith/ })).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(currentUrl()).toBe("/characters?page=2"));
    expect(screen.queryByRole("heading", { name: "Beth Smith" })).not.toBeInTheDocument();
  });

  it("opens the right character when a detail URL is loaded directly", async () => {
    renderWithRouter("/characters/2?page=1");

    expect(await screen.findByRole("heading", { name: "Morty Smith" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rick Sanchez/ })).toBeInTheDocument();
    expect(currentUrl()).toBe("/characters/2?page=1");
  });

  it("shows an error inside the detail pane for an unknown character", async () => {
    const user = userEvent.setup();
    renderWithRouter("/characters/9999?page=1");

    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't load this character/);

    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(currentUrl()).toBe("/characters?page=1"));
  });
});
