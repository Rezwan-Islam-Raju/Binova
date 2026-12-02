# ডেটাবেস প্ল্যানিং

> ডেটাবেস: PostgreSQL। এটা মাল্টি-টেন্যান্ট অ্যাপ্লিকেশন, তাই `menus` ও `role_default_menus` বাদে (এগুলো পুরো সিস্টেমের জন্য একটাই) প্রায় সব টেবিলে `tenant_id` থাকবে।

## টেবিল লিস্ট

| # | টেবিল | কাজ | মডিউল |
|---|---|---|---|
| 1 | `tenants` | প্রত্যেক টেন্যান্ট (বিজনেস/কোম্পানি)-এর মূল রেকর্ড। বাকি সব টেবিল এর সাথে যুক্ত। | ১, ২ |
| 2 | `users` | ইউজারের তথ্য: Name, Email, Password (hash), Role (Admin / Manager / Salesman), Status (Active / Inactive)। | ১, ২ |
| 3 | `password_reset_otps` | ফরগেট/রিসেট পাসওয়ার্ডের জন্য পাঠানো ৪ ডিজিটের OTP, মেয়াদ ও ভেরিফাই হয়েছে কি না। | ১ |
| 4 | `token_blacklist` | লগআউট করা JWT টোকেন রাখা, যাতে লগআউটের পর সেই টোকেন আর কাজ না করে। | ১ |
| 5 | `menus` | সিস্টেমের সব মেনুর তালিকা। | ৩ |
| 6 | `user_menus` | কোন ইউজার কোন মেনু অ্যাক্সেস করতে পারবে, তার ট্যাগিং। | ৩ |
| 7 | `role_default_menus` | প্রতিটা রোলের (Admin / Manager / Salesman) ডিফল্ট মেনু। নতুন ইউজার তৈরি হলে এখান থেকে `user_menus`-এ কপি হবে। | ৩ |
| 8 | `business_settings` | প্রতি টেন্যান্টের সেটিংস: Logo, Business Name, Email, Phone, Address, VAT %, Lowest Quantity, Currency Code, Invoice Type। | ৪ |
| 9 | `colors` | প্রোডাক্টের কালারের তালিকা। | ৫ |
| 10 | `units` | প্রোডাক্টের ইউনিটের তালিকা। | ৫ |
| 11 | `sizes` | প্রোডাক্টের সাইজের তালিকা। | ৫ |
| 12 | `weights` | প্রোডাক্টের ওয়েটের তালিকা। | ৫ |
| 13 | `categories` | প্রোডাক্ট ক্যাটাগরি: Name, Image (অপশনাল), Position। | ৬ |
| 14 | `products` | প্রোডাক্ট: Code (অটো), Name, Category, Unit / Color / Size, Sales Price, Image (অপশনাল), Status, Position। | ৭ |
| 15 | `stock_layers` | FIFO স্টক লেয়ার/ব্যাচ: Product, Purchase Unit Cost, Quantity, Remaining Quantity, Stock Date। স্টক হিস্ট্রিও এখান থেকে দেখা যাবে। | ৮ |
| 16 | `customers` | কাস্টমার: Name, Phone, Total Sale, Total Paid, Total Due, Walk-in কি না। | ৯ |
| 17 | `sales_invoices` | ইনভয়েসের মূল তথ্য: Customer, Status, Payment Status, Sub Total, Invoice Discount, Taxable, VAT Rate, VAT Amount, Grand Total, Paid, Return Amount, Refund, Due। | ১০ |
| 18 | `sales_invoice_items` | ইনভয়েসের প্রতিটা প্রোডাক্ট লাইন: Product, Quantity, Unit Price, Line Gross, Line Discount, Line Total। | ১০ |
| 19 | `invoice_item_stock_allocations` | কোন ইনভয়েস লাইনে কোন স্টক লেয়ার থেকে কত পরিমাণ, কত Unit Cost-এ গেছে। এখান থেকেই COGS, প্রফিট, রিস্টক ও ওয়েস্টেজের লস হিসাব হবে। | ৮, ১০, ১২ |
| 20 | `payment_methods` | পেমেন্ট মেথডের তালিকা: Cash, bKash, Card ইত্যাদি। | ১১ |
| 21 | `customer_payments` | ইনভয়েসের বিপরীতে কাস্টমারের প্রতিটা পেমেন্ট: Invoice, Customer, Amount, Payment Method, Date। কাস্টমার পেমেন্ট হিস্ট্রিও এখান থেকে আসবে। | ৯, ১১ |
| 22 | `sales_returns` | প্রতিটা রিটার্নের মূল তথ্য: Invoice, Return Value, Due Adjustment, Refund Amount, Date। | ১২ |
| 23 | `sales_return_items` | রিটার্নের প্রতিটা আইটেম: Invoice Item, Quantity, Type (Restock / Wastage), Return Value, Loss Amount (Wastage হলে)। ওয়েস্টেজ লিস্ট এখান থেকে আসবে। | ১২ |
| 24 | `expense_categories` | এক্সপেন্স ক্যাটাগরি: Name (ইউনিক), Status, Position। | ১৩ |
| 25 | `expenses` | এক্সপেন্স: Title, Category, Amount, Expense Date, Note। | ১৩ |

