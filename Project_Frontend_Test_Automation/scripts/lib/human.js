// গাইডলাইন ৬: মানুষের মতো চালানো — সব human behaviour এই ফাইলে।
// স্ক্রিপ্টে সরাসরি fill / click() / goto নয়; app.js-এর সাহায্যকারীরা
// এখানকার ফাংশনগুলো ব্যবহার করে।
//
// গতি নিয়ন্ত্রণ:
//   HUMAN_SPEED=1  স্বাভাবিক (ডিফল্ট) — সব বিলম্ব স্বাভাবিক থাকে
//   HUMAN_SPEED=2  দ্বিগুণ দ্রুত — বিলম্ব অর্ধেক
//   HUMAN_SPEED=0  মানুষের আচরণ বন্ধ — সাথে সাথে, কোনো ভুয়া নেই
//   HUMAN_TYPOS=0  ভুল টাইপ বন্ধ

const SPEED = Number.parseFloat(process.env.HUMAN_SPEED ?? "1");
const TYPOS = process.env.HUMAN_TYPOS !== "0" && SPEED !== 0;

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const scaled = (ms) => (SPEED === 0 ? 0 : ms / SPEED);

// ছোট "চোখে দেখার" বিরতি
async function humanPause(min = 250, max = 900) {
  await sleep(scaled(rand(min, max)));
}

// নতুন পেজ বা ডায়ালগ খুললে: একটু স্ক্রল + মাউস নড়াচড়া — চোখে বুলিয়ে নেওয়া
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
    // পেজ বদলে গেলে এই এরর আসতে পারে — এটা গতি, সব না
  }
}

// মাউস ধাপে ধাপে টার্গেটের কাছে নিয়ে হোভার করে ক্লিক — ঠিক মাঝখানে নয়, বক্সের ভেতরে র‍্যান্ডম বিন্দু
async function humanClick(locator) {
  // re-render/detach হলে boundingBox momentarily null আসতে পারে —
  // কয়েকবার retry করে element না দেখা পর্যন্ত অপেক্ষা করা
  let box = null;
  for (let i = 0; i < 12 && !box; i++) {
    box = await locator.boundingBox().catch(() => null);
    if (!box) await sleep(scaled(rand(120, 350)));
  }
  if (!box) throw new Error("humanClick: element has no bounding box");

  // ক্লিক বিন্দু: বক্সের ভেতরে র‍্যান্ডম (ঠিক কেন্দ্রে নয়)
  const x = box.x + box.width * rand(0.3, 0.7);
  const y = box.y + box.height * rand(0.3, 0.7);

  const page = locator.page();
  try {
    await page.mouse.move(x, y, { steps: Math.floor(rand(12, 26)) });
    await sleep(scaled(rand(60, 220))); // হোভারে একটু ভাবা
  } catch {
    await locator.hover();
  }

  await sleep(scaled(rand(40, 160)));
  await locator.click({ position: { x: x - box.x, y: y - box.y } });
  await humanPause(120, 500);
}

// ভুল টাইপ শুধু "নাম/শিরোনাম/ঠিকানা/নোট" ধরনের ফিল্ডে — email, password,
// টাকা, ফোন, খোঁজায় কখনো নয়
const TYPO_SAFE = /name|title|address|note|description|memo/i;

function neighborKey(ch) {
  // কিবোর্ডে পাশের অক্ষর (সহজ মানচিত্র)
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

// অক্ষর ধরে টাইপ করা: প্রতি অক্ষরে আলাদা গতি (৩৫–৯৫ ms), শব্দ/যতিচিহ্নের পর
// একটু থামা, মাঝে মাঝে হঠাৎ থেমে যাওয়া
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

    // মাঝে মাঝে ভুল অক্ষর → Backspace → সঠিক অক্ষর (শুধু নিরাপদ ফিল্ডে)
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

  // 타이핑 도중 값이 어긋났으면(외부 입력/리렌더) 한 번만 지우고 다시 친다
  const actual = await locator.inputValue().catch(() => "");
  if (actual !== text) {
    // toast/alert overlay click을 আটকে দিতে পারে — evaluate focus hit-test bypass করে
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

// ফিল্ডে লেখা: টাইপ শেষে Tab চেপে পরের ফিল্ডে যাওয়া
async function humanFill(locator, value, opts = {}) {
  await humanType(locator, String(value), opts);
  // locator.press মাঝে মাঝে actionability-তে hang করে (overlay/instability) —
  // focused element-এই Tab পাঠালে same কাজ হয়, তাই short timeout + fallback
  await locator.press("Tab", { timeout: 6_000 }).catch(() =>
    locator.page().keyboard.press("Tab"),
  );
  await humanPause(80, 300);
}

// চেকবক্স / রেডিও — মানুষের মতো ক্লিক
async function humanCheck(locator) {
  await humanClick(locator);
  await humanPause(100, 400);
}

// ড্রপডাউন: খোলা, ভাবা, অপশন বেছে নেওয়া
async function humanSelect(locator, value) {
  await humanClick(locator);
  await humanPause(200, 600); // ড্রপডাউনে ভাবা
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
