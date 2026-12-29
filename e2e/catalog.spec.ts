import { expect, test } from "@playwright/test";
import { stubCharactersApi } from "./helpers/stubApi";

test.beforeEach(async ({ page }) => {
  await stubCharactersApi(page);
});

test("the root URL redirects to the first catalog page", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL(/\/characters\?page=1$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
  await expect(page.getByText("Page 1 of 3")).toBeVisible();
});

test("paginating updates the list and the URL together", async ({ page }) => {
  await page.goto("/characters?page=1");
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page).toHaveURL(/\/characters\?page=2$/);
  await expect(page.getByRole("link", { name: /Beth Smith/ })).toBeVisible();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeHidden();

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page).toHaveURL(/\/characters\?page=3$/);
  await expect(page.getByRole("link", { name: /Unity/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();

  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(page).toHaveURL(/\/characters\?page=2$/);
  await expect(page.getByRole("link", { name: /Beth Smith/ })).toBeVisible();
});

test("searching filters the list, lands in the URL, and resets the page to 1", async ({ page }) => {
  await page.goto("/characters?page=2");
  await expect(page.getByRole("link", { name: /Beth Smith/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search characters" }).fill("rick");

  await expect(page).toHaveURL(/\/characters\?page=1&search=rick$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Morty Smith/ })).toBeHidden();
  await expect(page.getByRole("searchbox", { name: "Search characters" })).toHaveValue("rick");
});

test("search suggestions offer matching character names from the API", async ({ page }) => {
  await page.goto("/characters?page=1");

  await page.getByRole("searchbox", { name: "Search characters" }).fill("rick");

  await expect(page.getByRole("option", { name: "Rick Sanchez" })).toBeVisible();
  await page.getByRole("option", { name: "Rick Sanchez" }).click();

  await expect(page).toHaveURL(/\/characters\?page=1&search=Rick\+Sanchez$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
});

test("clearing the search removes the param and restores the full list", async ({ page }) => {
  await page.goto("/characters?page=1&search=smith");
  await expect(page.getByRole("link", { name: /Morty Smith/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search characters" }).fill("");

  await expect(page).toHaveURL(/\/characters\?page=1$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
});
