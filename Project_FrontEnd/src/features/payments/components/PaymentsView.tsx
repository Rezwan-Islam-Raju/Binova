"use client";

import Link from "next/link";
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
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { formatDate } from "@/lib/format";
import type { Customer } from "@/features/customers";
import { deletePayment } from "../api";
import type { Payment, PaymentMethod, PaymentPage } from "../types";
import { PaymentDialog, type PaymentTarget } from "./PaymentDialog";

export function PaymentsView({
  paymentsPage,
  customers,
  paymentMethods,
}: {
  paymentsPage: PaymentPage;
  customers: Customer[];
  paymentMethods: PaymentMethod[];
}) {
  const [editTarget, setEditTarget] = useState<Payment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);

  const payments = paymentsPage.items;
  const isEmpty = payments.length === 0;

  const deleteMut = useMutation(() => deletePayment(deleteTarget!.id), {
    success: "Payment deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const columns: Column<Payment>[] = [
    { key: "date", header: "Date", render: (p) => formatDate(p.payment_date) },
    {
      key: "invoice",
      header: "Invoice",
      render: (p) => (
        <Link
          href={`/invoices/${p.invoice.id}`}
          className="font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {p.invoice.invoice_no}
        </Link>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (p) => <span className="text-sb-text-soft">{p.customer.name}</span>,
    },
    {
      key: "method",
      header: "Method",
      render: (p) => <span className="text-sb-text-soft">{p.payment_method.name}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (p) => <Money value={p.amount} />,
    },
    {
      key: "note",
      header: "Note",
      render: (p) => <span className="text-sb-text-soft">{p.note || "—"}</span>,
    },
    {
      key: "actions",
      header: "",
      className: "w-12",
      render: (p) => (
        <ActionsMenu
          label={`Actions for payment ${p.id}`}
          actions={[
            { label: "Edit", onSelect: () => setEditTarget(p) },
            { label: "Delete", danger: true, onSelect: () => setDeleteTarget(p) },
          ]}
        />
      ),
    },
  ];

  const editTargetForDialog: PaymentTarget | null = editTarget
    ? {
        invoiceId: editTarget.invoice.id,
        invoiceNo: editTarget.invoice.invoice_no,
        dueAmount: editTarget.invoice.due_amount,
        customerId: editTarget.customer.id,
        customerName: editTarget.customer.name,
      }
    : null;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sales"
        title="Payments"
        subtitle="Every taka collected against invoices."
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search payments…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="customer_id"
                label="Customer"
                options={customers.map((c) => ({ value: String(c.id), label: c.name }))}
              />
              <FilterSelect
                paramKey="payment_method_id"
                label="Method"
                options={paymentMethods.map((m) => ({ value: String(m.id), label: m.name }))}
              />
              <DateRangeFilter />
            </div>
          </>
        }
        isEmpty={isEmpty}
        emptyState={
          <EmptyState
            title="No payments yet"
            description="Payments appear here once customers pay their dues."
          />
        }
        meta={paymentsPage.meta}
        noun="payments"
      >
        <DataTable columns={columns} rows={payments} rowKey={(p) => p.id} caption="Payments" />
      </ListLayout>

      {editTarget && editTargetForDialog ? (
        <PaymentDialog
          target={editTargetForDialog}
          paymentMethods={paymentMethods}
          payment={editTarget}
          onClose={() => setEditTarget(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete payment?"
        description={`Delete the ${deleteTarget?.amount ?? ""} payment for invoice ${deleteTarget?.invoice.invoice_no ?? ""}? The invoice due will increase again.`}
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
