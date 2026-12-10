"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  FilterSelect,
  ListLayout,
  Quantity,
  SearchInput,
} from "@/components/shared";
import {
  DataTable,
  EmptyState,
  primaryButtonClass,
  secondaryButtonClass,
  StatusPill,
  Tabs,
  type Column,
} from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import type { Category } from "@/features/categories";
import type { StockItem, StockItemPage, StockTab } from "../types";
import { StockInDialog } from "./StockInDialog";

const TABS: { value: StockTab; label: string }[] = [
  { value: "stock", label: "Current stock" },
  { value: "low", label: "Low stock" },
];

export function StockView({
  tab,
  stockPage,
  categories,
}: {
  tab: StockTab;
  stockPage: StockItemPage;
  categories: Category[];
}) {
  const { set } = useUrlState();
  const [stockInOpen, setStockInOpen] = useState(false);
  const items = stockPage.items;
  const isEmpty = items.length === 0;

  const columns: Column<StockItem>[] = [
    {
      key: "product",
      header: "Product",
      render: (item) => (
        <div className="min-w-0">
          <Link
            href={`/products/${item.product_id}`}
            className="block truncate font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
          >
            {item.name}
          </Link>
          <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
            {item.code}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (item) => <span className="text-sb-text-soft">{item.category}</span>,
    },
    {
      key: "unit",
      header: "Unit",
      render: (item) => <span className="text-sb-text-soft">{item.unit ?? "—"}</span>,
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      render: (item) => <Quantity value={item.stock} unit={item.unit} />,
    },
    {
      key: "lowest",
      header: "Low at",
      align: "right",
      render: (item) => <Quantity value={item.lowest_quantity} unit={item.unit} />,
    },
    {
      key: "status",
      header: "Status",
      render: (item) =>
        item.is_low_stock ? (
          <StatusPill status="low_stock" label="Low stock" />
        ) : (
          <StatusPill status="active" label="In stock" />
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Inventory"
        title="Stock"
        subtitle="Current stock per product and items running low."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/stock/layers" className={secondaryButtonClass}>
              Stock history
            </Link>
            <button type="button" onClick={() => setStockInOpen(true)} className={primaryButtonClass}>
              Add stock
            </button>
          </div>
        }
      />

      <ListLayout
        tabs={
          <Tabs
            label="Stock views"
            tabs={TABS}
            value={tab}
            onChange={(next) => set({ tab: next === "stock" ? null : next }, { resetPage: true })}
          />
        }
        toolbar={
          <>
            <SearchInput placeholder="Search by product name or code…" />
            <FilterSelect
              paramKey="category_id"
              label="Category"
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
            />
          </>
        }
        isEmpty={isEmpty}
        emptyState={
          <EmptyState
            title={tab === "low" ? "Nothing is low on stock" : "No stock records"}
            description={
              tab === "low"
                ? "All products are above the low-stock threshold."
                : "Add stock layers to start tracking inventory."
            }
            actionLabel={tab === "low" ? undefined : "Add stock"}
            onAction={tab === "low" ? undefined : () => setStockInOpen(true)}
          />
        }
        meta={stockPage.meta}
        noun="products"
      >
        <DataTable columns={columns} rows={items} rowKey={(i) => i.product_id} caption="Stock" />
      </ListLayout>

      {stockInOpen ? <StockInDialog onClose={() => setStockInOpen(false)} /> : null}
    </div>
  );
}
