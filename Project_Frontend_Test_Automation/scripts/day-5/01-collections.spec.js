// Day 5 — বাকি আদায়: যে ইনভয়েসগুলোর due বাকি, সেগুলোর পুরো payment
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const collections = feature(5, "collections");
const invoicesData = feature(3, "invoices");

function customerOf(key) {
  const inv = invoicesData.invoices.find((i) => i.key === key);
  return inv ? inv.customer : key;
}

// NOTE: lib humanSelect শুধু { value } পাঠায় — { label } দিলে ভাঙে,
// তাই native <select>-এ label দিয়ে বেছে নেওয়ার জন্য এই local helper।
async function selectByLabel(locator, label) {
  await app.humanClick(locator);
  await app.humanPause(200, 600);
  await locator.selectOption({ label });
  await app.humanPause(150, 500);
}

async function collect(page, c) {
  const customer = customerOf(c.invoice);
  await app.go(page, "/invoices");
  const row = page.locator("tr", { hasText: customer }).first();
  await app.humanClick(row.getByRole("link").first());
  await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
  // Summary card লোড হওয়া পর্যন্ত অপেক্ষা — এর আগে count() stale snapshot নিতে পারে
  await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });

  const collectButton = page.getByRole("button", { name: "Collect payment" });
  // Due শেষ হলে বাটনটাই render হয় না — আগের রানে collect হয়ে গেলে skip (rerun-idempotent)
  if ((await collectButton.count()) === 0) return;
  await app.humanClick(collectButton);
  const dialog = page.getByRole("dialog", { name: "Record payment" });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  // amount = full → default due amount-ই থাকে
  await selectByLabel(dialog.locator("#pay-method"), c.method);
  if (c.note) await app.fillField(page, dialog.locator("#pay-note"), c.note);
  await app.lookAround(page);
  await app.humanClick(dialog.getByRole("button", { name: "Record payment" }));
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  // পুরো টাকা এলে due=0 → "Collect payment" বোতাম আর থাকে না
  await expect(page.getByRole("button", { name: "Collect payment" })).toHaveCount(0, { timeout: 20_000 });
}

test.describe("Day 5 · Collections (বাকি আদায়)", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const c of collections.collections) {
    test(`আদায়: ${c.invoice} — ${c.method}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await collect(page, c);
    });
  }
});
