export type Tone = "neutral" | "info" | "success" | "danger" | "brand";

export function formatCount(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "0";
  return new Intl.NumberFormat("en-US").format(n);
}

/** টাকার অঙ্ক: ৳ 12,450.00 (ব্যাকএন্ড স্ট্রিং বা সংখ্যা) */
export function formatMoney(value: string | number | null | undefined, currency = "BDT"): string {
  if (value == null || value === "") return "—";
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) throw new TypeError("Money value must be a finite number.");
  if (currency === "BDT") {
    const abs = new Intl.NumberFormat("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(amount));
    return amount < 0 ? `-৳ ${abs}` : `৳ ${abs}`;
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatQuantity(value: string | number | null | undefined, unit = ""): string {
  if (value == null || value === "") return "—";
  const quantity = String(value).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(quantity)) throw new TypeError("Quantity must be a decimal number.");
  const normalized = quantity.includes(".") ? quantity.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1") : quantity;
  return unit ? `${normalized} ${unit}` : normalized;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}

export function todayDhaka(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
}

export function initials(name?: string | null): string {
  if (!name?.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function plural(count: number, word: string): string {
  return `${formatCount(count)} ${word}${count === 1 ? "" : "s"}`;
}

export function statusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "active":
    case "completed":
    case "paid":
    case "settled":
    case "restock":
    case "in_stock":
      return "success";
    case "inactive":
    case "unpaid":
    case "wastage":
    case "out_of_stock":
      return "danger";
    case "partial":
    case "low_stock":
      return "brand";
    case "draft":
    case "admin":
    case "manager":
    case "returned":
      return "info";
    default:
      return "neutral";
  }
}
