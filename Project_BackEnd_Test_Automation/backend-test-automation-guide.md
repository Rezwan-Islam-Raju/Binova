# Backend Test Automation Guideline

Rules for testing all **105 APIs** of the Binova backend, step by step, against a running server with a **Node.js client**.
Just as a human tester runs APIs one by one in Postman and compares requests & responses, this client works the same way:
it drives the APIs in the natural order of a real business using **realistic demo data** for a shop, verifies every response,
and finally produces a **summary report**.
If an API does not work correctly, the report flags it with the reason.

---

## 1. Goal

- Run every one of the 105 APIs at least once — none skipped.
- Not just successful responses, but also **negative cases**: bad input, no permission, duplicates, insufficient stock, etc.
- Check every response's status code, format, fields and **calculated numbers**.
- One command runs the whole suite; if one API fails, the rest keep running.
- At the end, a Markdown and a JSON report listing every API's result and every problem in detail.

**What this is not:** it is not a replacement for the backend's `pytest` tests. `pytest` tests from inside the code.
This client tests from outside, exactly the way the frontend will call the API, against a running server (local, staging or production).

---

## 2. Technology

| Aspect | Decision | Reason |
|---|---|---|
| Runtime | Node.js 22 or newer | Built-in `fetch`, `FormData`, `Blob` |
| External packages | **None** | Runs without `npm install`, no version hassles |
| Modules | ES Modules (`"type": "module"`) | Modern `import` / `export` |
| Config | `.env` file (Node's `--env-file`) | Secrets never live in code |
| Contract | The backend's `openapi.json` | Whether every response matches the API documentation |

---

## 3. Folder Structure

All code lives inside this `Project_BackEnd_Test_Automation` folder.

```
Project_BackEnd_Test_Automation/
├── backend-test-automation-guide.md     # this file
├── package.json                         # npm scripts (no dependencies)
├── .env.example                         # sample config
├── .gitignore                           # .env, reports/
├── run.js                               # entry point: runs all steps in order, then reports
│
├── src/                                 # test engine
│   ├── config.js                        # reads .env, defaults
│   ├── client.js                        # HTTP client: sends requests, times them, records every call
│   ├── runner.js                        # runs steps, keeps checks, pass / fail / skip
│   ├── contract.js                      # validates response shape against openapi.json
│   ├── endpoints.js                     # list of all 105 APIs (for coverage matching)
│   ├── oracle.js                        # computes expected values itself: FIFO, VAT, Due, profit, stock
│   ├── money.js                         # money math & rounding (ROUND_HALF_UP like the backend)
│   ├── dates.js                         # "today" in Asia/Dhaka, today / week / month periods
│   ├── otp.js                           # reads the password-reset OTP from server logs
│   └── report.js                        # builds the Markdown & JSON report
│
├── data/
│   ├── demo-data.js                     # shop, users, products, stock, customers, invoices, expenses
│   └── files.js                         # small PNG & JPG for uploads (generated in code)
│
├── suites/                              # steps in business order (see section 7 below)
│   ├── _helpers.js                      # builds invoice bodies, totals matching, menu tree
│   ├── 01-system.js
│   ├── 02-auth-register.js
│   ├── 03-business-settings.js
│   ├── 04-users.js
│   ├── 05-menus.js
│   ├── 06-attributes.js
│   ├── 07-categories.js
│   ├── 08-products.js
│   ├── 09-stock.js
│   ├── 10-customers-methods.js
│   ├── 11-invoices.js
│   ├── 12-payments.js
│   ├── 13-returns.js
│   ├── 14-expenses.js
│   ├── 15-dashboard.js
│   ├── 16-reports.js
│   ├── 17-security.js
│   ├── 18-password-reset.js
│   └── 19-logout.js
│
└── reports/                             # report of each run (not committed to git)
    ├── latest.md                        # latest summary report
    ├── latest.json
    └── 2026-11-13-23-07-36/ …           # a copy per run (UTC time)
```

---

## 4. How to Run

```bash
cd Project_BackEnd_Test_Automation
cp .env.example .env              # change BASE_URL if needed
npm test                          # run the whole suite
npm test -- --only=invoices       # run only one part (with its required earlier steps)
npm test -- --verbose             # print every request & response to the console
```

The backend must be running first (`docker compose up -d` in `Project_Backend`).

**`.env` values**

| Name | Default | Purpose |
|---|---|---|
| `BASE_URL` | `http://localhost:8000` | Which server is tested |
| `OPENAPI_FILE` | `../Project_Backend/docs/openapi.json` | Contract file. If the server's `/openapi.json` is open, that is preferred |
| `OTP_SOURCE` | `docker` | `docker` = Compose logs; `file` = local backend log; `skip` = skip the OTP steps |
| `OTP_LOG_FILE` | `reports/backend.log` | Redirected backend log when `OTP_SOURCE=file` |
| `BACKEND_DIR` | `../Project_Backend` | Folder where `docker compose logs` runs |
| `SLOW_MS` | `1000` | Requests slower than this get a "slow" warning in the report |
| `REPORT_DIR` | `reports` | Where reports are kept |

If the server's `/openapi.json` is not found, `OPENAPI_FILE` is used; if that is also missing, `data/openapi.json` is used.
When the backend API contract changes, the bundled OpenAPI snapshot must be regenerated too.

When running local Uvicorn without Docker, set `OTP_SOURCE=file` in the runner's `.env` and redirect the backend's stdout/stderr to `OTP_LOG_FILE`. PowerShell example:

```powershell
$log = "C:\path\to\Project_BackEnd_Test_Automation\reports\backend.log"
Push-Location "C:\path\to\Project_Backend"
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 *> $log
```

Run `npm test` in another terminal. Delete the OTP-containing log file when the test finishes.

**Repeated runs:** each run registers a new business (the email contains a time marker), so old data does not need cleaning,
and previous runs' data never leaks into the current run's figures. It can run against any database, empty or old.

**Be careful in Production:** this client creates real data (businesses, invoices, etc.). On a production server run it only against a separate test database.
In production OTPs go by email, so use `OTP_SOURCE=skip` there.

---

## 5. How the Tests Work

### 5.1 Step

A step is like one request & its test in Postman. Each step has an id (e.g. `11.04`), a name, and one or more API calls.

```js
step("11.04", "Complete invoice: stock deducted FIFO", async (t) => {
  const res = await t.post(`/invoices/${ctx.invoice1.id}/complete`, { token: ctx.admin, expect: 200 });
  t.eq("status", res.body.status, "completed");
  t.money("COGS (FIFO)", res.body.cost_of_goods, oracle.invoice("INV-1").cogs);
});
```

- **Soft checks:** if one check fails, the rest of the step's checks still run, so all problems in a step are visible at once.
- **Dependencies:** a step whose required data was not created by an earlier step (e.g. product creation failed) is **skipped**, with the reason.
- **No step stops:** even a server crash or network error is recorded as a failure and the next step continues.

### 5.2 Automatic checks on every request

These are checked by the client itself; they do not need to be written per call:

| # | Check | On failure |
|---|---|---|
| 1 | Is the status code the expected one (`expect`) | ❌ |
| 2 | Is `Content-Type` correct (JSON / PDF / Excel) | ❌ |
| 3 | Does the response shape match `openapi.json`: required fields, types, enums, `null` | ❌ |
| 4 | On errors, is the common format `{"error": {"code", "message", "details"}}` present | ❌ |
| 5 | On errors, did the expected `code` arrive (e.g. `insufficient_stock`) | ❌ |
| 6 | Are money fields strings with exactly 2 decimals (`"1250.00"`) | ❌ |
| 7 | Is the response time under `SLOW_MS` | ⚠ warning |
| 8 | Does a PDF file start with `%PDF`, an Excel file with `PK` | ❌ |

### 5.3 Business checks (Oracle)

The client does not blindly accept the server's math. `oracle.js` computes expected values separately, in its own code:

- **Invoice:** `line_total = qty × price − line discount` → `sub_total` → `taxable = sub − invoice discount` → `VAT = taxable × rate ÷ 100` → `grand_total`
- **FIFO:** how much is deducted from which layer (oldest date first), and the COGS from it
- **Returns:** per-unit return value `line_total ÷ qty × grand_total ÷ sub_total`; returned from the last allocation first; Restock goes back to that layer
- **Due & payment status:** `due = grand − return − (paid − refund)`; `unpaid` / `partial` / `paid` / `settled`
- **Stock:** current stock & low-stock per product
- **Customers:** Total Sale / Paid / Due
- **Dashboard & reports:** Sales, VAT, Revenue, COGS, Gross Profit, Returns, Wastage, Expense, Net Profit

Then they are compared with the server's responses. Money is matched exactly to the paisa; only Revenue allows a 0.01 difference
(the server's division math adds before rounding).

### 5.4 Coverage

`endpoints.js` lists all 105 APIs. Which API each call hit is derived by matching path templates (`/invoices/{invoice_id}`).
At the end, any API never called appears in the report as **"not tested"**. If the server's `openapi.json` has new APIs outside the list, that also appears as a warning.

---

## 6. Demo Data

A grocery shop in Mirpur, Dhaka. Names are in English because the PDF font has no Bengali glyphs.
Each run adds a time marker (e.g. `1763094000`) to the email so it can be run repeatedly. Dates are computed from "today" (Asia/Dhaka).

### 6.1 Business & Users

| Item | Value |
|---|---|
| Business | Rahman General Store · House 12, Road 3, Mirpur 10, Dhaka · 01711-234567 · rahman.store@gmail.com |
| Settings | VAT 5%, Lowest Quantity 10, Currency BDT, Invoice Type standard |
| Admin (owner) | Abdur Rahman · `rahman.{RUN}@binova-demo.com` · `Rahman@2026` |
| Manager | Karim Hossain · `karim.{RUN}@binova-demo.com` |
| Salesman | Sumon Ahmed · `sumon.{RUN}@binova-demo.com` |
| Temporary (will be deleted) | Nadia Islam · Salesman |
| Second business | Karim Pharmacy (for multi-tenant checks) |

### 6.2 Attributes & Categories

| Kind | Values |
|---|---|
| Units | pcs, kg, litre, packet |
| Colors | Red, Green, Blue (+ temporary Purple, will be deleted) |
| Sizes | Small, Medium, Large |
| Weights | 250g, 500g, 1kg, 5kg |
| Categories | Rice & Grains, Cooking Oil, Beverages, Personal Care, Snacks (+ temporary Seasonal Items) |

### 6.3 Products & Stock (FIFO layers)

| Code | Product | Category | Unit | Sales price | Stock layers (oldest first) |
|---|---|---|---|---|---|
| PRD-0001 | Miniket Rice 5kg | Rice & Grains | packet | 450 | 20 @ 400 (10 days ago), 30 @ 410 (3 days ago) |
| PRD-0002 | Soybean Oil 1L | Cooking Oil | litre | 190 | 40 @ 170, 20 @ 175 |
| PRD-0003 | Mango Juice 250ml | Beverages | pcs | 30 | 100 @ 22 |
| PRD-0004 | Beauty Soap 100g | Personal Care | pcs | 60 | 50 @ 45 |
| PRD-0005 | Potato Chips 50g | Snacks | packet | 20 | 8 @ 14 (low stock from the start) |
| PRD-0006 | Red Lentil 1kg | Rice & Grains | kg | 140 | 25 @ 120 |
| PRD-0007 | Sample Item | Snacks | pcs | 10 | temporary, will be deleted |

Temporary layer: Red Lentil 5 @ 118 → edit to 6 → delete.

### 6.4 Customers & Payment Methods

| Customer | Phone |
|---|---|
| Jamal Uddin | 01712345678 |
| Farida Begum | 01819876543 |
| Habib Traders | 01911223344 |
| Test Customer | 01500000000 (temporary, will be deleted) |
| Walk-in Customer | created automatically at registration |

Payment methods: default Cash, bKash, Card; new Nagad; temporary Cheque (rename → delete).

### 6.5 Sales, Payments & Returns (with expected math)

**INV-1 · Jamal Uddin**: first a Draft with only Rice 20, then edited to final.

| Line | Math |
|---|---|
| Rice 22 × 450 − 100 discount | 9,800.00 |
| Oil 5 × 190 | 950.00 |
| Sub Total / Invoice discount / Taxable | 10,750.00 / 200.00 / 10,550.00 |
| VAT 5% / **Grand Total** | 527.50 / **11,077.50** |
| COGS (FIFO) | Rice 20×400 + 2×410 = 8,820; Oil 5×170 = 850 → **9,670.00** |
| Payments | bKash 5,000 → `partial`, Due 6,077.50 → edit payment to 6,000 → Due 5,077.50 → Cash 5,077.50 → `paid` |

**INV-2 · Farida Begum**

| Line | Math |
|---|---|
| Juice 24 × 30 + Soap 6 × 60 + Chips 4 × 20 | 720 + 360 + 80 = 1,160.00 |
| VAT / **Grand Total** | 58.00 / **1,218.00** |
| COGS | 528 + 270 + 56 = **854.00** |
| Payment | Cash 1,218 → `paid` |
| Return | Juice 4 Restock; per unit 30 × 1218 ÷ 1160 = 31.50 → **126.00**. Due is 0, so the whole amount is a Refund (Cash) → `settled`. Without a refund method it first fails with 422 `refund_method_required` |

**INV-3 · Walk-in Customer** (no customer_id): Lentil 2 + Soap 1 = 340, VAT 17, **Grand 357.00**, COGS 285.00, fully paid by Card.

**INV-4 · Habib Traders**

| Line | Math |
|---|---|
| Oil 10 × 190 + Lentil 5 × 140 | 1,900 + 700 = 2,600.00 |
| VAT / **Grand Total** | 130.00 / **2,730.00** |
| COGS | Oil 10×170 (from the remainder of the first layer) + Lentil 5×120 = **2,300.00** |
| Payment | Nagad 1,000 → `partial`, Due 1,730.00 |
| Return | Lentil 1 Wastage; per unit 140 × 2730 ÷ 2600 = **147.00**, deducted from Due → Due **1,583.00**; loss 120.00 |

**Other invoices:** Chips 100 Draft (Complete gives 409 `insufficient_stock`, then deleted);
Juice 2 Draft (deleted); Farida's Soap 2 Draft (left in place, dashboard `draft_invoices = 1`).

### 6.6 Expenses

| Category | Expense | Date |
|---|---|---|
| Shop Rent | November shop rent · 15,000.00 | today |
| Electricity Bill | DESCO prepaid recharge · 2,350.50 | today |
| Staff Salary | (no expense) | |
| Transport | Rice delivery van · 450.00 | yesterday |
| Miscellaneous (temporary) | Tea & snacks 120 → edit to 150 → delete | today |

### 6.7 End-of-day expected results (dashboard, `period=today`)

| Field | Expected |
|---|---|
| sales | 11,077.50 + 1,218 + 357 + 2,730 = **15,382.50** |
| vat_collected | **732.50** |
| revenue | 10,550 + 1,040 + 340 + 2,460 = **14,390.00** |
| cost_of_goods | 9,670 + 766 + 285 + 2,180 = **12,901.00** |
| gross_profit | **1,489.00** |
| returns / wastage_loss | **273.00** / **120.00** |
| expenses | **17,350.50** (excluding yesterday's 450) |
| net_profit | 1,489 − 17,350.50 − 120 = **−15,981.50** |
| completed_invoices / draft_invoices / customers | **4 / 1 / 3** |
| customer_due | **1,583.00** |

Final stock: Rice 28, Oil 45, Juice 80, Soap 43, **Chips 4 (low stock)**, Lentil 18.

These numbers are written here for understanding. They are not hardcoded in the code — `oracle.js` computes them itself from the demo data.
As a result, changing the demo data keeps the checks correct.

---

## 7. Test Order (19 steps, 105 APIs)

The tests run in the same order a new shop owner would use the software.
In the tables, **★** in the **API** column means this is the first time that API is tested in this step. The "Expectation" column has the status code and key checks.

### Step 01 · System

| # | API | Request | Expectation |
|---|---|---|---|
| 01.01 | ★ `GET /health` | | 200, `status=ok`, `database=ok` |

### Step 02 · Registration & Login

| # | API | Request | Expectation |
|---|---|---|---|
| 02.01 | ★ `POST /auth/register` | Abdur Rahman | 201, token, `role=admin` |
| 02.02 | `POST /auth/register` | same email | 409 `email_taken` |
| 02.03 | `POST /auth/register` | bad email, short password | 422 `validation_error`, field names in `details` |
| 02.04 | ★ `POST /auth/login` | wrong password | 401 `invalid_credentials` |
| 02.05 | `POST /auth/login` | correct | 200, `expires_in > 0` |
| 02.06 | ★ `GET /auth/me` | with token | 200, 15 menus |
| 02.07 | `GET /auth/me` | no token / wrong token | 401 `not_authenticated` / `invalid_token` |
| 02.08 | `POST /auth/register` | Karim Pharmacy (second business) | 201 |

### Step 03 · Business Settings

| # | API | Request | Expectation |
|---|---|---|---|
| 03.01 | ★ `GET /business-settings` | | 200, registration defaults |
| 03.02 | ★ `PUT /business-settings` | Rahman General Store, VAT 5, Lowest 10 | 200, values saved, same on re-GET |
| 03.03 | `PUT /business-settings` | VAT 150 | 422 |
| 03.04 | ★ `POST /business-settings/logo` | PNG | 200, has `logo_url`, file downloads from the URL |
| 03.05 | `POST /business-settings/logo` | `.txt` file | 415 `unsupported_file_type` |
| 03.06 | ★ `DELETE /business-settings/logo` | | 200, `logo_url=null` |
| 03.07 | `POST /business-settings/logo` | PNG again (to show logo on PDF) | 200 |

### Step 04 · Users & Roles

| # | API | Request | Expectation |
|---|---|---|---|
| 04.01 | ★ `GET /roles` | | 200, admin / manager / salesman |
| 04.02 | ★ `POST /users` | Karim (manager), Sumon (salesman), Nadia (salesman) | 201 each |
| 04.03 | `POST /users` | same email | 409 `email_taken` |
| 04.04 | ★ `GET /users` | `?role=salesman`, `?search=karim` | 200, filters work, `meta.total` correct |
| 04.05 | ★ `GET /users/{id}` | Karim | 200 |
| 04.06 | ★ `PATCH /users/{id}` | rename Nadia | 200 |
| 04.07 | ★ `PATCH /users/{id}/status` | Nadia inactive | 200; Nadia login → 403 `user_inactive` |
| 04.08 | `PATCH /users/{id}/status` | deactivate yourself | 409 `cannot_change_self` |
| 04.09 | ★ `DELETE /users/{id}` | Nadia | 204; GET again → 404 |
| 04.10 | ★ `GET /users/me` | Sumon's token | 200 |
| 04.11 | ★ `PATCH /users/me` | rename Sumon | 200 |
| 04.12 | ★ `POST /users/me/change-password` | wrong current password | 400 `wrong_password` |
| 04.13 | `POST /users/me/change-password` | correct | 200; old password login 401, new one 200 |
| 04.14 | `GET /users` | Sumon (not Admin) | 403 `admin_only` |

### Step 05 · Menu Permissions

| # | API | Request | Expectation |
|---|---|---|---|
| 05.01 | ★ `GET /menus` | | 200, tree, 15 total |
| 05.02 | ★ `GET /role-default-menus/{role}` | salesman, manager, admin | 5 / 12 / 15 |
| 05.03 | ★ `GET /users/{id}/menus` | Sumon | 200, salesman's default 5 |
| 05.04 | `GET /products`, `POST /products` | Sumon (has Sales invoices, not Products) | list 200 (to search for invoices), create 403 `menu_access_denied` |
| 05.05 | ★ `PUT /users/{id}/menus` | add Products to Sumon | 200; now `GET /products/{id}` is not 403 (unknown id → 404) |
| 05.06 | `PUT /users/{id}/menus` | non-existent menu id | 422 `menu_not_found` |

### Step 06 · Attributes

| # | API | Request | Expectation |
|---|---|---|---|
| 06.01 | ★ `POST /attributes/{type}` | units, colors, sizes, weights (section 6.2) | 201 each |
| 06.02 | `POST /attributes/colors` | "red" (lowercase, Red exists) | 409 `name_taken` |
| 06.03 | `POST /attributes/flavours` | wrong type | 422 |
| 06.04 | ★ `GET /attributes/{type}` | all four types, `?search=` | 200, correct counts |
| 06.05 | ★ `PATCH /attributes/{type}/{id}` | Purple → Violet | 200 |
| 06.06 | ★ `DELETE /attributes/{type}/{id}` | Violet | 204 |

### Step 07 · Categories

| # | API | Request | Expectation |
|---|---|---|---|
| 07.01 | ★ `POST /categories` | 6 categories | 201, `position` increases in order |
| 07.02 | `POST /categories` | "snacks" | 409 `name_taken` |
| 07.03 | ★ `GET /categories` | | 200, ordered by `position` |
| 07.04 | ★ `GET /categories/{id}` | | 200 |
| 07.05 | ★ `PATCH /categories/{id}` | Seasonal Items → Eid Specials | 200 |
| 07.06 | ★ `PUT /categories/reorder` | Beverages first | 200, new order |
| 07.07 | ★ `POST /categories/{id}/image` | JPG | 200, `image_url` |
| 07.08 | ★ `DELETE /categories/{id}/image` | | 200, `image_url=null` |
| 07.09 | ★ `DELETE /categories/{id}` | Eid Specials | 204 |

### Step 08 · Products

| # | API | Request | Expectation |
|---|---|---|---|
| 08.01 | ★ `POST /products` | 7 products (section 6.3) | 201, codes PRD-0001 … PRD-0007, `stock=0` |
| 08.02 | `POST /products` | another business's category_id | 422 `invalid_reference` |
| 08.03 | ★ `GET /products` | `?category_id=`, `?search=rice`, `?per_page=3&page=2` | 200, filters & pagination correct |
| 08.04 | ★ `GET /products/{id}` | | 200 |
| 08.05 | ★ `PATCH /products/{id}` | Sample Item price 10 → 12 | 200 |
| 08.06 | ★ `PATCH /products/{id}/status` | inactive → active | 200 |
| 08.07 | ★ `PUT /products/reorder` | reverse the order of the first three | 200, only those three positions change |
| 08.08 | ★ `POST /products/{id}/image` | PNG | 200; a 3 MB file → 413 `file_too_large` |
| 08.09 | ★ `DELETE /products/{id}/image` | | 200 |
| 08.10 | ★ `DELETE /products/{id}` | Sample Item | 204 |
| 08.11 | `DELETE /categories/{id}` | a category that has products | 409 `category_has_products` |
| 08.12 | `DELETE /attributes/units/{id}` | a used unit | 409 `attribute_in_use` |

### Step 09 · Stock (FIFO)

| # | API | Request | Expectation |
|---|---|---|---|
| 09.01 | ★ `POST /stock/layers` | 10 layers (section 6.3) | 201, `remaining_quantity = quantity`, `is_locked=false` |
| 09.02 | `POST /stock/layers` | quantity 0 | 422 |
| 09.03 | ★ `GET /stock/layers` | `?product_id=` | 200, newest date first |
| 09.04 | ★ `GET /stock/layers/{id}` | | 200 |
| 09.05 | ★ `PATCH /stock/layers/{id}` | temporary layer 5 → 6 | 200 |
| 09.06 | ★ `DELETE /stock/layers/{id}` | temporary layer | 204 |
| 09.07 | ★ `GET /stock` | | 200, each product's stock matches the oracle |
| 09.08 | ★ `GET /stock/low` | | 200, only Potato Chips (8 ≤ 10) |

### Step 10 · Customers & Payment Methods

| # | API | Request | Expectation |
|---|---|---|---|
| 10.01 | ★ `POST /customers` | 4 customers (section 6.4) | 201, Totals 0 |
| 10.02 | `POST /customers` | Jamal's phone again | 409 `phone_taken` |
| 10.03 | ★ `GET /customers` | `?search=farida` | 200; Walk-in is in the list |
| 10.04 | ★ `GET /customers/{id}` | | 200 |
| 10.05 | ★ `PATCH /customers/{id}` | Test Customer's name | 200 |
| 10.06 | ★ `DELETE /customers/{id}` | Test Customer | 204 |
| 10.07 | `DELETE /customers/{id}` | Walk-in | 409 `walk_in_customer` |
| 10.08 | ★ `GET /payment-methods` | | 200, Cash / bKash / Card |
| 10.09 | ★ `POST /payment-methods` | Nagad, Cheque | 201 |
| 10.10 | ★ `PATCH /payment-methods/{id}` | Cheque → Bank Cheque, then inactive | 200 |
| 10.11 | ★ `DELETE /payment-methods/{id}` | Bank Cheque | 204 |
| 10.12 | `POST /payment-methods` | Sumon (not Admin) | 403 `admin_only` |

### Step 11 · Sales Invoices

| # | API | Request | Expectation |
|---|---|---|---|
| 11.01 | ★ `POST /invoices/preview` | INV-1's lines | 200, all totals match the oracle exactly; nothing saved |
| 11.02 | ★ `POST /invoices` | INV-1 Draft (Rice 20) | 201, `status=draft`, stock unchanged |
| 11.03 | ★ `PATCH /invoices/{id}` | INV-1 final lines | 200, Grand 11,077.50 |
| 11.04 | ★ `POST /invoices/{id}/complete` | INV-1 | 200, COGS 9,670.00, per-line COGS, stock reduced |
| 11.05 | `PATCH` / `DELETE /invoices/{id}` | Completed INV-1 | 409 `invoice_not_draft` |
| 11.06 | `PATCH /stock/layers/{id}` | a layer that was sold from | 409 `layer_locked` |
| 11.07 | `POST /invoices` | INV-2 with Sumon's token, then Complete | 201 / 200 (Salesman can sell) |
| 11.08 | `POST /invoices` | INV-3 without customer_id | 201, customer Walk-in |
| 11.09 | `POST /invoices` | INV-4 (Habib) → Complete | 201 / 200 |
| 11.10 | `POST /invoices` | Chips 100 → Complete | 409 `insufficient_stock`, `details.available = 4`; stock unchanged |
| 11.11 | ★ `DELETE /invoices/{id}` | that Draft and the Juice Draft | 204 |
| 11.12 | `POST /invoices` | inactive product / discount > line price / no lines | 422 `product_inactive` / `discount_too_large` / `validation_error` |
| 11.13 | `POST /invoices` | Farida's Soap 2 Draft (left in place) | 201 |
| 11.14 | ★ `GET /invoices` | `?status=completed`, `?customer_id=`, `?search=INV`, date | 200, counts correct |
| 11.15 | ★ `GET /invoices/{id}` | INV-1 | 200, with lines & payments |
| 11.16 | ★ `GET /invoices/{id}/pdf` | `standard`, `thermal` | 200, `application/pdf`, file starts with `%PDF` |

### Step 12 · Payments

| # | API | Request | Expectation |
|---|---|---|---|
| 12.01 | ★ `POST /payments` | INV-1 bKash 5,000 | 201, `partial`, Due 6,077.50 |
| 12.02 | `POST /payments` | above Due | 422 `amount_exceeds_due` |
| 12.03 | `POST /payments` | on a Draft invoice | 409 `invoice_not_payable` |
| 12.04 | `POST /payments` | on an inactive method | 422 `method_inactive` |
| 12.05 | ★ `PATCH /payments/{id}` | 5,000 → 6,000 | 200, Due 5,077.50 |
| 12.06 | `POST /payments` | INV-1 Cash 5,077.50; INV-2 Cash; INV-3 Card; INV-4 Nagad 1,000 | 201, `paid` / `paid` / `paid` / `partial` |
| 12.07 | `POST /payments` | a wrong 200-taka entry on INV-4 | 201 |
| 12.08 | ★ `DELETE /payments/{id}` | that 200-taka entry | 204, Due back to 1,730.00 |
| 12.09 | ★ `GET /payments` | `?invoice_id=`, `?payment_method_id=` | 200 |
| 12.10 | ★ `GET /payments/{id}` | | 200, with the invoice's current state |
| 12.11 | ★ `GET /customers/{id}/invoices` | Jamal | 200 |
| 12.12 | ★ `GET /customers/{id}/payments` | Jamal | 200, 2 payments |
| 12.13 | ★ `GET /customers/due` | | 200, only Habib, 1,730.00 |
| 12.14 | `DELETE /customers/{id}` | Jamal (has invoices) | 409 `customer_has_invoices` |
| 12.15 | `DELETE /payment-methods/{id}` | bKash (in use) | 409 `method_in_use` |

### Step 13 · Returns & Wastage

| # | API | Request | Expectation |
|---|---|---|---|
| 13.01 | ★ `GET /invoices/{id}/returnable-items` | INV-2 | 200, Juice 24 returnable, 31.50 per unit |
| 13.02 | ★ `POST /returns` | INV-2 Juice 4 Restock, without refund method | 422 `refund_method_required` |
| 13.02a | ★ `POST /returns/preview` | INV-2 Juice 4 Restock | 200, nothing saved (returnable still 24); money math identical to 13.03 (for the frontend return summary) |
| 13.03 | `POST /returns` | same, with Cash refund | 201, 126.00, Refund 126.00, `settled`, Juice stock 80 |
| 13.04 | `POST /returns` | INV-4 Lentil 1 Wastage | 201, 147.00 off Due, Due 1,583.00, stock does not increase |
| 13.05 | `POST /returns` | INV-4 Lentil 10 | 422 `quantity_exceeds_returnable` |
| 13.06 | `POST /returns` | on a Draft invoice | 409 `invoice_not_returnable` |
| 13.07 | ★ `GET /returns` | `?invoice_id=` | 200, 2, newest first |
| 13.08 | ★ `GET /returns/{id}` | | 200, with items & losses |
| 13.09 | ★ `GET /wastage` | | 200, Lentil 1, `total_loss = 120.00` |

### Step 14 · Expenses

| # | API | Request | Expectation |
|---|---|---|---|
| 14.01 | ★ `POST /expense-categories` | 5 categories (section 6.6) | 201 |
| 14.02 | ★ `GET /expense-categories` | all, `?status=active` | 200 |
| 14.03 | ★ `PUT /expense-categories/reorder` | Shop Rent first | 200 |
| 14.04 | ★ `PATCH /expense-categories/{id}` | Transport inactive | 200; adding an expense then → 422 `category_inactive`; back to active |
| 14.05 | ★ `POST /expenses` | 4 expenses (one with Karim the manager's token) | 201 |
| 14.06 | ★ `GET /expenses` | `?from=&to=` today, `?category_id=` | 200, `total_amount = 17350.50` (today, after the temporary one is deleted) |
| 14.07 | ★ `GET /expenses/{id}` | | 200 |
| 14.08 | ★ `PATCH /expenses/{id}` | Tea & snacks 120 → 150 | 200 |
| 14.09 | ★ `DELETE /expenses/{id}` | Tea & snacks | 204 |
| 14.10 | ★ `DELETE /expense-categories/{id}` | Miscellaneous (empty) → 204; Shop Rent → 409 `category_has_expenses` | |
| 14.11 | `DELETE /users/{id}` | Karim (created expenses) | 409 `user_has_records` |

### Step 15 · Dashboard

| # | API | Request | Expectation |
|---|---|---|---|
| 15.01 | ★ `GET /dashboard/summary` | `today` | 200, every number like section 6.7 (oracle) |
| 15.02 / 15.02b | `GET /dashboard/summary` | `week`, `month` | 200, yesterday's expense included in week / month |
| 15.03 | ★ `GET /dashboard/low-stock` | | Potato Chips, stock 4 |
| 15.04 | ★ `GET /dashboard/recent-invoices` | | including Drafts, newest first |
| 15.05 | ★ `GET /dashboard/due-customers` | | Habib Traders, 1,583.00 |
| 15.06 | ★ `GET /dashboard/recent-expenses` | | 3 expenses |

### Step 16 · Reports

Every report is fetched two ways: JSON (`period=this_month` and `from`/`to` = today) and `format=excel`.

| # | API | Expectation |
|---|---|---|
| 16.01 | ★ `GET /reports/sales` | today's row Sales 15,382.50; `totals` = sum of rows |
| 16.02 | ★ `GET /reports/profit-loss` | Revenue, COGS, Expense, Wastage, Net Profit match the dashboard |
| 16.03 | ★ `GET /reports/due` | only INV-4, Due 1,583.00 |
| 16.04 | ★ `GET /reports/stock` | each product's current stock matches the oracle |
| 16.05 | ★ `GET /reports/expenses` | sums per category |
| 16.06 | all reports `format=excel` | 200, Excel `Content-Type`, file starts with `PK`, filename has a date |
| 16.07 | `period=yesterday` (bad value) | 422 |

### Step 17 · Access & Multi-Tenancy

| # | Check | Expectation |
|---|---|---|
| 17.01 | GET Rahman Store's invoice, product, customer, payment, return, expense, layer, user with Karim Pharmacy's token | each 404 |
| 17.02 | Karim Pharmacy's list APIs (invoices, products, customers) | empty (only its own Walk-in) |
| 17.03 | Create an invoice with Karim Pharmacy's token using Rahman Store's product_id | 422 `invalid_reference` |
| 17.04 | Sumon (salesman) calling Expenses, Reports, Stock, Business Settings PUT | 403 |
| 17.05 | A few APIs without a token | 401 |

### Step 18 · Password Reset

| # | API | Request | Expectation |
|---|---|---|---|
| 18.01 | ★ `POST /auth/forgot-password` | non-existent email | 200, same message (cannot tell which exists) |
| 18.02 | `POST /auth/forgot-password` | Sumon's email | 200; the 4-digit OTP is read from the server log |
| 18.03 | ★ `POST /auth/verify-otp` | wrong OTP | 400 `otp_invalid` |
| 18.04 | `POST /auth/verify-otp` | correct OTP | 200, `reset_token` |
| 18.05 | ★ `POST /auth/reset-password` | new password | 200; login with new password 200, old one 401 |
| 18.06 | `POST /auth/reset-password` | same token again | 400 `reset_token_invalid` |

If `OTP_SOURCE=skip`, steps 18.02–18.06 are skipped and the report states the reason.

### Step 19 · Logout

| # | API | Request | Expectation |
|---|---|---|---|
| 19.01 | ★ `POST /auth/logout` | Admin | 200 |
| 19.02 | `GET /auth/me` | same token | 401 `token_revoked` |

**Coverage:** counting the ★ marks above, every one of the 105 APIs is hit at least once
(System 1, Auth 7, User 10, Menu 4, Settings 4, Attribute 4, Category 8, Product 9, Stock 7, Customer 8,
Payment Method 4, Invoice 8, Payment 5, Return 5, Expense Category 5, Expense 5, Dashboard 5, Report 5).

---

## 8. Report

### 8.1 Console

While running, each step prints one line:

```
✔ 11.04  Complete invoice: stock deducted FIFO              POST /invoices/{id}/complete   200   48ms
✘ 12.05  Edit payment                                       PATCH /payments/{id}           200   31ms
         └─ Due: expected 5077.50, got 6077.50
↷ 18.02  Read OTP                                           Skipped: OTP_SOURCE=skip
```

### 8.2 `reports/latest.md` (summary report)

1. **Header:** server, environment, version, start time, total duration, demo business email.
2. **Results at a glance:**

| | Total | ✅ Pass | ❌ Fail | ↷ Skip |
|---|---|---|---|---|
| APIs (105) | | | | not tested |
| Steps | | | | |
| Checks | | | | |

Final verdict: **all APIs OK ✅** or **N APIs have problems ❌**.

3. **Per module:** Auth, Users … Reports, each with API count, pass, fail.
4. **API matrix (105 rows):** #, Method, Path, result (✅ / ❌ / ⚠ not tested), how many times called, status codes seen (e.g. `201, 409, 422`), average & max time.
5. **Problem details:** for every failure
   - step & API, what was expected, what came back
   - the request sent (method, URL, body; passwords & tokens masked with `***`)
   - response status & body (first 2,000 chars if large)
   - which steps were skipped because of it
6. **Warnings:** slow requests, extra fields not in the contract, new server APIs not in the list.
7. **Business math summary:** the section 6.7 table, expected vs server values side by side.

### 8.3 `reports/latest.json`

The same information machine-readable: every step, every call (time, status, checks), every API's result.
Usable in CI or dashboards. A copy of each run is also kept in a dated folder.

### 8.4 Exit code

`0` when everything passes, `1` when anything fails, `2` when the server is unreachable. So it can be used directly in CI pipelines.

---

## 9. Coding Rules

- **One step, one thing:** each step's name should make it obvious at a glance what is being tested.
- **No hardcoded numbers:** expected money or stock always comes from `oracle`. Only rule constants (e.g. 15 menus) may be written directly.
- **Never assume ids:** ids of created records are taken from responses and stored in `ctx`.
- **No secrets in logs:** passwords, tokens, OTPs, `reset_token` are all `***` in reports.
- **New API:** add it to `endpoints.js`, add a step in the right module's `suites/` file, and add a row to section 7 of this guideline.
- **Backend rule changes:** update `oracle.js`'s formulas and section 5.3 of this guideline together.

---

## 10. Done Criteria

- [x] `npm test` runs the whole suite with one command, no `npm install` needed
- [x] Every one of the 105 APIs is in the report matrix; none is "not tested"
- [x] All steps pass on the local backend
- [x] Deliberately wrong expectation makes that API ❌ in the report, with reason and request/response
- [x] Two consecutive runs both pass (without cleaning data)
- [x] No password or token is visible in the report

**Latest result (2026-11-14, local):** 105/105 APIs ✅ · 162 steps · 1,784 checks · 318 requests · ~6 seconds. Details in `reports/latest.md`.
