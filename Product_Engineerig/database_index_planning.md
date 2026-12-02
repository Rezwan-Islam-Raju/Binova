# ডেটাবেস Index প্ল্যানিং

> ভিত্তি: [ডেটাবেস প্ল্যানিং.md](ডেটাবেস%20প্ল্যানিং.md) ও [প্রজেক্টের ফিচার প্ল্যানিং.md](প্রজেক্টের%20ফিচার%20প্ল্যানিং.md)। ডেটাবেস: PostgreSQL।

## সাধারণ নিয়ম

1. **Primary Key:** প্রতিটা টেবিলের `id`-তে PostgreSQL নিজে থেকেই ইনডেক্স তৈরি করে। তাই নিচে আলাদা করে লেখা হয়নি।
2. **সাধারণ UNIQUE constraint:** যেমন `UNIQUE (tenant_id, code)`। এগুলোও নিজে থেকেই ইনডেক্স তৈরি করে। নিচে ধরন হিসেবে "অটো" লেখা আছে, এগুলোর জন্য আলাদা `CREATE INDEX` লাগবে না।
3. **Expression / Partial UNIQUE:** যেমন `LOWER(name)` বা `WHERE is_walk_in`। এগুলো constraint দিয়ে হয় না, `CREATE UNIQUE INDEX` দিয়ে বানাতে হবে।
4. **`tenant_id` আগে:** মাল্টি-টেন্যান্ট অ্যাপে প্রায় প্রতিটা কোয়েরিতে `WHERE tenant_id = ?` থাকে। তাই composite ইনডেক্সে `tenant_id` প্রথম কলাম।
5. **Foreign Key:** PostgreSQL FK কলামে নিজে থেকে ইনডেক্স তৈরি **করে না**। যেসব FK দিয়ে JOIN হয়, অথবা `ON DELETE RESTRICT/CASCADE` চেক হয় (যেমন: ক্যাটাগরি ডিলিটের আগে প্রোডাক্ট আছে কি না), শুধু সেগুলোতে ইনডেক্স রাখা হয়েছে।
6. **অতিরিক্ত ইনডেক্স নয়:** প্রতিটা ইনডেক্স INSERT/UPDATE ধীর করে। তাই শুধু ফিচারে যেসব কোয়েরি আসলেই চলবে, সেগুলোর জন্য ইনডেক্স রাখা হয়েছে।

**নামকরণ:** `uq_<table>_<cols>` = ইউনিক, `ix_<table>_<cols>` = সাধারণ ইনডেক্স।

---

## টেবিল অনুযায়ী ইনডেক্স

### 1. `tenants`

অতিরিক্ত কোনো ইনডেক্স লাগবে না। সব লুকআপ `id` (PK) দিয়ে হয়।

### 2. `users`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_users_email` | `LOWER(email)` | Unique, Expression | লগইন ও ফরগেট পাসওয়ার্ডে ইমেইল দিয়ে ইউজার খোঁজা; কেস-ইনসেনসিটিভ ইউনিক ইমেইল নিশ্চিত করা |
| `ix_users_tenant` | `(tenant_id)` | B-tree | ইউজার লিস্ট: Admin নিজের টেন্যান্টের ইউজার দেখবে |

### 3. `password_reset_otps`

অতিরিক্ত কোনো ইনডেক্স লাগবে না। টেবিলটা ছোট থাকবে (শুধু সাম্প্রতিক OTP)।

### 4. `token_blacklist`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `jti` UNIQUE | `(jti)` | Unique (অটো) | **প্রতিটা API রিকোয়েস্টে** টোকেন ব্ল্যাকলিস্টে আছে কি না চেক করা, তাই এটা সবচেয়ে বেশি ব্যবহৃত লুকআপ |

### 5. `menus`

অতিরিক্ত কোনো ইনডেক্স লাগবে না। পুরো সিস্টেমে মেনু হাতে গোনা কয়েকটা।

### 6. `user_menus`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_user_menus_user_menu` | `(user_id, menu_id)` | Unique (অটো) | লগইনের পর ইউজারের মেনু লোড করা; একই মেনু দুবার না দেওয়া |

### 7. `role_default_menus`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_role_default_menus_role_menu` | `(role, menu_id)` | Unique (অটো) | নতুন ইউজার তৈরির সময় রোলের ডিফল্ট মেনু খোঁজা |

### 8. `business_settings`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `tenant_id` UNIQUE | `(tenant_id)` | Unique (অটো) | টেন্যান্টের সেটিংস লোড করা (ইনভয়েস, VAT, লো স্টক সব জায়গায় লাগে) |

### 9–12. `colors`, `units`, `sizes`, `weights`

