"use client";

import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Money, PeriodSelect, Quantity } from "@/components/shared";
import { Card, EmptyState, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type {
  DashboardSummary,
  DueCustomer,
  LowStockItem,
  RecentExpense,
  RecentInvoice,
} from "../types";

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="m-0 font-mono text-[11px] tracking-[0.08em] text-sb-muted uppercase">{label}</p>
      <p className="m-0 mt-1.5 text-[22px] font-semibold tabular-nums tracking-[-0.01em] text-sb-text">
        {value}
      </p>
      {hint ? <p className="m-0 mt-1 text-[12px] text-sb-muted">{hint}</p> : null}
    </Card>
  );
}

function WidgetShell({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-sb-border-soft px-4 py-3">
        <h2 className="m-0 text-[14px] font-semibold text-sb-text">{title}</h2>
        {href ? (
          <Link href={href} className="text-[12px] font-medium text-sb-text-soft underline decoration-transparent underline-offset-4 hover:text-sb-text hover:decoration-sb-text">
            View all
          </Link>
        ) : null}
      </div>
      {children}
    </Card>
  );
}

function LowStockWidget({ items }: { items: LowStockItem[] }) {
  if (items.length === 0) return <EmptyState title="Stock levels healthy" description="No products below their minimum." />;
  return (
    <ul className="m-0 max-h-64 list-none divide-y divide-sb-border-soft overflow-y-auto p-0">
      {items.map((i) => (
        <li key={i.product_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <Link href={`/products/${i.product_id}`} className="block truncate text-[13px] font-medium text-sb-text hover:underline">
              {i.name}
            </Link>
            <p className="m-0 font-mono text-[11px] text-sb-muted">{i.code}</p>
          </div>
          <span className="shrink-0 text-[13px] tabular-nums text-sb-danger-soft">
            <Quantity value={i.stock} /> / min {i.lowest_quantity}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentInvoicesWidget({ items }: { items: RecentInvoice[] }) {
  if (items.length === 0) return <EmptyState title="No invoices yet" description="Completed sales will show here." />;
  return (
    <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
      {items.map((i) => (
        <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <Link href={`/invoices/${i.id}`} className="block truncate text-[13px] font-medium text-sb-text hover:underline">
              {i.invoice_no}
            </Link>
            <p className="m-0 truncate text-[12px] text-sb-muted">{i.customer} · {formatDate(i.invoice_date)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={i.payment_status} />
            <Money value={i.grand_total} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DueCustomersWidget({ items }: { items: DueCustomer[] }) {
  if (items.length === 0) return <EmptyState title="No dues" description="Everyone has paid." />;
  return (
    <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
      {items.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <Link href={`/customers/${c.id}`} className="block truncate text-[13px] font-medium text-sb-text hover:underline">
              {c.name}
            </Link>
            {c.phone ? <p className="m-0 text-[12px] text-sb-muted">{c.phone}</p> : null}
          </div>
          <Link href={`/customers/${c.id}`} className="shrink-0 text-[13px] font-semibold tabular-nums text-sb-danger-soft hover:underline">
            <Money value={c.total_due} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RecentExpensesWidget({ items }: { items: RecentExpense[] }) {
  if (items.length === 0) return <EmptyState title="No expenses" description="Recorded expenses will show here." />;
  return (
    <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
      {items.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <p className="m-0 truncate text-[13px] font-medium text-sb-text">{e.title}</p>
            <p className="m-0 text-[12px] text-sb-muted">{e.category} · {formatDate(e.expense_date)}</p>
          </div>
          <Money value={e.amount} />
        </li>
      ))}
    </ul>
  );
}

export function DashboardView({
  summary,
  lowStock,
  recentInvoices,
  dueCustomers,
  recentExpenses,
}: {
  summary: DashboardSummary;
  lowStock: LowStockItem[];
  recentInvoices: RecentInvoice[];
  dueCustomers: DueCustomer[];
  recentExpenses: RecentExpense[];
}) {
  const isEmpty =
    Number(summary.sales) === 0 &&
    Number(summary.completed_invoices) === 0 &&
    Number(summary.customers) === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        subtitle={`Business snapshot for ${summary.period.label}.`}
        actions={
          <div className="w-full sm:w-auto">
            <PeriodSelect
              options={[
                { value: "today", label: "Today" },
                { value: "this_week", label: "This week" },
                { value: "this_month", label: "This month" },
              ]}
              defaultValue="this_month"
              clearDateRange
            />
          </div>
        }
      />

      {isEmpty ? (
        <Card className="border-sb-brand-border bg-sb-brand-bg p-5">
          <h2 className="m-0 text-[15px] font-semibold text-sb-text">Get started</h2>
          <ol className="m-0 mt-2 list-decimal space-y-1 pl-5 text-[14px] text-sb-text-soft">
            <li>Add your products and opening stock.</li>
            <li>Create a sales invoice.</li>
            <li>Record payments and expenses — reports update automatically.</li>
          </ol>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        <Kpi label="Sales" value={<Money value={summary.sales} />} hint="Incl. VAT" />
        <Kpi label="Revenue" value={<Money value={summary.revenue} />} hint="Net of VAT, discounts, returns" />
        <Kpi label="COGS" value={<Money value={summary.cost_of_goods} />} hint="FIFO cost" />
        <Kpi
          label="Gross profit"
          value={<Money value={summary.gross_profit} />}
          hint="Revenue − COGS"
        />
        <Kpi label="Expenses" value={<Money value={summary.expenses} />} />
        <Kpi label="Wastage loss" value={<Money value={summary.wastage_loss} />} />
        <Kpi
          label="Net profit"
          value={<span className={Number(summary.net_profit) < 0 ? "text-sb-danger-soft" : undefined}><Money value={summary.net_profit} /></span>}
          hint="Gross − expenses − wastage"
        />
        <Kpi label="Customer due" value={<Money value={summary.customer_due} />} hint="Unpaid invoice balance" />
        <Kpi label="VAT collected" value={<Money value={summary.vat_collected} />} />
        <Kpi label="Returns" value={<Money value={summary.returns} />} />
        <Kpi label="Completed invoices" value={summary.completed_invoices} />
        <Kpi label="Draft invoices" value={summary.draft_invoices} />
        <Kpi label="Customers" value={summary.customers} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Suspense fallback={<Card><div className="h-48 animate-pulse" /></Card>}>
          <WidgetShell title="Low stock" href="/stock?low=1">
            <LowStockWidget items={lowStock} />
          </WidgetShell>
        </Suspense>
        <Suspense fallback={<Card><div className="h-48 animate-pulse" /></Card>}>
          <WidgetShell title="Recent invoices" href="/invoices">
            <RecentInvoicesWidget items={recentInvoices} />
          </WidgetShell>
        </Suspense>
        <Suspense fallback={<Card><div className="h-48 animate-pulse" /></Card>}>
          <WidgetShell title="Customers with due" href="/customers?due=1">
            <DueCustomersWidget items={dueCustomers} />
          </WidgetShell>
        </Suspense>
        <Suspense fallback={<Card><div className="h-48 animate-pulse" /></Card>}>
          <WidgetShell title="Recent expenses" href="/expenses">
            <RecentExpensesWidget items={recentExpenses} />
          </WidgetShell>
        </Suspense>
      </div>
    </div>
  );
}

