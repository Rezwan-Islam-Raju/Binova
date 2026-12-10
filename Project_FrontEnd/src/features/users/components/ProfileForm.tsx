"use client";

import { useState, type FormEvent } from "react";
import {
  fieldClass,
  FormError,
  FormField,
  SettingsSection,
  StatusPill,
  SubmitButton,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { updateProfile } from "../api";
import type { User } from "../types";

export function ProfileForm({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const { run, pending, error, fieldErrors } = useMutation(updateProfile, {
    success: "Profile updated.",
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run({ name: name.trim() });
  }

  return (
    <SettingsSection title="Profile details" subtitle="Your account identity and role">
      <form noValidate onSubmit={handleSubmit} className="grid max-w-lg gap-4">
        <FormError message={error} />

        <FormField id="profile-name" label="Full name" error={fieldErrors.name}>
          <input
            id="profile-name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            className={fieldClass}
          />
        </FormField>

        <FormField
          id="profile-email"
          label="Email address"
          hint="Email addresses are locked and cannot be changed."
        >
          <input
            id="profile-email"
            type="email"
            value={user.email}
            disabled
            readOnly
            className={fieldClass}
          />
        </FormField>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">Role:</span>
          <StatusPill status={user.role} />
          <StatusPill status={user.status} />
        </div>

        <div className="pt-2">
          <SubmitButton processing={pending} processingLabel="Saving…" className="h-11 bg-sb-brand px-5 font-mono text-xs tracking-[0.06em] text-sb-paper-ink uppercase hover:bg-sb-brand-hover">
            Save profile
          </SubmitButton>
        </div>
      </form>
    </SettingsSection>
  );
}
