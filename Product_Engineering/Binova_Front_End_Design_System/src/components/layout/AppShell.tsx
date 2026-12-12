import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Menu } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { useDismiss } from '@/hooks/useDismiss';
import { cn } from '@/lib/utils';
import { BrandLogo } from './BrandLogo';
import { DESIGN_NAV, PRIMARY_NAV, SETTINGS_NAV, type NavItem } from './nav';
import { ThemeToggle } from './ThemeToggle';

const DEMO_USER = { name: 'Rakib Hasan', email: 'admin@binova.app', business: 'Rahman Traders' };

/* ---------- Header account menu ---------- */
function AccountMenu() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setOpen(false), []);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    useDismiss(ref, open, close);
    useEffect(close, [pathname, close]);

    return (
        <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <div ref={ref} className="relative">
                <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-label="Account menu"
                    onClick={() => setOpen((v) => !v)}
                    className={cn('rounded-none outline-none transition hover:opacity-90 focus-visible:ring-1 focus-visible:ring-sb-brand', open && 'ring-1 ring-sb-brand')}
                >
                    <Avatar name={DEMO_USER.name} className="h-9 w-9 text-[12px]" />
                </button>
                {open ? (
                    <div role="menu" className="absolute top-[calc(100%+8px)] right-0 z-[9999] w-56 overflow-hidden rounded-none border border-sb-border bg-sb-card">
                        <div className="border-b border-sb-border px-3 py-3">
                            <p className="m-0 truncate text-sm text-sb-text">{DEMO_USER.name}</p>
                            <p className="m-0 mt-1 truncate font-mono text-[11px] tracking-[0.04em] text-sb-muted">{DEMO_USER.email}</p>
                        </div>
                        <Link
                            role="menuitem"
                            to="/app/profile"
                            className="block px-3 py-2.5 font-mono text-[12px] tracking-[0.06em] text-sb-text uppercase underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
                        >
                            My profile
                        </Link>
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => navigate('/login')}
                            className="block w-full px-3 py-2.5 text-left font-mono text-[12px] tracking-[0.06em] text-sb-danger uppercase transition hover:bg-sb-danger-bg"
                        >
                            Logout
                        </button>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

/* ---------- App shell ----------
   240px sidebar on the left (collapses to 72px, icons only), 64px header on top.
   On mobile the sidebar slides in from the left over a dark overlay. */
export function AppShell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { pathname } = useLocation();

    useEffect(() => setMobileOpen(false), [pathname]);

    function NavRow({ item }: { item: NavItem }) {
        const Icon = item.Icon;
        return (
            <NavLink
                to={item.to}
                end={item.to === '/'}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                    cn(
                        'flex items-center gap-3 border-l-2 px-3 py-2.5 font-mono text-[12px] tracking-[0.06em] uppercase transition',
                        collapsed && 'lg:justify-center lg:px-0',
                        isActive ? 'border-sb-brand text-sb-text' : 'border-transparent text-sb-nav hover:text-sb-text',
                    )
                }
            >
                <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={1.6} />
                <span className={cn('truncate', collapsed && 'lg:sr-only')}>{item.label}</span>
            </NavLink>
        );
    }

    function Divider({ label }: { label: string }) {
        return (
            <>
                <div className={cn('my-2 h-px bg-sb-border-soft', collapsed ? 'mx-auto w-8' : 'mx-1')} aria-hidden />
                <p className={cn('m-0 px-3 pt-2 pb-1 font-mono text-[11px] tracking-[0.08em] text-sb-muted uppercase', collapsed && 'lg:hidden')}>{label}</p>
            </>
        );
    }

    return (
        <div className="flex min-h-screen bg-sb-bg text-sb-text">
            {mobileOpen ? <div className="fixed inset-0 z-40 bg-sb-overlay lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden /> : null}

            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-sb-sidebar-border bg-sb-sidebar transition-all duration-300 ease-in-out',
                    collapsed ? 'w-60 lg:w-18' : 'w-60',
                    mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
                )}
            >
                <div className={cn('flex h-16 shrink-0 items-center border-b border-sb-sidebar-border px-4', collapsed ? 'justify-start lg:justify-center' : 'justify-start')}>
                    <Link to="/app/dashboard" aria-label="Binova dashboard" className="min-w-0 overflow-hidden">
                        <BrandLogo nameClassName={cn(collapsed && 'lg:hidden')} />
                    </Link>
                </div>

                <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pt-4">
                    {PRIMARY_NAV.map((item) => (
                        <NavRow key={item.to} item={item} />
                    ))}
                    <Divider label="Settings" />
                    {SETTINGS_NAV.map((item) => (
                        <NavRow key={item.to} item={item} />
                    ))}
                    <Divider label="Reference" />
                    <NavRow item={DESIGN_NAV} />
                </nav>

                <div className="mt-auto border-t border-sb-sidebar-border px-2.5 py-3">
                    <div className={cn('flex w-full items-center gap-2 px-1', collapsed ? 'justify-between lg:justify-center' : 'justify-between')}>
                        <span className={cn('truncate font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase', collapsed && 'lg:hidden')}>Appearance</span>
                        <ThemeToggle />
                    </div>
                </div>
            </aside>

            <div className={cn('flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out', collapsed ? 'lg:ml-[72px]' : 'lg:ml-[240px]')}>
                <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-sb-border bg-sb-bg px-4 short:static sm:px-6">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setCollapsed((v) => !v)}
                            className="hidden h-9 w-9 items-center justify-center rounded-none border border-sb-text/20 text-sb-muted transition hover:border-sb-text/40 hover:text-sb-text lg:flex"
                            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            aria-expanded={!collapsed}
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        >
                            <ChevronRight className={cn('h-4 w-4 transition', !collapsed && 'rotate-180')} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="flex h-9 w-9 items-center justify-center rounded-none text-sb-muted transition hover:text-sb-text lg:hidden"
                            aria-label="Open menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="m-0 truncate font-display text-lg leading-tight font-semibold tracking-tight text-sb-text">{title}</h1>
                            <p className="m-0 truncate font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">{subtitle ?? `${DEMO_USER.business} · Binova`}</p>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        {actions ? <div className="hidden flex-wrap items-center gap-2 sm:flex">{actions}</div> : null}
                        <AccountMenu />
                    </div>
                </header>

                <main className="min-w-0 flex-1 overflow-x-clip px-4 py-5 sm:px-6 sm:py-6" key={pathname}>
                    {actions ? <div className="mb-4 flex flex-wrap items-center gap-2 sm:hidden">{actions}</div> : null}
                    {children}
                </main>
            </div>
        </div>
    );
}
