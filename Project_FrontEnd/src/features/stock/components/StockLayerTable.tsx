"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Money, Quantity } from "@/components/shared";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  FormDialog,
  FormField,
  fieldClass,
  iconButtonClass,
  StatusPill,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { formatDate } from "@/lib/format";
import { deleteStockLayer, updateStockLayer } from "../api";
import type { StockLayer } from "../types";

function LayerFormDialog({
  layer,
  onClose,
}: {
  layer: StockLayer;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(layer.quantity);
  const [unitCost, setUnitCost] = useState(layer.purchase_unit_cost);
  const [stockDate, setStockDate] = useState(layer.stock_date);

  const mut = useMutation(
    () =>
      updateStockLayer(layer.id, {
        quantity: quantity.trim(),
        purchase_unit_cost: unitCost.trim(),
        stock_date: stockDate,
      }),
    { success: "Stock layer updated.", onSuccess: () => onClose() },
  );

  return (
    <FormDialog
      title="Edit stock layer"
      description="Only unsold layers can be edited. The product cannot be changed."
      busy={mut.pending}
      error={mut.error}
      submitLabel="Save changes"
      onSubmit={(e) => {
        e.preventDefault();
        void mut.run();
      }}
      onClose={onClose}
    >
      <div>
        <p className="m-0 font-medium text-sb-text">{layer.product.name}</p>
        <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
          {layer.product.code}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={`layer-qty-${layer.id}`} label="Quantity" error={mut.fieldErrors.quantity}>
          <input
            id={`layer-qty-${layer.id}`}
            type="number"
            required
            min="0"
            step="0.001"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={fieldClass}
          />
        </FormField>
        <FormField
          id={`layer-cost-${layer.id}`}
          label="Purchase unit cost"
          error={mut.fieldErrors.purchase_unit_cost}
        >
          <input
            id={`layer-cost-${layer.id}`}
            type="number"
            required
            min="0"
            step="0.01"
            value={unitCost}
            onChange={(e) => setUnitCost(e.target.value)}
            className={fieldClass}
          />
        </FormField>
      </div>
      <FormField id={`layer-date-${layer.id}`} label="Stock date" error={mut.fieldErrors.stock_date}>
        <input
          id={`layer-date-${layer.id}`}
          type="date"
          required
          value={stockDate}
          onChange={(e) => setStockDate(e.target.value)}
          className={fieldClass}
        />
      </FormField>
    </FormDialog>
  );
}

export function StockLayerTable({
  layers,
  showProduct = true,
  interactive = true,
}: {
  layers: StockLayer[];
  showProduct?: boolean;
  interactive?: boolean;
}) {
  const [editLayer, setEditLayer] = useState<StockLayer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockLayer | null>(null);

  const deleteMut = useMutation(() => deleteStockLayer(deleteTarget!.id), {
    success: "Stock layer deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const columns: Column<StockLayer>[] = [
    {
      key: "date",
      header: "Date",
      render: (layer) => <span className="whitespace-nowrap">{formatDate(layer.stock_date)}</span>,
    },
    ...(showProduct
      ? [
          {
            key: "product",
            header: "Product",
            render: (layer: StockLayer) => (
              <div className="min-w-0">
                <p className="m-0 truncate font-medium text-sb-text">{layer.product.name}</p>
                <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                  {layer.product.code}
                </p>
              </div>
            ),
          } satisfies Column<StockLayer>,
        ]
      : []),
    {
      key: "quantity",
      header: "Qty",
      align: "right",
      render: (layer) => <Quantity value={layer.quantity} />,
    },
    {
      key: "remaining",
      header: "Remaining",
      align: "right",
      render: (layer) => <Quantity value={layer.remaining_quantity} />,
    },
    {
      key: "sold",
      header: "Sold",
      align: "right",
      render: (layer) => <Quantity value={layer.sold_quantity} />,
    },
    {
      key: "cost",
      header: "Unit cost",
      align: "right",
      render: (layer) => <Money value={layer.purchase_unit_cost} />,
    },
    {
      key: "lock",
      header: "Status",
      render: (layer) =>
        layer.is_locked ? (
          <StatusPill status="completed" label="Locked" />
        ) : (
          <StatusPill status="active" label="Open" />
        ),
    },
    ...(interactive
      ? [
          {
            key: "actions",
            header: "",
            className: "w-20",
            render: (layer: StockLayer): ReactNode =>
              layer.is_locked ? (
                <span
                  className="text-sb-muted"
                  title="Sales have started from this layer, so it can no longer be edited or deleted."
                >
                  —
                </span>
              ) : (
                <span className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    aria-label={`Edit layer for ${layer.product.name}`}
                    onClick={() => setEditLayer(layer)}
                    className={iconButtonClass}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete layer for ${layer.product.name}`}
                    onClick={() => setDeleteTarget(layer)}
                    className={iconButtonClass}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ),
          } satisfies Column<StockLayer>,
        ]
      : []),
  ];

  return (
    <>
      {layers.length === 0 ? (
        <EmptyState
          title="No stock layers"
          description="Stock layers appear here once stock is added for products."
        />
      ) : (
        <DataTable columns={columns} rows={layers} rowKey={(l) => l.id} caption="Stock layers" />
      )}

      {editLayer ? <LayerFormDialog layer={editLayer} onClose={() => setEditLayer(null)} /> : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete stock layer?"
        description={`Delete the ${deleteTarget?.quantity ?? ""} unit layer for ${deleteTarget?.product.name ?? "this product"}? This reduces current stock.`}
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </>
  );
}
