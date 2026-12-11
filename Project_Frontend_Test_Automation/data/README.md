# Demo data — day-1 … day-5

গাইডলাইন ৩ ও ৪: সব Playwright স্ক্রিপ্ট (`scripts/day-N/*.spec.js`) এই ফোল্ডারের
JSON থেকে ডেটা পড়ে — স্ক্রিপ্টে ডেটা হাতে লেখা নেই।

## গল্প (৫ দিনের ব্যবহার)

দোকান: **Rahman General Store** (ডা, বাংলাদেশ) — মালিক/অ্যাডমিন **Rahim Uddin**
(`rahim@rahmangeneral.com` / `Rahim@2026`)।

| দিন | ফোল্ডার | যা ঘটে |
|---|---|---|
| day-1 | `auth.json`, `users.json`, `categories.json`, `attributes.json`, `business.json` (+`logo.png`), `expense-categories.json`, `payment-methods.json` | নতুন দোকান রেজিস্টার → Admin তৈরি; ২ Manager + ২ Salesman; সবার মেনু অ্যাক্সেস (দেওয়া/সরানো/ডিফল্টে ফেরানো + প্রত্যেকে লগইন করে sidebar দেখা); ১০ ক্যাটাগরি; অ্যাট্রিবিউট (unit/color/size/weight); বিজনেস সেটিংস + লোগো; ১০ এক্সপেন্স ক্যাটাগরি; পেমেন্ট মেথড |
| day-2 | `products.json`, `stock.json` | ১০+ প্রোডাক্ট তৈরি (+১টা ডিলিট); প্রতিটার জন্য FIFO স্টক লেয়ার (কিছু প্রোডাক্টে ২ লেয়ার = আলাদা ক্রয়দাম); লেয়ার এডিট/ডিলিট |
| day-3 | `customers.json`, `invoices.json` | ১০ কাস্টমার (+১টা ডিলিট); ৭টা বিক্রি — walk-in নগদ, বাকি/আংশিক পরে; ১টা draft → এডিট → complete |
| day-4 | `payments.json`, `returns.json`, `expenses.json` | পেমেন্ট: পুরো/আংশিক/বাকি/পরে আদায় + ১টা এডিট + ১টা ডিলিট; রিটার্ন: Restock + Wastage; ১৩টা খরচ |
| day-5 | `collections.json` | বাকি আদায় (পুরো বাকিটা); আরো ২টা বিক্রি + ১টা খরচ; তারপর ড্যাশবোর্ড/রিপোর্ট মিলানো |

## ফাইলের গঠন

- প্রতিটা ফিচারের আলাদা JSON (`products.json`, `invoices.json` …)।
- অ্যারে = সেই ফিচারের প্রতিটা রেকর্ড ক্রমে।
- `"key"` = স্পেকের ভেতরে রেফারেন্স (যেমন `inv-jamal`) — পরের দিনের
  payment/return/collection স্পেক ইনভয়েসকে এই key দিয়ে খোঁজে।
- তারিখ: `"date": { "daysAgo": N }` বা `"stock_date": { "daysAgo": N }` —
  স্পেকের side-এ আজকের (Asia/Dhaka) তারিখ থেকে হিসাব হয়।
- `"amount": "full"` = ওই ইনভয়েসের পুরো due amount।
- `"delete": true` / `"action": "delete"` / `"draft": true` = ওই রেকর্ডে
  বিশেষ কাজ (ডিলিট / ড্রাফট বানিয়ে পরে complete)।
- ফিচারটা ওই দিনে না থাকলে ফাইলটাই থাকে না — `loadDay(n)` শুধু যা আছে তা দেয়।

## run

```bash
npm run day1     # day-1ের সব spec
npm run day2
...
npm run days     # day-1 → day-5 একসাথে (একই Chromium window)
```
