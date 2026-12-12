// Day 1 — Guideline 3: 10 expense categories + status toggle
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(1, "expense-categories");

test.describe("Day 1 · Expense categories", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/expenses/categories");
  });

  for (const name of data.names) {
    test(`এক্সপেন্স ক্যাটাগরি: ${name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/expenses/categories");
      await app.press(page, "Add category");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await app.fillField(page, "#expense-category-name", name);
      // If already created in an earlier run, an "already exists" alert appears — submitDialog handles it
      await app.submitDialog(page, dialog, "Create category");
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("স্ট্যাটাস টগল: inactive → active", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/expenses/categories");
    const name = data.statusToggle;
    const row = page.locator("li", { hasText: name }).first();
    // The row's meta shows "Position #N · <status>" — this is used to confirm
    // the refresh finished (to avoid the stale prop in the dialog)

    async function openEdit() {
      await app.humanClick(row.getByRole("button", { name: "Edit" }));
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      return dialog;
    }
    async function closeDialog(dialog) {
      await app.humanClick(dialog.getByRole("button", { name: "Close" }));
      await expect(dialog).toBeHidden({ timeout: 20_000 });
      await app.humanPause(800, 1500);
    }

    // The #expense-category-status <select> saves to the API on change
    // (the dialog's "Save category" only sends the name) — and its value gets
    // stuck on a stale prop, so to verify we must close and reopen the dialog
    let dialog = await openEdit();
    const status = dialog.locator("#expense-category-status");
    await app.humanSelect(status, "inactive");
    await app.humanPause(1500, 2500); // API call + router.refresh()
    await closeDialog(dialog);
    await expect(row).toContainText(/·\s+inactive/, { timeout: 20_000 });

    // Reopen: check whether inactive was actually saved
    dialog = await openEdit();
    await expect(dialog.locator("#expense-category-status")).toHaveValue("inactive", { timeout: 15_000 });
    await app.humanSelect(dialog.locator("#expense-category-status"), "active");
    await app.humanPause(1500, 2500);
    await closeDialog(dialog);
    await expect(row).toContainText(/·\s+active/, { timeout: 20_000 });

    // Open one last time to confirm active
    dialog = await openEdit();
    await expect(dialog.locator("#expense-category-status")).toHaveValue("active", { timeout: 15_000 });
    await closeDialog(dialog);

    await expect(row).toBeVisible({ timeout: 15_000 });
  });
});
