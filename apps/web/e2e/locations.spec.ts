import { test, expect, type Page } from "@playwright/test";

// The Places page's desktop layout: a tree with an add bar on the left, the selected place's
// header (Move to · Rename · Delete) on the right.

// Each test chains several server actions (create, move, delete) against the real database.
test.slow();

function uniqueName(label: string) {
  return `${label} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

const treeLink = (page: Page, name: string) =>
  page.getByRole("tree", { name: "Places" }).locator("a", { hasText: name }).first();

async function createPlace(page: Page, name: string, insidePath?: string) {
  await page.getByLabel("New place name").fill(name);
  const inside = page.getByLabel("Inside");
  if (insidePath) {
    const options = await inside.locator("option").allTextContents();
    const match = options.find((o) => o.endsWith(insidePath));
    expect(match, `"${insidePath}" should be offered as a parent`).toBeDefined();
    await inside.selectOption({ label: match! });
  } else {
    await inside.selectOption({ label: "On the plot" });
  }
  await page.getByRole("button", { name: "Add place" }).click();
  await expect(treeLink(page, name)).toBeVisible();
}

async function select(page: Page, name: string) {
  await treeLink(page, name).click();
  await expect(page).toHaveURL(/selected=/);
  await expect(page.getByLabel(`Move ${name} to`)).toBeAttached();
}

async function deletePlace(page: Page, name: string) {
  await select(page, name);
  const deletes = page.getByRole("button", { name: "Delete", exact: true });
  await deletes.first().click();
  // The confirm button appears next to the toggle; wait for it before clicking.
  await expect(deletes).toHaveCount(2);
  await deletes.last().click();
  await expect(treeLink(page, name)).toHaveCount(0, { timeout: 30_000 });
  // Deleting ends with a hop back to /locations; let it land so it can't undo the next click.
  await expect(page).toHaveURL(/\/locations$/);
}

test("a place can't be moved inside its own sub-place: the page doesn't offer it", async ({ page }) => {
  const parent = uniqueName("E2E Parent");
  const child = uniqueName("E2E Child");

  await page.goto("/locations");
  await createPlace(page, parent);
  await createPlace(page, child, parent);

  await select(page, parent);
  const options = await page.getByLabel(`Move ${parent} to`).locator("option").allTextContents();
  expect(options.some((o) => o.includes(child))).toBe(false);

  await deletePlace(page, child);
  await deletePlace(page, parent);
});

test("a place can be moved under another place", async ({ page }) => {
  const outer = uniqueName("E2E Outer");
  const mover = uniqueName("E2E Mover");

  await page.goto("/locations");
  await createPlace(page, outer);
  await createPlace(page, mover);

  await select(page, mover);
  const move = page.getByLabel(`Move ${mover} to`);
  const options = await move.locator("option").allTextContents();
  const target = options.find((o) => o.endsWith(outer));
  expect(target).toBeDefined();
  await move.selectOption({ label: target! });

  // The breadcrumb above the header shows the new path.
  await expect(page.getByText(`${outer} › ${mover}`.toUpperCase()).filter({ visible: true })).toBeVisible();

  await deletePlace(page, mover);
  await deletePlace(page, outer);
});
