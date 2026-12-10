export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly details: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function fieldErrors(details: unknown): FieldErrors {
  if (!Array.isArray(details)) return {};

  const errors: FieldErrors = {};
  for (const detail of details) {
    if (
      detail &&
      typeof detail === "object" &&
      "field" in detail &&
      typeof detail.field === "string" &&
      "message" in detail &&
      typeof detail.message === "string"
    ) {
      errors[detail.field] = detail.message;
    }
  }
  return errors;
}

export const getFieldErrors = fieldErrors;

export function errorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function apiErrorFrom(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = payload.error;
    if (error && typeof error === "object") {
      const code = "code" in error && typeof error.code === "string" ? error.code : "request_failed";
      const message =
        "message" in error && typeof error.message === "string" ? error.message : `Request failed (${status}).`;
      const details = "details" in error ? error.details : undefined;
      return new ApiError(message, status, code, details);
    }
  }
  return new ApiError(`Request failed (${status}).`, status, "request_failed", undefined);
}
