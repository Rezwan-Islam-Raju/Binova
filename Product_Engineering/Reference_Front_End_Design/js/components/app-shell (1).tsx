import { usePathname } from '@/config/usePathname';
import { Link, router, usePage } from '@inertiajs/react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  IconChevron,
} from '@/components/icons';
import { BrandLogo } from '@/components/brand-logo';
import { AuthUser, getStoredUser } from '@/lib/auth-storage';
import { getMyCompany } from '@/pages/settings/company/api';
import { Company, getStoredCompany } from '@/lib/company-storage';
import { initials, statusLabel, statusTone } from '@/lib/format';
import { SubscriptionRequiredModal } from '@/components/subscription-required-modal';
import { useTheme } from '@/config/ThemeContext';
import { PRIMARY_NAV, SETTINGS_NAV, type SidebarNavItem } from '@/config/sidebarNav';
import { useRole } from '@/config/useRole';
import { clearDemoWorkspace } from '@/lib/session-bridge';
import type { SharedData } from '@/types';

type NavDef = SidebarNavItem;

function pathTo(name: string, params?: Record<string, string | number>) {
  return route(name, params, false);
}

export function AvatarBubble({
  name,
  avatar,
  className = 'h-8 w-8 text-[11px]',
}: {
  name: string;
  avatar?: string | null;
  className?: string;
}) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        title={name}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-hj-border-strong font-medium text-hj-text ${className}`}
      title={name}
    >
      {initials(name)}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone = statusTone(status);
  const styles =
    tone === 'success'
      ? 'border-hj-success-border bg-hj-success-bg text-hj-success'
      : tone === 'danger'
        ? 'border-hj-danger-border bg-hj-danger-bg text-hj-danger'
        : tone === 'info'
          ? 'border-hj-border-strong bg-hj-elevated text-hj-text'
          : 'border-hj-border text-hj-muted';

  return (
    <span
      className={`inline-flex rounded-none border px-2 py-0.5 font-mono text-[11px] font-normal uppercase tracking-[0.06em] ${styles}`}
    >
      {statusLabel(status)}
    </span>
  );
}

function ThemeToggleButton({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-none text-hj-muted transition hover:text-hj-text ${className}`}
    >
      {isDark ? (
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z" />
        </svg>
      )}
    </button>
  );
}

