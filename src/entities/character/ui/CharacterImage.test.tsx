import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterImage } from "./CharacterImage";

afterEach(() => {
  vi.useRealTimers();
});

function renderImage(src: string) {
  const view = render(<CharacterImage src={src} alt="" width={72} height={72} />);
  const image = view.container.querySelector("img");
  if (!image) {
    throw new Error("image was not rendered");
  }
  return { ...view, image };
}

describe("CharacterImage", () => {
  it("retries a failed load twice with a retry marker, then gives up", () => {
    vi.useFakeTimers();
    const { image } = renderImage("https://example.test/avatar/1.jpeg");

    fireEvent.error(image);
    act(() => vi.advanceTimersByTime(600));
    expect(image.getAttribute("src")).toBe("https://example.test/avatar/1.jpeg?retry=1");

    fireEvent.error(image);
    act(() => vi.advanceTimersByTime(1200));
    expect(image.getAttribute("src")).toBe("https://example.test/avatar/1.jpeg?retry=2");

    fireEvent.error(image);
    act(() => vi.advanceTimersByTime(5000));
    expect(image.getAttribute("src")).toBe("https://example.test/avatar/1.jpeg?retry=2");
  });

  it("uses & when the URL already has a query string", () => {
    vi.useFakeTimers();
    const { image } = renderImage("https://example.test/avatar/1.jpeg?size=72");

    fireEvent.error(image);
    act(() => vi.advanceTimersByTime(600));

    expect(image.getAttribute("src")).toBe("https://example.test/avatar/1.jpeg?size=72&retry=1");
  });

  it("resets the retry counter when the src changes", () => {
    vi.useFakeTimers();
    const { image, rerender } = renderImage("https://example.test/avatar/1.jpeg");

    fireEvent.error(image);
    act(() => vi.advanceTimersByTime(600));
    expect(image.getAttribute("src")).toContain("retry=1");

    rerender(
      <CharacterImage src="https://example.test/avatar/2.jpeg" alt="" width={72} height={72} />,
    );
    expect(image.getAttribute("src")).toBe("https://example.test/avatar/2.jpeg");
  });
});
