import { toastError } from '@/lib/toast';

export type ApiEnvelope<T> = {
  success: boolean;
  message: string | null;
  data: T;
  errors?: string | Record<string, string[]>;
};

const TOKEN_KEY = 'easyhire_token';

export class ApiError extends Error {
  status: number;
  errors?: string | Record<string, string[]>;

  constructor(
    status: number,
    message: string,
    errors?: string | Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  formData?: FormData;
  silent?: boolean;
};

function apiUrl(path: string) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized.startsWith('/api/') ? normalized : `/api${normalized}`;
}

function csrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function resolveErrorMessage(
  payload: ApiEnvelope<unknown> | null,
  status: number,
): string {
  if (!payload) {
    return `Request failed (${status}).`;
  }

  if (typeof payload.errors === 'string' && payload.errors !== 'No Errors') {
    return payload.errors;
  }

  if (payload.errors && typeof payload.errors === 'object') {
    const first = Object.values(payload.errors)[0];
    if (first?.[0]) return first[0];
  }

  if (payload.message) {
    return payload.message;
  }

  return `Request failed (${status}).`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const xsrf = csrfToken();
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  if (options.auth && typeof window !== 'undefined') {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const response = await fetch(apiUrl(path), {
    method,
    headers,
    body,
    credentials: 'same-origin',
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  const failed =
    !response.ok ||
    (payload !== null &&
      typeof payload === 'object' &&
      'success' in payload &&
      payload.success === false);

  if (failed) {
    const message = resolveErrorMessage(payload, response.status);
    if (!options.silent) {
      toastError(message);
    }
    throw new ApiError(response.status, message, payload?.errors);
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data;
  }

  return payload as T;
}

export function firstFieldError(
  errors?: string | Record<string, string[]>,
): string | null {
  if (!errors) return null;
  if (typeof errors === 'string') {
    return errors === 'No Errors' ? null : errors;
  }
  const first = Object.values(errors)[0];
  return first?.[0] ?? null;
}
