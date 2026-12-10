import {
  Banknote,
  Boxes,
  Building2,
  CreditCard,
  LayoutGrid,
  LineChart,
  Package,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
  Tags,
  Trash2,
  Undo2,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { MENU } from "@/lib/constants";

export type NavItem = {
  label: string;
  href: string;
  menu: string;
  Icon: LucideIcon;
  adminOnly?: boolean;
  matchPrefixes?: string[];
};

export const PRIMARY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", menu: MENU.DASHBOARD, Icon: LayoutGrid },
  { label: "Sales invoices", href: "/invoices", menu: MENU.SALES_INVOICES, Icon: ReceiptText },
  { label: "Products", href: "/products", menu: MENU.PRODUCTS, Icon: Package },
  { label: "Stock", href: "/stock", menu: MENU.STOCK, Icon: Boxes },
  { label: "Customers", href: "/customers", menu: MENU.CUSTOMERS, Icon: Users },
  { label: "Payments", href: "/payments", menu: MENU.PAYMENTS, Icon: Wallet },
  {
    label: "Returns",
    href: "/returns",
    menu: MENU.RETURNS,
    Icon: Undo2,
    matchPrefixes: ["/returns"],
  },
  {
    label: "Wastage",
    href: "/returns/wastage",
    menu: MENU.WASTAGE,
    Icon: Trash2,
  },
  { label: "Expenses", href: "/expenses", menu: MENU.EXPENSES, Icon: Banknote },
  {
    label: "Reports",
    href: "/reports/sales",
    menu: MENU.REPORTS,
    Icon: LineChart,
    matchPrefixes: ["/reports"],
  },
];

export const SETTINGS_NAV: NavItem[] = [
  { label: "Categories", href: "/settings/categories", menu: MENU.CATEGORIES, Icon: Tags },
  { label: "Attributes", href: "/settings/attributes", menu: MENU.ATTRIBUTES, Icon: SlidersHorizontal },
  { label: "Business", href: "/settings/business", menu: MENU.BUSINESS_SETTINGS, Icon: Building2, adminOnly: true },
  { label: "Payment methods", href: "/settings/payment-methods", menu: MENU.PAYMENT_METHODS, Icon: CreditCard, adminOnly: true },
  { label: "Users & roles", href: "/settings/users", menu: MENU.USERS, Icon: UserCog, adminOnly: true },
  {
    label: "Menu permissions",
    href: "/settings/menu-permissions",
    menu: MENU.USERS,
    Icon: ShieldCheck,
    adminOnly: true,
    matchPrefixes: ["/settings/menu-permissions", "/settings/users/"],
  },
];
