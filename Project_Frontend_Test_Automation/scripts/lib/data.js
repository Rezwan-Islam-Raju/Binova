// Guideline 4: read demo data from data/day-N/<feature>.json
const fs = require("node:fs");
const path = require("node:path");

const DATA_ROOT = path.resolve(__dirname, "..", "..", "data");

function dataDir(day) {
  return path.join(DATA_ROOT, `day-${day}`);
}

// All JSON files of one day together (feature name → parsed object)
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

// A specific feature's JSON
function feature(day, name) {
  const file = path.join(dataDir(day), `${name}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Data file missing: ${file}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// Also read earlier days' data (e.g. day-3 needs day-1's admin credentials)
function previousDays(day) {
  const merged = {};
  for (let d = 1; d < day; d++) Object.assign(merged, loadDay(d));
  return merged;
}

module.exports = { DATA_ROOT, loadDay, feature, previousDays };
