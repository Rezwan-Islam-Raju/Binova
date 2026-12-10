"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { PRIMARY_NAV, SETTINGS_NAV, type NavItem } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

function isItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/returns") {
    return pathname === "/returns" || pathname === "/returns/new" || /^\/returns\/\d+/.test(pathname);
  }
  if (item.href === "/settings/users") {
    return pathname === "/settings/users";
  }
  if (item.matchPrefixes?.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return true;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  allowedMenus,
  isAdmin,
  businessName,
  logoUrl,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  allowedMenus: Set<string>;
  isAdmin: boolean;
  businessName?: string;
  logoUrl?: string | null;
}) {
  const pathname = usePathname();

  const canSee = (item: NavItem) => {
    if (item.adminOnly && !isAdmin) return false;
    return isAdmin || allowedMenus.has(item.menu.toLowerCase());
  };

  const primaryItems = PRIMARY_NAV.filter(canSee);
  const settingsItems = SETTINGS_NAV.filter(canSee);

  function NavRow({ item }: { item: NavItem }) {
    const Icon = item.Icon;
    const active = isItemActive(pathname, item);
    return (
      <Link
        href={item.href}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 border-l-2 px-3 py-2.5 font-mono text-[12px] tracking-[0.06em] uppercase transition",
          collapsed && "lg:justify-center lg:px-0",
          active ? "border-sb-brand text-sb-text" : "border-transparent text-sb-nav hover:text-sb-text",
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden />
        <span className={cn("truncate", collapsed && "lg:sr-only")}>{item.label}</span>
      </Link>
    );
  }

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-sb-overlay lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        data-print-hide="true"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-sb-sidebar-border bg-sb-sidebar transition-all duration-300 ease-in-out",
          collapsed ? "w-60 lg:w-[72px]" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sb-sidebar-border px-4",
            collapsed ? "justify-start lg:justify-center" : "justify-start",
          )}
        >
          <Link href="/dashboard" onClick={onCloseMobile} aria-label="Binova dashboard" className="min-w-0 overflow-hidden">
            <BrandLogo
              name={businessName || "Binova"}
              logoUrl={logoUrl}
              nameClassName={cn(collapsed && "lg:hidden")}
            />
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pt-4 pb-4">
          {primaryItems.map((item) => (
            <NavRow key={item.href} item={item} />
          ))}

          {settingsItems.length > 0 ? (
            <>
              <div className={cn("my-2 h-px bg-sb-border-soft", collapsed ? "mx-auto w-8" : "mx-1")} aria-hidden />
              <p
                className={cn(
                  "m-0 px-3 pt-2 pb-1 font-mono text-[11px] tracking-[0.08em] text-sb-muted uppercase",
                  collapsed && "lg:hidden",
                )}
              >
                Settings
              </p>
              {settingsItems.map((item) => (
                <NavRow key={item.href} item={item} />
              ))}
            </>
          ) : null}
        </nav>

        <div className="mt-auto border-t border-sb-sidebar-border px-2.5 py-3">
          <div className={cn("flex w-full items-center gap-2 px-1", collapsed ? "justify-between lg:justify-center" : "justify-between")}>
            <span className={cn("truncate font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase", collapsed && "lg:hidden")}>
              Appearance
            </span>
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
