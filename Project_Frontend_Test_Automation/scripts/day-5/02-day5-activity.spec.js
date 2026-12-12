// Day 5 — last activity of the week: 2 more sales + 1 expense
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(5, "collections");

// NOTE: lib humanSelect only sends { value } — { label } breaks it,
// so this local helper is used to pick by label on a native <select>.
async function selectByLabel(locator, label) {
  await app.humanClick(locator);
  await app.humanPause(200, 600);
  await locator.selectOption({ label });
  await app.humanPause(150, 500);
}

async function pickOption(page, combobox, text) {
  await app.humanClick(combobox);
  await app.humanType(combobox, text, { typos: false });
  const option = page.getByRole("option", { name: new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
  await expect(option).toBeVisible({ timeout: 15_000 });
  await app.humanClick(option);
  await app.humanPause(400, 900);
}

async function addProductLine(page, productName, quantity) {
  const picker = page.getByRole("combobox", { name: "Add product" });
  await pickOption(page, picker, productName);
  const qty = page.getByLabel(`Quantity for ${productName}`, { exact: true });
  await expect(qty).toBeVisible({ timeout: 10_000 });
  // a new line starts with quantity "1" — replace it, don't append (so it doesn't become 1 + 6 = 16)
  await app.fillField(page, qty, quantity, { typos: false, replace: true });
}

test.describe("Day 5 · সাপ্তাহিক শেষ activity", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const inv of data.invoices) {
    test(`ইনভয়েস: ${inv.customer} (${inv.key})`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // Skip if already created in an earlier run — invoices for the two day-5 customers (Kamal/Nishat)
      // exist only in this file, so a row in search means it was created before
      await app.go(page, `/invoices?search=${encodeURIComponent(inv.customer)}`);
      await expect(
        page.locator("table").first().or(page.getByText("No invoices yet")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr").count()) {
        // Invoice already exists from a previous run — but creation may have
        // stopped before Save & complete. Open it and finish the missing step.
        const existing = page.locator("tr", { hasText: inv.customer }).first();
        await app.humanClick(existing.getByRole("link").first());
        await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
        await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
        const markComplete = page.getByRole("button", { name: "Mark complete" });
        if (await markComplete.count()) {
          await app.humanClick(markComplete);
          // completeMut → router.refresh() is async; wait until either
          // "Collect payment" appears or the Completed pill renders.
          await expect(
            page
              .getByRole("button", { name: "Collect payment" })
              .or(page.getByText("Completed", { exact: true }))
              .first(),
          ).toBeVisible({ timeout: 20_000 });
        }
        if (!inv.payFullAtSale) return; // ordinary invoice: due intentionally remains
        const collectButton = page.getByRole("button", { name: "Collect payment" });
        if ((await collectButton.count()) === 0) return; // already settled — nothing to do
        await app.humanClick(collectButton);
        const payDialog = page.getByRole("dialog", { name: "Record payment" });
        await expect(payDialog).toBeVisible({ timeout: 20_000 });
        await selectByLabel(payDialog.locator("#pay-method"), inv.payFullAtSale.method);
        if (inv.payFullAtSale.note) {
          await app.fillField(page, payDialog.locator("#pay-note"), inv.payFullAtSale.note);
        }
        await app.humanClick(payDialog.getByRole("button", { name: "Record payment" }));
        await expect(payDialog).toBeHidden({ timeout: 20_000 });
        return;
      }

      await app.go(page, "/invoices/new");
      await app.lookAround(page);

      const customerPicker = page.getByRole("combobox", { name: "Customer" });
      await pickOption(page, customerPicker, inv.customer);
      await expect(page.getByText(`Selected: ${inv.customer}`, { exact: false }).first()).toBeVisible({ timeout: 10_000 });

      for (const line of inv.lines) {
        await addProductLine(page, line.product, line.quantity);
      }
      if (inv.note) {
        await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }).first(), inv.note);
      }
      await app.lookAround(page);
      await app.humanPause(800, 1500);

      await app.press(page, "Save & complete");
      const payDialog = page.getByRole("dialog", { name: "Record payment" });
      await expect(payDialog).toBeVisible({ timeout: 30_000 });
      if (inv.payFullAtSale) {
        await selectByLabel(payDialog.locator("#pay-method"), inv.payFullAtSale.method);
        if (inv.payFullAtSale.note) await app.fillField(page, payDialog.locator("#pay-note"), inv.payFullAtSale.note);
        await app.humanClick(payDialog.getByRole("button", { name: "Record payment" }));
        await expect(payDialog).toBeHidden({ timeout: 20_000 });
      } else {
        await app.humanClick(payDialog.getByRole("button", { name: "Close" }));
        await expect(payDialog).toBeHidden({ timeout: 20_000 });
      }
      await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
    });
  }

  for (const e of data.expenses) {
    test(`খরচ: ${e.title}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // Skip if the same title already exists — expenses search matches the title (rerun-idempotent)
      await app.go(page, `/expenses?search=${encodeURIComponent(e.title)}`);
      await expect(
        page.locator("table").first().or(page.getByText("No expenses found")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr").count()) return;

      await app.go(page, "/expenses");
      await app.press(page, "Add expense");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await selectByLabel(dialog.locator("#expense-category"), e.category);
      await app.fillField(page, "#expense-title", e.title);
      await app.fillField(page, "#expense-amount", e.amount, { typos: false });
      // keyboard.type is not reliable on input[type=date] — set the value directly
      await page.locator("#expense-date").fill(app.resolveDate(e.date));
      if (e.note) await app.fillField(page, "#expense-note", e.note);
      await app.lookAround(page);
      // An "Add expense" button also exists in the page header — pick the one inside the dialog for submit
      await app.humanClick(dialog.getByRole("button", { name: "Add expense" }));
      await expect(dialog).toBeHidden({ timeout: 20_000 });
      await expect(page.getByText(e.title, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }
});
