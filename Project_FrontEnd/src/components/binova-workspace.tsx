"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Ellipsis,
  Eye,
  FileBarChart,
  Filter,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sun,
  Tag,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

type Theme = "dark" | "light";
type Screen = "dashboard" | "products" | "stock" | "sales" | "customers" | "expenses" | "reports" | "settings";
type AuthMode = "login" | "register" | "reset";

const navigation: { label: string; screen: Screen; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", screen: "dashboard", icon: LayoutDashboard },
  { label: "Products", screen: "products", icon: Package },
  { label: "Stock", screen: "stock", icon: Warehouse },
  { label: "Sales invoices", screen: "sales", icon: ShoppingCart },
  { label: "Customers", screen: "customers", icon: Users },
  { label: "Expenses", screen: "expenses", icon: CreditCard },
  { label: "Reports", screen: "reports", icon: FileBarChart },
  { label: "Settings", screen: "settings", icon: Settings },
];

const productRows = [
  { name: "Premium Basmati Rice", sku: "RCE-2048", category: "Grocery", stock: "128 kg", price: "৳ 145.00", status: "In stock", tone: "success", initials: "R" },
  { name: "Fresh Milk 1L", sku: "DRY-1032", category: "Dairy", stock: "8 pcs", price: "৳ 95.00", status: "Low stock", tone: "warning", initials: "M" },
  { name: "Sunflower Oil 5L", sku: "OIL-0550", category: "Grocery", stock: "0 pcs", price: "৳ 820.00", status: "Out of stock", tone: "danger", initials: "O" },
  { name: "Brown Bread", sku: "BAK-1902", category: "Bakery", stock: "32 pcs", price: "৳ 65.00", status: "In stock", tone: "success", initials: "B" },
  { name: "Green Tea 100g", sku: "TEA-0122", category: "Beverages", stock: "54 pcs", price: "৳ 180.00", status: "In stock", tone: "success", initials: "T" },
];

const records: Record<Exclude<Screen, "dashboard" | "products" | "settings">, { title: string; subtitle: string; action: string; columns: string[]; rows: string[][] }> = {
  stock: { title: "Stock overview", subtitle: "Track stock levels, stock movements, and low-stock items.", action: "Add stock", columns: ["PRODUCT", "SKU", "ON HAND", "LOW STOCK AT", "STATUS"], rows: [["Premium Basmati Rice", "RCE-2048", "128 kg", "20 kg", "In stock"], ["Fresh Milk 1L", "DRY-1032", "8 pcs", "12 pcs", "Low stock"], ["Sunflower Oil 5L", "OIL-0550", "0 pcs", "5 pcs", "Out of stock"]] },
  sales: { title: "Sales invoices", subtitle: "Review sales, payments, and invoice status.", action: "Create invoice", columns: ["INVOICE", "CUSTOMER", "DATE", "TOTAL", "STATUS"], rows: [["INV-2026-0481", "Nusrat Jahan", "06 Dec 2026", "৳ 2,450.00", "Completed"], ["INV-2026-0480", "Walk-in customer", "06 Dec 2026", "৳ 890.00", "Completed"], ["INV-2026-0479", "Rahim Uddin", "05 Dec 2026", "৳ 4,120.00", "Due"]] },
  customers: { title: "Customers", subtitle: "Keep customer details and balances in one place.", action: "Add customer", columns: ["CUSTOMER", "PHONE", "TOTAL ORDERS", "BALANCE", "STATUS"], rows: [["Nusrat Jahan", "+880 1712-345678", "18", "৳ 0.00", "Active"], ["Rahim Uddin", "+880 1811-234567", "12", "৳ 1,250.00", "Due"], ["Farzana Akter", "+880 1912-987654", "8", "৳ 0.00", "Active"]] },
  expenses: { title: "Expenses", subtitle: "Monitor operating costs and spending categories.", action: "Add expense", columns: ["DESCRIPTION", "CATEGORY", "DATE", "PAYMENT METHOD", "AMOUNT"], rows: [["Shop rent — December", "Rent", "01 Dec 2026", "Bank transfer", "৳ 18,000.00"], ["Electricity bill", "Utilities", "04 Dec 2026", "Cash", "৳ 2,450.00"], ["Packaging supplies", "Supplies", "05 Dec 2026", "Mobile banking", "৳ 1,280.00"]] },
  reports: { title: "Reports", subtitle: "Understand sales, stock, and customer activity.", action: "Export report", columns: ["REPORT", "PERIOD", "LAST UPDATED", "FORMAT", "ACTION"], rows: [["Sales summary", "This month", "06 Dec 2026", "Excel", "Download"], ["Inventory valuation", "As of today", "06 Dec 2026", "Excel", "Download"], ["Customer due report", "This month", "06 Dec 2026", "Excel", "Download"]] },
};

