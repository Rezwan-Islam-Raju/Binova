import "server-only";
import { getServerEnv } from "@/lib/server/env";
import { jsonError, originError } from "@/lib/server/origin";
import { isAllowedProxyRequest } from "@/lib/server/proxy-rules";
import { clearSession, getToken } from "@/lib/server/session";

type SupportedMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
const SUPPORTED_METHODS = new Set<SupportedMethod>(["GET", "POST", "PUT", "PATCH", "DELETE"]);

function isSupportedMethod(method: string): method is SupportedMethod {
  return SUPPORTED_METHODS.has(method as SupportedMethod);
}

export async function forwardToBackend(request: Request, path: readonly string[]): Promise<Response> {
  const method = request.method.toUpperCase();
  if (!isSupportedMethod(method)) {
    return jsonError("method_not_allowed", "This method is not supported.", 405);
  }
  if (method !== "GET") {
    const rejected = originError(request);
    if (rejected) return rejected;
  }

  if (
    path.length === 0 ||
    path.some((segment) => !/^[a-zA-Z0-9._-]+$/.test(segment) || segment === "." || segment === "..") ||
    !isAllowedProxyRequest(method, path)
  ) {
    return jsonError("method_not_allowed", "This API path and method are not available through the proxy.", 405);
  }

  const token = await getToken();
  if (!token) {
    return jsonError("unauthorized", "Sign in to continue.", 401);
  }

  const { backendApiUrl } = getServerEnv();
  const incomingUrl = new URL(request.url);
  const headers = new Headers({
    authorization: `Bearer ${token}`,
    accept: request.headers.get("accept") ?? "application/json",
  });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  let body: ArrayBuffer | undefined;
  if (method !== "GET") {
    try {
      body = await request.arrayBuffer();
    } catch (error) {
      console.error("Could not read request body for proxy.", error);
      return jsonError("invalid_request_body", "The request body could not be read.", 400);
    }
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${backendApiUrl}/api/v1/${path.join("/")}${incomingUrl.search}`, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.error(`Proxy request failed (${method} /${path.join("/")}).`, error);
    return jsonError("backend_unavailable", "The backend service is unavailable.", 502);
  }

  if (backendResponse.status === 401) {
    await clearSession();
  }

  const responseHeaders = new Headers();
  for (const header of ["content-type", "content-disposition", "cache-control"]) {
    const value = backendResponse.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }

  return new Response(backendResponse.body, {
    status: backendResponse.status,
    headers: responseHeaders,
  });
}
