import { notFound } from "next/navigation";
import { ProductDetailView } from "@/features/products";
import { getProduct } from "@/features/products/server/queries";
import { getStockLayers } from "@/features/stock/server/queries";
import { getAttributes } from "@/features/attributes/server/queries";
import { getCategories } from "@/features/categories/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireMenu(MENU.PRODUCTS);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const [product, categories, units, colors, sizes, layers] = await Promise.all([
    getProduct(Number(id)),
    getCategories(),
    getAttributes("units"),
    getAttributes("colors"),
    getAttributes("sizes"),
    getStockLayers({
      page: 1,
      per_page: 10,
      filters: { product_id: id },
    }),
  ]);

  return (
    <ProductDetailView
      product={product}
      categories={categories}
      units={units}
      colors={colors}
      sizes={sizes}
      layers={layers}
    />
  );
}
