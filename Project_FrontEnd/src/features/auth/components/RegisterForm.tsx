"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  authFieldClass,
  FormError,
  FormField,
  inlineLinkClass,
  PasswordInput,
  SubmitButton,
} from "@/components/ui";
import { ApiError, fieldErrors, type FieldErrors } from "@/lib/errors";
import { register } from "../api";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    const nextErrors: FieldErrors = {};
    if (!name.trim()) nextErrors.name = "Your name is required.";
    if (!email.trim()) nextErrors.email = "Email is required.";
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(null);
      return;
    }

    setPending(true);
    setError(null);
    setErrors({});

    try {
      await register({ name: name.trim(), email: email.trim(), password });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 422) {
          setErrors(fieldErrors(err.details));
        }
        setError(err.message);
      } else {
        setError("Could not reach the server. Please try again.");
      }
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-5">
      <FormError message={error} />

      <FormField id="register-name" label="Your name" error={errors.name}>
        <input
          id="register-name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(errors.name)}
          placeholder="e.g. Tariq Rahman"
          className={authFieldClass}
        />
      </FormField>

      <FormField id="register-email" label="Email address" error={errors.email}>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          placeholder="you@yourshop.com"
          className={authFieldClass}
        />
      </FormField>

      <FormField
        id="register-password"
        label="Password"
        error={errors.password}
        hint="Use at least 8 characters."
      >
        <PasswordInput
          id="register-password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
          placeholder="At least 8 characters"
        />
      </FormField>

      <SubmitButton processing={pending} processingLabel="Creating account…">
        Create account
      </SubmitButton>

      <p className="m-0 text-center text-sm text-sb-muted">
        Already have an account?{" "}
        <Link href="/login" className={inlineLinkClass}>
          Sign in instead
        </Link>
      </p>
    </form>
  );
}
