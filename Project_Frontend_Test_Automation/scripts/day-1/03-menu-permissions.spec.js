// Day 1 — Guideline 3 (4 users): give/remove menu access / restore to default,
// and each user logging in to verify they only see their own menus in the sidebar
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const users = feature(1, "users");
const staffByEmail = {};
for (const u of [...users.managers, ...users.salesmen]) staffByEmail[u.email] = u;

// In MenuPermissionEditor: menu node name → checkbox (CheckboxField label)
async function setMenu(page, name, checked) {
  const box = page.getByRole("checkbox", { name, exact: true });
  const isChecked = await box.isChecked();
  if (isChecked !== checked) await app.humanCheck(box);
}

async function openEditor(page, email) {
  await app.go(page, "/settings/menu-permissions");
  const row = page.locator("li", { hasText: email }).first();
  const link = row.getByRole("link", { name: /Edit menus/ });
  // humanClick sometimes doesn't register — retry if the URL doesn't change
  // (the first route compile in Next dev can take ~15s, so 20s timeout)
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.humanClick(link);
    try {
      await expect(page).toHaveURL(/\/settings\/users\/\d+\/menus/, { timeout: 20_000 });
      break;
    } catch { /* retry */ }
  }
  await expect(page).toHaveURL(/\/settings\/users\/\d+\/menus/, { timeout: 20_000 });
  await app.lookAround(page);
}

async function savePermissions(page) {
  await app.press(page, "Save permissions");
  // Wait until the PUT finishes + state updates — otherwise the next navigation
  // cancels the in-flight request and the permission save may not happen
  await expect(page.getByText("You have unsaved changes")).toHaveCount(0, { timeout: 20_000 });
  await app.humanPause(1000, 2000);
}

async function resetToDefault(page) {
  await app.humanClick(page.getByRole("button", { name: /Reset to .* default/ }));
  await app.humanPause(300, 700);
  // If already at default there's no dirty state — skipping the extra PUT is safe then
  if (await page.getByText("You have unsaved changes").count()) await savePermissions(page);
}

async function verifySidebar(page, expectVisible, expectHidden) {
  for (const label of expectVisible) {
    await expect(page.getByRole("link", { name: label, exact: true }).first()).toBeVisible({ timeout: 10_000 });
  }
  for (const label of expectHidden) {
    await expect(page.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
}

test.describe("Day 1 · Menu permissions", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const check of users.menuAccess.checks) {
    const user = staffByEmail[check.user];
    test(`${user.name} — মেনু give/take + নিজের login-এ দেখা`, async ({ page }) => {
      // 1) Admin: open the editor, revoke/grant_apply, then save
      await app.ensureAdmin(page, admin);
      await openEditor(page, check.user);
      // menu tables may reseed leaving user_menus empty — each check
      // should start from the role's default, otherwise a revoke may revoke nothing
      await resetToDefault(page);
      for (const name of check.revoke ?? []) await setMenu(page, name, false);
      for (const name of check.grant ?? []) await setMenu(page, name, true);
      await savePermissions(page);

      // 2) Login as that user → verify sidebar
      await app.asUser(page, user, admin, async (p) => {
        // Flake: if clearing the previous session is slow it redirects to /login —
        // isLoggedIn=true so login() early-returns and stays as admin
        // (the error-context showed the admin sidebar with all menus).
        // Verify identity; on mismatch do logout→login once more.
        const me = await app.whoAmI(p);
        if (me.email && me.email.toLowerCase() !== user.email.toLowerCase()) {
          await app.logout(p);
          await app.login(p, user);
        }
        await app.go(p, "/dashboard");
        await verifySidebar(p, check.expectVisible ?? [], check.expectHidden ?? []);
      });

      // 3) Admin: restore the role's default
      await app.ensureAdmin(page, admin);
      await openEditor(page, check.user);
      await resetToDefault(page);
    });
  }
});
