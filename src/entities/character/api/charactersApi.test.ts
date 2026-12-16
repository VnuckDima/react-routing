import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCharacterById, fetchCharacters } from "./charactersApi";
import { makeCharacter } from "@/test/mockApi";

function stubFetch(response: Response) {
  const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
    async () => response,
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchCharacters", () => {
  it("requests the given page and search and returns the parsed body", async () => {
    const body = {
      info: { count: 1, pages: 1, next: null, prev: null },
      results: [makeCharacter(1, "Rick Sanchez")],
    };
    const fetchMock = stubFetch(new Response(JSON.stringify(body), { status: 200 }));

    const result = await fetchCharacters({ page: 2, search: "rick" });

    expect(result).toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://rickandmortyapi.com/api/character/?page=2&name=rick",
      { signal: undefined },
    );
  });

  it("omits the name param for a blank search", async () => {
    const fetchMock = stubFetch(
      new Response(JSON.stringify({ info: {}, results: [] }), { status: 200 }),
    );

    await fetchCharacters({ page: 1, search: "   " });

    expect(fetchMock.mock.calls[0][0]).toBe("https://rickandmortyapi.com/api/character/?page=1");
  });

  it("treats a 404 (no matches) as an empty list", async () => {
    stubFetch(new Response(JSON.stringify({ error: "There is nothing here" }), { status: 404 }));

    const result = await fetchCharacters({ page: 1, search: "zzzz" });

    expect(result.results).toEqual([]);
    expect(result.info.pages).toBe(0);
  });

  it("throws for other error statuses", async () => {
    stubFetch(new Response("boom", { status: 500 }));

    await expect(fetchCharacters({ page: 1, search: "" })).rejects.toThrow(
      "Request failed with status 500",
    );
  });

  it("calls out rate limiting explicitly when the API answers 429", async () => {
    stubFetch(new Response("slow down", { status: 429 }));

    await expect(fetchCharacters({ page: 1, search: "" })).rejects.toThrow("rate-limiting");
    await expect(fetchCharacterById("1")).rejects.toThrow("rate-limiting");
  }, 10000);

  it("retries a 429 response and succeeds when the limit clears", async () => {
    const body = {
      info: { count: 1, pages: 1, next: null, prev: null },
      results: [makeCharacter(1, "Rick Sanchez")],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("slow down", { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchCharacters({ page: 1, search: "" })).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries a rejected fetch and succeeds when the network error clears", async () => {
    const body = {
      info: { count: 1, pages: 1, next: null, prev: null },
      results: [makeCharacter(1, "Rick Sanchez")],
    };
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchCharacters({ page: 1, search: "" })).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("gives up after the retries when fetch keeps rejecting", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchCharacters({ page: 1, search: "" })).rejects.toThrow("Failed to fetch");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry an aborted request", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new DOMException("Aborted", "AbortError"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchCharacters({ page: 1, search: "" })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("fetchCharacterById", () => {
  it("returns the character for a valid id", async () => {
    const character = makeCharacter(2, "Morty Smith");
    stubFetch(new Response(JSON.stringify(character), { status: 200 }));

    await expect(fetchCharacterById("2")).resolves.toEqual(character);
  });

  it("throws for an unknown id", async () => {
    stubFetch(new Response(JSON.stringify({ error: "Character not found" }), { status: 404 }));

    await expect(fetchCharacterById("9999")).rejects.toThrow("Request failed with status 404");
  });

  it("rewrites avatar URLs through the configured API base", async () => {
    vi.stubEnv("VITE_API_URL", "/api");
    vi.resetModules();
    const api = await import("./charactersApi");

    const character = {
      ...makeCharacter(818),
      image: "https://rickandmortyapi.com/api/character/avatar/818.jpeg",
    };
    stubFetch(new Response(JSON.stringify(character), { status: 200 }));

    await expect(api.fetchCharacterById("818")).resolves.toMatchObject({
      image: "/api/character/avatar/818.jpeg",
    });

    vi.unstubAllEnvs();
  });
});
