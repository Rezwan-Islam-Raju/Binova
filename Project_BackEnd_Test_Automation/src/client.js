import { readFile } from "node:fs/promises";
import { contractOperations, validateResponse } from "./contract.js";

export function redactSensitive(value) {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [
      key,
      /password|token|otp|authorization|secret/i.test(key) ? "***" : redactSensitive(child),
    ]));
  }
  return typeof value === "string" && /^Bearer\s+/i.test(value) ? "Bearer ***" : value;
}

const moneyFieldNames = new Set([
  "amount", "paid", "due", "sales_price", "purchase_unit_cost", "unit_cost", "unit_price",
  "line_gross", "line_discount_amount", "line_total", "sub_total", "invoice_discount_amount",
  "taxable_amount", "vat_rate", "vat_amount", "grand_total", "paid_amount", "due_amount",
  "return_amount", "refund_amount", "cost_of_goods", "return_value", "due_adjusted_amount",
  "loss_amount", "total_loss", "total_amount", "total_sale", "total_paid", "total_due",
  "sales", "vat", "returns", "net_sales", "vat_collected", "revenue", "gross_profit",
  "net_profit", "wastage_loss", "expenses", "customer_due", "stock_value",
]);

function findInvalidMoneyValues(value, location = "$", invalid = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => findInvalidMoneyValues(item, `${location}[${index}]`, invalid));
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const childLocation = `${location}.${key}`;
      if (moneyFieldNames.has(key) && child !== null && !/^-?\d+\.\d{2}$/.test(String(child))) {
        invalid.push(`${childLocation}=${JSON.stringify(child)}`);
      }
      findInvalidMoneyValues(child, childLocation, invalid);
    }
  }
  return invalid;
}

function pathMatches(template, actual) {
  const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{[^}]+\\\}/g, "[^/]+");
  return new RegExp(`^${escaped}$`).test(actual);
}

export class ApiClient {
  constructor({ config, runner, endpoints }) {
    this.config = config;
    this.runner = runner;
    this.endpoints = endpoints;
    this.contract = null;
    this.calls = [];
    this.warnings = [];
    this.controller = new AbortController();
  }

  async loadContract() {
    try {
      const response = await fetch(`${this.config.baseUrl}/openapi.json`, { signal: AbortSignal.timeout(2500) });
      if (response.ok) {
        this.contract = await response.json();
        return;
      }
    } catch {
      // Try the explicitly configured local contract below.
    }
    try {
      this.contract = JSON.parse(await readFile(this.config.openApiFile, "utf8"));
    } catch (configuredError) {
      if (this.config.openApiFile === this.config.fallbackOpenApiFile) throw configuredError;
      try {
        this.contract = JSON.parse(await readFile(this.config.fallbackOpenApiFile, "utf8"));
      } catch (fallbackError) {
        throw new Error(`Could not load OpenAPI contract from configured path or bundled snapshot: ${configuredError.message}; ${fallbackError.message}`);
      }
    }
  }

  compareEndpointCatalog() {
    const documented = contractOperations(this.contract);
    const missing = this.endpoints.filter((endpoint) =>
      !documented.some((item) => item.method === endpoint.method && item.path === endpoint.path),
    );
    const additional = documented.filter((item) =>
      !this.endpoints.some((endpoint) => endpoint.method === item.method && endpoint.path === item.path),
    );
    if (missing.length) this.runner.addFailure({ stepId: "00.02", stepName: "API coverage catalog", message: `Catalog routes missing from OpenAPI: ${missing.map((item) => `${item.method} ${item.path}`).join(", ")}` });
    if (additional.length) this.warnings.push(`OpenAPI has uncatalogued routes: ${additional.map((item) => `${item.method} ${item.path}`).join(", ")}`);
  }

  matchEndpoint(method, path) {
    const route = path.split("?")[0].replace(/^\/api\/v1/, "");
    return this.endpoints.find((endpoint) => endpoint.method === method && pathMatches(endpoint.path.replace(/^\/api\/v1/, ""), route));
  }

