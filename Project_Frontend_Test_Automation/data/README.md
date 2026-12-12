# Demo data — day-1 … day-5

Guidelines 3 & 4: every Playwright script (`scripts/day-N/*.spec.js`) reads its data
from the JSON files in this folder — no data is hand-written inside the scripts.

## The story (5 days of use)

Shop: **Rahman General Store** (Dhaka, Bangladesh) — owner/admin **Rahim Uddin**
(`rahim@rahmangeneral.com` / `Rahim@2026`).

| Day | Folder | What happens |
|---|---|---|
| day-1 | `auth.json`, `users.json`, `categories.json`, `attributes.json`, `business.json` (+`logo.png`), `expense-categories.json`, `payment-methods.json` | Register a new shop → Admin created; 2 Managers + 2 Salesmen; menu access for everyone (give/remove/restore to default + each logs in and checks the sidebar); 10 categories; attributes (unit/color/size/weight); business settings + logo; 10 expense categories; payment methods |
| day-2 | `products.json`, `stock.json` | 10+ products created (+1 deleted); FIFO stock layers for each (some products have 2 layers = different purchase prices); layer edit/delete |
| day-3 | `customers.json`, `invoices.json` | 10 customers (+1 deleted); 7 sales — walk-in cash, rest due/partial later; 1 draft → edit → complete |
| day-4 | `payments.json`, `returns.json`, `expenses.json` | Payments: full/partial/due/collected later + 1 edit + 1 delete; returns: Restock + Wastage; 13 expenses |
| day-5 | `collections.json` | Due collection (the whole remaining balance); 2 more sales + 1 expense; then dashboard/report reconciliation |

## File structure

- One separate JSON per feature (`products.json`, `invoices.json` …).
- An array = each record of that feature, in order.
- `"key"` = reference inside the spec (e.g. `inv-jamal`) — the payment/return/collection
  specs of later days find the invoice by this key.
- Dates: `"date": { "daysAgo": N }` or `"stock_date": { "daysAgo": N }` —
  computed on the spec side relative to today's date (Asia/Dhaka).
- `"amount": "full"` = the invoice's entire due amount.
- `"delete": true` / `"action": "delete"` / `"draft": true` = a special action
  for that record (delete / create as draft then complete later).
- If a feature doesn't exist that day, the file simply isn't there — `loadDay(n)` returns only what exists.

## run

```bash
npm run day1     # all specs of day-1
npm run day2
...
npm run days     # day-1 → day-5 together (same Chromium window)
```
