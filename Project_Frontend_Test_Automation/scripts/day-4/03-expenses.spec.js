// Day 4 — Guideline 3: expense entries (across the week) + edit + delete
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(4, "expenses");

// lib humanSelect only calls selectOption with the option's value — {label}/{index}
// don't work. So first extract the option's value attribute and pass it as the value.
async function selectOptionByText(select, text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const option = select.locator("option", { hasText: new RegExp(`^${escaped}$`) }).first();
  const value = await option.getAttribute("value");
  if (value == null) throw new Error(`selectOptionByText: no <option> "${text}"`);
  await app.humanSelect(select, value);
}

async function addExpense(page, e) {
  await app.go(page, "/expenses");
  await app.press(page, "Add expense");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await selectOptionByText(dialog.locator("#expense-category"), e.category);
  await app.fillField(page, "#expense-title", e.title);
  await app.fillField(page, "#expense-amount", e.amount, { typos: false });
  // keyboard.type is not reliable on input[type=date] (segment-based) —
  // the value must be set directly (like the day-2 stock spec)
  await page.locator("#expense-date").fill(app.resolveDate(e.date));
  if (e.note) await app.fillField(page, "#expense-note", e.note);

  await app.lookAround(page);
  // The submit button is also named "Add expense" — must press the one in the dialog, not the header's
  await app.press(page, dialog.getByRole("button", { name: "Add expense" }));
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText(e.title, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
}

// Wait for the expense list to load: the table (if there is data) or "No expenses found" (empty)
async function waitForExpenseList(page) {
  await expect(
    page.locator("table").first().or(page.getByText("No expenses found")),
  ).toBeVisible({ timeout: 15_000 });
}

test.describe("Day 4 · Expenses", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const e of data.expenses) {
    test(`খরচ: ${e.title}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // Skip if the same title already exists — expenses search matches title with ILIKE
      // (day-5 activity uses this same pattern; substring still matches after a rename)
      await app.go(page, `/expenses?search=${encodeURIComponent(e.title)}`);
      await waitForExpenseList(page);
      if (await page.locator("tbody tr").count()) return;
      await addExpense(page, e);
    });
  }

  test("খরচ এডিট (title)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { from, to } = data.edits.rename;
    // Skip if renamed in an earlier run — searching by the "to" title matches the renamed row
    await app.go(page, `/expenses?search=${encodeURIComponent(to)}`);
    await waitForExpenseList(page);
    if (await page.locator("tbody tr").count()) return;
    await app.go(page, "/expenses");
    await waitForExpenseList(page);
    const row = page.locator("tr", { hasText: from }).first();
    await app.humanClick(row.getByRole("button", { name: "Edit" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, "#expense-title", to, { replace: true });
    await app.press(page, "Save expense");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("খরচ ডিলিট", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const doomed = data.expenses.find((e) => e.delete);
    await app.go(page, "/expenses");
    await waitForExpenseList(page);
    const row = page.locator("tr", { hasText: doomed.title }).first();
    if (!(await row.count())) return; // already deleted in an earlier run
    await app.humanClick(row.getByRole("button", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Every row has a "Delete" button — must press the one inside the confirm dialog
    await app.press(page, dialog.getByRole("button", { name: "Delete" }));
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(doomed.title, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
