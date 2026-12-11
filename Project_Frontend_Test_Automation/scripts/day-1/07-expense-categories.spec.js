// Day 1 — গাইডলাইন ৩: ১০টা এক্সপেন্স ক্যাটাগরি + status টগল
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
      // আগের রানে তৈরি থাকলে "already exists" alert — submitDialog সেটা handle করে
      await app.submitDialog(page, dialog, "Create category");
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("স্ট্যাটাস টগল: inactive → active", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/expenses/categories");
    const name = data.statusToggle;
    const row = page.locator("li", { hasText: name }).first();
    // row-এর meta-তে "Position #N · <status>" লেখা থাকে — refresh শেষ হওয়ার
    // জন্য এটাই ধরা হয় (dialog-এ stale prop এড়াতে)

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

    // #expense-category-status <select>-টা onChange-এই API-তে save করে
    // (dialog-এর "Save category" শুধু name পাঠায়) — আর value-টা stale prop-এ
    // আটকে থাকে, তাই verify করতে dialog বন্ধ করে আবার খুলতে হবে
    let dialog = await openEdit();
    const status = dialog.locator("#expense-category-status");
    await app.humanSelect(status, "inactive");
    await app.humanPause(1500, 2500); // API call + router.refresh()
    await closeDialog(dialog);
    await expect(row).toContainText(/·\s+inactive/, { timeout: 20_000 });

    // আবার খুলে: inactive-টাই save হয়েছে কি না দেখা
    dialog = await openEdit();
    await expect(dialog.locator("#expense-category-status")).toHaveValue("inactive", { timeout: 15_000 });
    await app.humanSelect(dialog.locator("#expense-category-status"), "active");
    await app.humanPause(1500, 2500);
    await closeDialog(dialog);
    await expect(row).toContainText(/·\s+active/, { timeout: 20_000 });

    // শেষবার খুলে active-টা confirm
    dialog = await openEdit();
    await expect(dialog.locator("#expense-category-status")).toHaveValue("active", { timeout: 15_000 });
    await closeDialog(dialog);

    await expect(row).toBeVisible({ timeout: 15_000 });
  });
});
