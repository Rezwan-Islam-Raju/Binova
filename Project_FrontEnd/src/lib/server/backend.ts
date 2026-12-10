import "server-only";
import { notFound, redirect } from "next/navigation";
import { getServerEnv } from "@/lib/server/env";
import { getToken } from "@/lib/server/session";

function buildBackendUrl(path: string, query?: Record<string, unknown>): URL {
  const { backendApiUrl } = getServerEnv();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${backendApiUrl}/api/v1${normalized}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url;
}

async function rawBackendGet(path: string, query?: Record<string, unknown>): Promise<Response> {
  const token = await getToken();
  if (!token) redirect("/login");

  const url = buildBackendUrl(path, query);
  try {
    return await fetch(url, {
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error(`Backend GET failed on ${path}`, error);
    throw new Error("The backend service is temporarily unavailable.");
  }
}

export async function backendFetch<T>(path: string, query?: Record<string, unknown>): Promise<T> {
  const res = await rawBackendGet(path, query);
  if (res.status === 401) redirect("/login?session=expired");
  if (res.status === 403) redirect("/forbidden");
  if (res.status === 404) notFound();
  if (!res.ok) {
    throw new Error(`Backend request failed (${res.status}) on ${path}`);
  }
  return (await res.json()) as T;
}

export async function backendFetchIfAllowed<T>(path: string, query?: Record<string, unknown>): Promise<T | null> {
  const res = await rawBackendGet(path, query);
  if (res.status === 401) redirect("/login?session=expired");
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Backend request failed (${res.status}) on ${path}`);
  }
  return (await res.json()) as T;
}

export async function backendFetchOptional<T>(path: string, query?: Record<string, unknown>): Promise<T | null> {
  const res = await rawBackendGet(path, query);
  if (res.status === 401) redirect("/login?session=expired");
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) return null;
  return (await res.json()) as T;
}
