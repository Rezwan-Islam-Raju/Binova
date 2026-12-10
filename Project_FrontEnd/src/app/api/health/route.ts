import { getServerEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const { backendApiUrl } = getServerEnv();
  try {
    const backendResponse = await fetch(`${backendApiUrl}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!backendResponse.ok) {
      return Response.json({ status: "degraded", backend: "unavailable" }, { status: 503 });
    }
  } catch {
    return Response.json({ status: "degraded", backend: "unavailable" }, { status: 503 });
  }

  return Response.json({ status: "ok", backend: "ok" });
}
