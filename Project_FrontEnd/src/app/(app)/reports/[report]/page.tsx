import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getReport, REPORT_KEYS, ReportView, type ReportKey } from "@/features/dashboard";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export const metadata = { title: "Reports" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.REPORTS);
  const { report } = await params;
  if (!REPORT_KEYS.includes(report as ReportKey)) notFound();
  const key = report as ReportKey;
  const sp = await searchParams;
  const list = parseListParams(sp);

  const data = await getReport(
    key,
    sp.period as string | undefined,
    list.from,
    list.to,
  ).catch(() => null);
  if (!data) notFound();

  const qs = new URLSearchParams();
  if (sp.period) qs.set("period", String(sp.period));
  if (list.from) qs.set("from", list.from);
  if (list.to) qs.set("to", list.to);
  qs.set("format", "excel");
  const excelUrl = `/api/reports/${key}?${qs.toString()}`;

  return (
    <Suspense>
      <ReportView report={key} data={data} excelUrl={excelUrl} />
    </Suspense>
  );
}
