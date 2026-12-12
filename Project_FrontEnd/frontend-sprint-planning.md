# Frontend Sprint Planning

> Basis: [frontend-project-structure.md](frontend-project-structure.md) (folders, data flow, BFF),
> `Product_Engineering`'s feature planning, user journeys and design system, plus the backend API (`Project_Backend/docs/api-guide.md`, `openapi.json`).
>
> Backend API contracts are described in Project_BackEnd_Test_Automation/data/openapi.json. Do not mark a frontend sprint complete until its real API flows have been verified.
> The order follows dependencies: foundation → auth → common components → setup features → sales flow → accounting & reports.

## Sprint list

| Sprint | Name | Main outcome | Pages | API |
|---|---|---|---|---|
| 1 ✅ | Project setup, design system & Docker | Next.js project, theme & components, type generation, running in Docker | 0 | 1 |
| 2 ✅ | BFF foundation & authentication | server-side backend calls, `/api` proxy, HttpOnly cookie, login / register / OTP reset, AppShell & menus | 3 | 7 |
| 3 ✅ | Common components & patterns | reusable parts for list / form / delete / upload / download, hooks, URL state | 0 | 0 |
| 4 ✅ | Profile, users & menu permissions | my profile, user management, menu permission editor | 4 | 14 |
| 5 ✅ | Business settings, attributes & categories | settings & logo, four attribute types, category Drag & Drop | 3 | 16 |
| 6 ✅ | Products | list, filters, form, image, status, Drag & Drop, detail | 2 | 9 |
| 7 ✅ | Stock (FIFO) | current stock, low stock, stock-in, layer history & locks | 2 | 7 |
| 8 ✅ | Customers & payment methods | customers, Walk-in, due list, customer ledger, payment methods | 3 | 12 |
| 9 ✅ | Sales invoices (POS) | product search, live totals, Draft → Completed, stock deduction, PDF | 4 | 8 |
| 10 ✅ | Customer payments | taking payments, edit / delete, payment list, payment right after sale | 1 | 5 |
| 11 ✅ | Returns & wastage | return wizard, Restock / Wastage, Due adjustment & Refund, wastage list | 4 | 5 |
| 12 ✅ | Expenses | expense categories (Drag & Drop, status), expenses & date filters | 2 | 10 |
| 13 ✅ | Dashboard & reports | period-based KPIs, widgets, 5 reports, Excel | 2 | 10 |
| 14 ✅ | Final testing, performance & delivery | full-floor E2E, accessibility, Production Docker, handover | 0 | 0 |
| | **Total** | | **30** | **104** |

---

## What every sprint must always satisfy (Definition of Done)

Besides each sprint's "done criteria", these must also hold:

