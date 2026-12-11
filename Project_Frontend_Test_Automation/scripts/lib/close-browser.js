// npm run browser:close — খোলা Chromium জানালাটা বন্ধ করা
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { execSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const PID_FILE = path.join(ROOT, ".state", "browser.pid");
const CDP_PORT = Number(process.env.CDP_PORT || 9333);

async function main() {
  // আগে CDP দিয়ে চালু browser-টা gracefully বন্ধ করার চেষ্টা — CDP-তে Browser.close নেই,
  // তাই PID দিয়েই kill করতে হয়।
  let pid = null;
  try {
    pid = Number(fs.readFileSync(PID_FILE, "utf8").trim());
  } catch {
    /* pid file নেই */
  }

  if (pid) {
    try {
      execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" });
      console.log(`Chromium (PID ${pid}) বন্ধ করা হয়েছে।`);
    } catch {
      console.log("PID পাওয়া গেছে কিন্তু process আগে থেকেই বন্ধ।");
    }
  } else {
    console.log("PID file (.state/browser.pid) নেই — browser:close কিছু করতে পারেনি।");
  }

  try {
    fs.unlinkSync(PID_FILE);
  } catch {
    /* ignore */
  }
}

main();
