import { afterEach, describe, expect, it, vi } from "vitest";

describe("server environment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("requires a backend URL", async () => {
    vi.stubEnv("BACKEND_API_URL", "");
    const { getServerEnv } = await import("@/lib/server/env");

    expect(() => getServerEnv()).toThrow("BACKEND_API_URL is required");
  });

  it("normalizes the backend URL and validates the cookie setting", async () => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:8000///");
    vi.stubEnv("SESSION_COOKIE_SECURE", "true");
    const { getServerEnv } = await import("@/lib/server/env");

    expect(getServerEnv()).toEqual({
      backendApiUrl: "http://localhost:8000",
      sessionCookieSecure: true,
    });
  });

  it("rejects non-HTTP backend URLs and malformed cookie flags", async () => {
    vi.stubEnv("BACKEND_API_URL", "ftp://localhost:8000");
    const { getServerEnv: getInvalidUrlEnv } = await import("@/lib/server/env");
    expect(() => getInvalidUrlEnv()).toThrow("absolute HTTP(S) URL");

    vi.resetModules();
    vi.stubEnv("BACKEND_API_URL", "http://localhost:8000");
    vi.stubEnv("SESSION_COOKIE_SECURE", "yes");
    const { getServerEnv: getInvalidCookieEnv } = await import("@/lib/server/env");
    expect(() => getInvalidCookieEnv()).toThrow("SESSION_COOKIE_SECURE must be either true or false");
  });
});
