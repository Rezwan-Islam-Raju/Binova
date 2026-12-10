import type { components } from "@/types/api";

export type Product = components["schemas"]["ProductResponse"];
export type ProductPage = components["schemas"]["Page_ProductResponse_"];
export type ProductCreateInput = components["schemas"]["ProductCreate"];
export type ProductUpdateInput = components["schemas"]["ProductUpdate"];
export type ProductStatus = Product["status"];
export type AttributeOption = { id: number; name: string };
