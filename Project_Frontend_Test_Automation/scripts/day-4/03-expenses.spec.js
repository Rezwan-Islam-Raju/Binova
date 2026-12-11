// Day 4 — গাইডলাইন ৩: খরচ এন্ট্রি (সপ্তাহজুড়ে) + এডিট + ডিলিট
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(4, "expenses");

// lib humanSelect শুধু option-এর value দিয়ে selectOption করে — {label}/{index}
// দিলে কাজ করে না। তাই আগে option-এর valueAttr বের করে value হিসেবে দিই।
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
  // input[type=date]-এ keyboard.type reliable নয় (segment-ভিত্তিক) —
  // value সরাসরি set করতে হয় (day-2 stock spec-এর মতো)
  await page.locator("#expense-date").fill(app.resolveDate(e.date));
  if (e.note) await app.fillField(page, "#expense-note", e.note);

  await app.lookAround(page);
  // submit বাটনের নামও "Add expense" — header-এর বাটন নয়, dialog-এরটাই চাপতে হবে
  await app.press(page, dialog.getByRole("button", { name: "Add expense" }));
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText(e.title, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
}

// লিস্ট লোড হওয়া পর্যন্ত অপেক্ষা: টেবিল (ডেটা থাকলে) না "No expenses found" (খালি)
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
      // একই title আগে থেকে থাকলে skip — expenses search title-এ ILIKE matcher করে
      // (day-5 activity-ও এই pattern ব্যবহার করে; rename-এর পরও substring match হয়)
      await app.go(page, `/expenses?search=${encodeURIComponent(e.title)}`);
      await waitForExpenseList(page);
      if (await page.locator("tbody tr").count()) return;
      await addExpense(page, e);
    });
  }

  test("খরচ এডিট (title)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { from, to } = data.edits.rename;
    // আগের রানে rename হয়ে গেলে skip — "to" title-এ search করলে renamed row-ই match করে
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
    if (!(await row.count())) return; // আগের রানে মুছে গেছে
    await app.humanClick(row.getByRole("button", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // প্রতিটা row-তেই "Delete" বাটন আছে — confirm dialog-এরটাই চাপতে হবে
    await app.press(page, dialog.getByRole("button", { name: "Delete" }));
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(doomed.title, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
