"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  DateRangeFilter,
  FilterSelect,
  ListLayout,
  Money,
  SearchInput,
} from "@/components/shared";
import {
  ActionsMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  primaryButtonClass,
  StatusPill,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { formatDate } from "@/lib/format";
import type { Customer } from "@/features/customers";
import { deleteInvoice } from "../api";
import type { Invoice, InvoicePage } from "../types";

export function InvoicesView({
  invoicesPage,
  customers,
}: {
  invoicesPage: InvoicePage;
  customers: Customer[];
}) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const invoices = invoicesPage.items;
  const isEmpty = invoices.length === 0;

  const deleteMut = useMutation(() => deleteInvoice(deleteTarget!.id), {
    success: "Invoice deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const columns: Column<Invoice>[] = [
    {
      key: "invoice",
      header: "Invoice",
      render: (inv) => (
        <Link
          href={`/invoices/${inv.id}`}
          className="font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {inv.invoice_no}
        </Link>
      ),
    },
    { key: "date", header: "Date", render: (inv) => formatDate(inv.invoice_date) },
    {
      key: "customer",
      header: "Customer",
      render: (inv) => <span className="text-sb-text-soft">{inv.customer.name}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (inv) => <StatusPill status={inv.status} />,
    },
    {
      key: "payment_status",
      header: "Payment",
      render: (inv) => <StatusPill status={inv.payment_status} />,
    },
    {
      key: "grand_total",
      header: "Grand total",
      align: "right",
      render: (inv) => <Money value={inv.grand_total} />,
    },
    {
      key: "due",
      header: "Due",
      align: "right",
      render: (inv) => <Money value={inv.due_amount} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-12",
      render: (inv) => (
        <ActionsMenu
          label={`Actions for ${inv.invoice_no}`}
          actions={[
            { label: "View", onSelect: () => router.push(`/invoices/${inv.id}`) },
            ...(inv.status === "draft"
              ? [
                  { label: "Edit", onSelect: () => router.push(`/invoices/${inv.id}/edit`) },
                  { label: "Delete", danger: true, onSelect: () => setDeleteTarget(inv) },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sales"
        title="Sales invoices"
        subtitle="Every bill you wrote — drafts, completed sales, and returns."
        actions={
          <Link href="/invoices/new" className={primaryButtonClass}>
            New invoice
          </Link>
        }
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search by invoice no or customer…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="status"
                label="Status"
                options={[
                  { value: "draft", label: "Draft" },
                  { value: "completed", label: "Completed" },
                  { value: "returned", label: "Returned" },
                ]}
              />
              <FilterSelect
                paramKey="payment_status"
                label="Payment status"
                options={[
                  { value: "unpaid", label: "Unpaid" },
                  { value: "partial", label: "Partial" },
                  { value: "paid", label: "Paid" },
                  { value: "settled", label: "Settled" },
                ]}
              />
              <FilterSelect
                paramKey="customer_id"
                label="Customer"
                options={customers.map((c) => ({ value: String(c.id), label: c.name }))}
              />
              <DateRangeFilter />
            </div>
          </>
        }
        isEmpty={isEmpty}
        emptyState={
          <EmptyState
            title="No invoices yet"
            description="Create your first sales invoice from the POS screen."
            actionLabel="New invoice"
            onAction={() => router.push("/invoices/new")}
          />
        }
        meta={invoicesPage.meta}
        noun="invoices"
      >
        <DataTable columns={columns} rows={invoices} rowKey={(i) => i.id} caption="Sales invoices" />
      </ListLayout>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete draft ${deleteTarget?.invoice_no ?? "invoice"}?`}
        description="This draft invoice and its lines will be permanently deleted."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
