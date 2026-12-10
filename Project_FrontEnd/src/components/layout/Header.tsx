"use client";

import { ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, toastError } from "@/components/ui";
import { useDismiss } from "@/hooks/useDismiss";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

export function Header({
  collapsed,
  onToggleCollapse,
  onOpenMobile,
  user,
  businessName,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  user: { name: string; email: string; role: string };
  businessName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const close = useCallback(() => setOpen(false), []);

  useDismiss(menuRef, open, close);
  useEffect(close, [pathname, close]);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch {
      toastError("Could not reach the server to sign out.");
      setSigningOut(false);
    }
  }

  return (
    <header
      data-print-hide="true"
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-sb-border bg-sb-bg px-4 short:static sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden h-9 w-9 items-center justify-center rounded-none border border-sb-text/20 text-sb-muted transition hover:border-sb-text/40 hover:text-sb-text lg:flex"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronRight className={cn("h-4 w-4 transition", !collapsed && "rotate-180")} />
        </button>

        <button
          type="button"
          onClick={onOpenMobile}
          className="flex h-9 w-9 items-center justify-center rounded-none border border-sb-border text-sb-muted transition hover:text-sb-text lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <p className="m-0 truncate font-display text-[15px] leading-tight font-semibold tracking-tight text-sb-text">
            {businessName || "Binova"}
          </p>
          <p className="m-0 truncate font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
            {user.name} · {user.role}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Account menu"
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "rounded-none outline-none transition hover:opacity-90 focus-visible:ring-1 focus-visible:ring-sb-brand",
              open && "ring-1 ring-sb-brand",
            )}
          >
            <Avatar name={user.name} className="h-9 w-9 text-[12px]" />
          </button>

          {open ? (
            <div
              role="menu"
              className="absolute top-[calc(100%+8px)] right-0 z-[9999] w-56 overflow-hidden rounded-none border border-sb-border bg-sb-card"
            >
              <div className="border-b border-sb-border px-3 py-3">
                <p className="m-0 truncate text-sm text-sb-text">{user.name}</p>
                <p className="m-0 mt-0.5 truncate font-mono text-[11px] tracking-[0.04em] text-sb-muted">{user.email}</p>
                <p className="m-0 mt-1 font-mono text-[10px] tracking-[0.06em] text-sb-brand-text uppercase">{user.role}</p>
              </div>
              <Link
                role="menuitem"
                href="/settings/profile"
                onClick={() => setOpen(false)}
                className="block px-3 py-2.5 font-mono text-[12px] tracking-[0.06em] text-sb-text uppercase underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
              >
                My profile
              </Link>
              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                onClick={handleLogout}
                className="block w-full px-3 py-2.5 text-left font-mono text-[12px] tracking-[0.06em] text-sb-danger uppercase transition hover:bg-sb-danger-bg disabled:opacity-60"
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