> চারটা টেবিলে একই ইনডেক্স।

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_<table>_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | কেস-ইনসেনসিটিভ ইউনিক নাম ("Red" = "red"); টেন্যান্টের লিস্ট দেখাতেও এটাই কাজে লাগবে |

### 13. `categories`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_categories_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | কেস-ইনসেনসিটিভ ইউনিক নাম |
| `ix_categories_tenant_position` | `(tenant_id, position)` | B-tree | Drag & Drop ক্রম অনুযায়ী ক্যাটাগরি লিস্ট |

### 14. `products`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_products_tenant_code` | `(tenant_id, code)` | Unique (অটো) | ইউনিক প্রোডাক্ট কোড; কোড দিয়ে প্রোডাক্ট খোঁজা |
| `ix_products_tenant_position` | `(tenant_id, position)` | B-tree | Drag & Drop ক্রম অনুযায়ী প্রোডাক্ট লিস্ট |
| `ix_products_category_position` | `(category_id, position)` | B-tree (FK) | ক্যাটাগরি অনুযায়ী প্রোডাক্ট দেখানো; ক্যাটাগরি ডিলিটের আগে প্রোডাক্ট আছে কি না চেক |

### 15. `stock_layers`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_stock_layers_fifo` | `(product_id, stock_date, id)` `INCLUDE (remaining_quantity)` `WHERE remaining_quantity > 0` | Partial, Covering | **FIFO-র মূল ইনডেক্স।** বিক্রির সময় প্রোডাক্টের সবচেয়ে পুরনো, স্টক বাকি আছে এমন লেয়ার খোঁজা। প্রোডাক্টের বর্তমান স্টক, স্টক লিস্ট ও লো স্টক হিসাবেও এটা কাজে লাগবে। শেষ হয়ে যাওয়া লেয়ার ইনডেক্সে থাকবে না, তাই ইনডেক্স ছোট থাকবে। |
| `ix_stock_layers_tenant_date` | `(tenant_id, stock_date DESC)` | B-tree | স্টক হিস্ট্রি (Stock In) লিস্ট ও স্টক রিপোর্টের তারিখ ফিল্টার |

### 16. `customers`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_customers_tenant_phone` | `(tenant_id, phone)` | Unique (অটো) | ফোন নম্বর দিয়ে কাস্টমার খোঁজা; টেন্যান্টের কাস্টমার লিস্টেও কাজে লাগবে |
| `uq_customers_walk_in` | `(tenant_id)` `WHERE is_walk_in = true` | Unique, Partial | প্রতি টেন্যান্টে একটাই Walk-in Customer নিশ্চিত করা এবং দ্রুত খুঁজে পাওয়া |
| `ix_customers_due` | `(tenant_id, total_due DESC)` `WHERE total_due > 0` | Partial | কাস্টমার ডিউ লিস্ট, ড্যাশবোর্ডের ডিউ কাস্টমার (টপ ১০), ডিউ রিপোর্ট |

### 17. `sales_invoices`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_sales_invoices_tenant_no` | `(tenant_id, invoice_no)` | Unique (অটো) | ইনভয়েস নম্বর দিয়ে খোঁজা |
| `ix_sales_invoices_tenant_date` | `(tenant_id, invoice_date DESC, id DESC)` | B-tree | ইনভয়েস লিস্ট, ড্যাশবোর্ডের রিসেন্ট ইনভয়েস (টপ ১০) |
| `ix_sales_invoices_tenant_status_date` | `(tenant_id, status, invoice_date)` | B-tree | ড্যাশবোর্ড ও রিপোর্ট: পিরিয়ড অনুযায়ী Completed ইনভয়েসের সেলস, VAT, প্রফিট; Draft/Completed ইনভয়েসের সংখ্যা |
| `ix_sales_invoices_customer_date` | `(customer_id, invoice_date DESC)` | B-tree (FK) | কাস্টমারের ইনভয়েস লিস্ট; কাস্টমার ডিলিটের আগে চেক |

### 18. `sales_invoice_items`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_sales_invoice_items_invoice` | `(invoice_id)` | B-tree (FK) | ইনভয়েসের সব লাইন লোড করা (ডিটেল, PDF, রিটার্ন); ইনভয়েস ডিলিটে CASCADE |
| `ix_sales_invoice_items_product` | `(product_id)` | B-tree (FK) | প্রোডাক্ট ডিলিটের আগে সেলস হিস্ট্রি আছে কি না চেক; প্রোডাক্ট অনুযায়ী সেলস রিপোর্ট |

