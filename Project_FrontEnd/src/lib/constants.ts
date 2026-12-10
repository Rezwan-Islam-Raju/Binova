export const MENU = {
  DASHBOARD: "Dashboard",
  PRODUCTS: "Products",
  CATEGORIES: "Categories",
  ATTRIBUTES: "Attributes",
  STOCK: "Stock",
  SALES_INVOICES: "Sales invoices",
  PAYMENTS: "Payments",
  RETURNS: "Returns",
  WASTAGE: "Wastage",
  CUSTOMERS: "Customers",
  EXPENSES: "Expenses",
  REPORTS: "Reports",
  USERS: "Users",
  PAYMENT_METHODS: "Payment methods",
  BUSINESS_SETTINGS: "Business settings",
} as const;

export const ROLE = {
  ADMIN: "admin",
  MANAGER: "manager",
  SALESMAN: "salesman",
} as const;

export const PER_PAGE = 20;

export const ROUTES = {
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  DASHBOARD: "/dashboard",
  FORBIDDEN: "/forbidden",
} as const;
