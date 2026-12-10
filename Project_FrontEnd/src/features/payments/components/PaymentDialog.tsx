"use client";

import { useState, type FormEvent } from "react";
import { Money } from "@/components/shared";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { todayDhaka } from "@/lib/format";
import { createPayment, updatePayment } from "../api";
import type { Payment, PaymentMethod } from "../types";

export type PaymentTarget = {
  invoiceId: number;
  invoiceNo: string;
  dueAmount: string;
  customerId?: number | null;
  customerName?: string;
};

export function PaymentDialog({
  target,
  paymentMethods,
  payment,
  onClose,
  onDone,
}: {
  target: PaymentTarget;
  paymentMethods: PaymentMethod[];
  payment?: Payment | null;
  onClose: () => void;
  onDone?: () => void;
}) {
  const isEdit = Boolean(payment);
  const [amount, setAmount] = useState(payment?.amount ?? target.dueAmount);
  const [methodId, setMethodId] = useState<string>(
    payment ? String(payment.payment_method.id) : paymentMethods[0] ? String(paymentMethods[0].id) : "",
  );
  const [paymentDate, setPaymentDate] = useState(payment?.payment_date ?? todayDhaka());
  const [note, setNote] = useState(payment?.note ?? "");

  const activeMethods = paymentMethods.filter((m) => m.status === "active" || m.id === Number(methodId));

  const mut = useMutation(
    () => {
      if (isEdit && payment) {
        return updatePayment(payment.id, {
          payment_method_id: Number(methodId),
          amount: amount.trim(),
          payment_date: paymentDate || null,
          note: note.trim() || null,
        });
      }
      return createPayment({
        invoice_id: target.invoiceId,
        payment_method_id: Number(methodId),
        amount: amount.trim(),
        payment_date: paymentDate || null,
        customer_id: target.customerId ?? null,
        note: note.trim() || null,
      });
    },
    {
      success: isEdit ? "Payment updated." : "Payment recorded.",
      onSuccess: () => {
        onDone?.();
        onClose();
      },
    },
  );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void mut.run();
  }

  return (
    <FormDialog
      title={isEdit ? "Edit payment" : "Record payment"}
      description={
        isEdit
          ? `Update the payment for invoice ${payment?.invoice.invoice_no ?? ""}.`
          : `Collect payment for invoice ${target.invoiceNo}${target.customerName ? ` (${target.customerName})` : ""}.`
      }
      busy={mut.pending}
      error={mut.error}
      submitLabel={isEdit ? "Save payment" : "Record payment"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <div className="flex items-center justify-between border border-sb-border-soft px-3.5 py-2.5 text-[14px]">
        <span className="text-sb-muted">Due on invoice</span>
        <Money value={target.dueAmount} className="text-[15px] font-medium" />
      </div>

      <FormField id="pay-amount" label="Amount" error={mut.fieldErrors.amount}>
        <input
          id="pay-amount"
          name="amount"
          type="number"
          required
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-invalid={Boolean(mut.fieldErrors.amount)}
          className={fieldClass}
        />
      </FormField>

      <FormField id="pay-method" label="Payment method" error={mut.fieldErrors.payment_method_id}>
        <select
          id="pay-method"
          name="payment_method_id"
          required
          value={methodId}
          onChange={(e) => setMethodId(e.target.value)}
          aria-invalid={Boolean(mut.fieldErrors.payment_method_id)}
          className={fieldClass}
        >
          {activeMethods.length === 0 ? <option value="">No active methods</option> : null}
          {activeMethods.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="pay-date" label="Payment date" error={mut.fieldErrors.payment_date}>
          <input
            id="pay-date"
            name="payment_date"
            type="date"
            required
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            aria-invalid={Boolean(mut.fieldErrors.payment_date)}
            className={fieldClass}
          />
        </FormField>
        <FormField id="pay-note" label="Note (optional)" error={mut.fieldErrors.note}>
          <input
            id="pay-note"
            name="note"
            type="text"
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={fieldClass}
          />
        </FormField>
      </div>
    </FormDialog>
  );
}
