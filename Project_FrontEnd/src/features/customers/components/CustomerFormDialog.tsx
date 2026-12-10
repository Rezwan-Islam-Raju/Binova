"use client";

import { useState, type FormEvent } from "react";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { createCustomer, updateCustomer } from "../api";
import type { Customer } from "../types";

export function CustomerFormDialog({
  customer,
  onClose,
}: {
  customer?: Customer | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(customer);
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");

  const createMut = useMutation(
    () => createCustomer({ name: name.trim(), phone: phone.trim() || null }),
    { success: "Customer created.", onSuccess: () => onClose() },
  );

  const updateMut = useMutation(
    () => updateCustomer(customer!.id, { name: name.trim(), phone: phone.trim() || null }),
    { success: "Customer updated.", onSuccess: () => onClose() },
  );

  const activeMut = isEdit ? updateMut : createMut;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void activeMut.run();
  }

  return (
    <FormDialog
      title={isEdit ? `Edit ${customer?.name ?? "customer"}` : "Add customer"}
      description={
        isEdit
          ? "Update the customer's name or phone number."
          : "Add a customer. The phone number must be unique when provided."
      }
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save customer" : "Create customer"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="customer-name" label="Customer name" error={activeMut.fieldErrors.name}>
        <input
          id="customer-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.name)}
          placeholder="e.g. Rahim Uddin"
          className={fieldClass}
        />
      </FormField>

      <FormField id="customer-phone" label="Phone (optional)" error={activeMut.fieldErrors.phone}>
        <input
          id="customer-phone"
          name="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.phone)}
          placeholder="01XXXXXXXXX"
          className={fieldClass}
        />
      </FormField>
    </FormDialog>
  );
}
