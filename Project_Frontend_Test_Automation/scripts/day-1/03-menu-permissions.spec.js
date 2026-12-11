// Day 1 — গাইডলাইন ৩ (৪ জন user): মেনু অ্যাক্সেস দেওয়া/সরানো/ডিফল্টে ফেরানো,
// আর প্রত্যেকে লগইন করে sidebar-এ শুধু নিজের মেনু দেখে কি না
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const users = feature(1, "users");
const staffByEmail = {};
for (const u of [...users.managers, ...users.salesmen]) staffByEmail[u.email] = u;

// MenuPermissionEditor-এ menu node name → checkbox (CheckboxField label)
async function setMenu(page, name, checked) {
  const box = page.getByRole("checkbox", { name, exact: true });
  const isChecked = await box.isChecked();
  if (isChecked !== checked) await app.humanCheck(box);
}

async function openEditor(page, email) {
  await app.go(page, "/settings/menu-permissions");
  const row = page.locator("li", { hasText: email }).first();
  const link = row.getByRole("link", { name: /Edit menus/ });
  // humanClick মাঝে মাঝে registered হয় না — URL না বদলালে আরেকবার চesy
  // (প্রথমবার route-টা Next dev-এ compile হতে ~১৫s লাগতে পারে, তাই ২০s)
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
  // PUT শেষ + state update না হওয়া পর্যন্ত অপেক্ষা — না হলে পরের navigation
  // in-flight request.cancel করে দিত এবং permission save নাও হতে পারে
  await expect(page.getByText("You have unsaved changes")).toHaveCount(0, { timeout: 20_000 });
  await app.humanPause(1000, 2000);
}

async function resetToDefault(page) {
  await app.humanClick(page.getByRole("button", { name: /Reset to .* default/ }));
  await app.humanPause(300, 700);
  // already default হলে dirty থাকে না — সেক্ষেত্রে extra PUT skip করা নিরাপদ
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
      // ১) Admin: editor খুলে revoke/grant_apply করে save
      await app.ensureAdmin(page, admin);
      await openEditor(page, check.user);
      // menu tables reseed হলে user_menus খালি থাকতে পারে — প্রতিটা check
      // রোলের default থেকে শুরু হোক, নাহলে revoke-এর কিছু revoke-ই হয় না
      await resetToDefault(page);
      for (const name of check.revoke ?? []) await setMenu(page, name, false);
      for (const name of check.grant ?? []) await setMenu(page, name, true);
      await savePermissions(page);

      // ২) ওই user হিসেবে login → sidebar verify
      await app.asUser(page, user, admin, async (p) => {
        // Flake: আগের session মুছতে দেরি হলে /login-এ redirect হয়ে
        // isLoggedIn=true — login() early-return করে admin হিসেবেই থেকে যায়
        // (error-context-এ sidebar-এ admin + সব মেনু দেখা গিয়েছিল)।
        // Identity verify করে mismatch হলে আরেকবার logout→login।
        const me = await app.whoAmI(p);
        if (me.email && me.email.toLowerCase() !== user.email.toLowerCase()) {
          await app.logout(p);
          await app.login(p, user);
        }
        await app.go(p, "/dashboard");
        await verifySidebar(p, check.expectVisible ?? [], check.expectHidden ?? []);
      });

      // ৩) Admin: রোলের ডিফল্টে ফেরানো
      await app.ensureAdmin(page, admin);
      await openEditor(page, check.user);
      await resetToDefault(page);
    });
  }
});
