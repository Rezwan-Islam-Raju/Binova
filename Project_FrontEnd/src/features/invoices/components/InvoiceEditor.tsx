"use client";

import { Package, Trash2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Money, SearchPicker } from "@/components/shared";
import {
  Card,
  fieldClass,
  FormError,
  primaryButtonClass,
  secondaryButtonClass,
  SectionHeader,
} from "@/components/ui";
import { ApiError } from "@/lib/errors";
import { todayDhaka } from "@/lib/format";
import { createCustomer, searchCustomers, type Customer } from "@/features/customers";
import { PaymentDialog, type PaymentMethod } from "@/features/payments";
import { searchProducts, type Product } from "@/features/products";
import {
  completeInvoice,
  createInvoice,
  previewInvoice,
  updateInvoice,
} from "../api";
import type { InvoiceDetail, InvoiceLineIn, InvoiceTotals } from "../types";

type DraftLine = {
  key: string;
  productId: number;
  code: string;
  name: string;
  stock: string | null;
  quantity: string;
  unitPrice: string;
  lineDiscount: string;
  error?: string;
};

let lineKey = 0;
function nextKey() {
  lineKey += 1;
  return `line-${lineKey}`;
}

function toPayloadLines(lines: DraftLine[]): InvoiceLineIn[] {
  return lines.map((line) => ({
    product_id: line.productId,
    quantity: line.quantity.trim(),
    unit_price: line.unitPrice.trim() || null,
    line_discount_amount: line.lineDiscount.trim() || "0",
  }));
}

