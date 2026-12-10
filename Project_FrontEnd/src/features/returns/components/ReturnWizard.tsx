"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Money, Quantity } from "@/components/shared";
import {
  Card,
  fieldClass,
  FormError,
  primaryButtonClass,
  secondaryButtonClass,
  SectionHeader,
  StatusPill,
} from "@/components/ui";
import { ApiError } from "@/lib/errors";
import { todayDhaka } from "@/lib/format";
import type { Invoice } from "@/features/invoices";
import type { PaymentMethod } from "@/features/payments";
import { createReturn, previewReturn } from "../api";
import type {
  ReturnItemIn,
  ReturnPreview,
  ReturnableItem,
  ReturnableItems,
  ReturnType,
} from "../types";

type DraftReturnItem = {
  invoiceItemId: number;
  productName: string;
  productCode: string;
  returnable: string;
  quantity: string;
  returnType: ReturnType;
};

function toDraftItems(items: ReturnableItem[]): DraftReturnItem[] {
  return items.map((item) => ({
    invoiceItemId: item.invoice_item_id,
    productName: item.product_name,
    productCode: item.product_code,
    returnable: item.returnable_quantity,
    quantity: "",
    returnType: "restock" as ReturnType,
  }));
}

function payloadItems(draft: DraftReturnItem[]): ReturnItemIn[] {
  return draft
    .filter((d) => Number(d.quantity) > 0)
    .map((d) => ({
      invoice_item_id: d.invoiceItemId,
      quantity: d.quantity.trim(),
      return_type: d.returnType,
    }));
}

