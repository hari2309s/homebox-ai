import { test, expect, type Page } from "@playwright/test";

// Unique per run so repeated/parallel runs against the shared e2e account
// never collide with each other's leftover data.
function uniqueName(label: string) {
  return `${label} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

/** Adds a thing with the quick-add bar and returns its detail page URL. */
async function quickAdd(page: Page, name: string) {
  await page.goto("/items");
  await page.getByLabel("New thing name").fill(name);
  await page.getByRole("button", { name: "Add thing" }).click();
  const row = page.locator("a[data-item-id]:visible", { hasText: name }).first();
  await expect(row).toBeVisible();
  return (await row.getAttribute("href"))!;
}

async function deleteFromDetail(page: Page, name: string) {
  await page.getByRole("button", { name: `Delete ${name}` }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/items");
}

test("add a thing, see it in the list, open it, then delete it", async ({ page }) => {
  const name = uniqueName("E2E Item");
  const href = await quickAdd(page, name);

  await page.goto(href);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  await deleteFromDetail(page, name);
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCount(0);
});

test("editing a thing's fields persists after reload", async ({ page }) => {
  const name = uniqueName("E2E Editable Item");
  const href = await quickAdd(page, name);

  await page.goto(`${href}?edit=1`);
  await page.getByLabel("Manufacturer").fill("Acme Corp");
  await page.getByRole("button", { name: "Save changes" }).click();
  // The save is a Server Action; let its round-trip finish before reloading.
  await page.waitForLoadState("networkidle");

  await page.goto(`${href}?edit=1`);
  await expect(page.getByLabel("Manufacturer")).toHaveValue("Acme Corp");

  // Clean up so this test's data doesn't accumulate on the shared account.
  await deleteFromDetail(page, name);
});
