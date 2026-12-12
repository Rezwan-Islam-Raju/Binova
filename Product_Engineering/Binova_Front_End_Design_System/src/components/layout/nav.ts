import {
    Banknote,
    Boxes,
    Building2,
    LayoutGrid,
    LineChart,
    Package,
    Palette,
    ReceiptText,
    ShieldCheck,
    SlidersHorizontal,
    Tags,
    Undo2,
    UserCog,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react';

export type NavItem = { label: string; to: string; Icon: LucideIcon; adminOnly?: boolean };

/** Sidebar items, per the modules in feature planning */
export const PRIMARY_NAV: NavItem[] = [
    { label: 'Dashboard', to: '/app/dashboard', Icon: LayoutGrid },
    { label: 'Sales invoices', to: '/app/invoices', Icon: ReceiptText },
    { label: 'Products', to: '/app/products', Icon: Package },
    { label: 'Stock', to: '/app/stock', Icon: Boxes },
    { label: 'Customers', to: '/app/customers', Icon: Users },
    { label: 'Payments', to: '/app/payments', Icon: Wallet },
    { label: 'Returns', to: '/app/returns', Icon: Undo2 },
    { label: 'Expenses', to: '/app/expenses', Icon: Banknote },
    { label: 'Reports', to: '/app/reports', Icon: LineChart },
];

export const SETTINGS_NAV: NavItem[] = [
    { label: 'Categories', to: '/app/categories', Icon: Tags },
    { label: 'Attributes', to: '/app/attributes', Icon: SlidersHorizontal },
    { label: 'Business', to: '/app/settings/business', Icon: Building2, adminOnly: true },
    { label: 'Users & roles', to: '/app/users', Icon: UserCog, adminOnly: true },
    { label: 'Menu permissions', to: '/app/menu-permissions', Icon: ShieldCheck, adminOnly: true },
];

export const DESIGN_NAV: NavItem = { label: 'Design system', to: '/', Icon: Palette };