### 19. `invoice_item_stock_allocations`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_allocations_invoice_item` | `(invoice_item_id)` | B-tree (FK) | ইনভয়েস লাইনের COGS হিসাব; রিটার্নে কোন লেয়ারে স্টক ফেরত যাবে বা Wastage-এর লস কত, তা বের করা |

### 20. `payment_methods`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_payment_methods_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | কেস-ইনসেনসিটিভ ইউনিক নাম; টেন্যান্টের মেথড লিস্ট |

### 21. `customer_payments`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_customer_payments_invoice` | `(invoice_id)` | B-tree (FK) | ইনভয়েসের সব পেমেন্ট দেখা; Paid/Due পুনরায় হিসাব |
| `ix_customer_payments_customer_date` | `(customer_id, payment_date DESC)` | B-tree (FK) | কাস্টমার পেমেন্ট হিস্ট্রি |
| `ix_customer_payments_tenant_date` | `(tenant_id, payment_date)` | B-tree | ড্যাশবোর্ড ও রিপোর্টে পিরিয়ড অনুযায়ী মোট কালেকশন |

### 22. `sales_returns`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_sales_returns_tenant_no` | `(tenant_id, return_no)` | Unique (অটো) | রিটার্ন নম্বর দিয়ে খোঁজা |
| `ix_sales_returns_tenant_date` | `(tenant_id, return_date DESC)` | B-tree | রিটার্ন লিস্ট; ড্যাশবোর্ড ও রিপোর্টে পিরিয়ড অনুযায়ী রিটার্ন |

### 23. `sales_return_items`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_sales_return_items_return` | `(return_id)` | B-tree (FK) | রিটার্নের সব আইটেম লোড করা; CASCADE |
| `ix_sales_return_items_wastage` | `(tenant_id, created_at DESC)` `WHERE return_type = 'wastage'` | Partial | ওয়েস্টেজ লিস্ট; ড্যাশবোর্ড ও রিপোর্টে পিরিয়ড অনুযায়ী ওয়েস্টেজ লস |

### 24. `expense_categories`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `uq_expense_categories_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | ইউনিক ক্যাটাগরি নাম |
| `ix_expense_categories_tenant_position` | `(tenant_id, position)` | B-tree | Drag & Drop ক্রম অনুযায়ী লিস্ট |

### 25. `expenses`

| ইনডেক্স | কলাম | ধরন | কেন দরকার |
|---|---|---|---|
| `ix_expenses_tenant_date` | `(tenant_id, expense_date DESC)` | B-tree | এক্সপেন্স লিস্ট ও ডেট ফিল্টার; ড্যাশবোর্ডের রিসেন্ট এক্সপেন্স; এক্সপেন্স রিপোর্ট |

---

## ইচ্ছাকৃতভাবে যেগুলোতে ইনডেক্স রাখা হয়নি

| কলাম | কারণ |
|---|---|
| সব টেবিলের `created_by` | শুধু তথ্য রাখার জন্য; এটা দিয়ে কোনো কোয়েরি বা ফিল্টার নেই, আর ইউজার ডিলিট না করে Inactive করা হবে |
| `customer_payments.payment_method_id`, `sales_returns.refund_method_id` | পেমেন্ট মেথড খুব কম ডিলিট হয়; ভবিষ্যতে মেথড অনুযায়ী রিপোর্ট লাগলে যোগ করা হবে |
| `sales_returns.customer_id`, `sales_return_items.product_id` | কাস্টমার/প্রোডাক্টের ডিলিট আগেই ইনভয়েস দিয়ে আটকে যায়; আলাদা কোয়েরি নেই |
| `status` বা `role` এককভাবে | মাত্র ২–৩টা মান, তাই একা ইনডেক্স কাজে আসে না; দরকার হলে composite ইনডেক্সের অংশ হিসেবে আছে |
| ক্লিনআপ জব (`expires_at`) ও কম ব্যবহৃত FK চেক (OTP, টোকেন, মেনু, ইউনিট/কালার/সাইজ, স্টক লেয়ার, রিটার্ন, এক্সপেন্স ক্যাটাগরি) | খুব কম চলে বা টেবিল ছোট; Sequential scan যথেষ্ট। পরে স্লো হলে যোগ করা যাবে |

## ভবিষ্যতে লাগতে পারে

| ইনডেক্স | কখন দরকার হবে |
|---|---|
| `products.name`, `customers.name`-এ `pg_trgm` GIN ইনডেক্স | প্রোডাক্ট বা কাস্টমার নাম দিয়ে সার্চ (`ILIKE '%...%'`) ফিচার যোগ হলে |
| প্রোডাক্ট ভেরিয়েন্ট টেবিলের ইনডেক্স | একটা প্রোডাক্টে একাধিক Color/Size রাখার সিদ্ধান্ত হলে |