export function InvoiceEditor({
  invoice,
  customers,
  paymentMethods,
}: {
  invoice?: InvoiceDetail;
  customers: Customer[];
  paymentMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const isEdit = Boolean(invoice);
  const walkIn = customers.find((c) => c.is_walk_in) ?? customers[0] ?? null;

  const [customerId, setCustomerId] = useState<number | null>(
    invoice?.customer.id ?? walkIn?.id ?? null,
  );
  const [customerName, setCustomerName] = useState<string | null>(
    invoice?.customer.name ?? walkIn?.name ?? null,
  );
  const [customerIsWalkIn, setCustomerIsWalkIn] = useState<boolean>(
    invoice ? false : (walkIn?.is_walk_in ?? false),
  );
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerPending, setNewCustomerPending] = useState(false);
  const [newCustomerError, setNewCustomerError] = useState<string | null>(null);

  const [lines, setLines] = useState<DraftLine[]>(() =>
    (invoice?.lines ?? []).map((line) => ({
      key: nextKey(),
      productId: line.product_id,
      code: line.product_code,
      name: line.product_name,
      stock: null,
      quantity: line.quantity,
      unitPrice: line.unit_price,
      lineDiscount: line.line_discount_amount,
    })),
  );
  const [invoiceDiscount, setInvoiceDiscount] = useState(invoice?.invoice_discount_amount ?? "0");
  const [invoiceDate, setInvoiceDate] = useState(invoice?.invoice_date ?? todayDhaka());
  const [note, setNote] = useState(invoice?.note ?? "");

  const [totals, setTotals] = useState<InvoiceTotals | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [pending, setPending] = useState<"draft" | "complete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completedInvoice, setCompletedInvoice] = useState<InvoiceDetail | null>(null);
  const previewSeq = useRef(0);

  const payloadLines = useMemo(() => toPayloadLines(lines), [lines]);

  // Debounced live totals from the backend preview endpoint.
  useEffect(() => {
    const valid = payloadLines.length > 0 && payloadLines.every((l) => Number(l.quantity) > 0);
    if (!valid) {
      setTotals(null);
      return;
    }
    const seq = ++previewSeq.current;
    const timer = setTimeout(async () => {
      setPreviewPending(true);
      try {
        const result = await previewInvoice({
          lines: payloadLines,
          invoice_discount_amount: invoiceDiscount.trim() || "0",
        });
        if (seq === previewSeq.current) setTotals(result);
      } catch {
        if (seq === previewSeq.current) setTotals(null);
      } finally {
        if (seq === previewSeq.current) setPreviewPending(false);
      }
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(payloadLines), invoiceDiscount]);

  function addOrIncrementProduct(product: Product) {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === product.id);
      if (existing) {
        return prev.map((l) =>
          l.key === existing.key
            ? { ...l, quantity: String(Number(l.quantity || 0) + 1), error: undefined }
            : l,
        );
      }
      return [
        ...prev,
        {
          key: nextKey(),
          productId: product.id,
          code: product.code,
          name: product.name,
          stock: product.stock,
          quantity: "1",
          unitPrice: product.sales_price,
          lineDiscount: "0",
        },
      ];
    });
  }

  function updateLine(key: string, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch, error: undefined } : l)));
  }

  function removeLine(key: string) {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }

  async function handleNewCustomer() {
    if (!newCustomerName.trim() || newCustomerPending) return;
    setNewCustomerPending(true);
    setNewCustomerError(null);
    try {
      const created = await createCustomer({
        name: newCustomerName.trim(),
        phone: newCustomerPhone.trim() || null,
      });
      setCustomerId(created.id);
      setCustomerName(created.name);
      setCustomerIsWalkIn(created.is_walk_in);
      setShowNewCustomer(false);
      setNewCustomerName("");
      setNewCustomerPhone("");
    } catch (err) {
      setNewCustomerError(err instanceof ApiError ? err.message : "Could not create customer.");
    } finally {
      setNewCustomerPending(false);
    }
  }

  function payload() {
    return {
      lines: payloadLines,
      invoice_discount_amount: invoiceDiscount.trim() || "0",
      customer_id: customerId,
      invoice_date: invoiceDate || null,
      note: note.trim() || null,
    };
  }

  function applyInsufficientStock(error: ApiError) {
    const details = error.details;
    const items = Array.isArray(details) ? details : details && typeof details === "object" ? [details] : [];
    const byProduct = new Map<number, { available?: string; required?: string }>();
    for (const item of items) {
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const pid = Number(rec.product_id ?? rec.productId);
        if (Number.isFinite(pid)) {
          byProduct.set(pid, {
            available: typeof rec.available === "string" || typeof rec.available === "number" ? String(rec.available) : undefined,
            required: typeof rec.required === "string" || typeof rec.required === "number" ? String(rec.required) : undefined,
          });
        }
      }
    }
    if (byProduct.size === 0) return false;
    setLines((prev) =>
      prev.map((l) => {
        const info = byProduct.get(l.productId);
        if (!info) return l;
        return {
          ...l,
          error: `Not enough stock${info.available ? ` — ${info.available} available` : ""}${info.required ? `, ${info.required} needed` : ""}.`,
        };
      }),
    );
    return true;
  }

  async function handleSubmit(mode: "draft" | "complete") {
    if (pending || lines.length === 0) return;
    setPending(mode);
    setError(null);
    try {
      const body = payload();
      const saved = isEdit
        ? await updateInvoice(invoice!.id, body)
        : await createInvoice(body);
      if (mode === "complete") {
        const completed = await completeInvoice(saved.id);
        setCompletedInvoice(completed);
        return;
      }
      router.push(`/invoices/${saved.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 && err.code === "insufficient_stock" && applyInsufficientStock(err)) {
          setError(err.message);
        } else if (err.status === 422) {
          setError(err.message);
        } else {
          setError(err.message);
        }
      } else {
        setError(err instanceof Error ? err.message : "Could not save the invoice.");
      }
    } finally {
      setPending(null);
    }
  }

  const lineTotal = (index: number) => totals?.lines[index]?.line_total;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Point of sale"
        title={isEdit ? `Edit ${invoice!.invoice_no}` : "New sales invoice"}
        subtitle={isEdit ? "Draft invoices can be edited until completed." : "Add products, check totals, then save."}
        actions={
          <Link href={isEdit ? `/invoices/${invoice!.id}` : "/invoices"} className={secondaryButtonClass}>
            Cancel
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <SectionHeader title="Customer" sub="Defaults to Walk-in" />
            <div className="space-y-3 p-5">
              <SearchPicker<Customer>
                label="Customer"
                placeholder="Search customers by name or phone…"
                fetchOptions={async (q) => (await searchCustomers(q)).items}
                getKey={(c) => c.id}
                onSelect={(c) => {
                  setCustomerId(c.id);
                  setCustomerName(c.name);
                  setCustomerIsWalkIn(c.is_walk_in);
                }}
                renderOption={(c) => (
                  <span>
                    {c.name}
                    {c.phone ? (
                      <span className="ml-2 font-mono text-[11px] text-sb-muted">{c.phone}</span>
                    ) : null}
                    {c.is_walk_in ? (
                      <span className="ml-2 font-mono text-[10px] tracking-[0.06em] text-sb-muted uppercase">
                        Walk-in
                      </span>
                    ) : null}
                  </span>
                )}
              />
              {customerName ? (
                <p className="m-0 text-[13px] text-sb-muted">
                  Selected: <span className="text-sb-text">{customerName}</span>
                  {customerIsWalkIn ? " (Walk-in)" : ""}
                </p>
              ) : null}

              {!showNewCustomer ? (
                <button
                  type="button"
                  onClick={() => setShowNewCustomer(true)}
                  className={secondaryButtonClass}
                >
                  <UserPlus className="h-4 w-4" aria-hidden />
                  New customer
                </button>
              ) : (
                <div className="grid gap-3 border border-sb-border-soft p-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    type="text"
                    aria-label="New customer name"
                    placeholder="Customer name"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    className={fieldClass}
                  />
                  <input
                    type="tel"
                    aria-label="New customer phone"
                    placeholder="Phone (optional)"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    className={fieldClass}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={newCustomerPending || !newCustomerName.trim()}
                      onClick={() => void handleNewCustomer()}
                      className={primaryButtonClass}
                    >
                      {newCustomerPending ? "Adding…" : "Add"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewCustomer(false)}
                      className={secondaryButtonClass}
                      aria-label="Cancel new customer"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  {newCustomerError ? (
                    <p role="alert" className="m-0 text-[13px] text-sb-danger-soft sm:col-span-3">
                      {newCustomerError}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <SectionHeader title="Products" sub="Search and add items — same product adds quantity" />
            <div className="space-y-4 p-5">
              <SearchPicker<Product>
                label="Add product"
                placeholder="Type a product name or code…"
                fetchOptions={async (q) => (await searchProducts(q)).items}
                getKey={(p) => p.id}
                onSelect={addOrIncrementProduct}
                renderOption={(p) => (
                  <span className="flex w-full items-center justify-between gap-3">
                    <span>
                      {p.name}{" "}
                      <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                        {p.code}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 font-mono text-[11px] text-sb-muted">
                      <span>Stock {p.stock}</span>
                      <Money value={p.sales_price} />
                    </span>
                  </span>
                )}
              />

              {lines.length === 0 ? (
                <div className="border border-dashed border-sb-border px-4 py-10 text-center">
                  <Package className="mx-auto h-8 w-8 text-sb-muted" aria-hidden />
                  <p className="m-0 mt-2 text-[14px] text-sb-muted">
                    Search above and pick a product to start the invoice.
                  </p>
                </div>
              ) : (
                <ul className="m-0 list-none divide-y divide-sb-border-soft border border-sb-border p-0">
                  {lines.map((line, index) => {
                    const stockNum = line.stock != null ? Number(line.stock) : null;
                    const qtyNum = Number(line.quantity);
                    const overStock =
                      stockNum != null && Number.isFinite(qtyNum) && qtyNum > stockNum;
                    return (
                      <li key={line.key} className="grid gap-3 px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="m-0 truncate font-medium text-sb-text">{line.name}</p>
                            <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                              {line.code}
                              {line.stock != null ? ` · Stock ${line.stock}` : ""}
                            </p>
                            {overStock ? (
                              <p className="m-0 mt-1 text-[12px] text-sb-danger-soft">
                                Only {line.stock} in stock.
                              </p>
                            ) : null}
                            {line.error ? (
                              <p role="alert" className="m-0 mt-1 text-[12px] text-sb-danger-soft">
                                {line.error}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${line.name}`}
                            onClick={() => removeLine(line.key)}
                            className="shrink-0 text-sb-muted transition hover:text-sb-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <label className="grid gap-1">
                            <span className="font-mono text-[10px] tracking-[0.06em] text-sb-muted uppercase">
                              Qty
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="0.001"
                              value={line.quantity}
                              onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                              className={fieldClass}
                              aria-label={`Quantity for ${line.name}`}
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="font-mono text-[10px] tracking-[0.06em] text-sb-muted uppercase">
                              Price
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.unitPrice}
                              onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })}
                              className={fieldClass}
                              aria-label={`Unit price for ${line.name}`}
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="font-mono text-[10px] tracking-[0.06em] text-sb-muted uppercase">
                              Discount
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.lineDiscount}
                              onChange={(e) => updateLine(line.key, { lineDiscount: e.target.value })}
                              className={fieldClass}
                              aria-label={`Line discount for ${line.name}`}
                            />
                          </label>
                          <div className="grid gap-1">
                            <span className="font-mono text-[10px] tracking-[0.06em] text-sb-muted uppercase">
                              Total
                            </span>
                            <p className="m-0 flex h-10 items-center justify-end text-[14px] text-sb-text tabular-nums">
                              {lineTotal(index) ? <Money value={lineTotal(index)} /> : "—"}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          <Card>
            <SectionHeader title="Invoice details" sub="Discount, date, and note" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                  Invoice discount
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={invoiceDiscount}
                  onChange={(e) => setInvoiceDiscount(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="grid gap-1.5">
                <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                  Invoice date
                </span>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="grid gap-1.5 sm:col-span-2">
                <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                  Note
                </span>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={fieldClass}
                />
              </label>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <SectionHeader title="Totals" sub={previewPending ? "Calculating…" : "From the server preview"} />
            <dl className="space-y-2 p-5 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-sb-muted">Sub total</dt>
                <dd className="m-0 tabular-nums">{totals ? <Money value={totals.sub_total} /> : "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sb-muted">Invoice discount</dt>
                <dd className="m-0 tabular-nums">{totals ? <Money value={totals.invoice_discount_amount} /> : "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sb-muted">Taxable</dt>
                <dd className="m-0 tabular-nums">{totals ? <Money value={totals.taxable_amount} /> : "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sb-muted">VAT ({totals ? totals.vat_rate : "—"}%)</dt>
                <dd className="m-0 tabular-nums">{totals ? <Money value={totals.vat_amount} /> : "—"}</dd>
              </div>
              <div className="flex justify-between border-t border-sb-border pt-3">
                <dt className="font-medium text-sb-text">Grand total</dt>
                <dd className="m-0 text-[18px] font-semibold text-sb-text tabular-nums">
                  {totals ? <Money value={totals.grand_total} /> : "—"}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <div className="space-y-3 p-5">
              <FormError message={error} />
              <button
                type="button"
                disabled={pending !== null || lines.length === 0}
                onClick={() => void handleSubmit("draft")}
                className={`${secondaryButtonClass} w-full`}
              >
                {pending === "draft" ? "Saving…" : isEdit ? "Save draft" : "Save as draft"}
              </button>
              <button
                type="button"
                disabled={pending !== null || lines.length === 0}
                onClick={() => void handleSubmit("complete")}
                className={`${primaryButtonClass} w-full`}
              >
                {pending === "complete" ? "Completing…" : "Save & complete"}
              </button>
              <p className="m-0 text-[12px] leading-snug text-sb-muted">
                Completing deducts stock (FIFO) and locks the invoice. Drafts can be edited later.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {completedInvoice ? (
        <PaymentDialog
          target={{
            invoiceId: completedInvoice.id,
            invoiceNo: completedInvoice.invoice_no,
            dueAmount: completedInvoice.due_amount,
            customerId: completedInvoice.customer.id,
            customerName: completedInvoice.customer.name,
          }}
          paymentMethods={paymentMethods}
          onClose={() => {
            router.push(`/invoices/${completedInvoice.id}`);
            router.refresh();
          }}
          onDone={() => router.refresh()}
        />
      ) : null}
    </div>
  );
}