> ড্যাশবোর্ড (মডিউল ১৪) ও রিপোর্টস (মডিউল ১৫)-এর জন্য আলাদা টেবিল লাগবে না। উপরের টেবিলগুলো থেকেই সব হিসাব বের করা হবে।

---

## টেবিলের কলাম ডিটেলস

### সাধারণ নিয়ম

- **Primary Key:** প্রতিটা টেবিলের `id` হবে `BIGINT GENERATED ALWAYS AS IDENTITY` (অটো-ইনক্রিমেন্ট)।
- **টাকার পরিমাণ:** সব অ্যামাউন্ট `NUMERIC(14,2)`। Float ব্যবহার করা হবে না, যাতে হিসাবে ভুল না হয়।
- **পরিমাণ (Quantity):** `NUMERIC(12,3)`, যাতে কেজি/লিটারের মতো দশমিক পরিমাণও রাখা যায়।
- **Status / Type জাতীয় কলাম:** `VARCHAR(20)` + `CHECK` constraint দিয়ে নির্দিষ্ট মান সীমাবদ্ধ।
- **সময়:** `TIMESTAMPTZ` (টাইমজোন সহ)।
- **কেস-ইনসেনসিটিভ ইউনিক:** `UNIQUE (tenant_id, LOWER(name))`।
- **Timestamps:** নিচের প্রতিটা টেবিলে এই দুটো কলাম থাকবে (টেবিলে আলাদা করে লেখা হয়নি):

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | রেকর্ড কখন তৈরি হয়েছে |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | রেকর্ড সর্বশেষ কখন আপডেট হয়েছে |

---

### 1. `tenants`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | টেন্যান্টের আইডি |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | টেন্যান্ট চালু আছে কি না |

### 2. `users`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | ইউজারের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | ইউজার কোন টেন্যান্টের |
| `name` | VARCHAR(100) | NOT NULL | ইউজারের নাম |
| `email` | VARCHAR(150) | NOT NULL, UNIQUE (LOWER(email)) | লগইনের ইমেইল; পরিবর্তন করা যাবে না |
| `password_hash` | VARCHAR(255) | NOT NULL | পাসওয়ার্ডের hash (bcrypt/argon2) |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'admin', CHECK IN ('admin','manager','salesman') | ইউজারের রোল |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Inactive হলে লগইন করতে পারবে না |
| `last_login_at` | TIMESTAMPTZ | NULL | সর্বশেষ লগইনের সময় |

### 3. `password_reset_otps`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | কোন ইউজারের OTP |
| `otp_hash` | VARCHAR(255) | NOT NULL | ৪ ডিজিটের OTP-এর hash (সরাসরি OTP রাখা হবে না) |
| `expires_at` | TIMESTAMPTZ | NOT NULL | OTP-এর মেয়াদ শেষের সময় |
| `attempts` | SMALLINT | NOT NULL, DEFAULT 0 | কতবার ভুল OTP দেওয়া হয়েছে (brute-force আটকাতে) |
| `verified_at` | TIMESTAMPTZ | NULL | OTP কখন ভেরিফাই হয়েছে |
| `used_at` | TIMESTAMPTZ | NULL | পাসওয়ার্ড রিসেটে কখন ব্যবহার হয়েছে; একবারের বেশি ব্যবহার করা যাবে না |

