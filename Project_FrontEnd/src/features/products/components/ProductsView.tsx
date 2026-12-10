"use client";

import { ListOrdered, Package, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  FilterSelect,
  ListLayout,
  Money,
  normalizeUploadUrl,
  Quantity,
  SearchInput,
  SortableList,
} from "@/components/shared";
import {
  ActionsMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  primaryButtonClass,
  secondaryButtonClass,
  StatusPill,
  type Column,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useUrlState } from "@/hooks/useUrlState";
import type { Category } from "@/features/categories";
import { deleteProduct, reorderProducts, setProductStatus } from "../api";
import type { AttributeOption, Product, ProductPage } from "../types";
import { ProductFormDialog } from "./ProductFormDialog";

function attributeSummary(product: Product): string {
  return [product.unit?.name, product.color?.name, product.size?.name]
    .filter(Boolean)
    .join(" · ");
}

export function ProductsView({
  productsPage,
  categories,
  units,
  colors,
  sizes,
}: {
  productsPage: ProductPage;
  categories: Category[];
  units: AttributeOption[];
  colors: AttributeOption[];
  sizes: AttributeOption[];
}) {
  const router = useRouter();
  const { get } = useUrlState();
  const [dialogProduct, setDialogProduct] = useState<Product | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [reorderMode, setReorderMode] = useState(false);

  const hasSearch = Boolean(get("search"));
  const products = productsPage.items;
  const isEmpty = products.length === 0;

  const statusMut = useMutation(
    ({ id, status }: { id: number; status: "active" | "inactive" }) => setProductStatus(id, status),
    {
      success: (product) =>
        product.status === "active" ? "Product activated." : "Product deactivated.",
    },
  );

  const deleteMut = useMutation(() => deleteProduct(deleteTarget!.id), {
    success: "Product deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const columns: Column<Product>[] = [
    {
      key: "product",
      header: "Product",
      render: (product) => {
        const thumb = normalizeUploadUrl(product.image_url);
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-sb-border bg-sb-elevated">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <Package className="h-4 w-4 text-sb-muted" aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <Link
                href={`/products/${product.id}`}
                className="block truncate font-medium text-sb-text underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-sb-brand"
              >
                {product.name}
              </Link>
              <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                {product.code}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Category",
      render: (product) => <span className="text-sb-text-soft">{product.category.name}</span>,
    },
    {
      key: "attributes",
      header: "Unit / Color / Size",
      render: (product) => (
        <span className="text-sb-text-soft">{attributeSummary(product) || "—"}</span>
      ),
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      render: (product) => <Money value={product.sales_price} />,
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      render: (product) => (
        <span className="inline-flex items-center gap-2">
          <Quantity value={product.stock} unit={product.unit?.name} />
          {product.is_low_stock ? (
            <span className="border border-sb-brand-border bg-sb-brand-bg px-1.5 py-0.5 font-mono text-[10px] tracking-[0.06em] text-sb-brand-text uppercase">
              Low
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (product) => <StatusPill status={product.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-12",
      render: (product) => (
        <ActionsMenu
          label={`Actions for ${product.name}`}
          actions={[
            { label: "View details", onSelect: () => router.push(`/products/${product.id}`) },
            { label: "Edit", onSelect: () => setDialogProduct(product) },
            {
              label: product.status === "active" ? "Deactivate" : "Activate",
              onSelect: () =>
                void statusMut.run({
                  id: product.id,
                  status: product.status === "active" ? "inactive" : "active",
                }),
            },
            { label: "Delete", danger: true, onSelect: () => setDeleteTarget(product) },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Product catalog"
        title="Products"
        subtitle="Manage your sellable items, prices, images, and display order."
        actions={
          <button type="button" onClick={() => setDialogProduct(null)} className={primaryButtonClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Add product
          </button>
        }
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search by name or code…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="category_id"
                label="Category"
                options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
              />
              <FilterSelect
                paramKey="status"
                label="Status"
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
              <FilterSelect
                paramKey="low_stock"
                label="Stock level"
                allLabel="All stock levels"
                options={[
                  { value: "true", label: "Low stock only" },
                  { value: "false", label: "In stock only" },
                ]}
              />
            </div>
          </>
        }
        isEmpty={isEmpty}
        emptyState={
          <EmptyState
            title={hasSearch || get("category_id") || get("status") || get("low_stock") ? "No products match" : "No products yet"}
            description={
              hasSearch || get("category_id") || get("status") || get("low_stock")
                ? "Try clearing the filters or search."
                : "Add your first product to start selling."
            }
            actionLabel="Add product"
            onAction={() => setDialogProduct(null)}
          />
        }
        meta={productsPage.meta}
        noun="products"
      >
        <div className="flex items-center justify-between gap-3 border-b border-sb-border px-4 py-3 sm:px-6">
          <p className="m-0 text-[13px] text-sb-muted">
            {reorderMode ? "Drag rows or use arrows to set the display order." : `${productsPage.meta.total} products`}
          </p>
          {reorderMode ? (
            <button type="button" onClick={() => setReorderMode(false)} className={secondaryButtonClass}>
              Done reordering
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setReorderMode(true)}
              disabled={hasSearch || products.length < 2}
              className={secondaryButtonClass}
            >
              <ListOrdered className="h-4 w-4" aria-hidden />
              Reorder
            </button>
          )}
        </div>

        {reorderMode ? (
          <div className="p-4 sm:p-6">
            {hasSearch ? (
              <p className="m-0 text-sm text-sb-muted">Clear search to reorder products.</p>
            ) : (
              <SortableList
                items={products}
                getId={(p) => p.id}
                label="Products"
                onReorder={async (ids) => {
                  await reorderProducts(ids);
                  router.refresh();
                }}
                renderItem={(product) => (
                  <div className="flex items-center gap-3">
                    <Package className="h-4 w-4 shrink-0 text-sb-muted" aria-hidden />
                    <div className="min-w-0">
                      <p className="m-0 truncate font-medium text-sb-text">{product.name}</p>
                      <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                        {product.code} · {product.category.name}
                      </p>
                    </div>
                  </div>
                )}
              />
            )}
          </div>
        ) : (
          <DataTable columns={columns} rows={products} rowKey={(p) => p.id} caption="Products" />
        )}
      </ListLayout>

      {dialogProduct !== undefined ? (
        <ProductFormDialog
          product={dialogProduct}
          categories={categories}
          units={units}
          colors={colors}
          sizes={sizes}
          onClose={() => setDialogProduct(undefined)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete ${deleteTarget?.name ?? "product"}?`}
        description="Delete this product? Products with stock or sales history cannot be deleted — deactivate them instead."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
