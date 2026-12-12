# Project Feature Planning

> **General rule:** this is a multi-tenant application. Wherever needed (e.g. users, menu permissions, business settings, product attributes, categories, etc.), there will be a `tenant_id`, and each tenant can only see and change their own data.

## Module 1: Authentication

| Feature | Feature details |
|---|---|
| Registration | Register with Name, Email, Password. A user has one Role (Admin / Manager / Salesman). On registration the default role is Admin. |
| Login | Log in with Email & Password. On success a JWT token is issued. |
| Logout | The user can log out. |
| Forgot Password | User enters Email → a 4-digit OTP is sent to that Email → after verifying the OTP the user can set a new password. |
| Password Reset | User enters Email → a 4-digit OTP is sent to that Email → after verifying the OTP the user can reset the password. |

## Module 2: User & Role Management

> Note: this is a multi-tenant application. Each tenant's data and users are separate.

| Feature | Feature details |
|---|---|
| My Profile | After logging in, a user can view and update their own profile. Password reset is also possible from here. However, the Email address cannot be changed. |
| User List | Only Admin can use it, and only for their own tenant's users. New users can be Created, Updated, Deleted and Shown. No other role can do this. |
| User Status | A user's status is Active or Inactive. Active users can log in; Inactive users cannot. |
| Roles | Three roles: Admin, Manager, Salesman. What each role can do will be decided later. |

## Module 3: Menu Permission

| Feature | Feature details |
|---|---|
| Menu List | A list of every menu in the application, each menu appearing once. |
| User Menus | Tagging of which menus each user has access to. |
| Default Menus | Default menu access is fixed per role (Admin / Manager / Salesman). When a new user is created, they receive these default menus according to their role. |

## Module 4: Business Settings

| Feature | Feature details |
|---|---|
| Business Settings | Every tenant has their own settings: Logo, Business Name, Email, Phone, Address, VAT Percentage (%), Lowest Quantity (the minimum quantity that triggers a low-stock alert), Currency Code. |
| Invoice Type | A tenant can choose between two invoice types: Standard Invoice or Thermal Invoice. |

## Module 5: Product Attributes / Variants

> Note: all four attributes follow the same pattern — List, Create, Update, Delete. Names are **case-insensitive**, so "RED", "Red" and "red" are treated the same; the same name cannot be created twice.

| Feature | Feature details |
|---|---|
| Color | View the color list; create, update and delete colors. |
| Product Unit | View the unit list; create, update and delete units. |
| Size | View the size list; create, update and delete sizes. |
| Weight | View the weight list; create, update and delete weights. |

## Module 6: Product Category

| Feature | Feature details |
|---|---|
| Category Management | Each tenant's users can view, create, update and delete their own tenant's categories. Every category has a `tenant_id`. |
| Category Image | An image can be uploaded for a category. The image is **optional** — it may or may not be given. |
| Category Order / Position | Every category has a `position` (order number: 1, 2, 3...). On the frontend categories can be reordered via Drag & Drop, and `position` is updated to the new order. |
| Delete Protection | If any product is assigned to a category, that category cannot be deleted. (The product module is built later.) |

## Module 7: Product

| Feature | Feature details |
|---|---|
| Product Management | View the product list; create, update and delete products. Every product has a `tenant_id` and belongs to one category. |
| Product Code | Every product has a unique code that is **auto-generated** on the backend. The code is never sent from the frontend. |
| Product Attributes | Unit, Color and Size attributes can be linked to a product (from Module 5). |
| Sales Price | Every product has a Sales Price. |
| Product Status | A product's status is Active or Inactive. |
| Product Image | An image can be uploaded for a product. The image is **optional**. |
| Product Order / Position | Like categories, every product has a `position`. Products can be reordered via Drag & Drop on the frontend. |
| Delete Protection | If a product is in stock or has any sales history, it cannot be deleted. (Stock and sales modules are built later.) |

## Module 8: Product Stock (FIFO)

> Note: stock runs on the **FIFO (First In, First Out)** method. Every time a product is purchased and added to stock, a new **stock layer / batch** is created. At sale time stock is deducted from the oldest layer first. This allows the real purchase cost (COGS — Cost of Goods Sold) and correct profit to be computed for every sale.

| Feature | Feature details |
|---|---|
| Stock In | A new stock layer/batch is created with Product, Purchase Unit Cost, Quantity and Stock Date. On creation `remaining_quantity = quantity` is set. |
| Stock Out (FIFO) | At sale time `remaining_quantity` is reduced on the oldest layer first; when that is exhausted, the next layer is used. COGS is computed using the Purchase Unit Cost of whichever layer the quantity came from. |
| Stock Update / Delete | A stock layer can be updated or deleted, **but** once any quantity has been sold from a layer (i.e. `remaining_quantity < quantity`), that layer can no longer be edited or deleted. |
| Stock List | Current stock per product can be viewed. |
| Low Stock | A list of products whose stock has fallen to or below the Lowest Quantity (Module 4, business settings). |
| Stock History (Stock In) | History of when which product was added to stock, in what quantity, at what unit cost. (No Stock Out history needed) |

## Module 9: Customer

