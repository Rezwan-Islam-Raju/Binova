"use client";

import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, StatusPill } from "@/components/ui";
import type { UserSummary } from "../types";

export function MenuPermissionsPicker({ users }: { users: UserSummary[] }) {
  return (
    <div>
      <PageHeader
        eyebrow="Access control"
        title="Menu permissions"
        subtitle="Select a user to customize which menus they can access."
      />

      <Card>
        <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="m-0 font-medium text-sb-text">{user.name}</p>
                <p className="m-0 mt-0.5 text-sm text-sb-muted">{user.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={user.role} />
                <StatusPill status={user.status} />
                {user.role === "admin" ? (
                  <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">All menus</span>
                ) : (
                  <Link
                    href={`/settings/users/${user.id}/menus`}
                    className="inline-flex h-9 items-center border border-sb-border-strong px-3.5 font-mono text-[11px] tracking-[0.06em] text-sb-text uppercase transition hover:border-sb-brand"
                  >
                    Edit menus →
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
