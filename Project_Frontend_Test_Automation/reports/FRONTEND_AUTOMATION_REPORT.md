# Binova — Frontend Test Automation Report

**Status: ✅ COMPLETE — 155/155 tests passing** (full `npm run days` run, ~48 min)

Guide doc: `frontend-test-automation-guide.md` — every guide step is covered by automation.

---

## 1. What is covered (by guide step)

| Day | Spec files | Guide coverage | Tests |
|---|---|---|---|
| day-1 | `01-auth` … `08-payment-methods` | Steps 1–8: register/Admin, 2 Managers + 2 Salesmen, menu access give/take/reset + each user verifies their own sidebar after login, 10 categories, attributes (Unit/Color/Size/Weight), business settings + logo, expense categories, payment methods | ~69 |
| day-2 | `01-products`, `02-stock` | Steps 9–10: 13 product CRUD + FIFO stock layers (in ×2/product, edit, delete+re-stock) | 29 |
| day-3 | `01-customers`, `02-invoices` | Steps 11–12: 10 customers + edit/delete, 7 invoices (walk-in, named, due, payFullAtSale) + draft→edit→complete flow | 19 |
| day-4 | `01-payments`, `02-returns`, `03-expenses` | Steps 13–14: payments (full/partial/due collect/edit/delete), 3 returns (restock+wastage), 12 expenses + edit/delete | 26 |
| day-5 | `01-collections`, `02-day5-activity`, `03-checks` | Remaining due collection (3 people), extra sales+expense, dashboard KPI/invoice/expense/reports/ledger/stock reconciliation | 12 |

**Total: 17 spec files, 15 data JSON files, 155 tests — all green.**

---

## 2. Architecture

```
Project_Frontend_Test_Automation/
├── scripts/
│   ├── day-1 … day-5/        # spec files by guide step
│   └── lib/
│       ├── app.js            # navigation, login/logout, ensureAdmin, forms, dialogs
│       ├── human.js          # human-like behavior (mouse path, typos, pauses, retries)
│       ├── browser.js        # single shared Chromium via CDP (port 9333)
│       ├── fixture.js        # test/expect + shared page fixture
│       ├── data.js           # day-N/data-*.json loader
│       └── close-browser.js  # cleanup
├── data/day-1 … day-5/       # test data (users, products, customers, invoices…)
├── reports/                  # this file + reproductions
└── playwright.config.js      # auto-starts frontend dev server (port 3002)
```

- **A single Chromium window** (headed, CDP `localhost:9333`) — all tests run in the same tab, so they run one after another (no parallelism).
- Playwright starts the frontend dev server itself; the backend (FastAPI `127.0.0.1:8000`) + Postgres must already be running.
- Every spec is **idempotent** — reruns don't create duplicates (search-check / "already exists" tolerance / state-verify path).

---

## 3. Running

```bash
# prerequisite: Postgres + backend running
cd Project_Backend
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# tests
cd Project_Frontend_Test_Automation
npm run day1   # … day5, or
npm run days   # all of them (~48 min)
npm run browser:close   # to close Chromium at the end
```

⚠️ Do not click inside that Chromium window while automation is running — it can break the page/state.

---

## 4. Real bugs caught/fixed

### Test-side fixes
- `humanSelect` object pass-through, `sessionEmail` cache (removes redundant login/menu checks), identity verify in login/ensureUser/asUser
- `humanClick` boundingBox retry (re-render detach flake)
- `humanType` verify-mismatch → evaluate-focus retry (toast overlay click block)
- `humanFill` Tab fallback; `logout` full retry loop
- `getByLabel("Note")` → `getByRole("textbox")` — **real bug**: when a textarea is wrapped in a label, its value leaks into the label text and breaks exact match (was failing on the edit page)
- Rina draft test false-positive fixed — wait until the "Mark complete" button is gone (invoice confirmed `completed` in DB)
- Categories rename — handles the duplicate "Stationery & Gifts" state (delete → clean end-state)
- Day-5 KPI expectations corrected (9 completed/0 drafts, 9 customers, ৳46,669 expenses)

### Frontend bug fix (`Project_Frontend`)
- **Dashboard period contract mismatch**: `PeriodSelect` sent `this_week`/`this_month`, but the backend `/dashboard/summary` only accepts `today|week|month` (other values → 422), and on initial load the UI showed "This month" while serving "Today" data. Now the options are `today/week/month`, default `month`, and `dashboard/page.tsx` sends `params.period ?? "month"`.

---

## 5. Known limitations (non-blocking)

- The stock spec adds new layers on top of old ones on a full rerun (no idempotency guard) — assertions don't break, but stock history piles up.
- The menu-permissions spec needs a separate login/logout per user (unavoidable for guide step 4) — due to the `sessionEmail` cache, same-user transitions don't log in again.
- `ExpenseCategoryFormDialog` status select has a stale-prop issue (found in read-only review, not fixed — doesn't block tests).

---

## 6. Test data summary

- Admin: `rahim@rahmangeneral.com` / shop "Rahman General Store"
- Staff: karim@, nasrin@ (managers), sumon@, faruk@ (salesmen)
- 13 products, 15 stock layers/product×2, 10 customers (1 delete-marked), 9 completed + 0 draft invoices, 3 payments edit/delete cycle, 3 returns, 13 expenses
