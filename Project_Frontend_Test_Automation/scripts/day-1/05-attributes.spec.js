// Day 1 — Guideline 3: attributes — Unit, Color, Size, Weight (10+ total)
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(1, "attributes");
const TYPE_TAB = { units: "Units", colors: "Colors", sizes: "Sizes", weights: "Weights" };
const TYPE_SINGULAR = { units: "unit", colors: "color", sizes: "size", weights: "weight" };

async function openTab(page, type) {
  await app.go(page, "/settings/attributes");
  await app.humanClick(page.getByRole("tab", { name: TYPE_TAB[type], exact: true }));
  await app.humanPause(500, 1000);
}

test.describe("Day 1 · Attributes", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const [type, values] of Object.entries({
    units: data.units,
    colors: data.colors,
    sizes: data.sizes,
    weights: data.weights,
  })) {
    for (const name of values) {
      test(`${TYPE_TAB[type]}: ${name}`, async ({ page }) => {
        await app.ensureAdmin(page, admin);
        await openTab(page, type);
        await app.fillField(page, "#new-attribute-name", name);
        await app.press(page, `Add ${TYPE_SINGULAR[type]}`);
        await app.humanPause(800, 1500);
        await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
      });
    }
  }

  test("অ্যাট্রিবিউট rename", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { type, from, to } = data.edits.rename;
    await openTab(page, type);
    const row = page.locator("li", { hasText: from }).first();
    await app.humanClick(row.getByRole("button", { name: "Rename" }));
    // In Edit mode the row's text moves into the input value — hasText:from no longer matches,
    // so target the li that contains an input[type=text]
    const editRow = page.locator("li", { has: page.locator("input[type='text']") }).first();
    await app.fillField(page, editRow.locator("input[type='text']"), to, { replace: true });
    await app.humanClick(editRow.getByRole("button", { name: "Save", exact: true }));
    await app.humanPause(800, 1500);
    await expect(page.getByText(to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("অ্যাট্রিবিউট delete", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { type, name } = data.edits.delete;
    await openTab(page, type);
    const row = page.locator("li", { hasText: name }).first();
    await app.humanClick(row.getByRole("button", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Every row has a "Delete" button — the confirm one is inside the dialog;
    // a page-level press("Delete") would get stuck on the first row's DeleteButton
    await app.press(dialog, "Delete");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(name, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
