"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ListLayout, Money, SearchInput } from "@/components/shared";
import {
  ActionsMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  primaryButtonClass,
  StatusPill,
  Tabs,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useUrlState } from "@/hooks/useUrlState";
import { deleteCustomer } from "../api";
import type { Customer, CustomerPage, CustomerTab } from "../types";
import { CustomerFormDialog } from "./CustomerFormDialog";

const TABS: { value: CustomerTab; label: string }[] = [
  { value: "all", label: "All customers" },
  { value: "due", label: "With due" },
];

export function CustomersView({
  tab,
  customersPage,
}: {
  tab: CustomerTab;
  customersPage: CustomerPage;
}) {
  const router = useRouter();
  const { set } = useUrlState();
  const [dialogCustomer, setDialogCustomer] = useState<Customer | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const customers = customersPage.items;
  const isEmpty = customers.length === 0;

  const deleteMut = useMutation(() => deleteCustomer(deleteTarget!.id), {
    success: "Customer deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const columns: Column<Customer>[] = [
    {
      key: "customer",
      header: "Customer",
      render: (customer) => (
        <div className="min-w-0">
          <Link
            href={`/customers/${customer.id}`}
            className="block truncate font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
          >
            {customer.name}
          </Link>
          <p className="m-0 text-[13px] text-sb-muted">{customer.phone || "No phone"}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (customer) =>
        customer.is_walk_in ? <StatusPill status="neutral" label="Walk-in" /> : null,
    },
    {
      key: "total_sale",
      header: "Total sale",
      align: "right",
      render: (customer) => <Money value={customer.total_sale} />,
    },
    {
      key: "total_paid",
      header: "Paid",
      align: "right",
      render: (customer) => <Money value={customer.total_paid} />,
    },
    {
      key: "total_due",
      header: "Due",
      align: "right",
      render: (customer) => <Money value={customer.total_due} dangerIfNegative={false} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-12",
      render: (customer) => (
        <ActionsMenu
          label={`Actions for ${customer.name}`}
          actions={[
            { label: "View ledger", onSelect: () => router.push(`/customers/${customer.id}`) },
            ...(customer.is_walk_in
              ? []
              : [
                  {
                    label: "Edit",
                    onSelect: () => setDialogCustomer(customer),
                  } satisfies { label: string; onSelect: () => void },
                  {
                    label: "Delete",
                    danger: true,
                    onSelect: () => setDeleteTarget(customer),
                  } satisfies { label: string; danger: boolean; onSelect: () => void },
                ]),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sales"
        title="Customers"
        subtitle="Who bought from you, how much they paid, and what is still due."
        actions={
          <button type="button" onClick={() => setDialogCustomer(null)} className={primaryButtonClass}>
            Add customer
          </button>
        }
      />

      <ListLayout
        tabs={
          <Tabs
            label="Customer views"
            tabs={TABS}
            value={tab}
            onChange={(next) => set({ tab: next === "all" ? null : next }, { resetPage: true })}
          />
        }
        toolbar={<SearchInput placeholder="Search by name or phone…" />}
        isEmpty={isEmpty}
        emptyState={
          <EmptyState
            title={tab === "due" ? "No dues right now" : "No customers yet"}
            description={
              tab === "due"
                ? "Every customer has settled their balance."
                : "Add your first customer or sell to the Walk-in customer."
            }
            actionLabel={tab === "due" ? undefined : "Add customer"}
            onAction={tab === "due" ? undefined : () => setDialogCustomer(null)}
          />
        }
        meta={customersPage.meta}
        noun="customers"
      >
        <DataTable columns={columns} rows={customers} rowKey={(c) => c.id} caption="Customers" />
      </ListLayout>

      {dialogCustomer !== undefined ? (
        <CustomerFormDialog
          customer={dialogCustomer}
          onClose={() => setDialogCustomer(undefined)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete ${deleteTarget?.name ?? "customer"}?`}
        description="Delete this customer? Customers with invoices cannot be deleted."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
