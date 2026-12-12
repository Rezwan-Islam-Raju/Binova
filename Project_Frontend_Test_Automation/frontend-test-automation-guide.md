# Frontend Test Automation Guideline

The rules for how Binova's frontend (Next.js) test automation should work and what it must cover.

---

## Guideline 1: Playwright, Chromium, headless: false

- All tests run with **Playwright**.
- Browser: Playwright's **Chromium**.
- **`headless: false`**: while tests run, the Chromium window stays open on screen. Every click, keystroke and page change can be watched.

```ts
// playwright.config.ts
use: {
  browserName: "chromium",
  headless: false,
},
```

---

## Guideline 2: Feature by feature, one JavaScript script per feature

- The application is tested **feature by feature**.
- **A separate test script for each feature**, written in **JavaScript**.
- Running one script tests only that feature.

Example:

| Feature | Script |
|---|---|
| Login & registration | `auth.spec.js` |
| Products | `products.spec.js` |
| Sales invoices (POS) | `invoices.spec.js` |
| … | … |

```bash
npx playwright test products.spec.js      # only the product feature
```

---

## Guideline 3: Each feature with real demo data

Each feature is tested with **demo data that looks exactly like a real shop's** (e.g. "Miniket Rice 5kg", "Jamal Uddin", "Shop rent"), not made-up or meaningless names.
Every part of the project is covered by this data: business, categories, attributes, products, stock, customers, payments, returns, expenses and reports.

Data creation order (all through the UI):

| Step | Task | Minimum |
|---|---|---|
| 1 | Registration: open a new shop → create one **Admin** account | 1 Admin |
| 2 | Add **Managers** from that Admin | 2 people |
| 3 | Add **Salesmen** from that Admin | 2 people |
| 4 | **Menu access** for users: give, remove, restore to role default — and each logs in to verify they only see their own menus | 4 users |
| 5 | **Categories** (for products) | 10 |
| 6 | **Attributes** (Unit, Color, Size, Weight) | 10 |
| 7 | **Business settings**: name, phone, email, address, VAT, Lowest quantity, logo | whole form |
| 8 | **Expense categories** | 10 |
| 9 | **Products**: create, then update / edit, try delete | 10 |
| 10 | **Stock**: stock-in (FIFO layers), then update / edit and all other stock actions | 10 |
| 11 | **Customers**: add, edit, delete | 10 people |
| 12 | **Sales (invoices)**: sales with different customers & products | 5–7 |
| 13 | **Customer payments**: full, partial, kept as due, collected later | on several invoices |
| 14 | **Returns**: both Restock and Wastage | 2–3 |
| … | (remaining steps added later) | |

> Returns and payments depend on sales, so they come after sales.

### Realistic 5–7 days of use, like a real person

Not just creating each thing once and moving on. The test should run as if **a real user has been using Stock-Bin for 5–7 days**:
in those days, as much data entry and as many kinds of actions (sales, dues, collections, returns, fixing mistakes, deletes) as would naturally happen in a shop — exactly that many.
The "minimum" numbers above are only a floor.

---

## Guideline 4: Folder: scripts and day-based demo data

- All Playwright scripts written feature-by-feature live in **`Project_FrontEnd_Test_Automation/scripts/`**, in folders by day `day-1` … `day-5`; one `.spec.js` per feature per day, with data in `data/day-N/<feature>.json`.
- The real demo data lives in a separate folder inside this folder: **`data/`**.
- To express the 5-day usage (Guideline 3), `data/` contains **5 folders: `day-1` … `day-5`**. Each day holds only the data that would be entered or happen in the shop that day.
- Scripts don't hand-write data; they read from these folders; days 1 through 5 run in order.
- The whole run is **for one business, one Admin user**: registration on day 1, then every day in that same shop.

```
Project_FrontEnd_Test_Automation/
├── frontend-test-automation-guide.md
├── playwright.config.js
├── scripts/                scripts by feature (Guideline 2), grouped by day
│   ├── day-1/              auth.spec.js, users.spec.js, products.spec.js, binova.spec.js …
│   ├── day-2/              invoices.spec.js, payments.spec.js …
│   ├── day-3/
│   ├── day-4/
│   └── day-5/              … checks.spec.js (dashboard & report reconciliation)
└── data/
    ├── day-1/              registration, users, setup, first products & stock …
    ├── day-2/
    ├── day-3/
    ├── day-4/
    └── day-5/
```

The data has been created: `data/day-1` … `data/day-5` each have a separate JSON per feature (e.g. `products.json`, `invoices.json`), plus a logo on day 1.
File structure, date rules and the day-by-day story: [`data/README.md`](data/README.md).

---

## Guideline 5: Language JavaScript (not TypeScript)

- All feature-by-feature test scripts are **Playwright + JavaScript**. Not TypeScript.
- File names are `.js`: tests `*.spec.js`, config `playwright.config.js`, helper functions `*.js`.
- Tests are written with Playwright's own test runner: `test` and `expect` from `@playwright/test`.

```js
// products.spec.js
const { test, expect } = require("@playwright/test");

test("Create product", async ({ page }) => {
  await page.goto("/products");
  // ...
});
```

```bash
npx playwright test                    # all features
npx playwright test products.spec.js   # one feature
```

---

## Guideline 6: Run like a human (not like a robot)

Tests run like an experienced, fast data-entry operator. All behavior lives in one place: `scripts/lib/human.js`; scripts never call `fill` / `click()` / `goto` directly.

| Behavior | How |
|---|---|
| Typing | character by character, different speed per character (35–95 ms); a little pause after words & punctuation, occasional sudden stops |
| Typos | only in names, titles, addresses, notes — sometimes a neighboring key → Backspace → fix; never in email, password, money, phone, or search |
| Mouse | before clicking, move step by step toward the button (not straight to the middle), hover, then click |
| Pauses | scanning a new page / dialog, hesitating in dropdowns, reviewing the form once before submit, a little scrolling in lists / reports |
| Speed | `HUMAN_SPEED=1` normal (default), `2` twice as fast, `0` disables human behavior; `HUMAN_TYPOS=0` disables typos |

```bash
npm run day1                      # normal human speed
HUMAN_SPEED=2 npm run day2        # a bit faster
```

---

## Guideline 7: A single Chromium window

- The whole automation opens **a single Chromium window** (on first run, maximized); every test of days 1 through 5 runs in the same tab of that window, one after another.
- The window is **not closed** when a test or day ends; the next day's run continues there, and the Admin login persists too (profile `.state/chrome-profile`).
- To view as another user (e.g. a Manager's sidebar): log out in the same window → log in as that user → back to Admin (`asUser`).
- Scripts get `test`, `expect` from `scripts/lib/fixture.js`; no script opens its own browser / window.

```bash
npm run day1            # opens the window if absent, then all work happens there
npm run day2            # in the same window
npm run browser:close   # close the window at the very end
```
