"use client";

import { useState, type FormEvent } from "react";
import { SearchPicker } from "@/components/shared";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { searchProducts, type Product } from "@/features/products";
import { todayDhaka } from "@/lib/format";
import { createStockLayer } from "../api";
import type { ProductRef } from "../types";

export function StockInDialog({
  fixedProduct,
  onClose,
}: {
  fixedProduct?: ProductRef | null;
  onClose: () => void;
}) {
  const [product, setProduct] = useState<ProductRef | null>(fixedProduct ?? null);
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [stockDate, setStockDate] = useState(todayDhaka());

  const mut = useMutation(
    () =>
      createStockLayer({
        product_id: product!.id,
        quantity: quantity.trim(),
        purchase_unit_cost: unitCost.trim(),
        stock_date: stockDate,
      }),
    { success: "Stock added.", onSuccess: () => onClose() },
  );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!product) return;
    void mut.run();
  }

  return (
    <FormDialog
      title="Add stock"
      description="Create a FIFO stock layer for a product. Stock date defaults to today."
      busy={mut.pending}
      error={mut.error}
      submitLabel="Add stock"
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {fixedProduct ? (
        <div>
          <p className="m-0 mb-1.5 font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
            Product
          </p>
          <p className="m-0 text-[15px] text-sb-text">
            {fixedProduct.name}{" "}
            <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
              {fixedProduct.code}
            </span>
          </p>
        </div>
      ) : (
        <FormField id="stock-product" label="Product" error={mut.fieldErrors.product_id}>
          <SearchPicker<Product>
            label="Product"
            placeholder="Search products by name or code…"
            fetchOptions={async (q) => (await searchProducts(q)).items}
            getKey={(p) => p.id}
            onSelect={(p) => setProduct({ id: p.id, code: p.code, name: p.name })}
            renderOption={(p) => (
              <span>
                {p.name}{" "}
                <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                  {p.code}
                </span>
              </span>
            )}
          />
          {product ? (
            <p className="m-0 mt-1.5 text-[13px] text-sb-muted">
              Selected: {product.name} ({product.code})
            </p>
          ) : null}
        </FormField>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="stock-qty" label="Quantity" error={mut.fieldErrors.quantity}>
          <input
            id="stock-qty"
            name="quantity"
            type="number"
            required
            min="0"
            step="0.001"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-invalid={Boolean(mut.fieldErrors.quantity)}
            placeholder="0"
            className={fieldClass}
          />
        </FormField>

        <FormField
          id="stock-cost"
          label="Purchase unit cost"
          error={mut.fieldErrors.purchase_unit_cost}
        >
          <input
            id="stock-cost"
            name="purchase_unit_cost"
            type="number"
            required
            min="0"
            step="0.01"
            value={unitCost}
            onChange={(e) => setUnitCost(e.target.value)}
            aria-invalid={Boolean(mut.fieldErrors.purchase_unit_cost)}
            placeholder="0.00"
            className={fieldClass}
          />
        </FormField>
      </div>

      <FormField id="stock-date" label="Stock date" error={mut.fieldErrors.stock_date}>
        <input
          id="stock-date"
          name="stock_date"
          type="date"
          required
          value={stockDate}
          onChange={(e) => setStockDate(e.target.value)}
          aria-invalid={Boolean(mut.fieldErrors.stock_date)}
          className={fieldClass}
        />
      </FormField>
    </FormDialog>
  );
}