function Logo() {
  return <div className="brand-lockup"><span className="brand-symbol">b</span><span className="brand-word">binova<span>.</span></span></div>;
}

function Button({ children, variant = "primary", icon, onClick, type = "button" }: { children: ReactNode; variant?: "primary" | "secondary" | "quiet"; icon?: ReactNode; onClick?: () => void; type?: "button" | "submit" }) {
  return <button type={type} onClick={onClick} className={`ui-button ui-button-${variant}`}>{icon}{children}</button>;
}

function Status({ children }: { children: string }) {
  const tone = children === "In stock" || children === "Active" || children === "Completed" ? "success" : children === "Low stock" || children === "Due" ? "warning" : children === "Out of stock" ? "danger" : "neutral";
  return <span className={`status-pill status-${tone}`}><i />{children}</span>;
}

function MetricCard({ title, value, change, icon, direction = "up" }: { title: string; value: string; change: string; icon: ReactNode; direction?: "up" | "down" }) {
  return <article className="metric-card"><div className="metric-heading"><span className="overline">{title}</span><span className="metric-icon">{icon}</span></div><strong>{value}</strong><div className="metric-foot"><span className={direction === "up" ? "metric-change positive" : "metric-change negative"}>{direction === "up" ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{change}</span><span>vs. last week</span><div className={`mini-sparkline spark-${direction}`} aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div></div></article>;
}

function AuthScreen({ mode, onModeChange }: { mode: AuthMode; onModeChange: (mode: AuthMode) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(mode === "reset" ? "If an account exists for this email, we’ll send a reset code." : "This is a design preview. Account services are not connected yet.");
  }

  const title = mode === "login" ? "Welcome back." : mode === "register" ? "Open your shop." : "Reset your password.";
  const description = mode === "login" ? "Sign in to pick up where you left off." : mode === "register" ? "Create your account and start running your business." : "Enter your email and we’ll send a one-time verification code.";

  return <main className="auth-page">
    <section className="auth-brand-side"><div className="auth-brand-overlay" /><div className="auth-brand-inner"><Logo /><div className="auth-message"><span className="overline">YOUR SHOP. IN SYNC.</span><h1>Good business<br />starts here.</h1><p>Every sale, every customer, every detail—beautifully in balance.</p></div><div className="auth-foot"><span className="online-dot" /> Built for the way you work <span>© Binova 2026</span></div></div></section>
    <section className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><Logo /></div><div className="auth-tabs" role="tablist" aria-label="Account options"><button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "auth-tab active" : "auth-tab"} onClick={() => { onModeChange("login"); setNotice(""); }}>Sign in</button><button role="tab" aria-selected={mode === "register"} className={mode === "register" ? "auth-tab active" : "auth-tab"} onClick={() => { onModeChange("register"); setNotice(""); }}>Create account</button></div><div className="auth-title"><span className="overline">WELCOME TO BINOVA</span><h2>{title}</h2><p>{description}</p></div><form className="auth-form" onSubmit={submit}>{mode === "register" ? <label className="field"><span>SHOP NAME</span><input required placeholder="e.g. Rahman General Store" /></label> : null}<label className="field"><span>EMAIL ADDRESS</span><input type="email" required placeholder="you@yourshop.com" /></label>{mode !== "reset" ? <label className="field"><span>PASSWORD</span><span className="password-wrap"><input type={showPassword ? "text" : "password"} required minLength={8} placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"} /><button type="button" className="password-toggle" aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)}><Eye size={16} /></button></span>{mode === "register" ? <small>Use at least 8 characters.</small> : null}</label> : null}{mode === "login" ? <div className="auth-options"><label className="checkbox"><input type="checkbox" /><span>Remember me</span></label><button type="button" className="inline-link" onClick={() => { onModeChange("reset"); setNotice(""); }}>Forgot password?</button></div> : null}{notice ? <p className="auth-notice" role="status">{notice}</p> : null}<Button type="submit" icon={<ArrowRight size={16} />}>{mode === "login" ? "Sign in to your account" : mode === "register" ? "Create your account" : "Send reset code"}</Button></form><p className="auth-switch">{mode === "register" ? "Already have a shop?" : mode === "reset" ? "Remember your password?" : "New to Binova?"} <button className="inline-link" onClick={() => { onModeChange(mode === "login" ? "register" : "login"); setNotice(""); }}>{mode === "login" ? "Create an account" : "Sign in instead"}</button></p><p className="preview-disclaimer">VISUAL PREVIEW · AUTHENTICATION IS NOT CONNECTED</p></div></section>
  </main>;
}

function Dashboard({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  return <div className="page-stack">
    <div className="welcome-row"><div><span className="overline">SUNDAY, DECEMBER 06, 2026</span><h1>Good evening, Raju<span>.</span></h1><p>Here&apos;s what&apos;s happening at your shop today.</p></div><Button variant="secondary" icon={<CalendarDays size={15} />}>This week <ChevronDown size={14} /></Button></div>
    <div className="metrics-grid"><MetricCard title="TOTAL SALES" value="৳ 24,850" change="12.8%" icon={<ChartNoAxesCombined size={17} />} /><MetricCard title="ORDERS TODAY" value="48" change="8.2%" icon={<ShoppingBag size={17} />} /><MetricCard title="CUSTOMERS" value="1,284" change="24 new" icon={<Users size={17} />} /><MetricCard title="LOW STOCK ITEMS" value="06" change="2 items" icon={<Boxes size={17} />} direction="down" /></div>
    <div className="dashboard-grid"><section className="surface sales-panel"><div className="surface-heading"><div><span className="overline">SALES OVERVIEW</span><h2>Revenue over time</h2></div><button className="select-button">This week <ChevronDown size={13} /></button></div><div className="sales-total"><strong>৳ 1,42,680</strong><span className="metric-change positive"><ArrowUpRight size={13} />12.8%</span><small>vs. last week</small></div><div className="chart-area"><div className="chart-y"><span>৳ 30k</span><span>৳ 20k</span><span>৳ 10k</span><span>৳ 0</span></div><div className="chart-main"><div className="chart-grid"><i /><i /><i /><i /></div><div className="chart-bars">{[33, 48, 41, 69, 53, 78, 59, 90, 68, 84, 95, 74].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}</div><div className="chart-x"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div></div></div></section>
      <section className="surface low-stock-panel"><div className="surface-heading"><div><span className="overline">NEEDS ATTENTION</span><h2>Low stock</h2></div><button className="text-action" onClick={() => onNavigate("stock")}>View all <ArrowRight size={14} /></button></div><div className="low-stock-list"><div className="stock-item"><span className="item-mark mark-milk">M</span><span className="item-name"><b>Fresh Milk 1L</b><small>DRY-1032</small></span><span className="stock-quantity"><b>8 pcs</b><small>Min. 12</small></span></div><div className="stock-item"><span className="item-mark mark-oil">O</span><span className="item-name"><b>Sunflower Oil 5L</b><small>OIL-0550</small></span><span className="stock-quantity"><b>0 pcs</b><small>Min. 5</small></span></div><div className="stock-item"><span className="item-mark mark-rice">R</span><span className="item-name"><b>Brown Lentils 1kg</b><small>LEN-1041</small></span><span className="stock-quantity"><b>4 pcs</b><small>Min. 10</small></span></div></div><button className="stock-link" onClick={() => onNavigate("products")}>Review inventory <ArrowRight size={14} /></button></section></div>
    <section className="surface recent-panel"><div className="surface-heading"><div><span className="overline">LATEST ACTIVITY</span><h2>Recent sales</h2></div><button className="text-action" onClick={() => onNavigate("sales")}>All invoices <ArrowRight size={14} /></button></div><DataTable columns={["INVOICE", "CUSTOMER", "DATE", "TOTAL", "STATUS"]} rows={[["INV-2026-0481", "Nusrat Jahan", "Today, 04:32 PM", "৳ 2,450.00", "Completed"], ["INV-2026-0480", "Walk-in customer", "Today, 03:18 PM", "৳ 890.00", "Completed"], ["INV-2026-0479", "Rahim Uddin", "Yesterday", "৳ 4,120.00", "Due"]]} /></section>
  </div>;
}

function DataTable({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}<th><span className="sr-only">More actions</span></th></tr></thead><tbody>{rows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cellIndex === 0 && (cell.startsWith("INV") || cellIndex === 0 && columns[0] === "PRODUCT") ? <span className="table-primary">{cell}</span> : cellIndex === row.length - 1 && ["Completed", "Due", "In stock", "Low stock", "Out of stock", "Active"].includes(cell) ? <Status>{cell}</Status> : cell}</td>)}<td><button className="more-button" aria-label={`More actions for ${row[0]}`}><Ellipsis size={17} /></button></td></tr>)}</tbody></table></div>;
}

