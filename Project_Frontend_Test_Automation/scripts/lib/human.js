// Guideline 6: run like a human — all human behaviour lives in this file.
// No direct fill / click() / goto in scripts; the helpers in app.js
// use the functions here.
//
// Speed control:
//   HUMAN_SPEED=1  normal (default) — all delays stay natural
//   HUMAN_SPEED=2  twice as fast — delays halved
//   HUMAN_SPEED=0  human behaviour off — instant, no faking
//   HUMAN_TYPOS=0  turn off mistyped keys

const SPEED = Number.parseFloat(process.env.HUMAN_SPEED ?? "1");
const TYPOS = process.env.HUMAN_TYPOS !== "0" && SPEED !== 0;

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const scaled = (ms) => (SPEED === 0 ? 0 : ms / SPEED);

// A small "looking around" pause
async function humanPause(min = 250, max = 900) {
  await sleep(scaled(rand(min, max)));
}

// When a new page or dialog opens: a little scroll + mouse movement — looking it over
async function lookAround(page, { scroll = true } = {}) {
  if (SPEED === 0) return;
  try {
    const viewport = page.viewportSize() || { width: 1280, height: 800 };
    await page.mouse.move(rand(80, viewport.width - 80), rand(80, viewport.height - 120), { steps: 8 });
    if (scroll) {
      await page.mouse.wheel(0, rand(120, 320));
      await sleep(scaled(rand(150, 400)));
      await page.mouse.wheel(0, -rand(60, 200));
    }
    await humanPause(200, 700);
  } catch {
    // This error can occur if the page changes mid-action — it is only pacing, ignore it
  }
}

// Move the mouse step by step toward the target, hover, then click — not dead center but a random point inside the box
async function humanClick(locator) {
  // boundingBox can momentarily return null during re-render/detach —
  // retry a few times, waiting until the element is visible
  let box = null;
  for (let i = 0; i < 12 && !box; i++) {
    box = await locator.boundingBox().catch(() => null);
    if (!box) await sleep(scaled(rand(120, 350)));
  }
  if (!box) throw new Error("humanClick: element has no bounding box");

  // Click point: random inside the box (not exactly center)
  const x = box.x + box.width * rand(0.3, 0.7);
  const y = box.y + box.height * rand(0.3, 0.7);

  const page = locator.page();
  try {
    await page.mouse.move(x, y, { steps: Math.floor(rand(12, 26)) });
    await sleep(scaled(rand(60, 220))); // a moment's thought on hover
  } catch {
    await locator.hover();
  }

  await sleep(scaled(rand(40, 160)));
  await locator.click({ position: { x: x - box.x, y: y - box.y } });
  await humanPause(120, 500);
}

// Typos only in "name/title/address/note"-style fields — never in email, password,
// money, phone, or search
const TYPO_SAFE = /name|title|address|note|description|memo/i;

function neighborKey(ch) {
  // neighbouring key on the keyboard (simple map)
  const neighbors = {
    a: ["s"], b: ["v", "n"], c: ["x", "v"], d: ["s", "f"], e: ["w", "r"], f: ["d", "g"],
    g: ["f", "h"], h: ["g", "j"], i: ["u", "o"], j: ["h", "k"], k: ["j", "l"], l: ["k"],
    m: ["n"], n: ["b", "m"], o: ["i", "p"], p: ["o"], q: ["w"], r: ["e", "t"],
    s: ["a", "d"], t: ["r", "y"], u: ["y", "i"], v: ["c", "b"], w: ["q", "e"],
    x: ["z", "c"], y: ["t", "u"], z: ["x"],
  };
  const list = neighbors[ch.toLowerCase()];
  if (!list) return ch;
  const n = pick(list);
  return ch === ch.toUpperCase() && ch !== ch.toLowerCase() ? n.toUpperCase() : n;
}

// Type character by character: each key at its own pace (35–95 ms), a pause
// after words/punctuation, occasional sudden stops
async function humanType(locator, text, { typos = true, replace = false } = {}) {
  const inputName = `${await locator.getAttribute("name") ?? ""} ${await locator.getAttribute("id") ?? ""} ${await locator.getAttribute("placeholder") ?? ""}`;
  const allowTypos = typos && TYPOS && TYPO_SAFE.test(inputName);

  await locator.click();
  if (replace) {
    await locator.page().keyboard.press("Control+A");
    await sleep(scaled(rand(60, 180)));
  }
  await humanPause(80, 300);

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    // Occasionally a wrong character → Backspace → correct character (only in safe fields)
    if (allowTypos && /[a-zA-Z]/.test(ch) && Math.random() < 0.045) {
      await locator.page().keyboard.type(neighborKey(ch));
      await sleep(scaled(rand(120, 420)));
      await locator.page().keyboard.press("Backspace");
      await sleep(scaled(rand(60, 180)));
    }

    await locator.page().keyboard.type(ch);
    let delay = rand(35, 95);
    if (/[\s,.;:!?'"-]/.test(ch) || i === text.length - 1) delay += rand(60, 240);
    if (Math.random() < 0.03) delay += rand(300, 800);
    await sleep(scaled(delay));
  }

  // If the value drifted while typing (external input/re-render), clear once and retype
  const actual = await locator.inputValue().catch(() => "");
  if (actual !== text) {
    // A toast/alert overlay may block the click — bypass the focus hit-test via evaluate
    const focused = await locator.evaluate((el) => {
      el.focus();
      return document.activeElement === el;
    }).catch(() => false);
    if (!focused) await locator.click({ timeout: 8_000 }).catch(() => {});
    await locator.page().keyboard.press("Control+A");
    await locator.page().keyboard.press("Backspace");
    for (const ch of text) {
      await locator.page().keyboard.type(ch);
      await sleep(scaled(rand(10, 30)));
    }
  }
}

// Fill a field: press Tab after typing to move to the next field
async function humanFill(locator, value, opts = {}) {
  await humanType(locator, String(value), opts);
  // locator.press sometimes hangs on actionability (overlay/instability) —
  // sending Tab to the focused element does the same, so short timeout + fallback
  await locator.press("Tab", { timeout: 6_000 }).catch(() =>
    locator.page().keyboard.press("Tab"),
  );
  await humanPause(80, 300);
}

// Checkbox / radio — clicked like a human
async function humanCheck(locator) {
  await humanClick(locator);
  await humanPause(100, 400);
}

// Dropdown: open, pause, pick an option
async function humanSelect(locator, value) {
  await humanClick(locator);
  await humanPause(200, 600); // pausing over the dropdown
  await locator.selectOption(typeof value === "object" && value !== null ? value : { value });
  await humanPause(150, 500);
}

module.exports = {
  SPEED,
  TYPOS,
  humanPause,
  lookAround,
  humanClick,
  humanType,
  humanFill,
  humanCheck,
  humanSelect,
  sleep,
  rand,
};
