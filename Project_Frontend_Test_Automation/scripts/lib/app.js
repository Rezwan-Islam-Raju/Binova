// সব spec-এ ব্যবহৃত সাহায্যকারী — human.js-এর_behavior এর ওপর দাঁড়িয়ে।
// spec-এ page.goto / locator.fill / locator.click সরাসরি নয়; এখানকার
// ফাংশনগুলো (go, fillField, press, navTo, login, logout, ensureAdmin, asUser) ব্যবহার করা হয়।

const {
  humanClick,
  humanFill,
  humanType,
  humanPause,
  lookAround,
  humanSelect,
  humanCheck,
} = require("./human");

const BASE_URL = (process.env.E2E_BASE_URL || "http://localhost:3002").replace(/\/+$/, "");

/* ---------- navigation ---------- */

async function go(page, path) {
  const url = path.startsWith("http") ? path : `${BASE_URL}${path}`;
  // Dev server compile বা client-side redirect-এ ERR_ABORTED আসতে পারে — ২ বার চেষ্টা
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      break;
    } catch (err) {
      if (attempt === 1 || !/ERR_ABORTED|interrupted/i.test(String(err))) throw err;
      await humanPause(300, 800);
    }
  }
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await lookAround(page);
}

// সাইডবারের লিংকে ক্লিক করে সেই পেজে যাওয়া
async function navTo(page, name) {
  const link = page.getByRole("link", { name, exact: true }).first();
  await humanClick(link);
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await lookAround(page);
}

function pathOf(page) {
  try {
    return new URL(page.url()).pathname;
  } catch {
    return "";
  }
}

async function expectPath(page, part) {
  const { expect } = require("./fixture");
  await expect(page).toHaveURL(new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), { timeout: 20_000 });
}

/* ----------Generic form helpers ---------- */

// id দিয়ে input/textarea-তে কথা বলা (typos অপশনের জন্য:name/placeholder মিললে-enabled)
async function fillField(page, selector, value, opts = {}) {
  const locator = typeof selector === "string" ? page.locator(selector).first() : selector;
  await humanFill(locator, value, opts);
}

// placeholder/label দিয়ে খোঁজা
async function fillByPlaceholder(page, placeholder, value, opts = {}) {
  await fillField(page, page.getByPlaceholder(placeholder, { exact: false }).first(), value, opts);
}

// বাটনে ক্লিক
async function press(page, locatorOrName, { role = "button" } = {}) {
  const locator =
    typeof locatorOrName === "string"
      ? page.getByRole(role, { name: locatorOrName }).first()
      : locatorOrName;
  await humanClick(locator);
}

// ফর্ম submit বাটন (সাধারণত "Save", "Create", "Add …")
async function submit(page, name = /save|create|add|confirm|submit/i) {
  const button =
    typeof name === "string" || name instanceof RegExp
      ? page.getByRole("button", { name }).first()
      : name;
  await humanClick(button);
  await humanPause(300, 900);
}

// ডায়ালগ খোলা আছে কিনা
function dialog(page, name) {
  return page.getByRole("dialog", { name });
}

// ডায়ালগের ফর্ম submit — "already exists" alert 뜨면 dialog বন্ধ করে "exists"
// ফেরত দেয় (আগের রানে তৈরি থাকা ডেটা — rerun-idempotent); 정상 submit হলে
// dialog 닊ে "created"। অন্য কোনো alert/timeout হলে "timeout" — পরের expect-ই ফেল করবে।
async function submitDialog(page, dialogEl, buttonName, { timeout = 20_000 } = {}) {
  await press(dialogEl, buttonName);
  const dupAlert = dialogEl
    .locator('[role="alert"]')
    .filter({ hasText: /already exists|already taken|duplicate/i })
    .first();
  const outcome = await Promise.race([
    dialogEl.waitFor({ state: "hidden", timeout }).then(() => "created"),
    dupAlert.waitFor({ state: "visible", timeout }).then(() => "exists"),
  ]).catch(() => "timeout");
  if (outcome === "exists") {
    const closeBtn = dialogEl.getByRole("button", { name: /close|cancel/i }).first();
    if (await closeBtn.count()) await humanClick(closeBtn);
    await dialogEl.waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
  }
  return outcome;
}

/* ---------- auth ---------- */

// এই playwright prosesse ke user hishebe achhe ta track kore —
// prottek test-e keu na hole unnecessary whoAmI/logout/login cycle bondho thake
let sessionEmail = null;

async function login(page, { email, password }) {
  await go(page, "/login");
  // ইতিমধ্যে লগইন করা থাকলে /login dashboard-এ redirect হয় —
  // কিন্তু সেটা ANY user হতে পারে; email মিললেই skip, না মিললে logout করে নতুন করে login
  if (await isLoggedIn(page)) {
    const me = await whoAmI(page).catch(() => ({ email: "" }));
    if (me.email && me.email.toLowerCase() === email.toLowerCase()) {
      sessionEmail = me.email.toLowerCase();
      return;
    }
    await logout(page);
    await go(page, "/login");
  }
  await fillField(page, "#login-email", email, { typos: false, replace: true });
  await fillField(page, "#login-password", password, { typos: false, replace: true });
  await press(page, "Sign in");
  // লগইন হলে sidebar-এর main nav দেখা যায়
  await page.locator('nav[aria-label="Main navigation"]').waitFor({ state: "visible", timeout: 30_000 });
  sessionEmail = email.toLowerCase();
  await lookAround(page);
}

