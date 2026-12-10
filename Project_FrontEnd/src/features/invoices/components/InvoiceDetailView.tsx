"use client";

import { ArrowLeft, FileText, Pencil, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Money, Quantity } from "@/components/shared";
import {
  Card,
  ConfirmDialog,
  DataTable,
  primaryButtonClass,
  secondaryButtonClass,
  SectionHeader,
  StatusPill,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { formatDate, formatDateTime } from "@/lib/format";
import { PaymentDialog, type PaymentMethod } from "@/features/payments";
import { completeInvoice, deleteInvoice, invoicePdfUrl } from "../api";
import type { InvoiceDetail, InvoiceLineOut, InvoicePaymentOut } from "../types";

function TotalsRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between py-1.5">
      <dt className={strong ? "font-medium text-sb-text" : "text-sb-muted"}>{label}</dt>
      <dd className={`m-0 tabular-nums ${strong ? "text-[16px] font-semibold text-sb-text" : "text-sb-text"}`}>
        <Money value={value} />
      </dd>
    </div>
  );
}

export function InvoiceDetailView({
  invoice,
  paymentMethods,
}: {
  invoice: InvoiceDetail;
  paymentMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const isDraft = invoice.status === "draft";

  const deleteMut = useMutation(() => deleteInvoice(invoice.id), {
    success: "Invoice deleted.",
    onSuccess: () => router.push("/invoices"),
  });

  const completeMut = useMutation(() => completeInvoice(invoice.id), {
    success: "Invoice completed. Stock updated.",
  });

  const lineColumns: Column<InvoiceLineOut>[] = [
    {
      key: "product",
      header: "Product",
      render: (line) => (
        <div className="min-w-0">
          <p className="m-0 truncate font-medium text-sb-text">{line.product_name}</p>
          <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
            {line.product_code}
            {Number(line.returned_quantity) > 0 ? ` · Returned ${line.returned_quantity}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "qty",
      header: "Qty",
      align: "right",
      render: (line) => <Quantity value={line.quantity} />,
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      render: (line) => <Money value={line.unit_price} />,
    },
    {
      key: "gross",
      header: "Gross",
      align: "right",
      render: (line) => <Money value={line.line_gross} />,
    },
    {
      key: "discount",
      header: "Discount",
      align: "right",
      render: (line) => <Money value={line.line_discount_amount} />,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: (line) => <Money value={line.line_total} />,
    },
    ...(invoice.status === "completed"
      ? [
          {
            key: "cogs",
            header: "COGS",
            align: "right" as const,
            render: (line: InvoiceLineOut) =>
              line.cost_of_goods ? <Money value={line.cost_of_goods} /> : "—",
          } satisfies Column<InvoiceLineOut>,
        ]
      : []),
  ];

  const paymentColumns: Column<InvoicePaymentOut>[] = [
    { key: "date", header: "Date", render: (p) => formatDate(p.payment_date) },
    { key: "method", header: "Method", render: (p) => <span className="text-sb-text-soft">{p.payment_method}</span> },
    { key: "amount", header: "Amount", align: "right", render: (p) => <Money value={p.amount} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales invoice"
        title={invoice.invoice_no}
        subtitle={`${formatDate(invoice.invoice_date)} · ${invoice.customer.name}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/invoices" className={secondaryButtonClass}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              All invoices
            </Link>
            {isDraft ? (
              <>
                <Link href={`/invoices/${invoice.id}/edit`} className={primaryButtonClass}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit draft
                </Link>
                <button
                  type="button"
                  disabled={completeMut.pending}
                  onClick={() => void completeMut.run()}
                  className={primaryButtonClass}
                >
                  {completeMut.pending ? "Completing…" : "Mark complete"}
                </button>
                <button type="button" onClick={() => setConfirmDelete(true)} className={secondaryButtonClass}>
                  Delete
                </button>
              </>
            ) : null}
            {invoice.status === "completed" ? (
              <Link href={`/returns/new?invoice_id=${invoice.id}`} className={secondaryButtonClass}>
                Return
              </Link>
            ) : null}
            <a
              href={invoicePdfUrl(invoice.id)}
              target="_blank"
              rel="noreferrer"
              className={secondaryButtonClass}
            >
              <FileText className="h-4 w-4" aria-hidden />
              PDF
            </a>
            {!isDraft && Number(invoice.due_amount) > 0 ? (
              <button type="button" onClick={() => setPayOpen(true)} className={primaryButtonClass}>
                Collect payment
              </button>
            ) : null}
            <a
              href={invoicePdfUrl(invoice.id, "thermal")}
              target="_blank"
              rel="noreferrer"
              className={secondaryButtonClass}
            >
              <Printer className="h-4 w-4" aria-hidden />
              Thermal
            </a>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <SectionHeader
              title="Lines"
              sub={`${invoice.lines.length} item${invoice.lines.length === 1 ? "" : "s"}`}
            />
            <DataTable columns={lineColumns} rows={invoice.lines} rowKey={(l) => l.id} caption="Invoice lines" />
          </Card>

          <Card>
            <SectionHeader title="Payments" sub={invoice.payments.length ? `${invoice.payments.length} received` : "None yet"} />
            {invoice.payments.length === 0 ? (
              <p className="m-0 p-5 text-[14px] text-sb-muted">No payments recorded for this invoice.</p>
            ) : (
              <DataTable columns={paymentColumns} rows={invoice.payments} rowKey={(p) => p.id} caption="Invoice payments" />
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <SectionHeader title="Summary" />
            <div className="p-5">
              <div className="mb-3 flex flex-wrap gap-2">
                <StatusPill status={invoice.status} />
                <StatusPill status={invoice.payment_status} />
              </div>
              <dl>
                <TotalsRow label="Sub total" value={invoice.sub_total} />
                <TotalsRow label="Invoice discount" value={invoice.invoice_discount_amount} />
                <TotalsRow label="Taxable" value={invoice.taxable_amount} />
                <TotalsRow label={`VAT (${invoice.vat_rate}%)`} value={invoice.vat_amount} />
                {Number(invoice.return_amount) > 0 ? (
                  <TotalsRow label="Returns" value={invoice.return_amount} />
                ) : null}
                {Number(invoice.refund_amount) > 0 ? (
                  <TotalsRow label="Refunds" value={invoice.refund_amount} />
                ) : null}
                <TotalsRow label="Grand total" value={invoice.grand_total} strong />
                <TotalsRow label="Paid" value={invoice.paid_amount} />
                <TotalsRow label="Due" value={invoice.due_amount} strong />
                {invoice.cost_of_goods ? (
                  <TotalsRow label="Cost of goods" value={invoice.cost_of_goods} />
                ) : null}
              </dl>
            </div>
          </Card>

          <Card>
            <SectionHeader title="Details" />
            <div className="space-y-2 p-5 text-[14px]">
              <p className="m-0">
                <span className="text-sb-muted">Customer:</span> {invoice.customer.name}
              </p>
              {invoice.completed_at ? (
                <p className="m-0">
                  <span className="text-sb-muted">Completed:</span> {formatDateTime(invoice.completed_at)}
                </p>
              ) : null}
              <p className="m-0">
                <span className="text-sb-muted">Created:</span> {formatDateTime(invoice.created_at)}
              </p>
              {invoice.note ? (
                <p className="m-0">
                  <span className="text-sb-muted">Note:</span> {invoice.note}
                </p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>

      {payOpen ? (
        <PaymentDialog
          target={{
            invoiceId: invoice.id,
            invoiceNo: invoice.invoice_no,
            dueAmount: invoice.due_amount,
            customerId: invoice.customer.id,
            customerName: invoice.customer.name,
          }}
          paymentMethods={paymentMethods}
          onClose={() => setPayOpen(false)}
          onDone={() => router.refresh()}
        />
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete draft ${invoice.invoice_no}?`}
        description="This draft invoice and its lines will be permanently deleted."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setConfirmDelete(false)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
