# Binova

দোকানের জন্য মাল্টি-টেন্যান্ট SaaS: প্রোডাক্ট, FIFO স্টক, বিক্রি (POS), কাস্টমারের বাকি ও পেমেন্ট, রিটার্ন ও ওয়েস্টেজ, খরচ, ড্যাশবোর্ড আর রিপোর্ট (Excel সহ)।
একটা নিবন্ধনে একটা দোকান; দোকানের ভেতরে Admin, Manager, Salesman, প্রত্যেকে শুধু নিজের অনুমতির মেনু দেখেন।

| অংশ | প্রযুক্তি |
|---|---|
| ব্যাকএন্ড | FastAPI · PostgreSQL 16 · SQLAlchemy · Alembic · Docker |
| ফ্রন্টএন্ড | Next.js 15 · React 19 · TypeScript · Tailwind CSS v4 · Docker |
| টেস্ট | pytest · Vitest · Playwright |

---

## ফোল্ডার

```
Binova/
├── Product_Engineering/              পরিকল্পনা: ফিচার, ইউজার স্টোরি, ডেটাবেস (ERD, SQL), ডেটা ফ্লো, ডিজাইন সিস্টেম
├── Project_Backend/                  FastAPI ব্যাকএন্ড (১০৫টা API)
├── Project_BackEnd_Test_Automation/  চালু ব্যাকএন্ডের সব API ধাপে ধাপে টেস্ট (Node.js, কোনো প্যাকেজ লাগে না)
├── Project_FrontEnd/                 Next.js ফ্রন্টএন্ড
├── Project_FrontEnd_Test_Automation/ ৫ দিনের আসল দোকানের মতো ব্যবহার, ব্রাউজারে চোখের সামনে (Playwright)
└── Todo/                             কাজের তালিকা
```

প্রতিটা প্রজেক্টের ভেতরে বাংলায় বিস্তারিত ডকুমেন্টেশন আছে (স্ট্রাকচার, স্প্রিন্ট প্ল্যানিং, গাইডলাইন)। শুরু করার আগে পড়ুন:
`Project_Backend/docs/README.md` আর `Project_FrontEnd/docs/README.md`।

---

## ১. যা লাগবে

