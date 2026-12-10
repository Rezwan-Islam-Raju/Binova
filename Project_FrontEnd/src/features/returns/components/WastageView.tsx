"use client";

import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { DateRangeFilter, FilterSelect, ListLayout, Money, SearchInput } from "@/components/shared";
import { DataTable, EmptyState, type Column } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Product } from "@/features/products";
import type { WastageItem, WastagePage } from "../types";

export function WastageView({
  wastagePage,
  totalLoss,
  products,
}: {
  wastagePage: WastagePage;
  totalLoss: string;
  products: Product[];
}) {
  const items = wastagePage.items;

  const columns: Column<WastageItem>[] = [
    { key: "date", header: "Date", render: (w) => formatDate(w.return_date) },
    {
      key: "return",
      header: "Return",
      render: (w) => (
        <Link
          href={`/returns/${w.return_id}`}
          className="font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
        >
          {w.return_no}
        </Link>
      ),
    },
    {
      key: "invoice",
      header: "Invoice",
      render: (w) => <span className="text-sb-text-soft">{w.invoice_no}</span>,
    },
    {
      key: "product",
      header: "Product",
      render: (w) => (
        <div>
          <p className="m-0 font-medium text-sb-text">{w.product_name}</p>
          <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
            {w.product_code}
          </p>
        </div>
      ),
    },
    { key: "qty", header: "Qty", align: "right", render: (w) => w.quantity },
    {
      key: "loss",
      header: "Loss",
      align: "right",
      render: (w) => <Money value={w.loss_amount} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Returns"
        title="Wastage"
        subtitle="Goods written off as damaged or unsellable."
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search by product, return or invoice no…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="product_id"
                label="Product"
                options={products.map((p) => ({
                  value: String(p.id),
                  label: `${p.name} (${p.code})`,
                }))}
              />
              <DateRangeFilter />
            </div>
          </>
        }
        isEmpty={items.length === 0}
        emptyState={
          <EmptyState
            title="No wastage recorded"
            description="Items marked as wastage in a return will appear here."
          />
        }
        meta={wastagePage.meta}
        noun="wastage items"
      >
        <div className="mb-3 border border-sb-brand-border bg-sb-brand-bg px-4 py-2.5 text-[13px] text-sb-text">
          Total loss: <span className="font-semibold tabular-nums"><Money value={totalLoss} /></span>
        </div>
        <DataTable columns={columns} rows={items} rowKey={(w) => w.id} caption="Wastage" />
      </ListLayout>
    </div>
  );
}
