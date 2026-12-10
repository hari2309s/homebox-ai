import { test, expect } from "@playwright/test";

// The home page's Plan | 3D switch. Read-only: creates no data on the shared e2e account, and copes
// with that account having no places yet (the 3D view then offers to go draw one).
test.describe("3D look-around view", () => {
  test.afterEach(async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem("homebox:plan-view"));
  });

  test("switches to 3D and back, keeping a place chosen from the Places list", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: "3D" }).click();
    await expect(page.getByRole("radio", { name: "3D" })).toHaveAttribute("aria-checked", "true");

    const places = page.getByRole("button", { name: "Places" });
    const empty = page.getByRole("button", { name: "Draw on the plan" });
    await expect(places.or(empty)).toBeVisible();

    if (await places.isVisible()) {
      await expect(page.locator("canvas")).toBeVisible();
      await places.click();
      const first = page.getByRole("list", { name: "Places" }).getByRole("button").first();
      const name = (await first.textContent())!.trim();
      await first.click();
      await expect(first).toHaveAttribute("aria-current", "true");
      // The shared side panel opens on the chosen place.
      await expect(page.getByRole("textbox", { name: "Rename place" })).toHaveValue(name);

      await page.getByRole("radio", { name: "Plan" }).click();
      await expect(page.getByRole("textbox", { name: "Rename place" })).toHaveValue(name);
    }
    await expect(page.getByRole("radio", { name: "Plan" })).toBeVisible();
  });

  test("on a phone, asks before loading 3D", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.evaluate(() => localStorage.removeItem("homebox:3d-ok"));
    await page.getByRole("radio", { name: "3D" }).click();
    await expect(page.getByRole("button", { name: "View in 3D" })).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  });
});
