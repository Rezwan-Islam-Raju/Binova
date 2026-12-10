"use client";

import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsSection } from "@/components/ui";
import {
  ActionsMenu,
  ConfirmDialog,
  EmptyState,
  fieldClass,
  FormDialog,
  FormField,
  ListRow,
  primaryButtonClass,
  StatusPill,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import {
  createPaymentMethod,
  deletePaymentMethod,
  updatePaymentMethod,
} from "../api";
import type { PaymentMethod } from "../types";

function MethodFormDialog({
  method,
  onClose,
}: {
  method?: PaymentMethod | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(method);
  const [name, setName] = useState(method?.name ?? "");

  const createMut = useMutation(() => createPaymentMethod(name.trim()), {
    success: "Payment method added.",
    onSuccess: () => onClose(),
  });

  const updateMut = useMutation(() => updatePaymentMethod(method!.id, { name: name.trim() }), {
    success: "Payment method updated.",
    onSuccess: () => onClose(),
  });

  const activeMut = isEdit ? updateMut : createMut;

  return (
    <FormDialog
      title={isEdit ? `Rename ${method?.name ?? "method"}` : "Add payment method"}
      description="Cash, bKash, card — however customers pay you."
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save method" : "Add method"}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void activeMut.run();
      }}
      onClose={onClose}
    >
      <FormField id="pm-name" label="Method name" error={activeMut.fieldErrors.name}>
        <input
          id="pm-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.name)}
          placeholder="e.g. bKash"
          className={fieldClass}
        />
      </FormField>
    </FormDialog>
  );
}

export function PaymentMethodsView({ methods }: { methods: PaymentMethod[] }) {
  const [dialogMethod, setDialogMethod] = useState<PaymentMethod | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<PaymentMethod | null>(null);

  const statusMut = useMutation(
    ({ id, status }: { id: number; status: "active" | "inactive" }) =>
      updatePaymentMethod(id, { status }),
    {
      success: (m) => (m.status === "active" ? "Payment method activated." : "Payment method deactivated."),
    },
  );

  const deleteMut = useMutation(() => deletePaymentMethod(deleteTarget!.id), {
    success: "Payment method deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shop setup"
        title="Payment methods"
        subtitle="How customers can pay. Inactive methods stay in history but cannot be used for new payments."
        actions={
          <button type="button" onClick={() => setDialogMethod(null)} className={primaryButtonClass}>
            Add method
          </button>
        }
      />

      <SettingsSection title="Methods" subtitle={`${methods.length} configured`}>
        {methods.length === 0 ? (
          <EmptyState
            title="No payment methods"
            description="Add methods like Cash or bKash so payments can be recorded."
            actionLabel="Add method"
            onAction={() => setDialogMethod(null)}
          />
        ) : (
          <ul className="m-0 list-none divide-y divide-sb-border-soft border border-sb-border p-0">
            {methods.map((method) => (
              <li key={method.id}>
                <ListRow
                  title={method.name}
                  meta={
                    <StatusPill
                      status={method.status}
                      label={method.status === "active" ? "Active" : "Inactive"}
                    />
                  }
                  end={
                    <ActionsMenu
                      label={`Actions for ${method.name}`}
                      actions={[
                        { label: "Rename", onSelect: () => setDialogMethod(method) },
                        {
                          label: method.status === "active" ? "Deactivate" : "Activate",
                          onSelect: () =>
                            void statusMut.run({
                              id: method.id,
                              status: method.status === "active" ? "inactive" : "active",
                            }),
                        },
                        { label: "Delete", danger: true, onSelect: () => setDeleteTarget(method) },
                      ]}
                    />
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      {dialogMethod !== undefined ? (
        <MethodFormDialog method={dialogMethod} onClose={() => setDialogMethod(undefined)} />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete ${deleteTarget?.name ?? "method"}?`}
        description="Delete this payment method? Methods already used in payments cannot be deleted."
        confirmLabel="Delete"
        danger
        busy={deleteMut.pending}
        onCancel={() => !deleteMut.pending && setDeleteTarget(null)}
        onConfirm={() => void deleteMut.run()}
      />
    </div>
  );
}
