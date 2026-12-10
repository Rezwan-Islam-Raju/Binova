import { api } from "@/lib/client/api-client";
import type { BusinessSettings, BusinessSettingsUpdate } from "./types";

export function updateBusinessSettings(input: BusinessSettingsUpdate): Promise<BusinessSettings> {
  return api.put<BusinessSettings>("/api/business-settings", input);
}

export function uploadBusinessLogo(file: File): Promise<BusinessSettings> {
  return api.upload<BusinessSettings>("/api/business-settings/logo", file);
}

export function deleteBusinessLogo(): Promise<BusinessSettings> {
  return api.del<BusinessSettings>("/api/business-settings/logo");
}
