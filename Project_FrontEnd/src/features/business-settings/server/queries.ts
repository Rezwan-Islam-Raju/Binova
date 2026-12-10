import "server-only";
import { backendFetch } from "@/lib/server/backend";
import type { BusinessSettings } from "../types";

export function getBusinessSettings(): Promise<BusinessSettings> {
  return backendFetch<BusinessSettings>("/business-settings");
}
