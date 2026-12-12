// Guideline 7: a single Chromium window, kept open across days.
//
// On first run, Playwright's bundled Chromium opens itself:
//   --remote-debugging-port=9333  (CDP)
//   --user-data-dir=.state/chrome-profile  (same profile → logins persist)
//   --start-maximized
// The process stays detached, so the window does not close even when the playwright run ends.
// Any later run (day-2, day-3 …) connects to the same CDP endpoint and
// continues in the SAME tab of that SAME window.
// To close: npm run browser:close

const { chromium } = require("@playwright/test");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const PROFILE_DIR = path.join(ROOT, ".state", "chrome-profile");
const STATE_DIR = path.join(ROOT, ".state");
const PID_FILE = path.join(STATE_DIR, "browser.pid");
const CDP_PORT = Number(process.env.CDP_PORT || 9333);
const CDP_URL = `http://127.0.0.1:${CDP_PORT}`;

function cdpAlive() {
  return new Promise((resolve) => {
    const req = http.get(`${CDP_URL}/json/version`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchBrowserWindow() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const executablePath = chromium.executablePath();
  const child = spawn(
    executablePath,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${PROFILE_DIR}`,
      "--start-maximized",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-session-crashed-bubble",
      "about:blank",
    ],
    { detached: true, stdio: "ignore" },
  );
  child.unref();
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(PID_FILE, String(child.pid));

  // Wait until CDP is ready
  for (let i = 0; i < 120; i++) {
    if (await cdpAlive()) return;
    await sleep(500);
  }
  throw new Error(`Chromium CDP (${CDP_URL}) did not start`);
}

// Connect once per worker (workers:1); the SAME page is reused
let shared = null;

async function ensurePage() {
  if (shared) return shared;

  if (!(await cdpAlive())) {
    console.log("[browser] Opening the single Chromium window…");
    await launchBrowserWindow();
  } else {
    console.log("[browser] Connecting to the running Chromium window…");
  }

  const browser = await chromium.connectOverCDP(CDP_URL);
  const context = browser.contexts()[0] ?? (await browser.newContext());
  let page = context.pages().find((p) => !p.url().startsWith("devtools")) ?? context.pages()[0];
  if (!page) page = await context.newPage();

  page.setDefaultTimeout(20_000);
  page.setDefaultNavigationTimeout(90_000);

  // IMPORTANT: browser.close() must NOT be called — it would close the whole Chromium.
  // When the playwright process ends, only the connection drops — the browser stays open.
  shared = { browser, context, page };
  return shared;
}

// If another tab/page is needed (instead of the spec's page fixture), open a new tab in this same window
async function newTab() {
  const { context } = await ensurePage();
  return context.newPage();
}

module.exports = { ensurePage, newTab, CDP_URL, PROFILE_DIR };