function Products({ onToast }: { onToast: (message: string) => void }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const visible = useMemo(() => productRows.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(search.toLowerCase()) && (category === "All categories" || product.category === category)), [search, category]);
  return <div className="page-stack"><div className="page-title-row"><div><span className="overline">CATALOGUE / INVENTORY</span><h1>Products</h1><p>Manage your products, prices, and stock status.</p></div><Button icon={<Plus size={16} />} onClick={() => onToast("Product form preview — connect the API to save products.")}>Add product</Button></div><div className="surface list-surface"><div className="list-toolbar"><div className="list-title"><h2>All products <span className="count-badge">128</span></h2><p>Your complete product catalogue</p></div><div className="list-controls"><label className="search-field"><Search size={15} /><input placeholder="Search products..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search products" /></label><label className="filter-field"><Filter size={14} /><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option>All categories</option><option>Grocery</option><option>Dairy</option><option>Bakery</option><option>Beverages</option></select><ChevronDown size={13} /></label></div></div><div className="table-scroll"><table className="data-table product-table"><thead><tr><th><input type="checkbox" aria-label="Select all products" /></th><th>PRODUCT</th><th>CATEGORY</th><th>STOCK</th><th>PRICE</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map((product) => <tr key={product.sku}><td><input type="checkbox" aria-label={`Select ${product.name}`} /></td><td><div className="product-cell"><span className={`item-mark mark-${product.initials.toLowerCase()}`}>{product.initials}</span><span className="item-name"><b>{product.name}</b><small>SKU: {product.sku}</small></span></div></td><td>{product.category}</td><td>{product.stock}</td><td className="table-primary">{product.price}</td><td><Status>{product.status}</Status></td><td><button className="more-button" aria-label={`More actions for ${product.name}`}><Ellipsis size={17} /></button></td></tr>)}</tbody></table>{visible.length === 0 ? <div className="empty-state"><Search size={19} /><b>No products found</b><span>Try another search or category.</span></div> : null}</div><div className="table-footer"><span>Showing <b>{visible.length ? 1 : 0}–{visible.length}</b> of <b>128</b> products</span><div className="pagination"><button aria-label="Previous page" disabled><ChevronLeft size={14} /></button><button className="selected-page">1</button><button>2</button><button>3</button><span>…</span><button>13</button><button aria-label="Next page"><ChevronRight size={14} /></button></div></div></div></div>;
}

