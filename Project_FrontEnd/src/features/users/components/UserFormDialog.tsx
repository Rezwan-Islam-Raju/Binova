"use client";

import { useState, type FormEvent } from "react";
import {
  choiceTextClass,
  fieldClass,
  FormDialog,
  FormField,
  PasswordInput,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { createUser, updateUser } from "../api";
import type { RoleInfo, User, UserRole } from "../types";

export function UserFormDialog({
  user,
  roles,
  onClose,
}: {
  user?: User | null;
  roles: RoleInfo[];
  onClose: () => void;
}) {
  const isEdit = Boolean(user);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(user?.role ?? "salesman");

  const createMut = useMutation(createUser, {
    success: "User created.",
    onSuccess: () => onClose(),
  });

  const updateMut = useMutation(
    (payload: { name?: string; role?: UserRole }) => updateUser(user!.id, payload),
    {
      success: "User updated.",
      onSuccess: () => onClose(),
    },
  );

  const activeMut = isEdit ? updateMut : createMut;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isEdit) {
      void updateMut.run({ name: name.trim(), role });
    } else {
      void createMut.run({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
    }
  }

  return (
    <FormDialog
      title={isEdit ? "Edit user" : "Add user"}
      description={
        isEdit
          ? "Update user name or role. Changing a role resets their menus to that role’s defaults."
          : "Create a team member. Their default menus are assigned by role."
      }
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save changes" : "Create user"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="user-name" label="Full name" error={activeMut.fieldErrors.name}>
        <input
          id="user-name"
          name="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.name)}
          placeholder="e.g. Rahim Uddin"
          className={fieldClass}
        />
      </FormField>

      {isEdit ? (
        <FormField id="user-email-readonly" label="Email address" hint="Email cannot be changed after creation.">
          <input id="user-email-readonly" type="email" value={email} disabled readOnly className={fieldClass} />
        </FormField>
      ) : (
        <>
          <FormField id="user-email" label="Email address" error={activeMut.fieldErrors.email}>
            <input
              id="user-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(activeMut.fieldErrors.email)}
              placeholder="staff@yourshop.com"
              className={fieldClass}
            />
          </FormField>

          <FormField
            id="user-password"
            label="Temporary password"
            error={activeMut.fieldErrors.password}
            hint="At least 8 characters."
          >
            <PasswordInput
              id="user-password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(activeMut.fieldErrors.password)}
              placeholder="Minimum 8 characters"
            />
          </FormField>
        </>
      )}

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 block font-mono text-[12px] font-normal tracking-[0.06em] text-sb-muted uppercase">
          Role
        </legend>
        <div className="grid gap-2">
          {roles.map((r) => (
            <label
              key={r.key}
              className="flex cursor-pointer items-start gap-3 border border-sb-border-strong p-3 transition has-checked:border-sb-brand has-checked:bg-sb-brand-soft-bg"
            >
              <input
                type="radio"
                name="role"
                value={r.key}
                checked={role === r.key}
                onChange={() => setRole(r.key)}
                className="mt-1 size-4 shrink-0"
              />
              <span className={choiceTextClass}>
                <span className="block font-medium text-sb-text">{r.label}</span>
                <span className="block text-[13px] text-sb-muted">{r.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  );
}