  async request(method, path, options = {}) {
    const { token, json, body, headers = {}, expect, errorCode, responseType } = options;
    const url = new URL(path, `${this.config.baseUrl}/`);
    const requestHeaders = new Headers(headers);
    if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
    let requestBody = body;
    if (json !== undefined) {
      requestHeaders.set("Content-Type", "application/json");
      requestBody = JSON.stringify(json);
    }
    const record = {
      method,
      url: url.toString(),
      path: url.pathname.replace(/^\/api\/v1/, ""),
      endpoint: this.matchEndpoint(method, url.pathname),
      request: redactSensitive({ headers: Object.fromEntries(requestHeaders.entries()), body: json ?? (body instanceof FormData ? "[multipart]" : body) }),
      expectedStatus: expect,
      status: null,
      durationMs: null,
      response: null,
      checks: [],
    };
    const started = performance.now();
    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: requestBody,
        signal: AbortSignal.timeout(15000),
      });
      record.status = response.status;
      record.contentType = response.headers.get("content-type") || "";
      let actualBody;
      if (response.status === 204) {
        record.response = null;
      } else if (["binary", "pdf", "excel"].includes(responseType)) {
        record.raw = Buffer.from(await response.arrayBuffer());
        record.response = record.raw.length > 0 ? `${record.raw.subarray(0, 80).toString("hex")}` : "";
      } else if (record.contentType.includes("json")) {
        actualBody = await response.json();
        record.response = redactSensitive(actualBody);
      } else {
        record.raw = Buffer.from(await response.arrayBuffer());
        record.response = record.raw.length > 0 ? `${record.raw.subarray(0, 80).toString("hex")}` : "";
        if (response.status !== 204) {
          this.runner.check(record, "JSON content type", record.contentType.includes("json"), "application/json", record.contentType);
        }
      }
      record.durationMs = Math.round(performance.now() - started);
      const result = { status: record.status, headers: response.headers, body: actualBody ?? record.response, raw: record.raw, url };
      if (expect !== undefined) {
        this.runner.check(record, `HTTP status is ${expect}`, response.status === expect, `${expect}`, `${response.status}`);
      }
      if (record.status >= 200 && record.status < 300 && actualBody !== undefined) {
        for (const invalid of findInvalidMoneyValues(actualBody)) {
          this.runner.check(record, "Money values are decimal strings with two places", false, 'string matching "-?digits.dd"', invalid);
        }
      }
      if (record.durationMs > this.config.slowMs) {
        this.warnings.push(`${method} ${url.pathname} took ${record.durationMs}ms (threshold ${this.config.slowMs}ms)`);
      }
      if (record.status >= 400) {
        const validError = actualBody?.error
          && typeof actualBody.error.code === "string"
          && typeof actualBody.error.message === "string"
          && Object.hasOwn(actualBody.error, "details");
        this.runner.check(record, "Error uses standard error envelope", Boolean(validError), "error.code/message/details", JSON.stringify(record.response));
        if (errorCode) {
          this.runner.check(record, `Error code is ${errorCode}`, actualBody?.error?.code === errorCode, errorCode, actualBody?.error?.code);
        }
      }
      if (this.contract && record.status !== 204) {
        const validation = validateResponse({
          contract: this.contract,
          method,
          path: url.pathname,
          status: response.status,
          contentType: record.contentType,
          body: record.raw ? undefined : actualBody,
        });
        for (const error of validation.errors) this.runner.check(record, "OpenAPI response contract", false, "valid response schema", error);
        this.warnings.push(...validation.warnings);
      }
      if (responseType === "pdf") {
        this.runner.check(record, "PDF content type", record.contentType.includes("application/pdf"), "application/pdf", record.contentType);
        this.runner.check(record, "PDF signature", record.raw?.subarray(0, 4).toString() === "%PDF", "%PDF", record.raw?.subarray(0, 4).toString());
      }
      if (responseType === "excel") {
        this.runner.check(record, "Excel content type", record.contentType.includes("spreadsheetml"), "spreadsheetml", record.contentType);
        this.runner.check(record, "Excel ZIP signature", record.raw?.subarray(0, 2).toString() === "PK", "PK", record.raw?.subarray(0, 2).toString());
      }
      return result;
    } catch (error) {
      record.durationMs = Math.round(performance.now() - started);
      record.networkError = error.message;
      this.runner.addFailure({
        stepId: this.runner.currentStep?.id || "00.00",
        stepName: this.runner.currentStep?.name || "HTTP request",
        message: `${method} ${url.pathname} failed: ${error.message}`,
        call: record,
      });
      if (error.cause || error.name === "TimeoutError" || error.name === "TypeError") this.runner.unreachable = true;
      return { status: null, headers: new Headers(), body: null, raw: null, url, error };
    } finally {
      record.durationMs ??= Math.round(performance.now() - started);
      this.calls.push(record);
      this.runner.recordCall(record);
      if (this.config.verbose) {
        console.log(`  ${method} ${url.pathname} ${record.status ?? "ERR"} ${record.durationMs}ms`);
        if (record.response && typeof record.response === "object") console.log(`    ${JSON.stringify(record.response).slice(0, 1500)}`);
      }
    }
  }

  get(path, options) { return this.request("GET", path, options); }
  post(path, options) { return this.request("POST", path, options); }
  put(path, options) { return this.request("PUT", path, options); }
  patch(path, options) { return this.request("PATCH", path, options); }
  delete(path, options) { return this.request("DELETE", path, options); }
}
