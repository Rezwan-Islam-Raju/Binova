// গাইডলাইন ৭: একটাই Chromium জানালা, দিন জুড়ে খোলা থাকে।
//
// প্রথমবার চালালে Playwright-এর bundled Chromium নিজে থেকে খোলে:
//   --remote-debugging-port=9333  (CDP)
//   --user-data-dir=.state/chrome-profile  (একই প্রোফাইল → লগইন থেকে যায়)
//   --start-maximized
// প্রসেসটা ডিট্যাচ হয়ে থাকে, তাই playwright রান শেষ হলেও জানালা বন্ধ হয় না।
// পরের যেকোনো রানে (day-2, day-3 …) same CDP endpoint-এ connect হয়ে
// সেই SAME জানালার একই tab-এ কাজ চালিয়ে যায়।
// বন্ধ করতে: npm run browser:close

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

  // CDP ready হওয়া পর্যন্ত অপেক্ষা
  for (let i = 0; i < 120; i++) {
    if (await cdpAlive()) return;
    await sleep(500);
  }
  throw new Error(`Chromium CDP (${CDP_URL}) চালু হয়নি`);
}

// প্রতি ওয়ার্কারে (workers:1) একবারই connect; SAME page রিইউজ হয়
let shared = null;

async function ensurePage() {
  if (shared) return shared;

  if (!(await cdpAlive())) {
    console.log("[browser] একটাই Chromium জানালা খোলা হচ্ছে…");
    await launchBrowserWindow();
  } else {
    console.log("[browser] চলমান Chromium জানালায় connect হচ্ছে…");
  }

  const browser = await chromium.connectOverCDP(CDP_URL);
  const context = browser.contexts()[0] ?? (await browser.newContext());
  let page = context.pages().find((p) => !p.url().startsWith("devtools")) ?? context.pages()[0];
  if (!page) page = await context.newPage();

  page.setDefaultTimeout(20_000);
  page.setDefaultNavigationTimeout(90_000);

  // IMPORTANT: browser.close() CALL করা যাবে না — সেটা পুরো Chromium বন্ধ করে দেবে।
  // playwright process শেষ হলে শুধু connection—we browser-টাই খোলা থাকে।
  shared = { browser, context, page };
  return shared;
}

// অন্য ট্যাব/পেজ দরকার হলে (spec-এ page fixture-এর বদলে) এই একই window-তেই নতুন tab
async function newTab() {
  const { context } = await ensurePage();
  return context.newPage();
}

module.exports = { ensurePage, newTab, CDP_URL, PROFILE_DIR };
