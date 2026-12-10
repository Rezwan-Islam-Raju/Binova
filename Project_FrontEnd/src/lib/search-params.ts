export type ListParams = {
  page: number;
  per_page: number;
  search?: string;
  from?: string;
  to?: string;
  period?: string;
  filters: Record<string, string>;
};

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

const reserved = new Set(["page", "per_page", "search", "from", "to", "period"]);

function getValue(source: ParamSource, key: string): string | undefined {
  const value = source instanceof URLSearchParams ? source.get(key) ?? undefined : source[key];
  return Array.isArray(value) ? value[0] : value;
}

function positiveInt(value: string | undefined, fallback: number, max = Number.MAX_SAFE_INTEGER): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

export function parseListParams(source: ParamSource): ListParams {
  const search = getValue(source, "search")?.trim();
  const from = getValue(source, "from");
  const to = getValue(source, "to");
  const period = getValue(source, "period");
  const filters: Record<string, string> = {};

  const entries = source instanceof URLSearchParams
    ? [...source.entries()]
    : Object.entries(source).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value] as const);

  for (const [key, value] of entries) {
    if (!reserved.has(key) && value !== undefined && value.trim()) filters[key] = value.trim();
  }

  return {
    page: positiveInt(getValue(source, "page"), 1),
    per_page: positiveInt(getValue(source, "per_page"), 20, 100),
    ...(search ? { search } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(period ? { period } : {}),
    filters,
  };
}

export function toQuery(values: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && String(value).trim()) query.set(key, String(value));
  }
  return query.toString();
}
