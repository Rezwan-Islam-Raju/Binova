"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { toastError, toastSuccess } from "@/components/ui";
import { ApiError, fieldErrors, type FieldErrors } from "@/lib/errors";
import type { MutationResult } from "@/types/common";

type MutationOptions<TResult> = {
  success?: string | ((data: TResult) => string);
  refresh?: boolean;
  onSuccess?: (data: TResult) => void;
  onError?: (error: ApiError) => void;
  suppressErrorToast?: boolean;
};

export function useMutation<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  options: MutationOptions<TResult> = {},
) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const inFlightRef = useRef(false);

  const clearErrors = useCallback(() => {
    setError(null);
    setErrors({});
  }, []);

  const run = useCallback(
    async (...args: TArgs): Promise<MutationResult<TResult>> => {
      if (inFlightRef.current) {
        return { ok: false };
      }

      inFlightRef.current = true;
      setPending(true);
      setError(null);
      setErrors({});

      try {
        const data = await fn(...args);
        if (options.success) {
          const msg = typeof options.success === "function" ? options.success(data) : options.success;
          if (msg) toastSuccess(msg);
        }
        if (options.refresh !== false) {
          router.refresh();
        }
        options.onSuccess?.(data);
        return { ok: true, data };
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 422) {
            const mapped = fieldErrors(err.details);
            setErrors(mapped);
            setError(Object.keys(mapped).length > 0 ? null : err.message);
            if (!options.suppressErrorToast && Object.keys(mapped).length === 0) {
              toastError(err.message);
            }
          } else {
            setError(err.message);
            if (!options.suppressErrorToast) {
              toastError(err.message);
            }
          }
          options.onError?.(err);
          return { ok: false, error: err };
        }

        const message = err instanceof Error && err.message ? err.message : "Something went wrong.";
        setError(message);
        if (!options.suppressErrorToast) {
          toastError(message);
        }
        return { ok: false };
      } finally {
        inFlightRef.current = false;
        setPending(false);
      }
    },
    [fn, options, router],
  );

  return {
    run,
    pending,
    error,
    fieldErrors: errors,
    setFieldErrors: setErrors,
    setError,
    clearErrors,
  };
}