### 4. `token_blacklist`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `jti` | VARCHAR(64) | NOT NULL, UNIQUE | JWT-এর ইউনিক আইডি (jti claim) |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | কোন ইউজারের টোকেন |
| `expires_at` | TIMESTAMPTZ | NOT NULL | টোকেনের মেয়াদ; এর পরে রেকর্ড মুছে ফেলা যাবে |

### 5. `menus`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | মেনুর আইডি |
| `name` | VARCHAR(100) | NOT NULL | মেনুর নাম (যেমন: "Products") |
| `parent_id` | BIGINT | NULL, FK → menus.id | সাব-মেনু হলে প্যারেন্ট মেনু |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | মেনুর ক্রম |

### 6. `user_menus`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | কোন ইউজার |
| `menu_id` | BIGINT | NOT NULL, FK → menus.id | কোন মেনুর অ্যাক্সেস |
| — | — | UNIQUE (user_id, menu_id) | একই মেনু একই ইউজারকে দুবার দেওয়া যাবে না |

### 7. `role_default_menus`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `role` | VARCHAR(20) | NOT NULL, CHECK IN ('admin','manager','salesman') | কোন রোলের ডিফল্ট |
| `menu_id` | BIGINT | NOT NULL, FK → menus.id | ডিফল্ট মেনু |
| — | — | UNIQUE (role, menu_id) | একই মেনু একই রোলে দুবার থাকবে না |