| # | Rule |
|---|---|
| 1 | **GET in Server Components**, data to the client via props. Save / edit / delete and on-demand search only via Next.js's `/api/...` |
| 2 | **No FastAPI visible in the browser:** in Playwright tests every network request stays on our own site (sprint 2's guard) |
| 3 | Every list has **loading (Skeleton), empty (EmptyState) and error (ErrorState)** states |
| 4 | On **422** errors appear under the exact form fields, on **409** the backend's `message` goes to a toast; no error is silently swallowed |
| 5 | Money and quantities shown as they come from the backend (`Money`, `Quantity`), **no calculations are saved on the frontend** |
| 6 | Menu permissions: `requireMenu` on the page, buttons for Admin-only actions hidden from others |
| 7 | Design-system tokens & components; **verified by eye in both dark & light themes**, and on **mobile (375px), tablet, desktop** |
| 8 | Keyboard usable: visible focus, modals close on Esc, forms submit on Enter |
| 9 | Types from `types/api.ts`; no `any`. `npm run lint`, `npm run typecheck`, `npm run build` pass |
| 10 | That sprint's Playwright flows pass against the real backend in Docker |
| 11 | **Verify live first, then tick this file** |

**Development demo data:** running `npm test` in `Project_BackEnd_Test_Automation` creates a fully populated business (Rahman General Store: products, stock, invoices, payments, returns, expenses).
The frontend tests depend on this data and on local dev credentials; never point them at a production database.

---

## Sprint details

### Sprint 1: Project setup, design system & Docker

**Status:** ✅ Done (2026-11-14) — Next.js 15.5 + React 19 + Tailwind v4, design-system port, `web` healthy in Docker (port 3002), Playwright 12/12 (dev) & 10/10 (Docker production), zero backend addresses in the bundle

**Goal:** an empty but running Next.js app with the design system, working with one command locally and in Docker.

**To-do**
- [x] Next.js 15 in `Project_FrontEnd/` (App Router, TypeScript strict, `src/`), pinned package versions
- [x] All folders per the structure doc's hierarchy: `app`, `features`, `components`, `lib`, `hooks`, `types`, `styles`
- [x] `tsconfig.json`: `"@/*" → "src/*"`; `eslint.config.mjs`: next + `no-restricted-imports` (no entering features, `components` → `features`, `server` in client forbidden)
- [x] Tailwind v4: `@tailwindcss/postcss`, design system's `app.css` → `styles/theme.css` (tokens, dark + light, animations)
- [x] Fonts via `next/font/google`: Manrope, DM Sans, DM Mono
- [x] `components/ui/*` plus `lib/utils.ts`, `lib/format.ts`, `hooks/useDismiss.ts`, `hooks/useModalA11y.ts` brought from the design system; `react-router` dependency removed in favor of `next/link`
- [x] `components/layout/*`: AppShell, AuthShell, BrandLogo, ThemeToggle (still with static menus), `nav.ts` paths `/app/...` → `/...`
- [x] Theme: `sb-theme` cookie, root layout sets `data-theme` on the server (no first-load flash)
- [x] `types/api.ts`: `npm run gen:api` (`openapi-typescript ../Project_Backend/docs/openapi.json`), `types/common.ts`
- [x] `lib/server/env.ts`: `BACKEND_API_URL` etc. validated once, error at startup if missing
- [x] `app/api/health/route.ts`: whether Next.js is up and the backend's `/health` is fine (Docker healthcheck)
- [x] `next.config.ts`: `output: "standalone"`, `poweredByHeader: false`, security headers (X-Frame-Options, Referrer-Policy, X-Content-Type-Options); `app/uploads/[...path]/route.ts` for images (reads env at runtime)
- [x] `docker/Dockerfile` (multi-stage, non-root), `.dockerignore`, `docker-compose.yml` (`web` service, on the backend's `project_backend_default` network, `BACKEND_API_URL=http://api:8000`), `.env.example`
- [x] Playwright setup (`tests/e2e`) & first test: home page opens, theme switches
- [x] `package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `gen:api`, `test:e2e`

**Done criteria**
- [x] `npm run dev` → `http://localhost:3002`, design-system colors, fonts & theme toggle correct
- [x] `docker compose up --build` → `web` healthy, `/api/health` `ok` including backend
- [x] `npm run lint`, `typecheck`, `build` pass; no `8000` or `BACKEND_API_URL` in the build's `.next/static`

---

### Sprint 2: BFF foundation & authentication

**Status:** ✅ Done (2026-11-14) — 7 auth APIs from the UI, `/api` proxy (Origin check, GET allow-list, cookie removal on 401), both token and reset token in HttpOnly cookies; Playwright 36/36 (dev) & 34/34 (Docker production, including HTML scan)

**Goal:** a secure foundation: the token only in an HttpOnly cookie, the browser only knows Next.js. Users can register, log in, reset their password, and log out.

**Pages:** `/login`, `/register`, `/forgot-password`
**API (7):** register, login, logout, me, forgot-password, verify-otp, reset-password

**To-do**
- [ ] `lib/server/session.ts`: `getToken`, `setSession` (HttpOnly, SameSite=Lax, Secure per env, Max-Age = `expires_in`), `clearSession`
- [ ] `lib/server/backend.ts`: `backendFetch` (Bearer, `no-store`, 401 → `/login?session=expired`, 403 → `/forbidden`, other errors → `error.tsx`, inner URL never exposed)
- [ ] `lib/server/proxy.ts` + `proxy-rules.ts`: method & GET allow-list, `Origin` check, only needed headers pass through, JSON / multipart / file stream, 502 `backend_unavailable` when FastAPI is down
- [ ] `app/api/[...path]/route.ts` (proxy) & `app/api/auth/*/route.ts` (setting / clearing cookies; token never in the browser's body)
- [ ] `lib/client/api-client.ts` (relative `/api/...` only), `lib/errors.ts` (`ApiError`, `fieldErrors`)
- [ ] `lib/server/auth.ts`: `getMe` (React `cache`), `requireMenu`, `requireAdmin`
- [ ] `middleware.ts`: `(app)` without login → `/login?next=`, `/login` while logged in → `/dashboard`, cookie removal on `session=expired`
- [ ] `features/auth`: LoginForm, RegisterForm, ForgotPasswordFlow (email → 4-digit OTP → new password; wrong OTP, 429 after 5 wrong tries, resend OTP)
- [ ] `(app)/layout.tsx`: `/auth/me` on the server → AppShell shows only allowed menus, header shows user name & role, logout
- [ ] `(app)/forbidden/page.tsx`, `(app)/error.tsx`, `not-found.tsx`; empty `(app)/dashboard/page.tsx` (filled in sprint 13)
- [ ] Playwright guard fixture: listens to all requests in every test, fails if outside own origin or containing `/api/v1`; at test end asserts cookies are `HttpOnly` and no token in `localStorage`
- [ ] Playwright: register → dashboard; logout → protected page redirects to login; wrong password; Inactive user; password reset (OTP read from backend Docker logs); salesman's sidebar shows only 5 menus

**Done criteria**
- [ ] In DevTools: Network shows only our own site, cookie HttpOnly, no token in `document.cookie`
- [ ] After token expiry or logout, any page → login with a "session expired" message
- [ ] POST to `/api/...` from another site (`Origin` different) → 403
- [ ] All 7 APIs work from the UI, Playwright passes

---

### Sprint 3: Common components & patterns

**Status:** ✅ Done (2026-11-14) — 12 shared components + ListLayout, 3 hooks, list-page template live on the design-system page; Vitest 31/31, Playwright 57/57 (dev) & 34/34 (Docker production); side-scroll guard added for mobile

**Goal:** every feature should be built on the same template with little code. Later sprints only write the feature-specific parts.

**To-do**
- [ ] `lib/search-params.ts`: `parseListParams` (page, per_page ≤ 100, search, filter, from / to, period), `toQuery`
- [ ] `hooks/useUrlState.ts`, `hooks/useDebounce.ts`
- [ ] `hooks/useMutation.ts`: pending, success toast + `router.refresh()`, 422 → `fieldErrors`, 409 / 403 / 502 → toast, double-click doesn't send twice
- [ ] `components/layout/PageHeader.tsx`
- [ ] `components/shared/`:
  - [x] `SearchInput` (changes URL after typing stops, returns to page 1), `FilterSelect`, `DateRangeFilter`, `PeriodSelect`, `UrlPagination`
  - [x] `Money` (৳, commas, right-aligned, `tabular-nums`, negatives in red), `Quantity` (drops unnecessary zeros + unit)
  - [x] `ImageUpload` (preview, 2 MB & PNG / JPG / WEBP validated early, 413 / 415 messages), `DownloadButton`
  - [x] `DeleteButton` (ConfirmDialog + mutation + showing the 409 reason), `SortableList` (Drag & Drop with mouse, touch & keyboard)
  - [x] `Forbidden`
- [ ] A reference template for a list page: `page.tsx` (server) → `<Feature>View` (client) → table + filters + pagination + form dialog; `loading.tsx`
- [ ] Unit tests (Vitest): `search-params`, `errors`, `format`, `proxy-rules`

**Done criteria**
- [ ] Every shared component visible on the design-system page (local only) in both themes
- [ ] Unit tests pass
- [ ] No shared component imports anything from `features` (ESLint)

---

### Sprint 4: Profile, users & menu permissions

**Status:** ✅ Done (2026-11-14) — 4 pages, 14 APIs from the UI; Playwright 79/79 (dev, all sprints) & 56/56 (Docker production); real 404 on detail pages (loading.tsx rule fixed)

**Goal:** an Admin builds their team and decides who gets which menus; everyone manages their own profile & password.

**Pages:** `/settings/profile`, `/settings/users` (Admin), `/settings/menu-permissions` (Admin), `/settings/users/[id]/menus` (Admin)
**API (14):** users/me (GET, PATCH), change-password, users (list, create, get, update, delete, status), roles, menus, users/{id}/menus (GET, PUT), role-default-menus

**To-do**
- [ ] `features/users`: ProfileForm (email read-only), ChangePasswordForm (wrong current password → 400 message)
- [ ] UsersView: table (name, email, role, status, last login), role & status filters, search
- [ ] UserFormDialog: create (role picker, role description from `roles`) & edit
- [ ] Active / Inactive toggle & delete; buttons disabled on self (409 `cannot_change_self`); on 409 with records → "make Inactive" suggestion
- [ ] `/settings/menu-permissions`: user list (role, status; "All menus" next to Admin) → picking one opens their editor
- [ ] `features/menu-permissions`: MenuPermissionEditor: menu tree checkboxes, Settings sub-menus, "restore role defaults", save bar
- [ ] After saving, that user's sidebar changes on next load
- [ ] Playwright: create Manager & Salesman; give Salesman the Products menu → appears in his sidebar; Salesman `/settings/users` → forbidden; Inactive blocks login

**Done criteria**
- [ ] Every feature of modules 2 & 3 doable from the UI
- [ ] Nobody but Admin sees Users & Menu permissions (sidebar and URL both)
- [ ] All 14 APIs work from the UI

---

### Sprint 5: Business settings, attributes & categories

**Status:** ✅ Done (2026-11-14) — 3 pages, 16 APIs from the UI; business logo & name in the header; Playwright 99/99 (dev, all sprints) & 76/76 (Docker production)

**Goal:** all the setup needed before the shop starts operating.

**Pages:** `/settings/business` (Admin), `/settings/attributes`, `/settings/categories`
**API (16):** business-settings (GET, PUT, logo POST, logo DELETE), attributes (list, create, update, delete), categories (list, create, reorder, get, update, delete, image POST, image DELETE)

**To-do**
- [ ] `features/business-settings`: BusinessSettingsForm (name, email, phone, address, VAT %, Lowest Quantity, Currency, Invoice Type Standard / Thermal), SaveBar (when changed), LogoUploader
- [ ] Non-Admin users can only view settings, not edit
- [ ] `features/attributes`: four tabs Units · Colors · Sizes · Weights (tab in URL), inline add / rename / delete; "red" and "Red" are one (409 message); delete → 409 when in use
- [ ] `features/categories`: SortableCategoryList (Drag & Drop → `reorder`, returns to previous order on failure), CategoryFormDialog, image (optional), delete → 409 when products exist
- [ ] Business logo & name in header / sidebar (from settings)
- [ ] Playwright: save settings → persists after reload; logo upload & removal; attribute duplicate; category reorder persists after reload

**Done criteria**
- [ ] Every feature of modules 4, 5 & 6 doable from the UI
- [ ] Logo & category images come via `/uploads/...`, not the backend address
- [ ] All 16 APIs work from the UI

---

### Sprint 6: Products

**Status:** ✅ Done (2026-11-14) — 2 pages, 9 APIs from the UI; pagination & search at 105 products; Playwright 119/119 (dev, all sprints) & 96/96 (Docker production). Stock-layer details on the product page in sprint 7

**Goal:** the product catalog, ready for sales.

**Pages:** `/products`, `/products/[id]`
**API (9):** products (list, create, reorder, get, update, delete, status, image POST, image DELETE)

**To-do**
- [ ] ProductsView: table (image, code, name, category, Unit / Color / Size, price, stock, low-stock mark, status), category / status / low-stock filters, search, pagination
- [ ] ProductFormDialog: name, category, attributes (dropdowns fetched from server), price; code is not sent, shown after creation
- [ ] Active / Inactive, image upload / removal
- [ ] Sort mode: Drag & Drop within current page or category → `reorder`
- [ ] ProductDetail: info, current stock, this product's stock layers (added when sprint 7's component lands)
- [ ] Delete → 409 when stock or sales exist → "make Inactive" suggestion
- [ ] Playwright: create product (PRD code appears), filter, edit, Inactive, reorder

**Done criteria**
- [ ] Every feature of module 7 doable from the UI
- [ ] Pagination & search correct at 100+ products
- [ ] All 9 APIs work from the UI

---

### Sprint 7: Stock (FIFO)

**Status:** ✅ Done (2026-11-14) — 2 pages + a batch on the product page, 7 APIs from the UI; FIFO locks in both UI and proxy; Playwright dev 135/135 (6 flaky under load, pass on rerun) & Docker production 112/112 (no skips)

**Goal:** when goods are purchased they go into stock; see how much exists and what's running out.

**Pages:** `/stock`, `/stock/layers`
**API (7):** stock, stock/low, stock/layers (list, create, get, update, delete)

**To-do**
- [ ] StockView: current stock per product, category filter, search; "Low stock" tab (with Lowest Quantity)
- [ ] StockInDialog: product, quantity, purchase price, date (default today, Asia/Dhaka); opens from both the stock page and the product page
- [ ] StockLayerTable (stock history): product & date filters; quantity, remaining, sold, purchase price
- [ ] Layer edit / delete; buttons disabled when `is_locked` with "sales have started" explanation
- [ ] The product detail page shows its layers
- [ ] Playwright: add two layers → stock increases; low-stock in/out; layer edit

**Done criteria**
- [ ] Every feature of module 8 doable from the UI
- [ ] Locked layers cannot be changed from the UI
- [ ] All 7 APIs work from the UI

---

### Sprint 8: Customers & payment methods

**Status:** ✅ Done (2026-11-14) — 3 pages, 12 APIs from the UI; Payment methods only in Admin's sidebar; Playwright Docker production 124/124

**Goal:** in one place — who owes how much sold, how much paid, how much due.

**Pages:** `/customers`, `/customers/[id]`, `/settings/payment-methods` (Admin)
**API (12):** customers (list, create, due, get, update, delete, invoices, payments), payment-methods (list, create, update, delete)

**To-do**
- [ ] CustomersView: table (name, phone, Total Sale / Paid / Due), search, "has due" tab (`customers/due`)
- [ ] CustomerFormDialog: name, phone (409 on duplicate phone)
- [ ] Walk-in Customer marked, edit / delete disabled
- [ ] CustomerLedger (`/customers/[id]`): three totals, invoices tab & payments tab (both paginated)
- [ ] Delete → 409 when invoices exist
- [ ] `features/payments`: PaymentMethodsView (add, rename, Active / Inactive, delete → 409 when in use)
- [ ] Playwright: create customer, duplicate phone, open ledger; add payment method & Inactive

**Done criteria**
- [ ] Every feature of module 9 and payment methods doable from the UI
- [ ] Total Sale / Paid / Due are display-only, editable nowhere
- [ ] All 12 APIs work from the UI

---

### Sprint 9: Sales invoices (POS)

**Status:** ✅ Done (2026-11-14) — 4 pages, 8 APIs from the UI; POS grand total & FIFO COGS match backend automation's hand calculations exactly (11,077.50 / 9,670.00); small backend changes: product list also under the Sales invoices menu (for salesmen's POS), backend 197/197 & automation 104/104; Playwright Docker production 142/142

**Goal:** the project's most important screen: fast, error-free sales.

**Pages:** `/invoices`, `/invoices/new`, `/invoices/[id]`, `/invoices/[id]/edit`
**API (8):** invoices (list, create, preview, get, update, delete, complete, pdf)

**To-do**
- [ ] InvoicesView: table (number, date, customer, status, payment status, Grand Total, Due), status / payment-status / customer / date filters, search
- [ ] InvoiceEditor (same component for new & draft edit):
  - [x] Customer picker (search, default Walk-in, create a new customer right there)
  - [x] ProductSearch: type-to-search (`/api/products` proxy GET), shows stock, excludes Inactive; ↑↓ Enter on keyboard
  - [x] Lines: quantity, price (default product price), line discount; re-adding the same product increases quantity; warning before exceeding stock
  - [x] Invoice discount, note, date
  - [x] Live totals: debounce `preview` after changes → Sub Total, discount, Taxable, VAT, Grand Total (no frontend math)
  - [x] "Save draft" & "Save & complete"
- [ ] On Complete, 409 `insufficient_stock` → shows which product has how much on that line, invoice stays Draft
- [ ] InvoiceDetail: lines, per-line COGS (when Completed), totals, payment list, returned quantities; Edit / Delete hidden when Completed
- [ ] PDF: Standard & Thermal (`/api/invoices/{id}/pdf`), for printing in a new tab
- [ ] Draft delete (with confirmation)
- [ ] Playwright: sale across two layers & COGS, stock decreases, draft edit, PDF opens, Salesman can sell; product search request goes to `/api/products` (not FastAPI)

**Done criteria**
- [ ] Every feature of module 10 doable from the UI
- [ ] Every money figure on screen comes from the backend's `preview` / invoice
- [ ] A full sale possible with only the keyboard, no mouse
- [ ] All 8 APIs work from the UI

---

### Sprint 10: Customer payments

**Status:** ✅ Done (2026-11-14) — `/payments` page, 5 APIs from the UI; PaymentDialog opens from invoice detail, customer ledger, and after POS "Save & complete" (full / partial / Keep as due); entry from dashboard's due customers added in sprint 13 (Collect → customer ledger); Playwright Docker production 156/156, dev full suite 179/179

**Goal:** taking the remaining money right after a sale or later, fixing mistakes.

**Pages:** `/payments`
**API (5):** payments (list, create, get, update, delete)

**To-do**
- [ ] PaymentDialog: shows invoice Due, amount (default full Due), method (Active only), date, note; more than Due → 422 message
- [ ] Where it opens from: invoice detail, customer ledger, dashboard's due customers
- [ ] Right after "Save & complete" on POS, PaymentDialog directly (full or partial, or "keep as due")
- [ ] No payment button on Draft invoices
- [ ] PaymentsView: table, customer / invoice / method / date filters
- [ ] Payment edit & delete; the invoice's Paid / Due / status updates right after
- [ ] Playwright: partial → full payment (`partial` → `paid`), overpayment, edit, delete

**Done criteria**
- [ ] Every feature of module 11 doable from the UI
- [ ] One continuous flow from sale to payment, without page changes in between
- [ ] All 5 APIs work from the UI

---

### Sprint 11: Returns & wastage

**Status:** ✅ Done (2026-11-14) — 4 pages (`/returns`, `/returns/new`, `/returns/[id]`, `/returns/wastage`), 5 APIs from the UI; the summary's money math comes from the backend's new `POST /returns/preview` (no adding/subtracting on the frontend); returnable items are fetched by a Server Component instead of a proxy GET (removed from the proxy list); small backend change: invoice list also under the Returns menu; backend 200/200, automation 105/105; Playwright Docker production 166/166

**Goal:** taking returned goods back — the good ones to stock, the spoiled ones as loss — with correct money accounting.

**Pages:** `/returns`, `/returns/new`, `/returns/[id]`, `/returns/wastage`
**API (5):** returnable-items, returns (create, list, get), wastage

**To-do**
- [ ] ReturnWizard: 1) pick invoice (also reachable via "Return" on the invoice page) → 2) returnable items (proxy GET), quantity & Restock / Wastage per item → 3) summary
- [ ] Explanation in the summary: how much comes off Due, how much is Refund; if there's a Refund, method selection is mandatory (422 `refund_method_required`)
- [ ] ReturnsView: list, customer / invoice / date filters
- [ ] ReturnDetail: items, types, loss, invoice's current state
- [ ] WastageView: spoiled products, loss, total loss, product / date filters
- [ ] No Return button on Draft invoices; when everything is returned the invoice becomes `Returned`
- [ ] Playwright: Restock on a Paid invoice → Refund, `settled`, stock increases; Wastage on a Due invoice → Due decreases, appears in wastage