async function logout(page) {
  // Header-এর account menu → Sign out — humanClick মাঝে মাঝে খোলা
  // ব্যর্থ হয়; Sign out না দেখা গেলে আরেকবার চesy
  const signOut = page.getByRole("menuitem", { name: "Sign out" });
  const accountBtn = page.getByRole("button", { name: "Account menu" });
  for (let attempt = 0; attempt < 3; attempt++) {
    // isVisible() instant check — menu animation-এর আগে false ফেরত দিয়ে
    // accountBtn-এ আরেক click = menu toggle-off হয়ে যেত; waitFor দিয়ে আসল খোলা যাচাই
    await page.keyboard.press("Escape").catch(() => {});
    if (!(await signOut.isVisible().catch(() => false))) {
      await humanClick(accountBtn);
    }
    const opened = await signOut
      .waitFor({ state: "visible", timeout: 8_000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) continue;
    await humanClick(signOut);
    const done = await page
      .waitForURL(/\/login/, { timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    if (done) break;
    await humanPause(500, 1000);
  }
  await page.waitForURL(/\/login/, { timeout: 60_000 });
  sessionEmail = null;
  await humanPause(300, 800);
}

// লgingin আছে কিনা: main nav আছে কি না
async function isLoggedIn(page) {
  return (await page.locator('nav[aria-label="Main navigation"]').count()) > 0;
}

// page-এ যে user হিসেবে আছি — account menu খুলে email পড়া (driftbhooting-এর জন্য)
async function whoAmI(page) {
  const menu = page.getByRole("menu");
  const accountBtn = page.getByRole("button", { name: "Account menu" });
  let text = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    // মেনু আগে থেকেই খোলা থাকতে পারে; না খুললে Escape দিয়ে reset করে
    // আবার খুলি — isVisible instant-check animation race এড়াতে waitFor
    await page.keyboard.press("Escape").catch(() => {});
    if (!(await menu.isVisible().catch(() => false))) {
      await humanClick(accountBtn);
    }
    const opened = await menu
      .waitFor({ state: "visible", timeout: 8_000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) continue;
    await humanPause(200, 500);
    text = (await menu.textContent().catch(() => "")) || "";
    if (text.trim()) break;
  }
  await page.keyboard.press("Escape");
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [""])[0];
  return { email, text };
}

// উপযুক্ত user-এ গেইনা: লগইন না থাকলে login; অন্য user-এ থাকলে আগে logout
async function ensureUser(page, creds) {
  await go(page, "/dashboard");
  if (!(await isLoggedIn(page))) {
    sessionEmail = null;
    await login(page, creds);
    return;
  }
  // এই prosesse same user-e achi — account menu না খুলেই skip (সময় বাঁচে)
  if (sessionEmail === creds.email.toLowerCase()) return;
  // whoAmI flake (menu না খোলা/timeout) → email:"" → নিরাপদে logout+login
  const me = await whoAmI(page).catch(() => ({ email: "" }));
  if (me.email && me.email.toLowerCase() === creds.email.toLowerCase()) {
    sessionEmail = me.email.toLowerCase();
    return;
  }
  await logout(page);
  await login(page, creds);
}

// run জুড়ে "Admin হিসেবে" থাকাটা নিশ্চিত করা
async function ensureAdmin(page, admin) {
  await ensureUser(page, admin);
}

// অন্য role-এর user হিসেবে কিছু দেখতে/করতে: একই window-তে logout → সেই user-এ login
// → কাজ → আবার Admin-এ ফিরে আসা
async function asUser(page, user, admin, fn) {
  await ensureAdmin(page, admin);
  await ensureUser(page, user);
  try {
    await fn(page);
  } finally {
    await ensureAdmin(page, admin);
  }
}

/* ---------- data ---------- */

// { daysAgo: N } / "YYYY-MM-DD" / "today" → "YYYY-MM-DD" (Asia/Dhaka)
function dhakaDate(offsetDays = 0) {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function resolveDate(value) {
  if (value == null) return dhakaDate(0);
  if (typeof value === "string") return value;
  if (typeof value === "object" && value.daysAgo != null) return dhakaDate(-value.daysAgo);
  return dhakaDate(0);
}

function money(value) {
  // "$1,234.50" / "৳" — Money component যেভাবে দেখায় (পরে customize)
  return String(value);
}

module.exports = {
  BASE_URL,
  go,
  navTo,
  pathOf,
  expectPath,
  fillField,
  fillByPlaceholder,
  press,
  submit,
  dialog,
  submitDialog,
  login,
  logout,
  isLoggedIn,
  whoAmI,
  ensureUser,
  ensureAdmin,
  asUser,
  humanClick,
  humanFill,
  humanType,
  humanPause,
  lookAround,
  humanSelect,
  humanCheck,
  dhakaDate,
  resolveDate,
  money,
};
