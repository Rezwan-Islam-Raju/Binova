// Day 1 — Guideline 3: 10 product categories (create + one edit/rename)
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(1, "categories");

test.describe("Day 1 · Categories", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/categories");
  });

  for (const name of data.names) {
    test(`ক্যাটাগরি: ${name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/settings/categories");
      await app.press(page, "Add category");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await app.fillField(page, "#category-name", name);
      // If already created in an earlier run, an "already exists" alert appears — submitDialog handles it
      await app.submitDialog(page, dialog, "Create category");
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("ক্যাটাগরি এডিট (rename)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/categories");
    const { from, to } = data.rename;
    const row = page.locator("li", { hasText: from }).first();
    if (!(await row.count())) {
      // If renamed in an earlier run, "from" no longer exists — PASS if "to" is present
      await expect(page.getByText(to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
      return;
    }
    // Both "from" and "to" exist = a duplicate got in during an earlier run —
    // the rename targeted the engaged name; deleting "from" gives the correct end state
    if (await page.getByText(to, { exact: true }).count()) {
      await app.humanClick(row.getByRole("button", { name: "Delete" }));
      const confirm = page.getByRole("dialog");
      await expect(confirm).toBeVisible();
      await app.press(page, confirm.getByRole("button", { name: "Delete" }));
      await expect(confirm).toBeHidden({ timeout: 20_000 });
      await expect(page.getByText(from, { exact: true })).toHaveCount(0, { timeout: 15_000 });
      return;
    }
    await app.humanClick(row.getByRole("button", { name: "Edit" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, "#category-name", data.rename.to, { replace: true });
    await app.press(page, "Save category");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(data.rename.to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });
});
