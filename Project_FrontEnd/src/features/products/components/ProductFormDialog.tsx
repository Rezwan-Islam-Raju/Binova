"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ImageUpload } from "@/components/shared";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import type { Category } from "@/features/categories";
import {
  createProduct,
  deleteProductImage,
  updateProduct,
  uploadProductImage,
} from "../api";
import type { AttributeOption, Product, ProductStatus } from "../types";

function toId(value: string): number | null {
  return value ? Number(value) : null;
}

export function ProductFormDialog({
  product,
  categories,
  units,
  colors,
  sizes,
  onClose,
}: {
  product?: Product | null;
  categories: Category[];
  units: AttributeOption[];
  colors: AttributeOption[];
  sizes: AttributeOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product ? String(product.category.id) : "");
  const [unitId, setUnitId] = useState(product?.unit ? String(product.unit.id) : "");
  const [colorId, setColorId] = useState(product?.color ? String(product.color.id) : "");
  const [sizeId, setSizeId] = useState(product?.size ? String(product.size.id) : "");
  const [salesPrice, setSalesPrice] = useState(product?.sales_price ?? "");
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? "active");
  const [imageUrl, setImageUrl] = useState<string | null>(product?.image_url ?? null);

  const createMut = useMutation(
    () =>
      createProduct({
        name: name.trim(),
        category_id: Number(categoryId),
        unit_id: toId(unitId),
        color_id: toId(colorId),
        size_id: toId(sizeId),
        sales_price: salesPrice.trim(),
        status,
      }),
    { success: "Product created.", onSuccess: () => onClose() },
  );

  const updateMut = useMutation(
    () =>
      updateProduct(product!.id, {
        name: name.trim(),
        category_id: Number(categoryId),
        unit_id: toId(unitId),
        color_id: toId(colorId),
        size_id: toId(sizeId),
        sales_price: salesPrice.trim(),
      }),
    { success: "Product updated.", onSuccess: () => onClose() },
  );

  const activeMut = isEdit ? updateMut : createMut;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void activeMut.run();
  }

  function renderOptions(options: AttributeOption[], label: string) {
    return (
      <>
        <option value="">No {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </>
    );
  }

  return (
    <FormDialog
      title={isEdit ? `Edit ${product?.code ?? "product"}` : "Add product"}
      description={
        isEdit
          ? "Update product details. The product code cannot be changed."
          : "Add a new product to the catalog. The code is generated automatically."
      }
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save product" : "Create product"}
      size="lg"
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="product-name" label="Product name" error={activeMut.fieldErrors.name}>
        <input
          id="product-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.name)}
          placeholder="e.g. Aromatic Rice 5kg"
          className={fieldClass}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="product-category"
          label="Category"
          error={activeMut.fieldErrors.category_id}
        >
          <select
            id="product-category"
            name="category_id"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-invalid={Boolean(activeMut.fieldErrors.category_id)}
            className={fieldClass}
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="product-price" label="Sales price" error={activeMut.fieldErrors.sales_price}>
          <input
            id="product-price"
            name="sales_price"
            type="number"
            required
            min="0"
            step="0.01"
            value={salesPrice}
            onChange={(e) => setSalesPrice(e.target.value)}
            aria-invalid={Boolean(activeMut.fieldErrors.sales_price)}
            placeholder="0.00"
            className={fieldClass}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="product-unit" label="Unit" error={activeMut.fieldErrors.unit_id}>
          <select
            id="product-unit"
            name="unit_id"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className={fieldClass}
          >
            {renderOptions(units, "Unit")}
          </select>
        </FormField>

        <FormField id="product-color" label="Color" error={activeMut.fieldErrors.color_id}>
          <select
            id="product-color"
            name="color_id"
            value={colorId}
            onChange={(e) => setColorId(e.target.value)}
            className={fieldClass}
          >
            {renderOptions(colors, "Color")}
          </select>
        </FormField>

        <FormField id="product-size" label="Size" error={activeMut.fieldErrors.size_id}>
          <select
            id="product-size"
            name="size_id"
            value={sizeId}
            onChange={(e) => setSizeId(e.target.value)}
            className={fieldClass}
          >
            {renderOptions(sizes, "Size")}
          </select>
        </FormField>
      </div>

      <FormField id="product-status" label="Status">
        <select
          id="product-status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ProductStatus)}
          disabled={isEdit}
          className={fieldClass}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        {isEdit ? (
          <p className="m-0 mt-1.5 text-[13px] leading-snug text-sb-muted">
            Use the status action on the product page to activate or deactivate.
          </p>
        ) : null}
      </FormField>

      {isEdit && product ? (
        <div>
          <p className="m-0 mb-2 font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
            Product image (optional)
          </p>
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
      ) : null}
    </FormDialog>
  );
}
