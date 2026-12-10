"use client";

import { useState, type FormEvent } from "react";
import {
  FormError,
  FormField,
  PasswordInput,
  SettingsSection,
  SubmitButton,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { changePassword } from "../api";

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const { run, pending, error, fieldErrors, setFieldErrors } = useMutation(changePassword, {
    success: "Password changed.",
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setLocalError(null);
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLocalError(null);
    if (!currentPassword) {
      setFieldErrors({ current_password: "Current password is required." });
      return;
    }
    if (newPassword.length < 8) {
      setFieldErrors({ new_password: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError("New passwords do not match.");
      return;
    }
    void run({ current_password: currentPassword, new_password: newPassword });
  }

  return (
    <SettingsSection title="Change password" subtitle="Update your sign-in password">
      <form noValidate onSubmit={handleSubmit} className="grid max-w-lg gap-4">
        <FormError message={localError ?? error} />

        <FormField id="current-password" label="Current password" error={fieldErrors.current_password}>
          <PasswordInput
            id="current-password"
            name="current_password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.current_password)}
          />
        </FormField>

        <FormField
          id="new-password"
          label="New password"
          error={fieldErrors.new_password}
          hint="Use at least 8 characters."
        >
          <PasswordInput
            id="new-password"
            name="new_password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.new_password)}
          />
        </FormField>

        <FormField id="confirm-password" label="Confirm new password">
          <PasswordInput
            id="confirm-password"
            name="confirm_password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </FormField>

        <div className="pt-2">
          <SubmitButton processing={pending} processingLabel="Updating…" className="h-11 bg-sb-brand px-5 font-mono text-xs tracking-[0.06em] text-sb-paper-ink uppercase hover:bg-sb-brand-hover">
            Update password
          </SubmitButton>
        </div>
      </form>
    </SettingsSection>
  );
}
