import type { components } from "@/types/api";

export type BusinessSettings = components["schemas"]["BusinessSettingsResponse"];
export type BusinessSettingsUpdate = components["schemas"]["BusinessSettingsUpdate"];
export type InvoiceType = "standard" | "thermal";
