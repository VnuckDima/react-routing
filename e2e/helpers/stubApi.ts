import type { Page } from "@playwright/test";

const characterNames = [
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

function makeCharacter(id: number) {
  const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="#d9cfae"/><text x="160" y="168" font-family="sans-serif" font-size="28" fill="#5b5340" text-anchor="middle">${id}</text></svg>`;
  return {
    id,
    name: characterNames[id - 1] ?? `Character ${id}`,
    status: "Alive",
    species: "Human",
    type: "",
    gender: id % 2 === 0 ? "Female" : "Male",
    origin: { name: "Earth (C-137)", url: "" },
    location: { name: "Citadel of Ricks", url: "" },
    image: `data:image/svg+xml,${encodeURIComponent(placeholder)}`,
    episode: ["episode-1", "episode-2"],
    url: "",
    created: "2017-11-04T00:00:00.000Z",
  };
}

interface StubOptions {
  detailDelayMs?: number;
}

/**
 * Stubs the Rick & Morty API so E2E runs are deterministic and offline:
 * 9 characters, 3 per page, filtered by the `name` query param the app sends.
 */
export async function stubCharactersApi(page: Page, options: StubOptions = {}): Promise<void> {
  await page.route("https://rickandmortyapi.com/api/character/**", async (route) => {
    const url = new URL(route.request().url());
    const detailId = url.pathname.match(/\/character\/([^/]+)\/?$/)?.[1];

    if (detailId) {
      if (options.detailDelayMs) {
        await new Promise((resolve) => setTimeout(resolve, options.detailDelayMs));
      }
      const id = Number(detailId);
      const found = Number.isInteger(id) && id >= 1 && id <= characterNames.length;
      await route.fulfill({
        status: found ? 200 : 404,
        contentType: "application/json",
        body: JSON.stringify(found ? makeCharacter(id) : { error: "Character not found" }),
      });
      return;
    }

    const pageNumber = Number(url.searchParams.get("page") ?? "1");
    const search = (url.searchParams.get("name") ?? "").toLowerCase();
    const filtered = characterNames
      .map((_, index) => makeCharacter(index + 1))
      .filter((character) => character.name.toLowerCase().includes(search));
    const results = filtered.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE);

    if (results.length === 0) {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: "There is nothing here" }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        info: {
          count: filtered.length,
          pages: Math.ceil(filtered.length / PAGE_SIZE),
          next: null,
          prev: null,
        },
        results,
      }),
    });
  });
}
