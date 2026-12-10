"use client";

import { ArrowLeft } from "lucide-react";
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
  KpiCard,
  primaryButtonClass,
  secondaryButtonClass,
  StatusPill,
  Tabs,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useUrlState } from "@/hooks/useUrlState";
import { formatDate, formatMoney } from "@/lib/format";
import { PaymentDialog, type PaymentMethod } from "@/features/payments";
import { deleteCustomer } from "../api";
import type {
  Customer,
  CustomerInvoicePage,
  CustomerInvoiceSummary,
  CustomerPaymentPage,
  CustomerPaymentSummary,
} from "../types";
import { CustomerFormDialog } from "./CustomerFormDialog";

type LedgerTab = "invoices" | "payments";

export function CustomerLedgerView({
  customer,
  tab,
  invoicesPage,
  paymentsPage,
  paymentMethods,
}: {
  customer: Customer;
  tab: LedgerTab;
  invoicesPage: CustomerInvoicePage;
  paymentsPage: CustomerPaymentPage;
  paymentMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const { set } = useUrlState();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [payTarget, setPayTarget] = useState<CustomerInvoiceSummary | null>(null);

  const deleteMut = useMutation(() => deleteCustomer(customer.id), {
    success: "Customer deleted.",
    onSuccess: () => router.push("/customers"),
  });

  const invoiceColumns: Column<CustomerInvoiceSummary>[] = [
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
      key: "paid",
      header: "Paid",
      align: "right",
      render: (inv) => <Money value={inv.paid_amount} />,
    },
    {
      key: "due",
      header: "Due",
      align: "right",
      render: (inv) => <Money value={inv.due_amount} />,
    },
    {
      key: "pay",
      header: "",
      className: "w-20",
      render: (inv) =>
        Number(inv.due_amount) > 0 && inv.status !== "draft" ? (
          <button
            type="button"
            onClick={() => setPayTarget(inv)}
            className={secondaryButtonClass}
          >
            Pay
          </button>
        ) : null,
    },
  ];

  const paymentColumns: Column<CustomerPaymentSummary>[] = [
    {
      key: "invoice",
      header: "Invoice",
      render: (p) => (
        <Link
          href={`/invoices/${p.invoice_id}`}
          className="font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {p.invoice_no}
        </Link>
      ),
    },
    { key: "date", header: "Date", render: (p) => formatDate(p.payment_date) },
    { key: "method", header: "Method", render: (p) => <span className="text-sb-text-soft">{p.payment_method}</span> },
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
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer ledger"
        title={customer.name}
        subtitle={customer.phone || "No phone number"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/customers" className={secondaryButtonClass}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              All customers
            </Link>
            {!customer.is_walk_in ? (
              <>
                <button type="button" onClick={() => setEditOpen(true)} className={primaryButtonClass}>
                  Edit
                </button>
                <ActionsMenu
                  label={`Actions for ${customer.name}`}
                  actions={[
                    { label: "Delete", danger: true, onSelect: () => setConfirmDelete(true) },
                  ]}
                />
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Total sale" value={formatMoney(customer.total_sale)} hint="Across all invoices" />
        <KpiCard label="Total paid" value={formatMoney(customer.total_paid)} hint="Payments received" />
        <KpiCard
          label="Total due"
          value={formatMoney(customer.total_due)}
          hint={Number(customer.total_due) > 0 ? "Outstanding balance" : "Settled"}
        />
      </div>

      <ListLayout
        tabs={
          <Tabs
            label="Ledger sections"
            tabs={[
              { value: "invoices", label: "Invoices" },
              { value: "payments", label: "Payments" },
            ]}
            value={tab}
            onChange={(next) => set({ tab: next === "payments" ? "payments" : null, page: null }, { resetPage: false })}
          />
        }
        toolbar={
          <SearchInput
            placeholder={tab === "invoices" ? "Search invoices…" : "Search payments…"}
          />
        }
        isEmpty={tab === "invoices" ? invoicesPage.items.length === 0 : paymentsPage.items.length === 0}
        emptyState={
          <EmptyState
            title={tab === "invoices" ? "No invoices yet" : "No payments yet"}
            description={
              tab === "invoices"
                ? "This customer's invoices will appear here."
                : "Payments collected from this customer will appear here."
            }
          />
        }
        meta={tab === "invoices" ? invoicesPage.meta : paymentsPage.meta}
        noun={tab === "invoices" ? "invoices" : "payments"}
      >
        {tab === "invoices" ? (
          <DataTable
            columns={invoiceColumns}
            rows={invoicesPage.items}
            rowKey={(i) => i.id}
            caption="Customer invoices"
          />
        ) : (
          <DataTable
            columns={paymentColumns}
            rows={paymentsPage.items}
            rowKey={(p) => p.id}
            caption="Customer payments"
          />
        )}
      </ListLayout>

      {payTarget ? (
        <PaymentDialog
          target={{
            invoiceId: payTarget.id,
            invoiceNo: payTarget.invoice_no,
            dueAmount: payTarget.due_amount,
            customerId: customer.id,
            customerName: customer.name,
          }}
          paymentMethods={paymentMethods}
          onClose={() => setPayTarget(null)}
          onDone={() => router.refresh()}
        />
      ) : null}

      {editOpen ? (
        <CustomerFormDialog customer={customer} onClose={() => setEditOpen(false)} />
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${customer.name}?`}
        description="Delete this customer? Customers with invoices cannot be deleted."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setConfirmDelete(false)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
