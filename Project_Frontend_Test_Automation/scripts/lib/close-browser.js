// npm run browser:close — close the open Chromium window
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { execSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const PID_FILE = path.join(ROOT, ".state", "browser.pid");
const CDP_PORT = Number(process.env.CDP_PORT || 9333);

async function main() {
  // First try to close the browser gracefully via CDP — there is no Browser.close in CDP,
  // so we have to kill it by PID.
  let pid = null;
  try {
    pid = Number(fs.readFileSync(PID_FILE, "utf8").trim());
  } catch {
    /* no pid file */
  }

  if (pid) {
    try {
      execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" });
      console.log(`Chromium (PID ${pid}) closed.`);
    } catch {
      console.log("PID found but the process was already closed.");
    }
  } else {
    console.log("No PID file (.state/browser.pid) — browser:close had nothing to do.");
  }

  try {
    fs.unlinkSync(PID_FILE);
  } catch {
    /* ignore */
  }
}

main();
