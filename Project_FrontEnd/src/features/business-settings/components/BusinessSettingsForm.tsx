"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ImageUpload } from "@/components/shared";
import {
  ChoiceGroup,
  fieldClass,
  FormError,
  FormField,
  SaveBar,
  SettingsSection,
  textareaClass,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { deleteBusinessLogo, updateBusinessSettings, uploadBusinessLogo } from "../api";
import type { BusinessSettings, InvoiceType } from "../types";

type FormValues = {
  business_name: string;
  email: string;
  phone: string;
  address: string;
  vat_percentage: string;
  lowest_quantity: string;
  currency_code: string;
  invoice_type: InvoiceType;
};

function toFormValues(s: BusinessSettings): FormValues {
  return {
    business_name: s.business_name,
    email: s.email ?? "",
    phone: s.phone ?? "",
    address: s.address ?? "",
    vat_percentage: String(s.vat_percentage),
    lowest_quantity: String(s.lowest_quantity),
    currency_code: s.currency_code,
    invoice_type: s.invoice_type,
  };
}

export function BusinessSettingsForm({
  settings,
  canEdit,
}: {
  settings: BusinessSettings;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState<FormValues>(() => toFormValues(settings));
  const [values, setValues] = useState<FormValues>(() => toFormValues(settings));
  const [logoUrl, setLogoUrl] = useState<string | null>(settings.logo_url);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);

  const { run, pending, error, fieldErrors } = useMutation(updateBusinessSettings, {
    success: "Business settings saved.",
    onSuccess: (updated) => {
      const next = toFormValues(updated);
      setSaved(next);
      setValues(next);
      setLogoUrl(updated.logo_url);
    },
  });

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canEdit) return;
    void run({
      business_name: values.business_name.trim(),
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
      address: values.address.trim() || null,
      vat_percentage: values.vat_percentage.trim() || "0",
      lowest_quantity: values.lowest_quantity.trim() || "0",
      currency_code: values.currency_code.trim().toUpperCase(),
      invoice_type: values.invoice_type,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shop setup"
        title="Business settings"
        subtitle="Configure shop details, VAT rate, low-stock threshold, and invoice format."
      />

      <SettingsSection title="Business logo" subtitle="Displayed on the sidebar and printed invoices">
        {canEdit ? (
          <ImageUpload
            imageUrl={logoUrl}
            alt="Business logo"
            onUpload={async (file) => {
              const updated = await uploadBusinessLogo(file);
              setLogoUrl(updated.logo_url);
              router.refresh();
            }}
            onDelete={async () => {
              const updated = await deleteBusinessLogo();
              setLogoUrl(updated.logo_url);
              router.refresh();
            }}
          />
        ) : (
          <p className="m-0 text-sm text-sb-muted">Only admins can change the business logo.</p>
        )}
      </SettingsSection>

      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        <SettingsSection title="Store & invoice defaults" subtitle="Used across POS billing, stock alerts, and PDFs">
          <div className="grid max-w-2xl gap-4">
            <FormError message={error} />

            <FormField id="bs-name" label="Business name" error={fieldErrors.business_name}>
              <input
                id="bs-name"
                name="business_name"
                type="text"
                disabled={!canEdit}
                value={values.business_name}
                onChange={(e) => setField("business_name", e.target.value)}
                aria-invalid={Boolean(fieldErrors.business_name)}
                className={fieldClass}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="bs-email" label="Business email" error={fieldErrors.email}>
                <input
                  id="bs-email"
                  name="email"
                  type="email"
                  disabled={!canEdit}
                  value={values.email}
                  onChange={(e) => setField("email", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={fieldClass}
                />
              </FormField>

              <FormField id="bs-phone" label="Phone" error={fieldErrors.phone}>
                <input
                  id="bs-phone"
                  name="phone"
                  type="text"
                  disabled={!canEdit}
                  value={values.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className={fieldClass}
                />
              </FormField>
            </div>

            <FormField id="bs-address" label="Address" error={fieldErrors.address}>
              <textarea
                id="bs-address"
                name="address"
                rows={3}
                disabled={!canEdit}
                value={values.address}
                onChange={(e) => setField("address", e.target.value)}
                aria-invalid={Boolean(fieldErrors.address)}
                className={textareaClass}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="bs-vat" label="VAT %" error={fieldErrors.vat_percentage}>
                <input
                  id="bs-vat"
                  name="vat_percentage"
                  type="number"
                  step="0.01"
                  disabled={!canEdit}
                  value={values.vat_percentage}
                  onChange={(e) => setField("vat_percentage", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.vat_percentage)}
                  className={fieldClass}
                />
              </FormField>

              <FormField id="bs-lowest" label="Low-stock threshold" error={fieldErrors.lowest_quantity}>
                <input
                  id="bs-lowest"
                  name="lowest_quantity"
                  type="number"
                  step="0.001"
                  disabled={!canEdit}
                  value={values.lowest_quantity}
                  onChange={(e) => setField("lowest_quantity", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.lowest_quantity)}
                  className={fieldClass}
                />
              </FormField>

              <FormField id="bs-currency" label="Currency code" error={fieldErrors.currency_code}>
                <input
                  id="bs-currency"
                  name="currency_code"
                  type="text"
                  maxLength={3}
                  disabled={!canEdit}
                  value={values.currency_code}
                  onChange={(e) => setField("currency_code", e.target.value.toUpperCase())}
                  aria-invalid={Boolean(fieldErrors.currency_code)}
                  className={fieldClass}
                />
              </FormField>
            </div>

            <div className={canEdit ? undefined : "pointer-events-none opacity-60"}>
              <ChoiceGroup
                legend="Invoice print format"
                name="invoice_type"
                value={values.invoice_type}
                onChange={(next) => setField("invoice_type", next as InvoiceType)}
                options={[
                  ["standard", "Standard (A4)"],
                  ["thermal", "Thermal (80mm)"],
                ]}
                className="sm:grid-cols-2"
              />
            </div>
          </div>
        </SettingsSection>

        {canEdit ? (
          <SaveBar
            dirty={dirty}
            saving={pending}
            onDiscard={() => setValues(saved)}
            submitLabel="Save settings"
            idleMessage="All settings are up to date"
          />
        ) : null}
      </form>
    </div>
  );
}
