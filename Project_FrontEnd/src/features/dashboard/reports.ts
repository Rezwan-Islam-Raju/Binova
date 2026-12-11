// Report keys/types — shared between client components and server queries.
export const REPORTS = ["sales", "profit-loss", "due", "stock", "expenses"] as const;
export type ReportKey = (typeof REPORTS)[number];
export const REPORT_KEYS = REPORTS;
