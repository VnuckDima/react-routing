import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useCatalogParams } from "./useCatalogParams";

function wrapperWithEntry(entry: string) {
  return function Wrapper({ children }: PropsWithChildren) {
    return <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>;
  };
}

describe("useCatalogParams", () => {
  it("reads page and search from the URL", () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters?page=3&search=morty"),
    });

    expect(result.current.page).toBe(3);
    expect(result.current.search).toBe("morty");
    expect(result.current.queryString).toBe("page=3&search=morty");
  });

  it("adds ?page=1 when the param is missing", async () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters"),
    });

    await waitFor(() => expect(result.current.queryString).toBe("page=1"));
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("");
  });

  it("falls back to page 1 for an invalid param and fixes the URL", async () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters?page=oops&search=rick"),
    });

    await waitFor(() => expect(result.current.queryString).toBe("page=1&search=rick"));
    expect(result.current.page).toBe(1);
  });

  it("keeps the search when changing the page", async () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters?page=1&search=rick"),
    });

    act(() => result.current.setPage(4));

    await waitFor(() => expect(result.current.page).toBe(4));
    expect(result.current.search).toBe("rick");
  });

  it("resets the page to 1 when the search changes", async () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters?page=5&search=rick"),
    });

    act(() => result.current.setSearch("morty"));

    await waitFor(() => expect(result.current.search).toBe("morty"));
    expect(result.current.page).toBe(1);
  });

  it("removes the search param when the search is cleared", async () => {
    const { result } = renderHook(() => useCatalogParams(), {
      wrapper: wrapperWithEntry("/characters?page=2&search=rick"),
    });

    act(() => result.current.setSearch(""));

    await waitFor(() => expect(result.current.queryString).toBe("page=1"));
    expect(result.current.search).toBe("");
  });
});