function HeaderAccountMenu({
  userName,
  userEmail,
  userAvatar,
  loggingOut,
  onLogout,
}: {
  userName?: string;
  userEmail?: string;
  userAvatar?: string | null;
  loggingOut?: boolean;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="flex shrink-0 items-center gap-2">
      <ThemeToggleButton />
      <div ref={menuRef} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Account menu"
          onClick={() => setMenuOpen((open) => !open)}
          className={`rounded-none outline-none transition hover:opacity-90 focus-visible:ring-1 focus-visible:ring-hj-brand ${
            menuOpen ? 'ring-1 ring-hj-brand' : ''
          }`}
        >
          <AvatarBubble
            name={userName || 'User'}
            avatar={userAvatar}
            className="h-9 w-9 text-[12px]"
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-[calc(100%+8px)] z-[9999] w-56 overflow-hidden rounded-none border border-hj-border bg-hj-card"
          >
            <div className="border-b border-hj-border px-3 py-3">
              <p className="truncate text-sm text-hj-text">
                {userName || 'User'}
              </p>
              {userEmail && (
                <p className="mt-1 truncate font-mono text-[11px] tracking-[0.04em] text-hj-muted">
                  {userEmail}
                </p>
              )}
            </div>
            <Link role="menuitem"
              href={pathTo('profile.show')}
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-hj-brand"
            >
              Profile
            </Link>
            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => {
                setMenuOpen(false);
                onLogout();
              }}
              className="block w-full px-3 py-2.5 text-left font-mono text-[12px] uppercase tracking-[0.06em] text-hj-danger transition hover:bg-hj-danger-bg disabled:opacity-60"
            >
              {loggingOut ? 'Signing out…' : 'Logout'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

type AppShellProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const pathname = usePathname();
  const { auth } = usePage<SharedData>().props;
  const { canManage } = useRole();
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [company, setCompany] = useState<Company | null>(() => getStoredCompany());
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (auth.user) {
      setUser({
        id: auth.user.id,
        name: auth.user.name,
        email: auth.user.email,
        avatar: auth.user.avatar ?? null,
      });
    }
  }, [auth.user]);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    async function boot() {
      if (cancelled) return;

      setCompany(getStoredCompany());

      const myCompany = await getMyCompany().catch(() => null);
      if (!cancelled && myCompany) setCompany(myCompany);
    }

    const schedule =
      typeof window !== 'undefined' && 'requestIdleCallback' in window
        ? () => {
            idleId = window.requestIdleCallback(() => {
              void boot();
            }, { timeout: 1200 });
          }
        : () => {
            timeoutId = setTimeout(() => {
              void boot();
            }, 0);
          };

    schedule();

    return () => {
      cancelled = true;
      if (idleId !== undefined && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [pathname]);

  useEffect(() => {
    function refreshUser() {
      setUser(getStoredUser());
    }
    window.addEventListener('easyhire-user-updated', refreshUser);
    return () => {
      window.removeEventListener('easyhire-user-updated', refreshUser);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function onLogout() {
    setLoggingOut(true);
    router.post(
      pathTo('logout'),
      {},
      {
        onFinish: () => {
          clearDemoWorkspace();
          setLoggingOut(false);
        },
      },
    );
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function NavLink({ item, onNavigate }: { item: NavDef; onNavigate?: () => void }) {
    const href = pathTo(item.name);
    const active = isActive(href);
    const Icon = item.Icon;

    return (
      <Link href={href}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={`flex items-center gap-3 border-l-2 px-3 py-2.5 font-mono text-[12px] uppercase tracking-[0.06em] transition ${
          collapsed ? 'lg:justify-center lg:px-0' : ''
        } ${
          active
            ? 'border-hj-brand text-hj-text'
            : 'border-transparent text-hj-nav hover:text-hj-text'
        }`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className={`truncate ${collapsed ? 'lg:sr-only' : ''}`}>{item.label}</span>
      </Link>
    );
  }

  const sidebarW = collapsed ? 'w-[240px] lg:w-[72px]' : 'w-[240px]';
  const mainMl = collapsed ? 'lg:ml-[72px]' : 'lg:ml-[240px]';
  const displayName = user?.name ?? auth.user?.name ?? 'Demo user';
  const displayEmail = user?.email ?? auth.user?.email ?? 'rakib@example.com';
  const resolvedSubtitle =
    subtitle ||
    (company?.name ? `${company.name} hiring workspace` : 'HireJudge workspace');

  return (
    <div className="flex min-h-screen bg-hj-bg text-hj-text">
      <SubscriptionRequiredModal />
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-hj-overlay lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-hj-sidebar-border bg-hj-sidebar transition-all duration-300 ease-in-out ${sidebarW} ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-hj-sidebar-border px-4 ${
            collapsed ? 'justify-start lg:justify-center' : 'justify-start'
          }`}
        >
          <Link href={pathTo('dashboard')}
            className="flex min-w-0 items-center gap-2.5 overflow-hidden"
            aria-label="HireJudge dashboard"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-hj-text/25">
              <BrandLogo className="h-5 w-auto max-w-[22px]" />
            </span>
            <span
              className={`truncate font-display text-[15px] tracking-[-0.03em] text-hj-text ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              HireJudge
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pt-4">
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.name} item={item} onNavigate={() => setMobileOpen(false)} />
          ))}

          <div
            className={`my-2 h-px bg-hj-border-soft ${collapsed ? 'mx-auto w-8' : 'mx-1'}`}
            aria-hidden
          />

          <p
            className={`px-3 pb-1 pt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-hj-muted ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            Settings
          </p>

          {SETTINGS_NAV.filter((item) => canManage || !item.managers).map((item) => (
            <NavLink key={item.name} item={item} onNavigate={() => setMobileOpen(false)} />
          ))}
        </nav>

        <div className="mt-auto border-t border-hj-sidebar-border px-2.5 py-3">
          <div
            className={`flex w-full items-center gap-2 px-1 ${
              collapsed ? 'justify-between lg:justify-center' : 'justify-between'
            }`}
          >
            <span
              className={`truncate font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              Appearance
            </span>
            <ThemeToggleButton />
          </div>
        </div>
      </aside>

      <div className={`flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out ${mainMl}`}>
        <header className="sticky top-0 z-30 flex h-16 shrink-0 short:static items-center justify-between gap-3 border-b border-hj-border bg-hj-bg px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              className="hidden h-9 w-9 items-center justify-center rounded-none border border-hj-text/20 text-hj-muted transition hover:border-hj-text/40 hover:text-hj-text lg:flex"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <IconChevron
                className={`h-4 w-4 transition ${collapsed ? '' : 'rotate-180'}`}
              />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-none text-hj-muted transition hover:text-hj-text lg:hidden"
              aria-label="Open menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold leading-tight tracking-tight text-hj-text">
                {title}
              </h1>
              <p className="truncate font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
                {resolvedSubtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {actions ? (
              <div className="hidden flex-wrap items-center gap-2 sm:flex">{actions}</div>
            ) : null}
            <HeaderAccountMenu
              userName={displayName}
              userEmail={displayEmail}
              userAvatar={user?.avatar}
              loggingOut={loggingOut}
              onLogout={onLogout}
            />
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {actions ? (
            <div className="mb-4 flex flex-wrap items-center gap-2 sm:hidden">{actions}</div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
