import { apiErrorFrom } from "@/lib/errors";

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/api/") || path.startsWith("//") || path.startsWith("/api/v1")) {
    throw new TypeError("API requests must use a same-origin /api/ path.");
  }

  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  headers.set("accept", headers.get("accept") ?? "application/json");

  const response = await fetch(path, { ...init, headers, cache: "no-store" });
  if (response.status === 204) return undefined as T;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (!response.ok) throw apiErrorFrom(response.status, undefined);
    throw new Error("The server returned a response that was not valid JSON.", { cause: error });
  }
  if (!response.ok) throw apiErrorFrom(response.status, payload);
  return payload as T;
}

export const api = {
  get<T>(path: string): Promise<T> {
    return apiRequest<T>(path, { method: "GET" });
  },
  post<T>(path: string, body?: unknown): Promise<T> {
    return apiRequest<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },
  put<T>(path: string, body: unknown): Promise<T> {
    return apiRequest<T>(path, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },
  patch<T>(path: string, body?: unknown): Promise<T> {
    return apiRequest<T>(path, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },
  del<T = void>(path: string): Promise<T> {
    return apiRequest<T>(path, { method: "DELETE" });
  },
  upload<T>(path: string, file: File): Promise<T> {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<T>(path, { method: "POST", body: form });
  },
};
