"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  DateRangeFilter,
  FilterSelect,
  ListLayout,
  Money,
  SearchInput,
} from "@/components/shared";
import {
  DataTable,
  EmptyState,
  primaryButtonClass,
  StatusPill,
  type Column,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Customer } from "@/features/customers";
import type { ReturnPage, ReturnSummary } from "../types";

export function ReturnsView({
  returnsPage,
  customers,
}: {
  returnsPage: ReturnPage;
  customers: Customer[];
}) {
  const router = useRouter();
  const returns = returnsPage.items;
  const isEmpty = returns.length === 0;

  const columns: Column<ReturnSummary>[] = [
    {
      key: "return",
      header: "Return",
      render: (r) => (
        <Link
          href={`/returns/${r.id}`}
          className="font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {r.return_no}
        </Link>
      ),
    },
    { key: "date", header: "Date", render: (r) => formatDate(r.return_date) },
    {
      key: "invoice",
      header: "Invoice",
      render: (r) => (
        <Link
          href={`/invoices/${r.invoice.id}`}
          className="text-sb-text-soft underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {r.invoice.invoice_no}
        </Link>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (r) => <span className="text-sb-text-soft">{r.customer.name}</span>,
    },
    {
      key: "invoice_status",
      header: "Invoice",
      render: (r) => <StatusPill status={r.invoice.status} />,
    },
    {
      key: "value",
      header: "Return value",
      align: "right",
      render: (r) => <Money value={r.return_value} />,
    },
    {
      key: "due_adj",
      header: "Due adjusted",
      align: "right",
      render: (r) => <Money value={r.due_adjusted_amount} />,
    },
    {
      key: "refund",
      header: "Refund",
      align: "right",
      render: (r) =>
        Number(r.refund_amount) > 0 ? (
          <span>
            <Money value={r.refund_amount} />{" "}
            <span className="text-sb-muted">{r.refund_method?.name ?? ""}</span>
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sales"
        title="Returns"
        subtitle="Goods customers sent back — restocked or written off as wastage."
        actions={
          <Link href="/returns/new" className={primaryButtonClass}>
            New return
          </Link>
        }
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search by return or invoice no…" />
            <div className="flex flex-wrap items-center gap-2">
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
            title="No returns yet"
            description="Customer returns will appear here once recorded."
            actionLabel="New return"
            onAction={() => router.push("/returns/new")}
          />
        }
        meta={returnsPage.meta}
        noun="returns"
      >
        <DataTable columns={columns} rows={returns} rowKey={(r) => r.id} caption="Returns" />
      </ListLayout>
    </div>
  );
}
