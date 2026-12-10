import { afterEach, describe, expect, it, vi } from "vitest";

describe("GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("reports healthy when the backend health endpoint responds", async () => {
    vi.stubEnv("BACKEND_API_URL", "http://backend:8000");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok", backend: "ok" });
    expect(fetch).toHaveBeenCalledWith("http://backend:8000/health", expect.objectContaining({ cache: "no-store" }));
  });

  it("reports unavailable when the backend cannot be reached", async () => {
    vi.stubEnv("BACKEND_API_URL", "http://backend:8000");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network unavailable")));
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: "degraded", backend: "unavailable" });
  });
});