### 8. `business_settings`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, UNIQUE, FK → tenants.id | প্রতি টেন্যান্টের একটাই সেটিংস |
| `logo_url` | VARCHAR(500) | NULL | লোগোর ফাইল পাথ/URL |
| `business_name` | VARCHAR(150) | NOT NULL | বিজনেসের নাম |
| `email` | VARCHAR(150) | NULL | বিজনেসের ইমেইল |
| `phone` | VARCHAR(20) | NULL | বিজনেসের ফোন |
| `address` | TEXT | NULL | বিজনেসের ঠিকানা |
| `vat_percentage` | NUMERIC(5,2) | NOT NULL, DEFAULT 0, CHECK (0–100) | ইনভয়েসে ব্যবহৃত VAT % |
| `lowest_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0 | লো স্টকের সীমা |
| `currency_code` | CHAR(3) | NOT NULL, DEFAULT 'BDT' | কারেন্সি কোড (ISO 4217) |
| `invoice_type` | VARCHAR(20) | NOT NULL, DEFAULT 'standard', CHECK IN ('standard','thermal') | ইনভয়েস PDF-এর ধরন |

### 9–12. `colors`, `units`, `sizes`, `weights`

> চারটা টেবিলের গঠন একই।

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `name` | VARCHAR(50) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | অ্যাট্রিবিউটের নাম; কেস-ইনসেনসিটিভ ইউনিক |

### 13. `categories`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | ক্যাটাগরির আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `name` | VARCHAR(100) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | ক্যাটাগরির নাম |
| `image_url` | VARCHAR(500) | NULL | ক্যাটাগরির ইমেজ (অপশনাল) |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & Drop ক্রম |

### 14. `products`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | প্রোডাক্টের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `code` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, code) | অটো-জেনারেটেড ইউনিক কোড |
| `name` | VARCHAR(150) | NOT NULL | প্রোডাক্টের নাম |
| `category_id` | BIGINT | NOT NULL, FK → categories.id, ON DELETE RESTRICT | ক্যাটাগরি; প্রোডাক্ট থাকলে ক্যাটাগরি ডিলিট আটকাবে |
| `unit_id` | BIGINT | NULL, FK → units.id, ON DELETE RESTRICT | ইউনিট |
| `color_id` | BIGINT | NULL, FK → colors.id, ON DELETE RESTRICT | কালার |
| `size_id` | BIGINT | NULL, FK → sizes.id, ON DELETE RESTRICT | সাইজ |
| `sales_price` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | বিক্রয়মূল্য |
| `image_url` | VARCHAR(500) | NULL | প্রোডাক্টের ইমেজ (অপশনাল) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & Drop ক্রম |

### 15. `stock_layers`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | লেয়ার/ব্যাচের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `product_id` | BIGINT | NOT NULL, FK → products.id, ON DELETE RESTRICT | কোন প্রোডাক্টের স্টক |
| `purchase_unit_cost` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | প্রতি ইউনিটের ক্রয়মূল্য |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | মোট যোগ হওয়া পরিমাণ |
| `remaining_quantity` | NUMERIC(12,3) | NOT NULL, CHECK (0 ≤ remaining ≤ quantity) | এখনও বিক্রি হয়নি এমন পরিমাণ; `remaining < quantity` হলে Edit/Delete বন্ধ |
| `stock_date` | DATE | NOT NULL | স্টক ইনের তারিখ; FIFO ক্রম এটা দিয়ে |
| `created_by` | BIGINT | NULL, FK → users.id | কে স্টক যোগ করেছে |

### 16. `customers`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | কাস্টমারের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `name` | VARCHAR(100) | NOT NULL | কাস্টমারের নাম |
| `phone` | VARCHAR(20) | NULL, UNIQUE (tenant_id, phone) | ফোন নম্বর |
| `is_walk_in` | BOOLEAN | NOT NULL, DEFAULT false | ডিফল্ট Walk-in Customer কি না; প্রতি টেন্যান্টে একটাই |
| `total_sale` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট বিক্রি (সিস্টেম আপডেট করবে) |
| `total_paid` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট পরিশোধ (সিস্টেম আপডেট করবে) |
| `total_due` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট বাকি (সিস্টেম আপডেট করবে) |

### 17. `sales_invoices`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | ইনভয়েসের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `invoice_no` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, invoice_no) | অটো-জেনারেটেড ইনভয়েস নম্বর |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id, ON DELETE RESTRICT | কোন কাস্টমারের ইনভয়েস |
| `invoice_date` | DATE | NOT NULL | ইনভয়েসের তারিখ |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'draft', CHECK IN ('draft','completed','returned') | ইনভয়েস স্ট্যাটাস |
| `payment_status` | VARCHAR(20) | NOT NULL, DEFAULT 'unpaid', CHECK IN ('unpaid','partial','paid','settled') | পেমেন্ট স্ট্যাটাস |
| `sub_total` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | সব লাইনের Line Total-এর যোগফল |
| `invoice_discount_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | পুরো ইনভয়েসের ডিসকাউন্ট |
| `taxable_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | sub_total − invoice_discount_amount |
| `vat_rate` | NUMERIC(5,2) | NOT NULL, DEFAULT 0 | ইনভয়েস তৈরির সময়কার VAT % (পরে সেটিংস বদলালেও পুরনো ইনভয়েস ঠিক থাকবে) |
| `vat_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | taxable_amount × vat_rate ÷ 100 |
| `grand_total` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | taxable_amount + vat_amount |
| `paid_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট পরিশোধ |
| `return_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট রিটার্ন ভ্যালু |
| `refund_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | মোট রিফান্ড |
| `due_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | grand_total − return_amount − (paid_amount − refund_amount) |
| `note` | TEXT | NULL | ইনভয়েসের নোট |
| `completed_at` | TIMESTAMPTZ | NULL | কখন Completed হয়েছে |
| `created_by` | BIGINT | NULL, FK → users.id | কে ইনভয়েস তৈরি করেছে |

### 18. `sales_invoice_items`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | লাইনের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE CASCADE | কোন ইনভয়েসের লাইন |
| `product_id` | BIGINT | NOT NULL, FK → products.id, ON DELETE RESTRICT | কোন প্রোডাক্ট |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | বিক্রির পরিমাণ |
| `unit_price` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | বিক্রির সময়কার প্রতি ইউনিটের দাম |
| `line_gross` | NUMERIC(14,2) | NOT NULL | quantity × unit_price |
| `line_discount_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | লাইনের ডিসকাউন্ট |
| `line_total` | NUMERIC(14,2) | NOT NULL | line_gross − line_discount_amount |
| `returned_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0, CHECK (<= quantity) | এই লাইন থেকে কত পরিমাণ ফেরত এসেছে |

