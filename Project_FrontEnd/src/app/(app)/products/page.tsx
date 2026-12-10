import { ProductsView } from "@/features/products";
import { getProducts } from "@/features/products/server/queries";
import { getAttributes } from "@/features/attributes/server/queries";
import { getCategories } from "@/features/categories/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.PRODUCTS);
  const params = parseListParams(await searchParams);

  const [productsPage, categories, units, colors, sizes] = await Promise.all([
    getProducts(params),
    getCategories(),
    getAttributes("units"),
    getAttributes("colors"),
    getAttributes("sizes"),
  ]);

  return (
    <ProductsView
      productsPage={productsPage}
      categories={categories}
      units={units}
      colors={colors}
      sizes={sizes}
    />
  );
}
