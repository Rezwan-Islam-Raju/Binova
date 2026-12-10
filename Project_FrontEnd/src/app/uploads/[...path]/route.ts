import { getServerEnv } from "@/lib/server/env";

type RouteContext = { params: Promise<{ path: string[] }> };

const imageTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  if (
    path.length < 2 ||
    path.some((segment) => !/^[a-zA-Z0-9._-]+$/.test(segment) || segment === "." || segment === "..")
  ) {
    return new Response("Not found", { status: 404 });
  }

  const { backendApiUrl } = getServerEnv();
  let upstream: Response;
  try {
    upstream = await fetch(`${backendApiUrl}/uploads/${path.join("/")}`, {
      cache: "force-cache",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("Could not load a Binova uploaded image.", error);
    return new Response("Image service unavailable", { status: 502 });
  }

  const contentType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!upstream.ok || !contentType || !imageTypes.has(contentType) || !upstream.body) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
      "x-content-type-options": "nosniff",
    },
  });
}
