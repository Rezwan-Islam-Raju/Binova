import "server-only";

export function jsonError(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

export function hasTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function originError(request: Request): Response | undefined {
  if (hasTrustedOrigin(request)) return undefined;
  return jsonError("invalid_origin", "Request origin is not allowed.", 403);
}
