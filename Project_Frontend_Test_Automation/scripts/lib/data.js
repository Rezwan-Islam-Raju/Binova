// গাইডলাইন ৪: data/day-N/<feature>.json থেকে ডেমো ডেটা পড়া
const fs = require("node:fs");
const path = require("node:path");

const DATA_ROOT = path.resolve(__dirname, "..", "..", "data");

function dataDir(day) {
  return path.join(DATA_ROOT, `day-${day}`);
}

// একটা দিনের সব JSON ফাইল একসাথে (feature name → parsed object)
function loadDay(day) {
  const dir = dataDir(day);
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".json")) continue;
    const key = file.replace(/\.json$/, "");
    out[key] = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  }
  return out;
}

// নির্দিষ্ট ফিচারের JSON
function feature(day, name) {
  const file = path.join(dataDir(day), `${name}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`ডেটা ফাইল নেই: ${file}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// আগের দিনগুলোর ডেটাও পড়া (যেমন day-3-এ day-1-এর admin ক্রেডেনশিয়াল লাগে)
function previousDays(day) {
  const merged = {};
  for (let d = 1; d < day; d++) Object.assign(merged, loadDay(d));
  return merged;
}

module.exports = { DATA_ROOT, loadDay, feature, previousDays };
