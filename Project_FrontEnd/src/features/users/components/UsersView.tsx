"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilterSelect, ListLayout, SearchInput } from "@/components/shared";
import {
  ActionsMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  primaryButtonClass,
  StatusPill,
  toastError,
  type MenuAction,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { ApiError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { Page } from "@/types/common";
import { deleteUser, setUserStatus } from "../api";
import type { RoleInfo, User, UserStatus } from "../types";
import { UserFormDialog } from "./UserFormDialog";

export function UsersView({
  usersPage,
  roles,
  currentUserId,
}: {
  usersPage: Page<User>;
  roles: RoleInfo[];
  currentUserId: number;
}) {
  const router = useRouter();
  const [dialogUser, setDialogUser] = useState<User | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const statusMut = useMutation(
    ({ id, status }: { id: number; status: UserStatus }) => setUserStatus(id, status),
    { success: "User status updated." },
  );

  const deleteMut = useMutation(
    (id: number) => deleteUser(id),
    {
      success: "User deleted.",
      suppressErrorToast: true,
      onSuccess: () => setDeleteTarget(null),
      onError: (err: ApiError) => {
        if (err.status === 409) {
          toastError(`${err.message} Deactivate (set Inactive) instead.`);
        } else {
          toastError(err.message);
        }
      },
    },
  );

  function rowActions(row: User): MenuAction[] {
    const isSelf = row.id === currentUserId;
    const nextStatus: UserStatus = row.status === "active" ? "inactive" : "active";
    const actions: MenuAction[] = [
      { label: "Edit user", onSelect: () => setDialogUser(row) },
    ];
    if (row.role !== "admin") {
      actions.push({
        label: "Menu permissions",
        onSelect: () => router.push(`/settings/users/${row.id}/menus`),
      });
    }
    actions.push(
      {
        label: row.status === "active" ? "Set inactive" : "Set active",
        disabled: isSelf,
        onSelect: () => void statusMut.run({ id: row.id, status: nextStatus }),
      },
      {
        label: "Delete user",
        danger: true,
        disabled: isSelf,
        onSelect: () => setDeleteTarget(row),
      },
    );
    return actions;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Access control"
        title="Users & roles"
        subtitle="Create team members, manage roles, and control account status."
        actions={
          <button type="button" onClick={() => setDialogUser(null)} className={primaryButtonClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Add user
          </button>
        }
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search name or email…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="role"
                label="Role"
                options={roles.map((r) => ({ value: r.key, label: r.label }))}
              />
              <FilterSelect
                paramKey="status"
                label="Status"
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
            </div>
          </>
        }
        isEmpty={usersPage.items.length === 0}
        emptyState={
          <EmptyState
            title="No users found"
            description="Adjust your filters or add a new team member."
            actionLabel="Add user"
            onAction={() => setDialogUser(null)}
          />
        }
        meta={usersPage.meta}
        noun="users"
      >
        <DataTable
          rows={usersPage.items}
          rowKey={(r) => r.id}
          caption="Team users"
          columns={[
            {
              key: "name",
              header: "Name",
              render: (r) => (
                <div>
                  <span className="font-medium text-sb-text">{r.name}</span>
                  {r.id === currentUserId ? (
                    <span className="ml-2 font-mono text-[10px] tracking-[0.06em] text-sb-brand-text uppercase">You</span>
                  ) : null}
                </div>
              ),
            },
            { key: "email", header: "Email", render: (r) => <span className="text-sb-muted">{r.email}</span> },
            { key: "role", header: "Role", render: (r) => <StatusPill status={r.role} /> },
            { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} /> },
            {
              key: "last_login_at",
              header: "Last login",
              render: (r) => <span className="text-sb-muted">{formatDateTime(r.last_login_at)}</span>,
            },
            {
              key: "actions",
              header: "",
              align: "right",
              render: (r) => (
                <ActionsMenu
                  actions={rowActions(r)}
                  label={`Actions for ${r.name}`}
                  busy={statusMut.pending || deleteMut.pending}
                />
              ),
            },
          ]}
        />
      </ListLayout>

      {dialogUser !== undefined ? (
        <UserFormDialog
          user={dialogUser}
          roles={roles}
          onClose={() => setDialogUser(undefined)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user?"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.name} (${deleteTarget.email})? If this user has existing transactions, set them inactive instead.`
            : ""
        }
        confirmLabel="Delete user"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteMut.run(deleteTarget.id);
        }}
      />
    </div>
  );
}
