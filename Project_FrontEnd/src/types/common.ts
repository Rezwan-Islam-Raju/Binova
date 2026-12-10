export type PageMeta = {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
};

export type Page<T> = {
  items: T[];
  meta: PageMeta;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiErrorResponse = ApiErrorBody;

export type MutationResult<T> = {
  ok: boolean;
  data?: T;
  error?: import("@/lib/errors").ApiError;
};
