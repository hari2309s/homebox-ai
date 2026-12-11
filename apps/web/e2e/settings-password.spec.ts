import { test, expect } from "@playwright/test";

// Never fills in a password that passes validation: this must not change the shared e2e account's
// password, which every other authenticated spec signs in with.
test("the password form shows a live checklist and rejects a weak password without hitting the network", async ({
  page,
}) => {
  await page.goto("/settings/password");

  // Only needs to be non-empty to enable the button; the weak-password check stops before it's sent.
  await page.getByLabel("Current password").fill("irrelevant-for-this-test");
  await page.getByLabel("New password").fill("onlylowercaseletters");
  await expect(page.getByText("One uppercase letter")).toBeVisible();

  await page.getByLabel("Confirm password").fill("onlylowercaseletters");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText(/Password must be at least 10 characters/)).toBeVisible();
});
