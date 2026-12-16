import { expect, test } from "@playwright/test";
import { stubCharactersApi } from "./helpers/stubApi";

test.beforeEach(async ({ page }) => {
  // A short delay on the detail endpoint so the loading state is observable.
  await stubCharactersApi(page, { detailDelayMs: 400 });
});

test("clicking a character opens its details beside the list and back on close", async ({
  page,
}) => {
  await page.goto("/characters?page=2");
  await expect(page.getByRole("link", { name: /Beth Smith/ })).toBeVisible();
  await expect(page.getByText("Select a character to see the details here.")).toBeVisible();

  await page.getByRole("link", { name: /Beth Smith/ }).click();

  await expect(page).toHaveURL(/\/characters\/4\?page=2$/);
  await expect(page.getByRole("status")).toContainText("Loading character details");
  await expect(page.getByRole("heading", { name: "Beth Smith" })).toBeVisible();
  await expect(page.getByText("Citadel of Ricks")).toBeVisible();
  // The list stays where it was, on the same page.
  await expect(page.getByRole("link", { name: /Jerry Smith/ })).toBeVisible();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  await page.getByRole("button", { name: "Close" }).click();

  await expect(page).toHaveURL(/\/characters\?page=2$/);
  await expect(page.getByRole("heading", { name: "Beth Smith" })).toBeHidden();
  await expect(page.getByRole("link", { name: /Beth Smith/ })).toBeVisible();
});

test("a detail URL opened directly — and reloaded — shows the same character", async ({ page }) => {
  await page.goto("/characters/2?page=1");

  await expect(page.getByRole("heading", { name: "Morty Smith" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();

  await page.reload();

  await expect(page.getByRole("heading", { name: "Morty Smith" })).toBeVisible();
  await expect(page).toHaveURL(/\/characters\/2\?page=1$/);
});
