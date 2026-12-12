// Day 1 — Guideline 3: 2 Managers + 2 Salesmen from Admin, edit & status toggle
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const users = feature(1, "users");
const allStaff = [...users.managers, ...users.salesmen];

async function addUser(page, u) {
  // Skip if already created in an earlier run (rerun-idempotent)
  if (await page.getByText(u.email).first().isVisible().catch(() => false)) return;
  const dialog = page.getByRole("dialog");
  // humanClick sometimes doesn't register — retry if the dialog doesn't open
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.press(page, "Add user");
    await dialog.waitFor({ state: "visible", timeout: 6_000 }).catch(() => {});
    if (await dialog.isVisible().catch(() => false)) break;
  }
  await expect(dialog).toBeVisible();
  await app.fillField(page, "#user-name", u.name, { replace: true });
  await app.fillField(page, "#user-email", u.email, { typos: false, replace: true });
  await app.fillField(page, "#user-password", u.password, { typos: false, replace: true });
  // Role radio
  await app.humanCheck(dialog.locator(`input[name="role"][value="${u.role}"]`));
  await app.press(page, "Create user");
  await expect(dialog).toBeHidden({ timeout: 20_000 });
}

test.describe("Day 1 · Users — টিম সদস্য যোগ", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  test("Users & roles পেজ খোলা", async ({ page }) => {
    await app.go(page, "/settings/users");
    await expect(page.getByRole("heading", { name: "Users & roles" })).toBeVisible();
  });

  for (const u of allStaff) {
    test(`${u.role} যোগ: ${u.name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/settings/users");
      await addUser(page, u);
      // The name is visible in the list
      await expect(page.getByText(u.name).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("ইউজার এডিট (নাম/রোল ডায়ালগ)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/users");
    const target = users.managers[0];
    const row = page.locator("tr", { hasText: target.email }).first();
    await app.humanClick(row.getByRole("button", { name: `Actions for ${target.name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Edit user" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Change the name back to the same value + save (role radio stays the same)
    await app.fillField(page, "#user-name", target.name, { replace: true });
    await app.press(page, "Save changes");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
  });

  test("স্ট্যাটাস টগল: inactive → active", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/users");
    const email = users.statusToggle;
    const row = page.locator("tr", { hasText: email }).first();
    // Set inactive
    await app.humanClick(row.getByRole("button", { name: /Actions for/ }));
    await app.humanClick(page.getByRole("menuitem", { name: "Set inactive" }));
    await app.humanPause(800, 1500);
    await expect(row.getByText("Inactive", { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    // Back to active
    await app.humanClick(row.getByRole("button", { name: /Actions for/ }));
    await app.humanClick(page.getByRole("menuitem", { name: "Set active" }));
    await app.humanPause(800, 1500);
    await expect(row.getByText("Active", { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });
});
