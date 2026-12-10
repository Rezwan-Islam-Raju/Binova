import { afterEach, describe, expect, it, vi } from "vitest";

const cookieState = vi.hoisted(() => {
  const values = new Map<string, Record<string, unknown> & { value: string }>();
  return {
    values,
    cookieStore: {
      get: vi.fn((name: string) => values.get(name)),
      set: vi.fn((name: string, value: string, options: Record<string, unknown>) => {
        values.set(name, { ...options, value });
      }),
      delete: vi.fn((name: string) => values.delete(name)),
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieState.cookieStore),
}));

describe("POST /api/auth/login", () => {
  afterEach(() => {
    cookieState.values.clear();
    cookieState.cookieStore.get.mockClear();
    cookieState.cookieStore.set.mockClear();
    cookieState.cookieStore.delete.mockClear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("keeps the access token in an HttpOnly sb_session cookie and returns only user details", async () => {
    vi.stubEnv("BACKEND_API_URL", "http://backend:8000");
    vi.stubEnv("SESSION_COOKIE_SECURE", "true");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          access_token: "private-access-token",
          expires_in: 3600,
          user: { id: 7, name: "Raju", email: "raju@example.com" },
        }),
      ),
    );
    const { POST } = await import("@/app/api/auth/login/route");

    const response = await POST(
      new Request("http://localhost:3002/api/auth/login", {
        method: "POST",
        headers: { origin: "http://localhost:3002", "content-type": "application/json" },
        body: JSON.stringify({ email: "raju@example.com", password: "password" }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ user: { id: 7, name: "Raju", email: "raju@example.com" } });
    expect(cookieState.values.get("sb_session")).toMatchObject({
      value: "private-access-token",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://backend:8000/api/v1/auth/login",
      expect.objectContaining({ method: "POST", cache: "no-store" }),
    );
  });

  it("rejects cross-origin login requests before contacting the backend", async () => {
    vi.stubEnv("BACKEND_API_URL", "http://backend:8000");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("@/app/api/auth/login/route");

    const response = await POST(
      new Request("http://localhost:3002/api/auth/login", {
        method: "POST",
        headers: { origin: "https://attacker.example", "content-type": "application/json" },
        body: JSON.stringify({ email: "raju@example.com", password: "password" }),
      }),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
