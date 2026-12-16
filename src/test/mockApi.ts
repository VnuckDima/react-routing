import type { Character } from "@/entities/character";

export const characterNames = [
  "Rick Sanchez",
  "Morty Smith",
  "Summer Smith",
  "Beth Smith",
  "Jerry Smith",
  "Birdperson",
  "Mr. Meeseeks",
  "Squanchy",
  "Unity",
];

const PAGE_SIZE = 3;

export function makeCharacter(
  id: number,
  name = characterNames[id - 1] ?? `Character ${id}`,
): Character {
  return {
    id,
    name,
    status: "Alive",
    species: "Human",
    type: "",
    gender: id % 2 === 0 ? "Female" : "Male",
    origin: { name: "Earth (C-137)", url: "" },
    location: { name: "Citadel of Ricks", url: "" },
    image: `https://example.test/character-${id}.jpg`,
    episode: ["https://example.test/episode/1", "https://example.test/episode/2"],
    url: `https://example.test/character/${id}`,
    created: "2017-11-04T00:00:00.000Z",
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export interface FetchMockState {
  failNextListRequest: boolean;
  detailGate: Promise<Response> | null;
}

export function createFetchMock() {
  const state: FetchMockState = {
    failNextListRequest: false,
    detailGate: null,
  };

  const fetchMock = async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(String(input));
    const segments = url.pathname.split("/").filter(Boolean);
    // .../api/character  or  .../api/character/2
    const characterIndex = segments.indexOf("character");
    const detailId = segments[characterIndex + 1];

    if (detailId) {
      if (state.detailGate) {
        return state.detailGate;
      }
      const id = Number(detailId);
      if (!Number.isInteger(id) || id < 1 || id > characterNames.length) {
        return jsonResponse(404, { error: "Character not found" });
      }
      return jsonResponse(200, makeCharacter(id));
    }

    if (state.failNextListRequest) {
      state.failNextListRequest = false;
      return jsonResponse(500, { error: "Internal server error" });
    }

    const page = Number(url.searchParams.get("page") ?? "1");
    const search = (url.searchParams.get("name") ?? "").toLowerCase();
    const filtered = characterNames
      .map((name, index) => makeCharacter(index + 1, name))
      .filter((character) => character.name.toLowerCase().includes(search));
    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const results = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    if (results.length === 0) {
      return jsonResponse(404, { error: "There is nothing here" });
    }

    return jsonResponse(200, {
      info: { count: filtered.length, pages: totalPages, next: null, prev: null },
      results,
    });
  };

  return { fetchMock, state };
}
