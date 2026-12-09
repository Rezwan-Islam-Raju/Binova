import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addMoney, formatMoney, moneyEquals } from "../src/money.js";
import { fifoOracle, invoiceOracle, paymentStatus, returnValueOracle } from "../src/oracle.js";
import { contractOperations, validateResponse } from "../src/contract.js";
import { endpointCatalog } from "../src/endpoints.js";
import { ApiClient, redactSensitive } from "../src/client.js";

test("money helpers round to cents and compare using explicit tolerance", () => {
  assert.equal(formatMoney(1250), "1250.00");
  assert.equal(addMoney(0.1, 0.2), 0.3);
  assert.equal(formatMoney("1.005"), "1.01");
  assert.equal(formatMoney("-1.005"), "-1.01");
  assert.equal(moneyEquals(10.01, 10, 0.01), true);
  assert.equal(moneyEquals(10.02, 10, 0.01), false);
});

test("invoice oracle computes discounts, VAT, and grand total from independent line inputs", () => {
  const result = invoiceOracle([
    { product_id: 1, quantity: 22, unit_price: 450, line_discount_amount: 100 },
    { product_id: 2, quantity: 5, unit_price: 190, line_discount_amount: 0 },
  ], 5, 200);
  assert.equal(result.sub_total, 10750);
  assert.equal(result.taxable_amount, 10550);
  assert.equal(result.vat_amount, 527.5);
  assert.equal(result.grand_total, 11077.5);
});

test("FIFO oracle allocates oldest available layers first and rejects a stock shortfall", () => {
  const result = fifoOracle([
    { id: 2, stock_date: "2026-01-03", remaining_quantity: 30, purchase_unit_cost: "410.00" },
    { id: 1, stock_date: "2026-01-01", remaining_quantity: 20, purchase_unit_cost: "400.00" },
  ], 22);
  assert.deepEqual(result.allocations, [
    { layer_id: 1, quantity: 20, cost: 8000 },
    { layer_id: 2, quantity: 2, cost: 820 },
  ]);
  assert.equal(result.cogs, 8820);
  assert.throws(() => fifoOracle([], 1), /Insufficient stock/);
});

test("invoice payment status distinguishes partial, paid, and settled states", () => {
  assert.deepEqual(paymentStatus(100, 0, 25, 0), { status: "partial", due: 75 });
  assert.deepEqual(paymentStatus(100, 0, 100, 0), { status: "paid", due: 0 });
  assert.deepEqual(paymentStatus(100, 10, 90, 0), { status: "settled", due: 0 });
});

test("return oracle includes invoice VAT and proportional discounts", () => {
  assert.equal(returnValueOracle({
    lineTotal: 720,
    quantity: 24,
    returnedQuantity: 4,
    grandTotal: 1218,
    subTotal: 1160,
  }), 126);
  assert.equal(returnValueOracle({
    lineTotal: 700,
    quantity: 5,
    returnedQuantity: 1,
    grandTotal: 2730,
    subTotal: 2600,
  }), 147);
});

test("OpenAPI validator checks required fields and permits nullable response fields", () => {
  const contract = {
    paths: {
      "/api/v1/items/{item_id}": {
        get: {
          responses: {
            "200": {
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["id", "name", "optional"],
                    properties: {
                      id: { type: "integer" },
                      name: { type: "string" },
                      optional: { type: "string", nullable: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  const valid = validateResponse({
    contract, method: "GET", path: "/api/v1/items/3", status: 200,
    contentType: "application/json", body: { id: 3, name: "Rice", optional: null },
  });
  assert.deepEqual(valid.errors, []);
  const invalid = validateResponse({
    contract, method: "GET", path: "/api/v1/items/3", status: 200,
    contentType: "application/json", body: { id: "3", name: "Rice" },
  });
  assert.equal(invalid.errors.length, 2);
});

test("API catalog contains 105 unique operations and path matching resolves parameters", () => {
  assert.equal(endpointCatalog.length, 105);
  assert.equal(new Set(endpointCatalog.map((item) => `${item.method} ${item.path}`)).size, 105);
  const client = new ApiClient({ config: { baseUrl: "http://localhost" }, runner: {}, endpoints: endpointCatalog });
  assert.equal(client.matchEndpoint("GET", "/api/v1/invoices/431")?.path, "/api/v1/invoices/{invoice_id}");
  assert.equal(client.matchEndpoint("POST", "/api/v1/invoices/431/complete")?.path, "/api/v1/invoices/{invoice_id}/complete");
});

test("bundled OpenAPI contract exactly matches the tracked API catalog", () => {
  const contract = JSON.parse(readFileSync(new URL("../data/openapi.json", import.meta.url), "utf8"));
  const operations = contractOperations(contract);
  assert.equal(operations.length, 105);
  assert.deepEqual(
    operations.filter((operation) => !endpointCatalog.some((endpoint) =>
      endpoint.method === operation.method && endpoint.path === operation.path,
    )),
    [],
  );
  assert.deepEqual(
    endpointCatalog.filter((endpoint) => !operations.some((operation) =>
      endpoint.method === operation.method && endpoint.path === operation.path,
    )),
    [],
  );
});

test("report redaction masks passwords, OTPs, reset tokens, and authorization headers", () => {
  assert.deepEqual(redactSensitive({
    access_token: "access-secret",
    reset_token: "reset-secret",
    nested: { password: "password-secret", otp: "1234" },
    headers: { authorization: "Bearer token-secret" },
    visible: "safe",
  }), {
    access_token: "***",
    reset_token: "***",
    nested: { password: "***", otp: "***" },
    headers: { authorization: "***" },
    visible: "safe",
  });
});

test("API client accepts empty 204 responses with a JSON content type", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response(null, {
    status: 204,
    headers: { "content-type": "application/json" },
  });
  const runner = {
    currentStep: null,
    check(_call, _name, passed) { assert.equal(passed, true); },
    recordCall() {},
    addFailure(failure) { assert.fail(failure.message); },
  };
  const client = new ApiClient({
    config: { baseUrl: "http://localhost", slowMs: 1000 },
    runner,
    endpoints: endpointCatalog,
  });

  const response = await client.delete("/api/v1/users/1", { expect: 204 });

  assert.equal(response.status, 204);
  assert.equal(response.body, null);
});
