import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CharacterSearch } from "./CharacterSearch";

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
});
