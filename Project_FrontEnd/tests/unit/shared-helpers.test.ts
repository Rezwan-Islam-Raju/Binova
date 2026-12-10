import { describe, expect, it } from "vitest";
import { apiErrorFrom, errorMessage, fieldErrors, getFieldErrors } from "@/lib/errors";
import { formatCount, formatMoney, formatQuantity, statusLabel, statusTone } from "@/lib/format";
import { parseListParams, toQuery } from "@/lib/search-params";
import { safeNextPath } from "@/lib/session-cookie";

describe("list query helpers", () => {
  it("uses safe defaults, caps page size, and preserves filters", () => {
    expect(parseListParams(new URLSearchParams("page=-1&per_page=500&search=%20rice%20&status=active"))).toEqual({
      page: 1,
      per_page: 100,
      search: "rice",
      filters: { status: "active" },
    });
  });

  it("serializes only non-empty URL parameters", () => {
    expect(toQuery({ page: 1, search: "", status: "active", ignored: undefined })).toBe("page=1&status=active");
  });
});

describe("display helpers", () => {
  it("formats money, counts, quantities, and statuses", () => {
    expect(formatMoney("1250")).toBe("৳ 1,250.00");
    expect(formatMoney("-450.5")).toBe("-৳ 450.50");
    expect(formatQuantity("2.500", "kg")).toBe("2.5 kg");
    expect(formatCount(1284)).toBe("1,284");
    expect(statusLabel("low_stock")).toBe("Low Stock");
    expect(statusTone("paid")).toBe("success");
    expect(statusTone("wastage")).toBe("danger");
  });

  it("maps backend field validation details and errors", () => {
    const details = [{ field: "email", message: "Invalid email" }, { field: 3, message: "Ignored" }];
    expect(fieldErrors(details)).toEqual({ email: "Invalid email" });
    expect(getFieldErrors(details)).toEqual({ email: "Invalid email" });

    const err = apiErrorFrom(409, { error: { code: "duplicate", message: "Already exists" } });
    expect(err.status).toBe(409);
    expect(errorMessage(err)).toBe("Already exists");
  });

  it("sanitizes next redirect paths", () => {
    expect(safeNextPath("/products?page=2")).toBe("/products?page=2");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("/api/products")).toBe("/dashboard");
  });
});