| টুল | ভার্সন | কেন |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Compose v2.24+ | ব্যাকএন্ড, ডেটাবেস (পাইথন বা PostgreSQL আলাদা ইনস্টল লাগে না) |
| [Node.js](https://nodejs.org/) | 22 | ফ্রন্টএন্ড ও টেস্ট অটোমেশন |
| Git (ঐচ্ছিক) | যেকোনো | |

যাচাই:

```bash
docker --version
docker compose version
node --version      # v22.x
```

> ফোল্ডারের নাম বদলাবেন না, বিশেষ করে `Project_Backend`: ফ্রন্টএন্ডের Docker এই নাম থেকে তৈরি নেটওয়ার্ক (`project_backend_default`) খোঁজে।
> Windows-এ নিচের `cp` কমান্ডের বদলে `copy` ব্যবহার করুন।

---

## ২. ব্যাকএন্ড চালু (প্রথমে এটা)

```bash
cd Project_Backend
cp .env.example .env
```

`.env` খুলে অন্তত এই তিনটা বদলান (যেকোনো নিজের মান):

```env
POSTGRES_PASSWORD=my-strong-password
DATABASE_URL=postgresql+psycopg://stockbin:my-strong-password@db:5432/stockbin
JWT_SECRET_KEY=any-long-random-string-at-least-32-characters
```

(`DATABASE_URL`-এর পাসওয়ার্ড আর `POSTGRES_PASSWORD` একই হতে হবে।)

```bash
docker compose up -d --build
curl http://localhost:8000/health        # {"status":"ok"} এলে ঠিক আছে
```

- API: http://localhost:8000 · Swagger (সব API হাতে চালিয়ে দেখা): http://localhost:8000/docs
- ডেটাবেস টেবিল ও মেনু নিজে থেকে তৈরি হয় (Alembic migration)।
- DB টুল (TablePlus, DBeaver) দিয়ে দেখতে: `localhost:5433`, ইউজার / পাসওয়ার্ড `.env`-এর মতো।
- ইমেইল (পাসওয়ার্ড ভুলে গেলে OTP) লোকালে পাঠানো হয় না, লগে দেখা যায়: `docker compose logs api | grep "DEV EMAIL"`

বন্ধ করা: `docker compose down` (ডেটা থাকে) · সব মুছে নতুন করে: `docker compose down -v`

---

## ৩. ফ্রন্টএন্ড চালু

ব্যাকএন্ড চালু থাকতে হবে। দুটো উপায়ের যেকোনো একটা:

### ক) ডেভেলপমেন্ট (কোড বদলালে সঙ্গে সঙ্গে দেখা যায়)

```bash
cd Project_FrontEnd
npm ci
cp .env.example .env.local      # BACKEND_API_URL=http://localhost:8000
npm run dev
```

### খ) Docker-এ Production বিল্ড

```bash
cd Project_FrontEnd
docker compose up -d --build --wait
```

দুটোতেই খুলুন: **http://localhost:3002** → `Create account` দিয়ে নতুন দোকান খুলুন (প্রথম ইউজার Admin) → ড্যাশবোর্ডের পরামর্শ ধরে প্রোডাক্ট, স্টক, বিক্রি।

> দুটো একসাথে চালাবেন না, দুটোই পোর্ট 3002 চায়। Docker-এরটা চালু থাকলে `npm run dev`-এর আগে `docker compose down`।

পোর্টগুলো: ফ্রন্টএন্ড `3002` · API `8000` · ডেটাবেস `5433`। অন্য কিছু এসব পোর্টে চললে `.env`-এ `WEB_HOST_PORT` / `DB_HOST_PORT` বদলান।

---

## ৪. টেস্ট

### ব্যাকএন্ড (pytest)

```bash
cd Project_Backend
docker compose exec api pytest -q
```

### ব্যাকএন্ড টেস্ট অটোমেশন (চালু সার্ভারের সব API, শেষে মার্কডাউন রিপোর্ট)

```bash
cd Project_BackEnd_Test_Automation
cp .env.example .env
npm test                         # রিপোর্ট: reports/latest.md
```

### ফ্রন্টএন্ড (টাইপ, lint, ইউনিট, Playwright)

```bash
cd Project_FrontEnd
npm run typecheck
npm run lint
npm run test:unit
npx playwright install chromium  # প্রথমবার একবার
npx playwright test              # dev সার্ভার না চললে নিজেই চালু করে
```

বিস্তারিত (Production বিল্ডের বিরুদ্ধে চালানো, কোন টেস্ট কী দেখে): `Project_FrontEnd/docs/testing.md`।

### ফ্রন্টএন্ড টেস্ট অটোমেশন (৫ দিনের দোকান, ব্রাউজারে চোখের সামনে)

একটা Chromium জানালা খোলে, আর একজন মানুষের মতো গতিতে (টাইপ, মাউস, থামা) ৫ দিন দোকান চালায়:
দিন ১-এ রেজিস্ট্রেশন ও সেটআপ, তারপর বিক্রি, পেমেন্ট, রিটার্ন, খরচ, শেষ দিনে ড্যাশবোর্ড ও রিপোর্ট মেলানো।

```bash
cd Project_FrontEnd_Test_Automation
npm ci
npx playwright install chromium  # প্রথমবার একবার
npm run day1                     # নতুন দোকান খোলে (প্রায় ১০ মিনিট)
npm run day2                     # একই জানালায়, একই দোকানে
npm run day3
npm run day4
npm run day5
npm run browser:close            # সব শেষে জানালা বন্ধ
```

- দিনগুলো ক্রমে চালাতে হবে (পরের দিন আগের দিনের ডেটা ব্যবহার করে)। আবার শুরু করতে `npm run day1` থেকে।
- দ্রুত চালাতে: `HUMAN_SPEED=2 npm run day1` · মানুষের আচরণ ছাড়া: `HUMAN_SPEED=0 npm run day1`
- ডেমো ডেটা `data/day-1` … `data/day-5`-এ; নিয়ম: `ফ্রন্টইন্ড টেস্ট অটোমেশন গাইড লাইন.md`, `data/README.md`।

---

## ৫. ডিজাইন সিস্টেম দেখা (ঐচ্ছিক)

```bash
cd Product_Engineering/Stockbin_Front_End_Design_System
npm ci
npm run dev                      # টার্মিনালে যে ঠিকানা দেখায়, সেটা খুলুন
```

---

## ৬. সমস্যা হলে

| লক্ষণ | সমাধান |
|---|---|
| `docker compose up`-এ পোর্ট ব্যস্ত (`port is already allocated`) | অন্য প্রোগ্রাম বন্ধ করুন, বা `.env`-এ পোর্ট বদলান |
| ফ্রন্টএন্ডে "The server is not reachable right now" | ব্যাকএন্ড বন্ধ: `cd Project_Backend && docker compose up -d` |
| ফ্রন্টএন্ডের Docker: `network project_backend_default not found` | আগে ব্যাকএন্ড চালু করুন; `Project_Backend` ফোল্ডারের নাম বদলাবেন না |
| `npm run dev`: "BACKEND_API_URL সেট করা নেই" | `cp .env.example .env.local` |
| ব্যাকএন্ড চালু হয় না, লগে ডেটাবেসের পাসওয়ার্ডের এরর | `.env`-এ `POSTGRES_PASSWORD` আর `DATABASE_URL`-এর পাসওয়ার্ড এক নয়; ঠিক করে `docker compose down -v && docker compose up -d --build` |
| নতুন পেজ 404, অথচ কোড আছে | 3002-তে পুরনো Docker চলছে: `cd Project_FrontEnd && docker compose down`, তারপর `npm run dev` |

---

## শেখার জন্য কোথা থেকে শুরু

1. `Product_Engineering/প্রজেক্টের ফিচার প্ল্যানিং.md` → কী বানানো হলো
2. `Product_Engineering/ডেটাবেস প্ল্যানিং.md` ও ERD → ডেটা কীভাবে সাজানো
3. `Project_Backend/প্রজেক্টের ব্যাকএন্ড স্ট্রাকচার.md` → API ও লেয়ার
4. `Project_FrontEnd/ফ্রন্টএন্ডের প্রজেক্ট স্ট্রাকচার.md` → ফিচার-ভিত্তিক ফোল্ডার, আর কেন ব্রাউজার কখনো ব্যাকএন্ড সরাসরি দেখে না
5. দুই প্রজেক্টের `…স্প্রিন্ট প্ল্যানিং.md` → ধাপে ধাপে কীভাবে বানানো হয়েছে