function GenericRecords({ screen, onToast }: { screen: Exclude<Screen, "dashboard" | "products" | "settings">; onToast: (message: string) => void }) {
  const data = records[screen];
  return <div className="page-stack"><div className="page-title-row"><div><span className="overline">YOUR BUSINESS / {screen.toUpperCase()}</span><h1>{data.title}</h1><p>{data.subtitle}</p></div><Button icon={<Plus size={16} />} onClick={() => onToast(`${data.action} preview — connect the API to save changes.`)}>{data.action}</Button></div><div className="metrics-grid compact-metrics"><MetricCard title={screen === "expenses" ? "TOTAL THIS MONTH" : "TOTAL RECORDS"} value={screen === "expenses" ? "৳ 42,860" : "128"} change="8.4%" icon={<Activity size={17} />} /><MetricCard title={screen === "stock" ? "LOW STOCK" : "THIS MONTH"} value={screen === "stock" ? "06 items" : "48"} change="12.8%" icon={<Tag size={17} />} /><MetricCard title="LAST UPDATED" value="Today" change="Live view" icon={<CalendarDays size={17} />} /></div><section className="surface list-surface"><div className="list-toolbar"><div className="list-title"><h2>{data.title} <span className="count-badge">{data.rows.length}</span></h2><p>Browse and manage your {screen}.</p></div><div className="list-controls"><label className="search-field"><Search size={15} /><input placeholder="Search..." aria-label={`Search ${screen}`} /></label><button className="filter-field"><Filter size={14} />Filters<ChevronDown size={13} /></button></div></div><DataTable columns={data.columns} rows={data.rows} /><div className="table-footer"><span>Showing <b>1–{data.rows.length}</b> of <b>{screen === "customers" ? "1,284" : "128"}</b> records</span><div className="pagination"><button disabled aria-label="Previous page"><ChevronLeft size={14} /></button><button className="selected-page">1</button><button>2</button><button>3</button><button aria-label="Next page"><ChevronRight size={14} /></button></div></div></section></div>;
}

