"use client";

import { Package, X } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  DateRangeFilter,
  ListLayout,
  SearchInput,
  SearchPicker,
} from "@/components/shared";
import { primaryButtonClass } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import { searchProducts, type Product } from "@/features/products";
import type { StockLayerPage } from "../types";
import { StockInDialog } from "./StockInDialog";
import { StockLayerTable } from "./StockLayerTable";

export function StockLayersView({
  layersPage,
}: {
  layersPage: StockLayerPage;
}) {
  const { get, set } = useUrlState();
  const [stockInOpen, setStockInOpen] = useState(false);
  const productName = get("product_name");
  const productIdParam = get("product_id");
  const fixedProduct = productIdParam
    ? { id: Number(productIdParam), name: productName || `Product #${productIdParam}`, code: "" }
    : null;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Inventory"
        title="Stock history"
        subtitle="FIFO stock layers: quantity, remaining, sold, and purchase cost."
        actions={
          <button type="button" onClick={() => setStockInOpen(true)} className={primaryButtonClass}>
            Add stock
          </button>
        }
      />

      <ListLayout
        toolbar={
          <div className="flex w-full flex-wrap items-center gap-2">
            <SearchInput placeholder="Search layers…" className="sm:max-w-xs" />
            <div className="w-full min-w-[220px] flex-1 sm:max-w-xs">
              <SearchPicker<Product>
                label="Filter by product"
                placeholder="Filter by product…"
                fetchOptions={async (q) => (await searchProducts(q)).items}
                getKey={(p) => p.id}
                onSelect={(p) =>
                  set({ product_id: p.id, product_name: p.name }, { resetPage: true })
                }
                renderOption={(p) => (
                  <span>
                    {p.name}{" "}
                    <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                      {p.code}
                    </span>
                  </span>
                )}
              />
            </div>
            {get("product_id") ? (
              <button
                type="button"
                onClick={() => set({ product_id: null, product_name: null }, { resetPage: true })}
                className="inline-flex items-center gap-1 border border-sb-border px-2.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase transition hover:text-sb-text"
              >
                <Package className="h-3 w-3" aria-hidden />
                {productName || `Product #${get("product_id")}`}
                <X className="h-3 w-3" aria-hidden />
              </button>
            ) : null}
            <DateRangeFilter />
          </div>
        }
        isEmpty={layersPage.items.length === 0}
        emptyState={<StockLayerTable layers={[]} showProduct interactive={false} />}
        meta={layersPage.meta}
        noun="layers"
      >
        <StockLayerTable layers={layersPage.items} showProduct interactive />
      </ListLayout>

      {stockInOpen ? (
        <StockInDialog
          fixedProduct={fixedProduct ?? undefined}
          onClose={() => setStockInOpen(false)}
        />
      ) : null}
    </div>
  );
}
