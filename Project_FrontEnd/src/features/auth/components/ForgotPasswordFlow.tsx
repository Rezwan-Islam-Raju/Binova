"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  alertBrandClass,
  authFieldClass,
  emptyOtp,
  FormError,
  FormField,
  inlineLinkClass,
  OtpCodeInput,
  PasswordInput,
  secondaryButtonClass,
  SubmitButton,
  toastSuccess,
} from "@/components/ui";
import { ApiError, fieldErrors, type FieldErrors } from "@/lib/errors";
import { forgotPassword, resetPassword, verifyOtp } from "../api";

type Step = "email" | "otp" | "password";

export function ForgotPasswordFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(() => emptyOtp(4));
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleEmailSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    if (!email.trim()) {
      setErrors({ email: "Email is required." });
      return;
    }

    setPending(true);
    setError(null);
    setErrors({});

    try {
      const res = await forgotPassword({ email: email.trim() });
      setNotice(res.message);
      setDigits(emptyOtp(4));
      setStep("otp");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 422) setErrors(fieldErrors(err.details));
        setError(err.message);
      } else {
        setError("Could not reach the server.");
      }
    } finally {
      setPending(false);
    }
  }

  async function handleResend() {
    if (resending || pending) return;
    setResending(true);
    setError(null);
    try {
      const res = await forgotPassword({ email: email.trim() });
      setNotice(res.message);
      setDigits(emptyOtp(4));
      toastSuccess("A new code has been sent if the account exists.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not resend the code.");
    } finally {
      setResending(false);
    }
  }

  async function handleOtpSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    const code = digits.join("");
    if (code.length !== 4) {
      setError("Enter the 4-digit verification code.");
      return;
    }

    setPending(true);
    setError(null);
    setErrors({});

    try {
      await verifyOtp({ email: email.trim(), otp: code });
      setNotice(null);
      setStep("password");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 422) setErrors(fieldErrors(err.details));
        setError(err.message);
      } else {
        setError("Could not verify code.");
      }
    } finally {
      setPending(false);
    }
  }

  async function handleResetSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    const nextErrors: FieldErrors = {};
    if (newPassword.length < 8) nextErrors.new_password = "Password must be at least 8 characters.";
    if (confirmPassword !== newPassword) nextErrors.confirm_password = "Passwords do not match.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(null);
      return;
    }

    setPending(true);
    setError(null);
    setErrors({});

    try {
      await resetPassword({ new_password: newPassword });
      toastSuccess("Password updated.");
      router.replace("/login?reset=1");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 422) setErrors(fieldErrors(err.details));
        setError(err.message);
      } else {
        setError("Could not update password.");
      }
      setPending(false);
    }
  }

  return (
    <div className="grid gap-5">
      {notice ? (
        <p role="status" className={alertBrandClass}>
          {notice}
        </p>
      ) : null}
      <FormError message={error} />

      {step === "email" ? (
        <form noValidate onSubmit={handleEmailSubmit} className="grid gap-5">
          <FormField id="forgot-email" label="Email address" error={errors.email}>
            <input
              id="forgot-email"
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

          <SubmitButton processing={pending} processingLabel="Sending code…">
            Send verification code
          </SubmitButton>
        </form>
      ) : null}

      {step === "otp" ? (
        <form noValidate onSubmit={handleOtpSubmit} className="grid gap-5">
          <p className="m-0 text-sm text-sb-muted">
            Code sent to <span className="font-medium text-sb-text">{email}</span>
          </p>

          <OtpCodeInput digits={digits} onChange={setDigits} label="4-digit verification code" />

          <SubmitButton processing={pending} processingLabel="Verifying…">
            Verify code
          </SubmitButton>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={resending || pending}
              onClick={handleResend}
              className={secondaryButtonClass}
            >
              {resending ? "Sending…" : "Resend code"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(null);
                setNotice(null);
              }}
              className={inlineLinkClass}
            >
              Change email
            </button>
          </div>
        </form>
      ) : null}

      {step === "password" ? (
        <form noValidate onSubmit={handleResetSubmit} className="grid gap-5">
          <FormField
            id="reset-new-password"
            label="New password"
            error={errors.new_password}
            hint="Use at least 8 characters."
          >
            <PasswordInput
              id="reset-new-password"
              name="new_password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              aria-invalid={Boolean(errors.new_password)}
              placeholder="At least 8 characters"
            />
          </FormField>

          <FormField
            id="reset-confirm-password"
            label="Confirm new password"
            error={errors.confirm_password}
          >
            <PasswordInput
              id="reset-confirm-password"
              name="confirm_password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(errors.confirm_password)}
              placeholder="Re-enter your new password"
            />
          </FormField>

          <SubmitButton processing={pending} processingLabel="Updating password…">
            Reset password
          </SubmitButton>
        </form>
      ) : null}

      <p className="m-0 text-center text-sm text-sb-muted">
        Remember your password?{" "}
        <Link href="/login" className={inlineLinkClass}>
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