| Feature | Feature details |
|---|---|
| Customer Management | View the customer list; create, update and delete customers. A customer has Name & Phone Number. Every customer has a `tenant_id` showing which tenant they belong to. |
| Customer Totals (auto) | Every customer has Total Sale, Total Paid and Total Due. These do not come from the frontend — **the system computes them**: whenever a sale is created or a payment is made, that customer's three values are updated automatically. |
| Default Customer (Walk-in Customer) | Every tenant has one default customer named "Walk-in Customer". |
| Customer Due List | A list of customers who still owe money (Due). |
| Customer Payment History | History of when and how much each customer paid against their Due. |

## Module 10: Sales Invoice

### Statuses

- **Invoice status:** `Draft`, `Completed`, `Returned`
- **Payment status:** `Unpaid`, `Partial`, `Paid`, `Settled`

### Calculation Formulas

| Field | Formula |
|---|---|
| Line Gross | `sold_quantity × sale_unit_price` |
| Line Total | `line_gross − line_discount_amount` |
| Sub Total | Sum of all lines' `line_total` |
| Taxable Amount | `sub_total − invoice_discount_amount` |
| VAT Amount | `taxable_amount × vat_rate ÷ 100` |
| Grand Total | `taxable_amount + vat_amount` |
| Due | `grand_total − return_amount − (paid − refund)` |

### Features

| Feature | Feature details |
|---|---|
| Create Invoice | A new invoice is created with a customer and product lines (Quantity, Unit Price, Line Discount). All amounts are computed by the system per the formulas above. |
| Invoice List | A list of all invoices can be viewed. |
| Invoice Update | An invoice can be updated. |
| Invoice Delete | An invoice can be deleted. |
| Draft → Completed | A Draft invoice can be marked Completed. |
| Invoice PDF | An invoice PDF can be generated (per the Standard / Thermal invoice type in business settings). |

## Module 11: Customer Payment

> Note: a customer can pay in full or buy on credit (Due). Every payment is taken **against a specific invoice**.

| Feature | Feature details |
|---|---|
| Create Payment | A payment can be taken against an invoice: either the full amount at invoice creation, or later partial payments on a Due invoice. |
| Payment List / Update / Delete | Payments can be listed, updated and deleted per invoice. |
| Payment Method | Payment methods exist, e.g.: Cash, bKash, Card, etc. |
| Invoice Status Check | Payments can only be taken on **Completed** or **Returned** invoices. Payments cannot be taken on **Draft** invoices. |
| Customer Check | The payment's customer must be the same as the invoice's customer. One customer's invoice cannot take another customer's payment. |
| Auto Update | When a payment is created / updated / deleted, the invoice's Paid, Due and payment status, plus the customer's Total Paid and Total Due, are updated automatically. |

## Module 12: Sale Return & Wastage

> Note: when a customer returns products, each returned item can be one of two types:
> - **Restock:** the product is fine and can be sold again → goes back to stock.
> - **Wastage:** the product is damaged / not sellable → does not go back to stock and counts as a **loss equal to the product's purchase cost**.
>
> In a single invoice's return, some items can be Restock and others Wastage.

| Feature | Feature details |
|---|---|
| Create Return | A return is created by picking items and quantities from an invoice. Restock or Wastage must be chosen for each item. Returns are only allowed on **Completed** or **Returned** invoices. |
| Restock | Restock items go back into stock so they can be sold later. |
| Wastage | Wastage items do not go back to stock. Per FIFO, that item's purchase cost (Purchase Unit Cost × Quantity) is recorded as a loss. |
| Return Value | The returned items' value is computed and added to the invoice's `return_amount`. |
| Due Adjustment | If the invoice has a Due, the return value is first deducted from Due. The invoice's and customer's totals are updated automatically. |
| Refund | If the return value exceeds Due, the excess money is refunded to the customer and recorded in the invoice's `refund`. |
| Return List | A list of all returns can be viewed. |
| Wastage List | A list of all wastage items and their loss amounts can be viewed. |

## Module 13: Expense

| Feature | Feature details |
|---|---|
| Expense Category | The expense category list can be viewed, created, updated and deleted. Category names are **unique** (within the tenant). |
| Expense Category Status | A category can be Active or Inactive. An Inactive category cannot be selected for a new expense. |
| Expense Category Order / Position | Every category has a `position`. Order can be arranged via Drag & Drop on the frontend. |
| Expense Management | The expense list can be viewed, created, updated and deleted. Every expense has: Title, Expense Category, Amount, Expense Date, Note. |
| Date Filter | The expense list can be filtered by date (From – To). |

## Module 14: Dashboard

| Feature | Feature details |
|---|---|
| Period Filter | Dashboard data can be filtered by period: Today, This Week, This Month. |
| Financial Summary | For the selected period: Sales, Profit, VAT Collected, Due, Expense, Return, Wastage. |
| Invoice & Customer Summary | Number of Completed invoices, number of Draft invoices, total number of customers. |
| Low Stock List | Products whose stock has fallen below Lowest Quantity, in a table (max 10). |
| Recent Invoices | List of the latest 10 invoices. |
| Due Customer List | Customers who have a Due, in a list (max 10). |
| Recent Expenses | List of the latest 10 expenses. |

## Module 15: Reports

> Note: every report can be filtered by period: Last 7 Days (default), Last 30 Days, This Month, and Custom Date Range (From – To).

| Feature | Feature details |
|---|---|
| Sales Report | Sales report for the selected period. |
| Profit / Loss Report | Profit & loss report for the selected period (using COGS per FIFO). |
| Due Report | Report of customers' outstanding (Due) money. |
| Stock Report | Stock report per product. |
| Expense Report | Expense report for the selected period. |
