// Day 5 — due collection: full payment for the invoices that still have due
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

// NOTE: lib humanSelect only sends { value } — { label } breaks it,
// so this local helper is used to pick by label on a native <select>.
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
  // Wait for the Summary card to load — before that count() can take a stale snapshot
  await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });

  const collectButton = page.getByRole("button", { name: "Collect payment" });
  // When the due is settled the button doesn't render at all — skip if already collected in an earlier run (rerun-idempotent)
  if ((await collectButton.count()) === 0) return;
  await app.humanClick(collectButton);
  const dialog = page.getByRole("dialog", { name: "Record payment" });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  // amount = full → the default due amount stays
  await selectByLabel(dialog.locator("#pay-method"), c.method);
  if (c.note) await app.fillField(page, dialog.locator("#pay-note"), c.note);
  await app.lookAround(page);
  await app.humanClick(dialog.getByRole("button", { name: "Record payment" }));
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  // Once the full amount comes in due=0 → the "Collect payment" button no longer exists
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
