const DAY_MS = 24 * 60 * 60 * 1000;

export function dhakaDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftDhakaDate(days, date = new Date()) {
  const [year, month, day] = dhakaDate(date).split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

export function timestampRunId(date = new Date()) {
  return Math.floor(date.getTime() / 1000).toString();
}

export function utcRunFolder(date = new Date()) {
  return date.toISOString().replaceAll(":", "-").replace(/\.\d{3}Z$/, "").replace("T", "-");
}

export function dateRange(period, date = new Date()) {
  const today = dhakaDate(date);
  if (period === "today") return { from: today, to: today };
  if (period === "yesterday") {
    const yesterday = shiftDhakaDate(-1, date);
    return { from: yesterday, to: yesterday };
  }
  if (period === "week") return { from: shiftDhakaDate(-6, date), to: today };
  if (period === "month") {
    const [year, month] = today.split("-");
    return { from: `${year}-${month}-01`, to: today };
  }
  throw new RangeError(`Unsupported date period: ${period}`);
}

export const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
export const DAY_IN_MS = DAY_MS;
