import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getMe } from "@/lib/server/auth";
import { backendFetchIfAllowed } from "@/lib/server/backend";
import type { components } from "@/types/api";

type BusinessSettings = components["schemas"]["BusinessSettingsResponse"];

function normalizeLogoUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("/uploads/")) return raw;
  return `/uploads/${raw.replace(/^\/+/, "")}`;
}

export default async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const [me, settings] = await Promise.all([
    getMe(),
    backendFetchIfAllowed<BusinessSettings>("/business-settings"),
  ]);

  return (
    <AppShell
      user={me.user}
      menus={me.menus.map((m) => m.name)}
      businessName={settings?.business_name}
      logoUrl={normalizeLogoUrl(settings?.logo_url)}
    >
      {children}
    </AppShell>
  );
}
