"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Money, Quantity } from "@/components/shared";
import {
  Card,
  DataTable,
  EmptyState,
  secondaryButtonClass,
  SectionHeader,
  StatusPill,
  type Column,
} from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import type { ReturnDetail, ReturnItemOut } from "../types";

export function ReturnDetailView({ detail }: { detail: ReturnDetail }) {
  const router = useRouter();
  const items = detail.items;

  const columns: Column<ReturnItemOut>[] = [
    {
      key: "product",
      header: "Product",
      render: (i) => (
        <div>
          <p className="m-0 font-medium text-sb-text">{i.product_name}</p>
          <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
            {i.product_code}
          </p>
        </div>
      ),
    },
    { key: "qty", header: "Qty", align: "right", render: (i) => <Quantity value={i.quantity} /> },
    {
      key: "type",
      header: "Type",
      render: (i) => (
        <StatusPill
          status={i.return_type === "restock" ? "in_stock" : "low_stock"}
          label={i.return_type === "restock" ? "Restock" : "Wastage"}
        />
      ),
    },
    {
      key: "value",
      header: "Return value",
      align: "right",
      render: (i) => <Money value={i.return_value} />,
    },
    {
      key: "loss",
      header: "Loss",
      align: "right",
      render: (i) => (Number(i.loss_amount) > 0 ? <Money value={i.loss_amount} /> : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Returns"
        title={detail.return_no}
        subtitle={`${formatDate(detail.return_date)} · ${detail.customer.name}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/invoices/${detail.invoice.id}`}
              className={secondaryButtonClass}
            >
              View invoice
            </Link>
            <button
              type="button"
              onClick={() => router.back()}
              className={secondaryButtonClass}
            >
              Back
            </button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <SectionHeader title="Returned items" sub={`${items.length} line${items.length === 1 ? "" : "s"}`} />
            {items.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No items" description="This return has no line items." />
              </div>
            ) : (
              <DataTable columns={columns} rows={items} rowKey={(i) => i.id} caption="Returned items" />
            )}
          </Card>

          {detail.note ? (
            <Card>
              <SectionHeader title="Note" />
              <p className="m-0 p-5 text-[14px] text-sb-text whitespace-pre-wrap">{detail.note}</p>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <SectionHeader title="Money" sub="How the return was settled" />
            <dl className="m-0 divide-y divide-sb-border-soft p-0 text-[14px]">
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Return value</dt>
                <dd className="m-0 font-semibold tabular-nums text-sb-text"><Money value={detail.return_value} /></dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Cut from invoice due</dt>
                <dd className="m-0 font-semibold tabular-nums text-sb-text"><Money value={detail.due_adjusted_amount} /></dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Refunded</dt>
                <dd className="m-0 font-semibold tabular-nums text-sb-text">
                  <Money value={detail.refund_amount} />
                  {detail.refund_method ? (
                    <span className="ml-1 text-[12px] font-normal text-sb-muted">{detail.refund_method.name}</span>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Invoice now</dt>
                <dd className="m-0"><StatusPill status={detail.invoice.status} /></dd>
              </div>
            </dl>
          </Card>

          <Card>
            <SectionHeader title="Record" sub="Created by" />
            <dl className="m-0 divide-y divide-sb-border-soft p-0 text-[14px]">
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Created</dt>
                <dd className="m-0 tabular-nums text-sb-text">{formatDateTime(detail.created_at)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-sb-muted">Recorded by</dt>
                <dd className="m-0 text-sb-text">#{detail.created_by ?? "—"}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
