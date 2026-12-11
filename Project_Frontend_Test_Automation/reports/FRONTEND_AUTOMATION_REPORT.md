# Binova — Frontend Test Automation Report

**Status: ✅ COMPLETE — 155/155 tests passing** (full `npm run days` run, ~48 min)

 guide doc: `ফ্রন্টইন্ড টেস্ট অটোমেশন গাইড লাইন.md` — প্রতিটা guide step automation-e cover করা।

---

## ১. কী কী cover করা (guide step অনুযায়ী)

| Day | Spec files | Guide coverage | Tests |
|---|---|---|---|
| day-1 | `01-auth` … `08-payment-methods` | Step ১–৮: register/Admin, ২ Manager + ২ Salesman, menu access give/take/reset + প্রতিটা user নিজের login-এ sidebar verify, ১০ categories, attributes (Unit/Color/Size/Weight), business settings + logo, expense categories, payment methods | ~69 |
| day-2 | `01-products`, `02-stock` | Step ৯–১০: ১৩টা product CRUD + FIFO stock layers (in ×2/product, edit, delete+re-stock) | 29 |
| day-3 | `01-customers`, `02-invoices` | Step ১১–১২: ১০ customers + edit/delete, ৭ invoices (walk-in, named, due, payFullAtSale) + draft→edit→complete flow | 19 |
| day-4 | `01-payments`, `02-returns`, `03-expenses` | Step ১৩–১৪: payments (full/partial/due collect/edit/delete), ৩ returns (restock+wastage), ১২ expenses + edit/delete | 26 |
| day-5 | `01-collections`, `02-day5-activity`, `03-checks` | বাকি due collection (৩ জন), extra sales+expense, dashboard KPI/invoice/expense/reports/ledger/stock reconciliation | 12 |

**মোট: ১৭টা spec file, ১৫টা data JSON, 155টা test — সব green।**

---

## ২. Architecture

```
Project_Frontend_Test_Automation/
├── scripts/
│   ├── day-1 … day-5/        # guide step অনুযায়ী spec files
│   └── lib/
│       ├── app.js            # navigation, login/logout, ensureAdmin, forms, dialogs
│       ├── human.js          # human-like behavior (mouse path, typos, pauses, retries)
│       ├── browser.js        # single shared Chromium via CDP (port 9333)
│       ├── fixture.js        # test/expect + shared page fixture
│       ├── data.js           # day-N/data-*.json loader
│       └── close-browser.js  # cleanup
├── data/day-1 … day-5/       # test data (users, products, customers, invoices…)
├── reports/                  # এই ফাইল + reproductions
└── playwright.config.js      # auto-starts frontend dev server (port 3002)
```

- **একটাই Chromium window** (headed, CDP `localhost:9333`) — সব test same tab-এ চলে, তাই একটার পর একটা-ই চালানো যায় (parallel না)।
- Frontend dev server Playwright নিজে চালু করে; backend (FastAPI `127.0.0.1:8000`) + Postgres আগে থেকে running থাকতে হয়।
- প্রতিটা spec **idempotent** — re-run-এ duplicate create হয় না (search-check / "already exists" tolerance / state-verify path)।

---

## ৩. Running

```bash
# prerequisite: Postgres + backend running
cd Project_Backend
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# tests
cd Project_Frontend_Test_Automation
npm run day1   # … day5, অথবা
npm run days   # সবগুলো (~48 min)
npm run browser:close   # শেষে Chromium বন্ধ করতে
```

⚠️ Automation চলাকালীন ওই Chromium window-এ click করবেন না — page ভুল/state নষ্ট হতে পারে।

---

## ৪. যেসব real bug ধরা/ঠিক করা হয়েছে

### Test-side fixes
- `humanSelect` object pass-through, `sessionEmail` cache (redundant login/menu check বাদ), identity verify in login/ensureUser/asUser
- `humanClick` boundingBox retry (re-render detach flake)
- `humanType` verify-mismatch → evaluate-focus retry (toast overlay click block)
- `humanFill` Tab fallback; `logout` full retry loop
- `getByLabel("Note")` → `getByRole("textbox")` — **real bug**: textarea wrapped-in-label হলে তার value label-text-এ ঢুকে exact match ভাঙত (edit page-এ fail করত)
- Rina draft test-এ false-positive বন্ধ — "Mark complete" button চলে যাওয়া পর্যন্ত wait (invoice DB-তে confirmed `completed`)
- Categories rename — duplicate "Stationery & Gifts" state handle করে (delete → clean end-state)
- Day-5 KPI expectations corrected (9 completed/0 drafts, 9 customers, ৳46,669 expenses)

### Frontend bug fix (`Project_Frontend`)
- **Dashboard period contract mismatch**: `PeriodSelect` পাঠাত `this_week`/`this_month`, কিন্তু backend `/dashboard/summary` শুধু `today|week|month` নিত (অন্যান্য মান → 422), আর initial load-এ UI "This month" দেখিয়ে data দিত "Today"-এর। এখন options `today/week/month`, default `month`, আর `dashboard/page.tsx` পাঠায় `params.period ?? "month"`।

---

## ৫. পরিচিত সীমাবদ্ধতা (non-blocking)

- Stock spec-এ full re-run-এ আগের layer-গুলোর উপর নতুন layer যোগ হয় (idempotency guard নেই) — assertions ভাঙে না, তবে stock history জমে যায়।
- Menu-permissions spec-এ প্রতি user-এ আলাদা login/logout লাগে (guide step ৪-এর জন্য unavoidable) — `sessionEmail` cache-এর কারণে same-user transition-এ আর login হয় না।
- `ExpenseCategoryFormDialog` status select-এ stale-prop issue (read-only review-এ ধরা, fix হয়নি — test-এ block করে না)।

---

## ৬. Test data summary

- Admin: `rahim@rahmangeneral.com` / shop "Rahman General Store"
- Staff: karim@, nasrin@ (managers), sumon@, faruk@ (salesmen)
- ১৩ products, ১৫ stock layers/product×2, ১০ customers (১ জন delete-marked), ৯ completed + 0 draft invoices, ৩ payments edit/delete cycle, ৩ returns, ১৩ expenses
