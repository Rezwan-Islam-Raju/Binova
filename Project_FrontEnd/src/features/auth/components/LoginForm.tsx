"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  alertBrandClass,
  alertSuccessClass,
  authFieldClass,
  FormError,
  FormField,
  inlineLinkClass,
  PasswordInput,
  SubmitButton,
} from "@/components/ui";
import { ApiError, fieldErrors, type FieldErrors } from "@/lib/errors";
import { safeNextPath } from "@/lib/session-cookie";
import { login } from "../api";

export function LoginForm({
  nextPath,
  sessionExpired,
  passwordReset,
}: {
  nextPath?: string;
  sessionExpired?: boolean;
  passwordReset?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    const nextErrors: FieldErrors = {};
    if (!email.trim()) nextErrors.email = "Email is required.";
    if (!password) nextErrors.password = "Password is required.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(null);
      return;
    }

    setPending(true);
    setError(null);
    setErrors({});

    try {
      await login({ email: email.trim(), password });
      router.replace(safeNextPath(nextPath));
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
      {sessionExpired ? (
        <p role="status" className={alertBrandClass}>
          Your session expired. Sign in again to continue.
        </p>
      ) : null}

      {passwordReset ? (
        <p role="status" className={alertSuccessClass}>
          Password changed. Sign in with your new password.
        </p>
      ) : null}

      <FormError message={error} />

      <FormField id="login-email" label="Email address" error={errors.email}>
        <input
          id="login-email"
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
        id="login-password"
        label="Password"
        error={errors.password}
        action={
          <Link href="/forgot-password" className={inlineLinkClass}>
            Forgot password?
          </Link>
        }
      >
        <PasswordInput
          id="login-password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
          placeholder="Enter your password"
        />
      </FormField>

      <SubmitButton processing={pending} processingLabel="Signing in…">
        Sign in
      </SubmitButton>

      <p className="m-0 text-center text-sm text-sb-muted">
        New to Binova?{" "}
        <Link href="/register" className={inlineLinkClass}>
          Create an account
        </Link>
      </p>
    </form>
  );
}
