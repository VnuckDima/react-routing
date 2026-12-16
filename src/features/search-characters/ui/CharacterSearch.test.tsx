import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CharacterSearch } from "./CharacterSearch";
import { createFetchMock } from "@/test/mockApi";

beforeEach(() => {
  const { fetchMock } = createFetchMock();
  vi.stubGlobal("fetch", vi.fn(fetchMock));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CharacterSearch", () => {
  it("shows the URL value and reports every keystroke immediately", () => {
    const onChange = vi.fn();
    render(<CharacterSearch value="rick" onChange={onChange} />);

    const input = screen.getByLabelText("Search characters");
    expect(input).toHaveValue("rick");

    fireEvent.change(input, { target: { value: "morty" } });
    expect(onChange).toHaveBeenCalledWith("morty");
    expect(input).toHaveValue("morty");
  });

  it("re-syncs when the URL value changes from outside", () => {
    const onChange = vi.fn();
    const { rerender } = render(<CharacterSearch value="rick" onChange={onChange} />);

    rerender(<CharacterSearch value="" onChange={onChange} />);

    expect(screen.getByLabelText("Search characters")).toHaveValue("");
  });

  it("reports clearing the field (native × in type=search)", () => {
    const onChange = vi.fn();
    render(<CharacterSearch value="rick" onChange={onChange} />);

    const input = screen.getByLabelText("Search characters");
    fireEvent.change(input, { target: { value: "" } });

    expect(onChange).toHaveBeenCalledWith("");
    expect(input).toHaveValue("");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers matching character names from the API under the input", async () => {
    render(<CharacterSearch value="" onChange={vi.fn()} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "ric" } });

    expect(await screen.findByRole("option", { name: "Rick Sanchez" })).toBeInTheDocument();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("applies a clicked suggestion as the search and closes the dropdown", async () => {
    const onChange = vi.fn();
    render(<CharacterSearch value="" onChange={onChange} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "ric" } });
    const option = await screen.findByRole("option", { name: "Rick Sanchez" });

    fireEvent.mouseDown(option);

    expect(onChange).toHaveBeenCalledWith("Rick Sanchez");
    expect(input).toHaveValue("Rick Sanchez");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("navigates suggestions with the keyboard and applies with Enter", async () => {
    const onChange = vi.fn();
    render(<CharacterSearch value="" onChange={onChange} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "smi" } });
    expect(await screen.findByRole("option", { name: "Morty Smith" })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onChange).toHaveBeenCalledWith("Summer Smith");
    expect(input).toHaveValue("Summer Smith");
  });

  it("closes the dropdown on Escape", async () => {
    render(<CharacterSearch value="" onChange={vi.fn()} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "ric" } });
    expect(await screen.findByRole("option", { name: "Rick Sanchez" })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("shows a no-matches note when the API has nothing for the name", async () => {
    render(<CharacterSearch value="" onChange={vi.fn()} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "zzzz" } });

    expect(await screen.findByText(/No matches for/)).toBeInTheDocument();
  });

  it("does not fetch or open the dropdown for a one-letter query", () => {
    render(<CharacterSearch value="" onChange={vi.fn()} />);
    const input = screen.getByLabelText("Search characters");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "r" } });

    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
