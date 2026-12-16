import { expect, test } from "@playwright/test";
import { stubCharactersApi } from "./helpers/stubApi";

test.beforeEach(async ({ page }) => {
  await stubCharactersApi(page);
});

test("the About page is reachable from the nav and links to the course", async ({ page }) => {
  await page.goto("/characters?page=1");
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();

  await page.getByRole("link", { name: "About" }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { name: "Author" })).toBeVisible();
  await expect(page.getByRole("link", { name: /RS School React course/ })).toHaveAttribute(
    "href",
    "https://rs.school/courses/reactjs",
  );

  await page.getByRole("link", { name: "Characters" }).click();
  await expect(page).toHaveURL(/\/characters\?page=1$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
});

test("an unknown route shows the 404 page with a link back to the catalog", async ({ page }) => {
  await page.goto("/such-a-page-does-not-exist");

  await expect(page.getByText("404")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await page.getByRole("link", { name: "back to the character catalog" }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/);
  await expect(page.getByRole("link", { name: /Rick Sanchez/ })).toBeVisible();
});
