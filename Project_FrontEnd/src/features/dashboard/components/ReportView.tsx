"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DateRangeFilter, DownloadButton, PeriodSelect } from "@/components/shared";
import { Money } from "@/components/shared";
import { Card, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";
import { REPORT_KEYS, type ReportKey } from "../server/queries";
import type { ReportResponse } from "../types";

const REPORT_LABELS: Record<ReportKey, string> = {
  sales: "Sales",
  "profit-loss": "Profit & loss",
  due: "Due",
  stock: "Stock",
  expenses: "Expenses",
};

function cellValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number" || typeof value === "string") return String(value);
  return JSON.stringify(value);
}

function isMoneyColumn(key: string): boolean {
  return /amount|total|profit|sales|revenue|cost|due|vat|expense|loss|value|price/i.test(key);
}

export function ReportView({
  report,
  data,
  excelUrl,
}: {
  report: ReportKey;
  data: ReportResponse;
  excelUrl: string;
}) {
  const searchParams = useSearchParams();
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const t = setTimeout(() => setPrinting(false), 500);
    return () => clearTimeout(t);
  }, [printing]);

  const isEmpty = data.rows.length === 0;

  return (
    <div className="space-y-4 print:space-y-2">
      <PageHeader
        eyebrow="Reports"
        title={REPORT_LABELS[report]}
        subtitle={`${data.title} · ${data.period.label}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <PeriodSelect
              options={[
                { value: "last_7_days", label: "Last 7 days" },
                { value: "last_30_days", label: "Last 30 days" },
                { value: "this_month", label: "This month" },
              ]}
              defaultValue="last_7_days"
              clearDateRange
            />
            <DateRangeFilter />
            <DownloadButton href={excelUrl} label="Excel" />
            <button
              type="button"
              onClick={() => {
                setPrinting(true);
                setTimeout(() => window.print(), 50);
              }}
              className="inline-flex h-9 items-center border border-sb-border bg-sb-card px-3.5 text-[13px] font-medium text-sb-text transition hover:bg-sb-elevated"
            >
              Print
            </button>
          </div>
        }
      />

      <nav className="flex flex-wrap gap-1 border-b border-sb-border print:hidden" aria-label="Reports">
        {REPORT_KEYS.map((key) => (
          <Link
            key={key}
            href={`/reports/${key}?${searchParams.toString()}`}
            className={cn(
              "border-b-2 px-3 py-2 text-[13px] font-medium transition",
              key === report
                ? "border-sb-brand text-sb-text"
                : "border-transparent text-sb-muted hover:text-sb-text",
            )}
          >
            {REPORT_LABELS[key]}
          </Link>
        ))}
      </nav>

      <Card className="overflow-hidden">
        {isEmpty ? (
          <EmptyState
            title="No data for this period"
            description="Try a wider date range or different period."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-sb-border bg-sb-elevated text-left">
                  {data.columns.map((col) => (
                    <th
                      key={col.key}
                      className={cn(
                        "px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.06em] text-sb-muted uppercase",
                        isMoneyColumn(col.key) && "text-right",
                      )}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-sb-border-soft">
                {data.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-sb-elevated/50">
                    {data.columns.map((col) => {
                      const raw = row[col.key];
                      const money = isMoneyColumn(col.key) && raw !== null && raw !== undefined && raw !== "";
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "px-4 py-2.5 text-sb-text",
                            money && "text-right tabular-nums",
                            /profit|net/i.test(col.key) && Number(raw) < 0 && "text-sb-danger-soft",
                          )}
                        >
                          {money ? <Money value={cellValue(raw)} /> : cellValue(raw)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              {data.totals && Object.keys(data.totals).length > 0 ? (
                <tfoot>
                  <tr className="border-t border-sb-border bg-sb-elevated font-semibold">
                    {data.columns.map((col, idx) => {
                      const raw = data.totals[col.key];
                      const money = isMoneyColumn(col.key) && raw !== null && raw !== undefined && raw !== "";
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "px-4 py-2.5 text-sb-text",
                            money && "text-right tabular-nums",
                            idx === 0 && "text-sb-muted",
                          )}
                        >
                          {idx === 0 ? "Total" : money ? <Money value={cellValue(raw)} /> : cellValue(raw)}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        )}
      </Card>
      <p className="m-0 text-[12px] text-sb-muted print:hidden">
        Period: {data.period.from} → {data.period.to}
      </p>
    </div>
  );
}
