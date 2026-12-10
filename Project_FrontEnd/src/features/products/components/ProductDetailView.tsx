"use client";

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ImageUpload, Money, normalizeUploadUrl, Quantity } from "@/components/shared";
import {
  Card,
  ConfirmDialog,
  primaryButtonClass,
  secondaryButtonClass,
  SectionHeader,
  SettingsSection,
  StatusPill,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import type { Category } from "@/features/categories";
import { StockInDialog, StockLayerTable, type StockLayerPage } from "@/features/stock";
import { deleteProduct, setProductStatus, uploadProductImage, deleteProductImage } from "../api";
import type { AttributeOption, Product } from "../types";
import { ProductFormDialog } from "./ProductFormDialog";

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-sb-border-soft py-2.5 last:border-b-0">
      <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">{label}</span>
      <span className="text-right text-[14px] text-sb-text">{children}</span>
    </div>
  );
}

export function ProductDetailView({
  product,
  categories,
  units,
  colors,
  sizes,
  layers,
}: {
  product: Product;
  categories: Category[];
  units: AttributeOption[];
  colors: AttributeOption[];
  sizes: AttributeOption[];
  layers: StockLayerPage;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [stockInOpen, setStockInOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(product.image_url);

  const statusMut = useMutation(
    (status: "active" | "inactive") => setProductStatus(product.id, status),
    {
      success: (updated) => (updated.status === "active" ? "Product activated." : "Product deactivated."),
    },
  );

  const deleteMut = useMutation(() => deleteProduct(product.id), {
    success: "Product deleted.",
    onSuccess: () => router.push("/products"),
  });

  const thumb = normalizeUploadUrl(imageUrl);
  const attrs = [product.unit?.name, product.color?.name, product.size?.name].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Product catalog"
        title={product.name}
        subtitle={`Code ${product.code}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/products" className={secondaryButtonClass}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              All products
            </Link>
            <button type="button" onClick={() => setEditOpen(true)} className={primaryButtonClass}>
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <SectionHeader title="Image" sub="PNG, JPG or WEBP up to 2 MB" />
          <div className="p-5">
            <div className="mx-auto flex h-48 w-48 items-center justify-center overflow-hidden border border-sb-border bg-sb-elevated">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">No image</span>
              )}
            </div>
            <div className="mt-4">
              <ImageUpload
                imageUrl={imageUrl}
                alt={product.name}
                onUpload={async (file) => {
                  const updated = await uploadProductImage(product.id, file);
                  setImageUrl(updated.image_url);
                  router.refresh();
                }}
                onDelete={async () => {
                  const updated = await deleteProductImage(product.id);
                  setImageUrl(updated.image_url);
                  router.refresh();
                }}
              />
            </div>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <SettingsSection title="Details" subtitle="Catalog information">
            <DetailRow label="Code">{product.code}</DetailRow>
            <DetailRow label="Category">{product.category.name}</DetailRow>
            <DetailRow label="Unit / Color / Size">{attrs || "—"}</DetailRow>
            <DetailRow label="Sales price">
              <Money value={product.sales_price} />
            </DetailRow>
            <DetailRow label="Status">
              <StatusPill status={product.status} />
            </DetailRow>
            <DetailRow label="Position">#{product.position}</DetailRow>
            <DetailRow label="Added">{new Date(product.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</DetailRow>
          </SettingsSection>

          <SettingsSection title="Stock" subtitle="Current FIFO stock on hand">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="m-0 font-display text-[28px] font-semibold tracking-tight text-sb-text tabular-nums">
                  <Quantity value={product.stock} unit={product.unit?.name} />
                </p>
                <p className="m-0 mt-1 text-[13px] text-sb-muted">
                  {product.is_low_stock ? "At or below the low-stock threshold." : "Above the low-stock threshold."}
                </p>
              </div>
              {product.is_low_stock ? (
                <span className="border border-sb-brand-border bg-sb-brand-bg px-2 py-1 font-mono text-[11px] tracking-[0.06em] text-sb-brand-text uppercase">
                  Low stock
                </span>
              ) : null}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setStockInOpen(true)} className={secondaryButtonClass}>
                Add stock
              </button>
              <Link href={`/stock/layers?product_id=${product.id}&product_name=${encodeURIComponent(product.name)}`} className={secondaryButtonClass}>
                View stock history
              </Link>
            </div>
          </SettingsSection>

          <SettingsSection title="Stock layers" subtitle="FIFO batches for this product">
            <StockLayerTable layers={layers.items} showProduct={false} />
          </SettingsSection>

          <SettingsSection title="Danger zone" subtitle="Status and deletion">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={statusMut.pending}
                onClick={() =>
                  void statusMut.run(product.status === "active" ? "inactive" : "active")
                }
                className={secondaryButtonClass}
              >
                {product.status === "active" ? "Deactivate product" : "Activate product"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={secondaryButtonClass}
              >
                Delete product
              </button>
            </div>
            <p className="m-0 mt-3 text-[13px] text-sb-muted">
              Inactive products cannot be sold. Products with stock or sales history cannot be deleted.
            </p>
          </SettingsSection>
        </div>
      </div>

      {stockInOpen ? (
        <StockInDialog
          fixedProduct={{ id: product.id, code: product.code, name: product.name }}
          onClose={() => setStockInOpen(false)}
        />
      ) : null}

      {editOpen ? (
        <ProductFormDialog
          product={product}
          categories={categories}
          units={units}
          colors={colors}
          sizes={sizes}
          onClose={() => setEditOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${product.name}?`}
        description="Delete this product? Products with stock or sales history cannot be deleted — deactivate them instead."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setConfirmDelete(false)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
