/** Sample data made up for design purposes. In the real app it will come from the API. */

export type Product = {
    id: number;
    code: string;
    name: string;
    category: string;
    unit: string;
    color: string | null;
    size: string | null;
    salesPrice: number;
    stock: number;
    status: 'active' | 'inactive';
};

export const PRODUCTS: Product[] = [
    { id: 1, code: 'PRD-0001', name: 'Cotton T-Shirt', category: 'Apparel', unit: 'pcs', color: 'Black', size: 'M', salesPrice: 450, stock: 64, status: 'active' },
    { id: 2, code: 'PRD-0002', name: 'Cotton T-Shirt', category: 'Apparel', unit: 'pcs', color: 'White', size: 'L', salesPrice: 450, stock: 4, status: 'active' },
    { id: 3, code: 'PRD-0003', name: 'Denim Jeans', category: 'Apparel', unit: 'pcs', color: 'Blue', size: '32', salesPrice: 1850, stock: 22, status: 'active' },
    { id: 4, code: 'PRD-0004', name: 'Basmati Rice', category: 'Grocery', unit: 'kg', color: null, size: null, salesPrice: 135, stock: 310.5, status: 'active' },
    { id: 5, code: 'PRD-0005', name: 'Soybean Oil 5L', category: 'Grocery', unit: 'bottle', color: null, size: null, salesPrice: 920, stock: 0, status: 'active' },
    { id: 6, code: 'PRD-0006', name: 'Steel Water Bottle', category: 'Household', unit: 'pcs', color: 'Silver', size: '750ml', salesPrice: 690, stock: 18, status: 'active' },
    { id: 7, code: 'PRD-0007', name: 'Ceramic Mug', category: 'Household', unit: 'pcs', color: 'Cream', size: null, salesPrice: 280, stock: 7, status: 'inactive' },
    { id: 8, code: 'PRD-0008', name: 'Notebook A5', category: 'Stationery', unit: 'pcs', color: 'Red', size: 'A5', salesPrice: 120, stock: 145, status: 'active' },
    { id: 9, code: 'PRD-0009', name: 'Gel Pen (Box)', category: 'Stationery', unit: 'box', color: 'Blue', size: null, salesPrice: 240, stock: 3, status: 'active' },
    { id: 10, code: 'PRD-0010', name: 'Wall Clock', category: 'Household', unit: 'pcs', color: 'Black', size: '12in', salesPrice: 1450, stock: 11, status: 'inactive' },
    { id: 11, code: 'PRD-0011', name: 'Red Lentils', category: 'Grocery', unit: 'kg', color: null, size: null, salesPrice: 110, stock: 88, status: 'active' },
    { id: 12, code: 'PRD-0012', name: 'Hoodie', category: 'Apparel', unit: 'pcs', color: 'Grey', size: 'XL', salesPrice: 2200, stock: 9, status: 'active' },
];

/** Lowest Quantity from Business Settings */
export const LOWEST_QUANTITY = 10;

export type Invoice = {
    id: number;
    no: string;
    customer: string;
    date: string;
    status: 'draft' | 'completed' | 'returned';
    paymentStatus: 'unpaid' | 'partial' | 'paid' | 'settled';
    grandTotal: number;
    due: number;
};

export const INVOICES: Invoice[] = [
    { id: 1, no: 'INV-1042', customer: 'Walk-in Customer', date: '2026-11-14', status: 'completed', paymentStatus: 'paid', grandTotal: 1035, due: 0 },
    { id: 2, no: 'INV-1041', customer: 'Karim Store', date: '2026-11-14', status: 'completed', paymentStatus: 'partial', grandTotal: 18400, due: 6400 },
    { id: 3, no: 'INV-1040', customer: 'Nadia Akter', date: '2026-11-13', status: 'draft', paymentStatus: 'unpaid', grandTotal: 2760, due: 2760 },
    { id: 4, no: 'INV-1039', customer: 'Hasan Enterprise', date: '2026-11-13', status: 'completed', paymentStatus: 'unpaid', grandTotal: 9200, due: 9200 },
    { id: 5, no: 'INV-1038', customer: 'Walk-in Customer', date: '2026-11-12', status: 'returned', paymentStatus: 'settled', grandTotal: 450, due: 0 },
];

export const DUE_CUSTOMERS = [
    { name: 'Hasan Enterprise', phone: '01711-000111', due: 24600 },
    { name: 'Karim Store', phone: '01819-222333', due: 6400 },
    { name: 'Nadia Akter', phone: '01912-444555', due: 2760 },
];

export const SALES_TREND = [
    { label: 'Nov 1', value: 12400 },
    { label: 'Nov 2', value: 9800 },
    { label: 'Nov 3', value: 15200 },
    { label: 'Nov 4', value: 11000 },
    { label: 'Nov 5', value: 17600 },
    { label: 'Nov 6', value: 8400 },
    { label: 'Nov 7', value: 13900 },
    { label: 'Nov 8', value: 16100 },
    { label: 'Nov 9', value: 10200 },
    { label: 'Nov 10', value: 19400 },
    { label: 'Nov 11', value: 14800 },
    { label: 'Nov 12', value: 12100 },
    { label: 'Nov 13', value: 18900 },
    { label: 'Today', value: 21300 },
];

export type User = { id: number; name: string; email: string; role: 'admin' | 'manager' | 'salesman'; status: 'active' | 'inactive'; isYou?: boolean };

export const USERS: User[] = [
    { id: 1, name: 'Rakib Hasan', email: 'admin@binova.app', role: 'admin', status: 'active', isYou: true },
    { id: 2, name: 'Sumaiya Rahman', email: 'sumaiya@binova.app', role: 'manager', status: 'active' },
    { id: 3, name: 'Tanvir Ahmed', email: 'tanvir@binova.app', role: 'salesman', status: 'active' },
    { id: 4, name: 'Mitu Das', email: 'mitu@binova.app', role: 'salesman', status: 'inactive' },
];