/* ---------- Step 1: pick an invoice ---------- */
export function ReturnInvoicePicker({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (i) =>
        i.invoice_no.toLowerCase().includes(q) ||
        i.customer.name.toLowerCase().includes(q),
    );
  }, [invoices, search]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Returns"
        title="New return"
        subtitle="Step 1 of 3 — choose the invoice the goods came from."
      />
      <Card>
        <SectionHeader title="Invoices" sub="Only completed invoices can be returned" />
        <div className="space-y-3 p-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice no or customer…"
            className={fieldClass}
            aria-label="Search invoices"
          />
          {filtered.length === 0 ? (
            <p className="m-0 text-[14px] text-sb-muted">No matching invoices.</p>
          ) : (
            <ul className="m-0 max-h-[420px] list-none divide-y divide-sb-border-soft overflow-y-auto border border-sb-border p-0">
              {filtered.map((inv) => (
                <li key={inv.id}>
                  <button
                    type="button"
                    onClick={() => router.push(`/returns/new?invoice_id=${inv.id}`)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-sb-elevated"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-sb-text">{inv.invoice_no}</span>
                      <span className="block truncate text-[13px] text-sb-muted">
                        {inv.customer.name} · {inv.invoice_date}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <StatusPill status={inv.status} />
                      <Money value={inv.grand_total} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ---------- Steps 2+3: items + summary ---------- */
export function ReturnWizard({
  returnable,
  paymentMethods,
}: {
  returnable: ReturnableItems;
  paymentMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<DraftReturnItem[]>(() => toDraftItems(returnable.items));
  const [returnDate, setReturnDate] = useState(todayDhaka());
  const [refundMethodId, setRefundMethodId] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<ReturnPreview | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewSeq = useRef(0);

  const selected = useMemo(() => payloadItems(items), [items]);

  useEffect(() => {
    if (selected.length === 0) {
      setPreview(null);
      return;
    }
    const seq = ++previewSeq.current;
    const timer = setTimeout(async () => {
      setPreviewPending(true);
      try {
        const result = await previewReturn({
          invoice_id: returnable.invoice_id,
          items: selected,
        });
        if (seq === previewSeq.current) setPreview(result);
      } catch {
        if (seq === previewSeq.current) setPreview(null);
      } finally {
        if (seq === previewSeq.current) setPreviewPending(false);
      }
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(selected)]);

  function updateItem(invoiceItemId: number, patch: Partial<DraftReturnItem>) {
    setItems((prev) =>
      prev.map((i) => (i.invoiceItemId === invoiceItemId ? { ...i, ...patch } : i)),
    );
  }

  const needsRefundMethod = Number(preview?.refund_amount ?? 0) > 0;
  const activeMethods = paymentMethods.filter((m) => m.status === "active");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending || selected.length === 0) return;
    if (needsRefundMethod && !refundMethodId) {
      setError("A refund method is required because the refund exceeds the invoice due.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const created = await createReturn({
        invoice_id: returnable.invoice_id,
        items: selected,
        return_date: returnDate || null,
        refund_method_id: refundMethodId ? Number(refundMethodId) : null,
        note: note.trim() || null,
      });
      router.push(`/returns/${created.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the return.");
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <PageHeader
        eyebrow="Returns"
        title={`Return for ${returnable.invoice_no}`}
        subtitle="Step 2 of 3 — pick quantities and whether goods go back to stock or are written off."
        actions={
          <button
            type="button"
            onClick={() => router.push("/returns/new")}
            className={secondaryButtonClass}
          >
            Choose another invoice
          </button>
        }
      />

      <Card>
        <SectionHeader
          title="Returnable items"
          sub={`Invoice due ${returnable.due_amount} · status ${returnable.status}`}
        />
        <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
          {items.map((item) => {
            const qtyNum = Number(item.quantity);
            const overLimit =
              item.quantity !== "" &&
              Number.isFinite(qtyNum) &&
              (qtyNum <= 0 || qtyNum > Number(item.returnable));
            return (
              <li key={item.invoiceItemId} className="grid gap-3 px-4 py-3 sm:grid-cols-[1fr_110px_160px] sm:items-center">
                <div className="min-w-0">
                  <p className="m-0 truncate font-medium text-sb-text">{item.productName}</p>
                  <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                    {item.productCode} · Returnable <Quantity value={item.returnable} />
                  </p>
                  {overLimit ? (
                    <p className="m-0 mt-1 text-[12px] text-sb-danger-soft">
                      Enter between 0 and {item.returnable}.
                    </p>
                  ) : null}
                </div>
                <input
                  type="number"
                  min="0"
                  max={item.returnable}
                  step="0.001"
                  value={item.quantity}
                  onChange={(e) => updateItem(item.invoiceItemId, { quantity: e.target.value })}
                  placeholder="Qty"
                  aria-label={`Return quantity for ${item.productName}`}
                  className={fieldClass}
                />
                <select
                  value={item.returnType}
                  onChange={(e) =>
                    updateItem(item.invoiceItemId, { returnType: e.target.value as ReturnType })
                  }
                  aria-label={`Return type for ${item.productName}`}
                  className={fieldClass}
                  disabled={!(Number(item.quantity) > 0)}
                >
                  <option value="restock">Restock (back to stock)</option>
                  <option value="wastage">Wastage (write-off)</option>
                </select>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionHeader title="Return details" sub="Date, refund method, note" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                Return date
              </span>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                Refund method {needsRefundMethod ? "(required)" : ""}
              </span>
              <select
                value={refundMethodId}
                onChange={(e) => setRefundMethodId(e.target.value)}
                required={needsRefundMethod}
                className={fieldClass}
              >
                <option value="">{needsRefundMethod ? "Select method" : "None"}</option>
                {activeMethods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 sm:col-span-2">
              <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                Note
              </span>
              <textarea
                rows={2}
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Summary" sub={previewPending ? "Calculating…" : "From the server preview"} />
          <div className="space-y-2 p-5 text-[14px]">
            <div className="flex justify-between">
              <span className="text-sb-muted">Return value</span>
              <span className="tabular-nums">{preview ? <Money value={preview.return_value} /> : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sb-muted">Cut from due</span>
              <span className="tabular-nums">{preview ? <Money value={preview.due_adjusted_amount} /> : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sb-muted">Refund to customer</span>
              <span className="tabular-nums">{preview ? <Money value={preview.refund_amount} /> : "—"}</span>
            </div>
            {preview?.invoice_fully_returned ? (
              <p className="m-0 mt-2 border border-sb-brand-border bg-sb-brand-bg px-3 py-2 text-[13px] text-sb-text">
                This returns every item — the invoice will be marked Returned.
              </p>
            ) : null}
            <FormError message={error} />
            <button
              type="submit"
              disabled={pending || selected.length === 0}
              className={`${primaryButtonClass} mt-2 w-full`}
            >
              {pending ? "Saving…" : "Save return"}
            </button>
          </div>
        </Card>
      </div>
    </form>
  );
}
