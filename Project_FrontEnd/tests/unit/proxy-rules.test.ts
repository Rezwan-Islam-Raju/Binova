import { describe, expect, it } from "vitest";
import { isAllowedProxyRequest } from "@/lib/server/proxy-rules";

describe("API proxy allowlist", () => {
  it("allows only explicitly supported API method and path pairs without v1", () => {
    expect(isAllowedProxyRequest("GET", ["products"])).toBe(true);
    expect(isAllowedProxyRequest("GET", ["customers"])).toBe(true);
    expect(isAllowedProxyRequest("GET", ["stock"])).toBe(true);
    expect(isAllowedProxyRequest("GET", ["invoices", "5", "pdf"])).toBe(true);
    expect(isAllowedProxyRequest("GET", ["reports", "sales"])).toBe(true);

    expect(isAllowedProxyRequest("POST", ["invoices", "preview"])).toBe(true);
    expect(isAllowedProxyRequest("PATCH", ["users", "7", "status"])).toBe(true);
    expect(isAllowedProxyRequest("DELETE", ["users", "7"])).toBe(true);
    expect(isAllowedProxyRequest("POST", ["categories", "7", "image"])).toBe(true);
    expect(isAllowedProxyRequest("POST", ["returns", "preview"])).toBe(true);

    // Explicitly disallowed GET routes & v1 leaks
    expect(isAllowedProxyRequest("GET", ["v1", "products"])).toBe(false);
    expect(isAllowedProxyRequest("GET", ["customers", "7", "payments"])).toBe(false);
    expect(isAllowedProxyRequest("GET", ["invoices", "2", "returnable-items"])).toBe(false);
    expect(isAllowedProxyRequest("GET", ["internal", "debug"])).toBe(false);
    expect(isAllowedProxyRequest("DELETE", ["products"])).toBe(false);
  });
});
