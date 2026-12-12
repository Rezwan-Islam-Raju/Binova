import "server-only";

export function jsonError(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

export function hasTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    if (originUrl.origin === requestUrl.origin) return true;
    // In dev, access also works via network IPs other than localhost (e.g. 172.16.0.2) —
    // comparing the origin against the Host header catches same-site aliases (block)
    const host = request.headers.get("host");
    return Boolean(host) && originUrl.host === host;
  } catch {
    return false;
  }
}

export function originError(request: Request): Response | undefined {
  if (hasTrustedOrigin(request)) return undefined;
  return jsonError("invalid_origin", "Request origin is not allowed.", 403);
}
