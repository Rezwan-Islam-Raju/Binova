import type { components } from "@/types/api";

export type AttributeType = "units" | "colors" | "sizes" | "weights";
export type AttributeItem = components["schemas"]["AttributeResponse"];
export type AttributeWrite = components["schemas"]["AttributeWrite"];

export const ATTRIBUTE_TABS: { value: AttributeType; label: string; singular: string }[] = [
  { value: "units", label: "Units", singular: "unit" },
  { value: "colors", label: "Colors", singular: "color" },
  { value: "sizes", label: "Sizes", singular: "size" },
  { value: "weights", label: "Weights", singular: "weight" },
];

export function parseAttributeType(raw?: string | null): AttributeType {
  if (raw === "colors" || raw === "sizes" || raw === "weights") return raw;
  return "units";
}