function SettingsPage({ onToast }: { onToast: (message: string) => void }) {
  return <div className="page-stack"><div className="page-title-row"><div><span className="overline">YOUR BUSINESS / PREFERENCES</span><h1>Settings</h1><p>Manage your shop profile and preferences.</p></div></div><div className="settings-layout"><nav className="settings-nav" aria-label="Settings sections"><button className="settings-active"><Settings size={15} />Business profile</button><button><Users size={15} />Users & roles</button><button><CreditCard size={15} />Payment methods</button><button><Tag size={15} />Categories</button></nav><section className="surface settings-form"><span className="overline">SHOP DETAILS</span><h2>Business profile</h2><p>These details appear on invoices and customer receipts.</p><div className="settings-fields"><label className="field"><span>BUSINESS NAME</span><input defaultValue="Rahman General Store" /></label><label className="field"><span>EMAIL ADDRESS</span><input defaultValue="hello@rahmangeneral.com" /></label><label className="field"><span>PHONE NUMBER</span><input defaultValue="+880 1712-345678" /></label><label className="field"><span>CURRENCY</span><select defaultValue="BDT"><option value="BDT">BDT — Bangladeshi Taka</option></select></label><label className="field full-field"><span>BUSINESS ADDRESS</span><textarea defaultValue="42 New Market Road, Dhaka 1205" rows={3} /></label></div><div className="settings-footer"><span>Last updated just now</span><Button onClick={() => onToast("Settings preview — connect the API to save changes.")}>Save changes</Button></div></section></div></div>;
}

export function BinovaWorkspace() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authenticated, setAuthenticated] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("binova-theme");
    const nextTheme: Theme = saved === "light" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("binova-theme", next);
  }

  if (!authenticated) return <AuthScreen mode={authMode} onModeChange={setAuthMode} />;

  const active = navigation.find((item) => item.screen === screen);
  const ActiveIcon = active?.icon ?? LayoutDashboard;
  const setNotice = (message: string) => setToast(message);

  return <div className="workspace-root">
    <aside className={`app-sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
      <div className="sidebar-top"><Logo /><button className="mobile-close" aria-label="Close menu" onClick={() => setMobileMenu(false)}><X size={18} /></button></div>
      <button className="shop-switcher"><span className="shop-avatar">R</span><span className="shop-switcher-copy"><b>Rahman General Store</b><small>Retail workspace</small></span><ChevronDown size={15} /></button>
      <span className="nav-group-label">WORKSPACE</span>
      <nav className="app-nav" aria-label="Main navigation">{navigation.map((item) => { const Icon = item.icon; return <button key={item.screen} className={`app-nav-item ${screen === item.screen ? "nav-selected" : ""}`} onClick={() => { setScreen(item.screen); setMobileMenu(false); }}><Icon size={17} strokeWidth={1.7} /><span>{item.label}</span>{item.screen === "stock" ? <span className="nav-alert">6</span> : null}</button>; })}</nav>
      <div className="sidebar-bottom"><button className="help-button"><CircleHelp size={16} />Help & support<ArrowRight size={14} /></button><button className="user-profile" onClick={() => setAuthenticated(false)}><span className="user-avatar">RA</span><span><b>Raju Ahmed</b><small>Administrator</small></span><Ellipsis size={17} /></button></div>
    </aside>
    {mobileMenu ? <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} /> : null}
    <main className="workspace-main">
      <header className="workspace-header"><div className="header-left"><button className="mobile-menu" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><ActiveIcon size={14} /><b>{active?.label}</b></div></div><div className="header-tools"><label className="global-search"><Search size={15} /><input aria-label="Search everything" placeholder="Search anything..." /><kbd>⌘ K</kbd></label><button className="icon-control has-notification" aria-label="Notifications"><Bell size={17} /><i /></button><button className="icon-control theme-control" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button><span className="header-rule" /><button className="header-avatar" aria-label="Account menu" onClick={() => setAuthenticated(false)}>RA</button></div></header>
      <div className="workspace-content">
        {screen === "dashboard" ? <Dashboard onNavigate={setScreen} /> : screen === "products" ? <Products onToast={setNotice} /> : screen === "settings" ? <SettingsPage onToast={setNotice} /> : <GenericRecords screen={screen} onToast={setNotice} />}
        <footer className="app-footer"><span><Logo /></span><span>Thoughtful tools for everyday business.</span><span className="footer-meta">BINOVA · 2026</span></footer>
      </div>
    </main>
    {toast ? <div className="toast-message" role="status"><span className="toast-check">✓</span>{toast}<button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={14} /></button></div> : null}
    <button className="logout-action" onClick={() => setAuthenticated(false)} aria-label="Sign out"><LogOut size={15} /></button>
  </div>;
}