### 19. `invoice_item_stock_allocations`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `invoice_item_id` | BIGINT | NOT NULL, FK → sales_invoice_items.id, ON DELETE CASCADE | কোন ইনভয়েস লাইন |
| `stock_layer_id` | BIGINT | NOT NULL, FK → stock_layers.id, ON DELETE RESTRICT | কোন লেয়ার থেকে স্টক কাটা হয়েছে |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | এই লেয়ার থেকে কত পরিমাণ |
| `unit_cost` | NUMERIC(14,2) | NOT NULL | ওই লেয়ারের ক্রয়মূল্য (COGS হিসাবের জন্য কপি রাখা) |
| `returned_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0, CHECK (<= quantity) | এই বরাদ্দ থেকে কত পরিমাণ রিটার্ন হয়েছে |

### 20. `payment_methods`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | মেথডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `name` | VARCHAR(50) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | মেথডের নাম (Cash, bKash, Card...) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |

### 21. `customer_payments`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | পেমেন্টের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE RESTRICT | কোন ইনভয়েসের বিপরীতে |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id, ON DELETE RESTRICT | কোন কাস্টমার; ইনভয়েসের কাস্টমারের সাথে মিলতে হবে |
| `payment_method_id` | BIGINT | NOT NULL, FK → payment_methods.id | পেমেন্ট মেথড |
| `amount` | NUMERIC(14,2) | NOT NULL, CHECK (> 0) | পেমেন্টের পরিমাণ |
| `payment_date` | DATE | NOT NULL | পেমেন্টের তারিখ |
| `note` | TEXT | NULL | নোট / ট্রানজেকশন রেফারেন্স |
| `created_by` | BIGINT | NULL, FK → users.id | কে পেমেন্ট নিয়েছে |

### 22. `sales_returns`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রিটার্নের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `return_no` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, return_no) | অটো-জেনারেটেড রিটার্ন নম্বর |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE RESTRICT | কোন ইনভয়েসের রিটার্ন |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id | কোন কাস্টমার |
| `return_date` | DATE | NOT NULL | রিটার্নের তারিখ |
| `return_value` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | ফেরত আইটেমগুলোর মোট মূল্য |
| `due_adjusted_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Due থেকে কত বাদ গেছে |
| `refund_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | কাস্টমারকে কত টাকা ফেরত দেওয়া হয়েছে |
| `refund_method_id` | BIGINT | NULL, FK → payment_methods.id | রিফান্ড কোন মেথডে দেওয়া হয়েছে |
| `note` | TEXT | NULL | রিটার্নের কারণ / নোট |
| `created_by` | BIGINT | NULL, FK → users.id | কে রিটার্ন করেছে |

### 23. `sales_return_items`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | রেকর্ডের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `return_id` | BIGINT | NOT NULL, FK → sales_returns.id, ON DELETE CASCADE | কোন রিটার্নের আইটেম |
| `invoice_item_id` | BIGINT | NOT NULL, FK → sales_invoice_items.id | ইনভয়েসের কোন লাইন ফেরত |
| `product_id` | BIGINT | NOT NULL, FK → products.id | কোন প্রোডাক্ট (রিপোর্ট সহজ করতে) |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | ফেরতের পরিমাণ |
| `return_type` | VARCHAR(20) | NOT NULL, CHECK IN ('restock','wastage') | Restock নাকি Wastage |
| `return_value` | NUMERIC(14,2) | NOT NULL | এই আইটেমের ফেরত মূল্য |
| `loss_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Wastage হলে ক্রয়মূল্যের সমান লস (FIFO বরাদ্দ থেকে); Restock হলে 0 |

### 24. `expense_categories`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | ক্যাটাগরির আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `name` | VARCHAR(100) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | ক্যাটাগরির নাম |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & Drop ক্রম |

### 25. `expenses`

| কলাম | ডেটা টাইপ | প্রপার্টি | কাজ |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | এক্সপেন্সের আইডি |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | কোন টেন্যান্টের |
| `expense_category_id` | BIGINT | NOT NULL, FK → expense_categories.id, ON DELETE RESTRICT | কোন ক্যাটাগরির খরচ |
| `title` | VARCHAR(150) | NOT NULL | খরচের শিরোনাম |
| `amount` | NUMERIC(14,2) | NOT NULL, CHECK (> 0) | খরচের পরিমাণ |
| `expense_date` | DATE | NOT NULL | খরচের তারিখ |
| `note` | TEXT | NULL | নোট |
| `created_by` | BIGINT | NULL, FK → users.id | কে খরচ যোগ করেছে |
