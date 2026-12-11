import { test, expect, type Page } from "@playwright/test";

// The calendar's desktop layout: a month grid and a side panel for the selected day (today on load).

function uniqueName(label: string) {
  return `${label} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

async function addReminder(page: Page, title: string, assignee?: string) {
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Add reminder" }).click();
  await page.getByPlaceholder("What needs doing").fill(title);
  if (assignee) await page.getByLabel("Assignee").selectOption({ label: assignee });
  await page.locator("form").getByRole("button", { name: "Add reminder" }).click();
}

async function deleteReminder(page: Page, title: string) {
  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: title, exact: true })).toHaveCount(0);
}

test("a new reminder lists under today, can be ticked off and reopened, then deleted", async ({ page }) => {
  const title = uniqueName("E2E Reminder");
  await addReminder(page, title);

  // The form closes after a successful add, so the toggle is back.
  await expect(page.getByRole("button", { name: "Add reminder" })).toBeVisible();

  const toggle = page.getByRole("button", { name: title, exact: true });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveClass(/line-through/);
  await toggle.click();
  await expect(toggle).not.toHaveClass(/line-through/);

  await deleteReminder(page, title);
});

test("a reminder can be left unassigned", async ({ page }) => {
  const title = uniqueName("E2E Unassigned Reminder");
  await addReminder(page, title, "Unassigned");

  const row = page.getByRole("button", { name: title, exact: true }).locator("..");
  await expect(row.getByText("Unassigned", { exact: true })).toBeVisible();

  await deleteReminder(page, title);
});
