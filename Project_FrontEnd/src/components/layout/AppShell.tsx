"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AppShell({
  user,
  menus,
  businessName,
  logoUrl,
  children,
}: {
  user: { id: number; name: string; email: string; role: string };
  menus: string[];
  businessName?: string;
  logoUrl?: string | null;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const allowedMenus = new Set(menus.map((m) => m.trim().toLowerCase()));
  const isAdmin = user.role.toLowerCase() === "admin";

  return (
    <div className="flex min-h-screen bg-sb-bg text-sb-text">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        allowedMenus={allowedMenus}
        isAdmin={isAdmin}
        businessName={businessName}
        logoUrl={logoUrl}
      />

      <div
        className={cn(
          "flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out",
          collapsed ? "lg:ml-[72px]" : "lg:ml-[240px]",
        )}
      >
        <Header
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          onOpenMobile={() => setMobileOpen(true)}
          user={user}
          businessName={businessName}
        />

        <main className="min-w-0 flex-1 overflow-x-clip px-4 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
  );
}
