// Day 1 — গাইডলাইন ৩: বিজনেস সেটিংস (পুরো ফর্ম) + লোগো আপলোড
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");
const path = require("node:path");

const admin = feature(1, "auth").shop;
const biz = feature(1, "business");

test.describe("Day 1 · Business settings", () => {
  test("পুরো ফর্ম + লোগো", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/business");
    await expect(page.getByRole("heading", { name: "Business settings" })).toBeVisible();

    // লোগো আপলোড (ImageUpload-এর hidden file input)
    const logoPath = path.resolve(__dirname, "..", "..", "data", "day-1", biz.logo);
    const fileInput = page.locator("input[type='file']").first();
    await fileInput.setInputFiles(logoPath);
    await app.humanPause(1500, 2500);

    // ফর্ম ফিল্ডগুলো (আগে থেকে ভরা থাকলে replace)
    await app.fillField(page, "#bs-name", biz.business_name, { replace: true });
    await app.fillField(page, "#bs-email", biz.email, { replace: true });
    await app.fillField(page, "#bs-phone", biz.phone, { replace: true });
    await app.fillField(page, "#bs-address", biz.address, { replace: true });
    await app.fillField(page, "#bs-vat", biz.vat_percentage, { replace: true });
    await app.fillField(page, "#bs-lowest", biz.lowest_quantity, { replace: true });
    await app.fillField(page, "#bs-currency", biz.currency_code, { replace: true });

    // Invoice print format — ChoiceGroup রেডিও কার্ড
    const radio = page.locator(`input[name="invoice_type"][value="${biz.invoice_type}"]`);
    if (!(await radio.isChecked())) {
      await app.humanCheck(page.locator(`label:has(input[name="invoice_type"][value="${biz.invoice_type}"])`));
    }

    // জমা দেওয়ার আগে ফর্ম একবার দেখা (guide ৬)
    await app.lookAround(page);
    await app.press(page, "Save settings");
    await app.humanPause(1500, 2500);
    // Sonner toast ~৪ সেকেন্ডে উধাও হয়ে যায় — "All settings are up to date"
    // SaveBar-এ persistently থাকে (save-এর পর dirty=false)
    await expect(page.getByText("All settings are up to date")).toBeVisible({ timeout: 20_000 });
  });
});