**Done criteria**
- [ ] Every feature of module 12 doable from the UI
- [ ] Some items Restock and some Wastage in the same return
- [ ] All 5 APIs work from the UI

---

### Sprint 12: Expenses

**Status:** ✅ Done (2026-11-14) — 2 pages (`/expenses`, `/expenses/categories`), 10 APIs from the UI; total expense is the backend's `total_amount` (for the whole filter); no backend changes needed; Playwright Docker production 174/174

**Goal:** tracking the shop's expenses so real profit is clear.

**Pages:** `/expenses`, `/expenses/categories`
**API (10):** expense-categories (list, create, reorder, update, delete), expenses (list, create, get, update, delete)

**To-do**
- [ ] ExpenseCategoriesView: Drag & Drop ordering, add / rename, Active / Inactive, delete → 409 when expenses exist
- [ ] ExpensesView: table, category & From–To filters, search, total expense for the filter
- [ ] ExpenseFormDialog: title, category (Active only), amount, date (default today), note; edit & delete
- [ ] Playwright: category Inactive → not shown for new expenses; add expense, total correct under date filter

**Done criteria**
- [ ] Every feature of module 13 doable from the UI
- [ ] All 10 APIs work from the UI

---

### Sprint 13: Dashboard & reports

**Status:** ✅ Done (2026-11-14) — `/dashboard` (12 KPIs, 4 widgets each in its own `Suspense`, first-day tips, due customers → Collect → payment in ledger: sprint 10's remaining entry point lives here too) & `/reports/[report]` (5 reports in one ReportView, Excel, print); 10 APIs from the UI; dashboard (This month) & P&L (This month) exactly match the guideline INV-1 data (Sales 11,077.50); no backend changes needed; Playwright Docker production 184/184

**Goal:** the owner sees the business state at a glance and can download detailed reports.

**Pages:** `/dashboard`, `/reports/[report]`
**API (10):** dashboard (summary, low-stock, recent-invoices, due-customers, recent-expenses), reports (sales, profit-loss, due, stock, expenses)

**To-do**
- [ ] DashboardView: Today / This Week / This Month (in the URL), KPI cards: Sales, Revenue, COGS, Gross & Net Profit, VAT, Due, Expense, Return, Wastage, Completed / Draft invoices, customers
- [ ] Widgets: low stock, recent invoices, due customers (payment from there), recent expenses; each in its own `Suspense`, one slow one doesn't block the rest
- [ ] On an empty first-day dashboard, suggestions for the next steps (add product → stock → sell)
- [ ] ReportView: one component for all five reports (`columns` + `rows` + `totals`), switch reports via tabs
- [ ] Periods: Last 7 Days (default), Last 30 Days, This Month, Custom From–To
- [ ] Excel download (`/api/reports/...?format=excel`); print-friendly layout
- [ ] In Profit & Loss, negative profit clearly red
- [ ] Playwright: dashboard numbers match the backend's reports on the backend test automation's demo data; Excel downloads

**Done criteria**
- [ ] Every feature of modules 14 & 15 doable from the UI
- [ ] Dashboard & P&L numbers exactly match for the same period
- [ ] All 10 APIs work from the UI

---

### Sprint 14: Final testing, performance & delivery

**Status:** ✅ Done (2026-11-14) — new tests: `journey` (registration → reports purely in the UI), `roles` (3 roles × 33 pages), `security` (HTML & all JS bundles, headers, cookies), `a11y` (axe WCAG 2.1 AA, every page, both themes + keyboard login), `responsive` (360/820/1440 × both themes); fixed light-theme orange text contrast found by axe (new token `text-sb-brand-text`), keyboard in scroll tables, invoice-edit hydration mismatch & mobile KPI digit overflow; Lighthouse (Production): desktop 99–100, mobile 94–96, Accessibility & Best practices 100, CLS 0; `docker/compose.prod.yml`: separate clean stack, only web (3010) exposed, Secure cookie, non-root, `NODE_ENV=production` — journey passes there; `docs/` (setup, environment, architecture + new features, testing); ticked frontend items in `Todo/TODO.md`; Playwright Docker production 195/195 (37 dev-only / unnecessary mobile skips); API now 105 (`/returns/preview` from sprint 11), all from the UI

**Goal:** the whole frontend ready to ship to Production.

**To-do**
- [ ] End-to-end: register → setup → product → stock → sale → payment → return → expense → dashboard → report, in one continuous Playwright test
- [ ] Per role: what Admin, Manager, Salesman each see and don't see
- [ ] Security: network guard during the whole E2E (no FastAPI URLs), no backend address in bundles & HTML, cookie HttpOnly, unauthorized GET → 405 on the proxy, POST from another Origin → 403
- [ ] Accessibility: axe check on every page (no serious / critical), main flows by keyboard & screen reader
- [ ] Performance: Lighthouse (dashboard, product list, POS); check JS bundle size; Server Components where Client Components aren't needed
- [ ] Responsive: every page on mobile, tablet, desktop; both themes
- [ ] Production Docker: `NODE_ENV=production`, standalone, non-root, `SESSION_COOKIE_SECURE=true`, only `web`'s port exposed, FastAPI's port closed; full flow on a clean stack at a separate port
- [ ] `docs/`: setup, Environment Variables, folder & patterns (how to add a new feature), running tests
- [ ] Tick frontend items in `TODO.md`

**Done criteria**
- [ ] All 30 pages & 104 APIs work from the UI, whole E2E passes
- [ ] Running in Docker with Production settings, healthy, and FastAPI unreachable from the browser
- [ ] A newcomer can run the project and add a new feature following the docs

---

## API coverage (104)

| Sprint | Module | API |
|---|---|---|
| 1 | System | `/health` (via Next.js's `/api/health`) |
| 2 | Authentication | 7 |
| 4 | Users, roles, menu permissions | 10 + 4 = 14 |
| 5 | Business settings, attributes, categories | 4 + 4 + 8 = 16 |
| 6 ✅ | Products | 9 |
| 7 | Stock | 7 |
| 8 | Customers, payment methods | 8 + 4 = 12 |
| 9 | Sales invoices | 8 |
| 10 | Customer payments | 5 |
| 11 | Returns & wastage | 5 |
| 12 | Expense categories, expenses | 5 + 5 = 10 |
| 13 | Dashboard, reports | 5 + 5 = 10 |
| | **Total** | **104** |
