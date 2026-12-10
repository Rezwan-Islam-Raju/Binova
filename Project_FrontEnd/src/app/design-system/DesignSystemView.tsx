"use client";

import { useState } from "react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { PageHeader } from "@/components/layout/PageHeader";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import {
  DateRangeFilter,
  FilterSelect,
  Forbidden,
  Money,
  PeriodSelect,
  Quantity,
  SearchInput,
  SortableList,
} from "@/components/shared";
import {
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  KpiCard,
  SectionHeader,
  StatusPill,
  toastError,
  toastSuccess,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui";
import { MOCK_ITEMS, MOCK_TABLE_ROWS } from "./mock";

export function DesignSystemView() {
  const [items, setItems] = useState(MOCK_ITEMS);

  return (
    <div className="mx-auto max-w-6xl space-y-6 bg-sb-bg px-4 py-8 text-sb-text sm:px-6">
      <div className="flex items-center justify-between border-b border-sb-border pb-4">
        <BrandLogo name="Binova Design System" />
        <ThemeToggle />
      </div>

      <PageHeader
        eyebrow="Local reference"
        title="Design system & shared components"
        subtitle="Editorial 0px system in dark and light themes."
        actions={
          <>
            <button type="button" onClick={() => toastSuccess("Action succeeded")} className={primaryButtonClass}>
              Test toast
            </button>
            <button type="button" onClick={() => toastError("Conflict error (409)")} className={secondaryButtonClass}>
              Test error
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total sales" value="৳ 1,42,680.00" hint="Positive value" />
        <KpiCard label="Net profit" value="-৳ 1,200.00" hint="Negative value" />
        <KpiCard label="Low stock" value="6" hint="Needs restock" />
        <KpiCard label="Customers" value="128" hint="Active accounts" />
      </div>

      <Card className="p-5">
        <h2 className="m-0 mb-3 font-display text-lg font-semibold">Shared filters & formatting</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput placeholder="Search mock…" />
          <FilterSelect
            paramKey="status"
            label="Status"
            options={[
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <DateRangeFilter />
          <PeriodSelect
            defaultValue="today"
            options={[
              { value: "today", label: "Today" },
              { value: "week", label: "This week" },
              { value: "month", label: "This month" },
            ]}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          <span>Money positive: <Money value="1250.50" /></span>
          <span>Money negative: <Money value="-450.00" /></span>
          <span>Quantity: <Quantity value="3.500" unit="kg" /></span>
        </div>
      </Card>

      <Card>
        <SectionHeader title="Data table" sub="Tabular numbers and status pills" />
        <DataTable
          rows={MOCK_TABLE_ROWS}
          rowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", render: (r) => <span className="font-mono text-xs">{r.code}</span> },
            { key: "name", header: "Product", render: (r) => r.name },
            { key: "stock", header: "Stock", align: "right", render: (r) => <Quantity value={r.stock} unit={r.unit} /> },
            { key: "price", header: "Price", align: "right", render: (r) => <Money value={r.price} /> },
            { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} /> },
          ]}
        />
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="m-0 mb-3 font-display text-lg font-semibold">Sortable list</h2>
          <SortableList
            items={items}
            getId={(i) => i.id}
            renderItem={(item) => <span className="font-medium">{item.name}</span>}
            onReorder={async (ids) => {
              setItems((prev) => ids.map((id, idx) => ({ ...prev.find((x) => x.id === id)!, position: idx + 1 })));
            }}
          />
        </div>

        <div className="space-y-4">
          <EmptyState title="No records yet" description="Create your first item to get started." />
          <ErrorState message="Sample backend error message." />
        </div>
      </div>

      <Forbidden />
    </div>
  );
}
