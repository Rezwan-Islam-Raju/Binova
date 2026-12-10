"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  alertBrandClass,
  Card,
  CheckboxField,
  FormError,
  SaveBar,
  secondaryButtonClass,
  StatusPill,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { updateUserMenus } from "../api";
import type { MenuNode, UserSummary } from "../types";

function sameSet(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

export function MenuPermissionEditor({
  user,
  menuTree,
  initialMenuIds,
  roleDefaultIds,
}: {
  user: UserSummary;
  menuTree: MenuNode[];
  initialMenuIds: number[];
  roleDefaultIds: number[];
}) {
  const [savedIds, setSavedIds] = useState<number[]>(initialMenuIds);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set(initialMenuIds));

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const dirty = !sameSet(selectedIds, savedSet);

  const { run, pending, error } = useMutation(
    (menuIds: number[]) => updateUserMenus(user.id, menuIds),
    {
      success: "Menu permissions saved.",
      onSuccess: (res) => {
        const nextIds = res.menus.map((m) => m.id);
        setSavedIds(nextIds);
        setSelectedIds(new Set(nextIds));
      },
    },
  );

  function toggleParent(node: MenuNode, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(node.id);
      } else {
        next.delete(node.id);
        for (const child of node.children ?? []) {
          next.delete(child.id);
        }
      }
      return next;
    });
  }

  function toggleChild(parent: MenuNode, child: MenuNode, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(child.id);
        next.add(parent.id);
      } else {
        next.delete(child.id);
      }
      return next;
    });
  }

  function handleResetDefault() {
    setSelectedIds(new Set(roleDefaultIds));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run([...selectedIds]);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Access control"
        title={`Menus for ${user.name}`}
        subtitle={`${user.email} · Role: ${user.role}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={user.role} />
            <Link href="/settings/menu-permissions" className={secondaryButtonClass}>
              ← All users
            </Link>
          </div>
        }
      />

      {user.role === "admin" ? (
        <p className={alertBrandClass}>
          Admin users always have full access to every menu in the system.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError message={error} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm text-sb-muted">
              Select the menus {user.name} can open. Selecting a sub-menu automatically enables its parent.
            </p>
            <button
              type="button"
              onClick={handleResetDefault}
              disabled={pending}
              className={secondaryButtonClass}
            >
              Reset to {user.role} default
            </button>
          </div>

          <Card className="divide-y divide-sb-border-soft">
            {menuTree.map((node) => (
              <div key={node.id} className="px-5 py-3">
                <CheckboxField
                  label={node.name}
                  checked={selectedIds.has(node.id)}
                  onChange={(checked) => toggleParent(node, checked)}
                />
                {node.children && node.children.length > 0 ? (
                  <div className="mt-1 ml-7 border-l border-sb-border pl-4">
                    {node.children.map((child) => (
                      <CheckboxField
                        key={child.id}
                        label={child.name}
                        checked={selectedIds.has(child.id)}
                        onChange={(checked) => toggleChild(node, child, checked)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </Card>

          <SaveBar
            dirty={dirty}
            saving={pending}
            onDiscard={() => setSelectedIds(new Set(savedIds))}
            submitLabel="Save permissions"
            idleMessage="No unsaved changes"
          />
        </form>
      )}
    </div>
  );
}
