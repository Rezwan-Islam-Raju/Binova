// Helpers used by every spec — built on top of human.js behavior.
// Do not call page.goto / locator.fill / locator.click directly in specs; use the
// functions here (go, fillField, press, navTo, login, logout, ensureAdmin, asUser).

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
  // ERR_ABORTED can happen on dev-server compile or client-side redirect — try twice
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

// Go to a page by clicking a link in the sidebar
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

// Speak into an input/textarea by id (typos option; enabled if name/placeholder matches)
async function fillField(page, selector, value, opts = {}) {
  const locator = typeof selector === "string" ? page.locator(selector).first() : selector;
  await humanFill(locator, value, opts);
}

// Find by placeholder/label
async function fillByPlaceholder(page, placeholder, value, opts = {}) {
  await fillField(page, page.getByPlaceholder(placeholder, { exact: false }).first(), value, opts);
}

// Click a button
async function press(page, locatorOrName, { role = "button" } = {}) {
  const locator =
    typeof locatorOrName === "string"
      ? page.getByRole(role, { name: locatorOrName }).first()
      : locatorOrName;
  await humanClick(locator);
}

// Form submit button (usually "Save", "Create", "Add …")
async function submit(page, name = /save|create|add|confirm|submit/i) {
  const button =
    typeof name === "string" || name instanceof RegExp
      ? page.getByRole("button", { name }).first()
      : name;
  await humanClick(button);
  await humanPause(300, 900);
}

// Is a dialog open
function dialog(page, name) {
  return page.getByRole("dialog", { name });
}

// Submit a dialog form — if an "already exists" alert appears, close the dialog and return "exists"
// (data created in an earlier run — rerun-idempotent); on a successful submit the dialog
// closes and it returns "created". Any other alert/timeout returns "timeout" — the next expect will fail.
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

// Tracks which user this playwright process is logged in as —
// so each test doesn't repeat an unnecessary whoAmI/logout/login cycle when nobody else logged in
let sessionEmail = null;

async function login(page, { email, password }) {
  await go(page, "/login");
  // If already logged in, /login redirects to the dashboard —
  // but that can be ANY user; skip only if the email matches, otherwise logout and log in fresh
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
  // After login the sidebar's main nav becomes visible
  await page.locator('nav[aria-label="Main navigation"]').waitFor({ state: "visible", timeout: 30_000 });
  sessionEmail = email.toLowerCase();
  await lookAround(page);
}

async function logout(page) {
  // Header account menu → Sign out — humanClick sometimes fails to open it;
  // retry if Sign out does not appear
  const signOut = page.getByRole("menuitem", { name: "Sign out" });
  const accountBtn = page.getByRole("button", { name: "Account menu" });
  for (let attempt = 0; attempt < 3; attempt++) {
    // isVisible() is an instant check — before the menu animation it returns false
    // and another click on accountBtn would toggle the menu off; verify the real open state with waitFor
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

// Whether we are logged in: is the main nav present
async function isLoggedIn(page) {
  return (await page.locator('nav[aria-label="Main navigation"]').count()) > 0;
}

// Which user the page is currently logged in as — open the account menu and read the email (for debugging)
async function whoAmI(page) {
  const menu = page.getByRole("menu");
  const accountBtn = page.getByRole("button", { name: "Account menu" });
  let text = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    // The menu may already be open; if not, reset with Escape and reopen —
    // use waitFor instead of isVisible to avoid the instant-check animation race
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

// Get into the right user: if not logged in, login; if logged in as another user, logout first
async function ensureUser(page, creds) {
  await go(page, "/dashboard");
  if (!(await isLoggedIn(page))) {
    sessionEmail = null;
    await login(page, creds);
    return;
  }
  // Already the same user in this process — skip without opening the account menu (saves time)
  if (sessionEmail === creds.email.toLowerCase()) return;
  // whoAmI flake (menu not opened/timeout) → email:"" → safely logout+login
  const me = await whoAmI(page).catch(() => ({ email: "" }));
  if (me.email && me.email.toLowerCase() === creds.email.toLowerCase()) {
    sessionEmail = me.email.toLowerCase();
    return;
  }
  await logout(page);
  await login(page, creds);
}

// Ensure we stay "as Admin" across the whole run
async function ensureAdmin(page, admin) {
  await ensureUser(page, admin);
}

// To view/do something as a user with another role: logout → login as that user
// in the same window → do the work → return to Admin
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
  // "$1,234.50" / "৳" — however the Money component displays it (customize later)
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
