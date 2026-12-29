import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedCallback } from "./useDebouncedCallback";
import { useDebouncedValue } from "./useDebouncedValue";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useDebouncedValue", () => {
  it("returns the initial value immediately and updates after the delay", () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: "rick" },
    });
    expect(result.current).toBe("rick");

    rerender({ value: "morty" });
    expect(result.current).toBe("rick");

    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("rick");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("morty");
  });

  it("restarts the timer when the value changes again", () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: "a" },
    });

    rerender({ value: "ab" });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: "abc" });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("a");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("abc");
  });
});

describe("useDebouncedCallback", () => {
  it("collapses bursts into one call with the latest arguments", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => {
      result.current.debounced("r");
      result.current.debounced("ri");
      result.current.debounced("rick");
    });
    expect(callback).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(300));
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith("rick");
  });

  it("flush runs the pending call immediately and cancels the timer", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => result.current.debounced("morty"));
    act(() => result.current.flush());
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith("morty");

    act(() => vi.advanceTimersByTime(1000));
    expect(callback).toHaveBeenCalledTimes(1);

    act(() => result.current.flush());
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("cancel drops the pending call", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => result.current.debounced("summer"));
    act(() => result.current.cancel());
    act(() => vi.advanceTimersByTime(1000));

    expect(callback).not.toHaveBeenCalled();
  });

  it("drops the pending call on unmount", () => {
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => result.current.debounced("beth"));
    unmount();
    act(() => vi.advanceTimersByTime(1000));

    expect(callback).not.toHaveBeenCalled();
  });

  it("invokes the latest callback passed in", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(
      ({ callback }: { callback: (value: string) => void }) => useDebouncedCallback(callback, 300),
      { initialProps: { callback: first } },
    );

    act(() => result.current.debounced("jerry"));
    rerender({ callback: second });
    act(() => vi.advanceTimersByTime(300));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("jerry");
  });
});
