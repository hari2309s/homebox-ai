import { test, expect } from "@playwright/test";

// Only one e2e account exists, so this covers the owner's side: create an invite, see it pending,
// revoke it. Accepting one would need a second real account.
test("creating an invite shows it as pending, and revoking it removes it", async ({ page }) => {
  await page.goto("/settings/household");

  // Counted relative to what's already there: a failed earlier run can leave an invite behind.
  const invites = page.locator("li").filter({ has: page.getByRole("button", { name: "Revoke" }) });
  await expect(page.getByRole("button", { name: "Create invite link" })).toBeVisible();
  const before = await invites.count();

  await page.getByRole("button", { name: "Create invite link" }).click();
  await expect(invites).toHaveCount(before + 1);

  await invites.last().getByRole("button", { name: "Revoke" }).click();
  await expect(invites).toHaveCount(before);
});
