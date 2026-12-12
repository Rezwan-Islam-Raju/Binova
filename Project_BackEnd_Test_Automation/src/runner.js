import { moneyEquals } from "./money.js";

export class Runner {
  constructor({ verbose = false } = {}) {
    this.verbose = verbose;
    this.steps = [];
    this.failures = [];
    this.skips = [];
    this.warnings = [];
    this.checks = { passed: 0, failed: 0 };
    this.calls = [];
    this.currentStep = null;
    this.unreachable = false;
  }

  setClient(client) {
    this.client = client;
  }

  async step(id, name, fn, options = {}) {
    const step = { id, name, status: "running", startedAt: new Date().toISOString(), checks: [], calls: [], skipReason: null };
    this.steps.push(step);
    this.currentStep = step;
    if (options.skip) {
      step.status = "skipped";
      step.skipReason = options.skip;
      this.skips.push({ stepId: id, stepName: name, reason: options.skip });
      this.printStep(step);
      this.currentStep = null;
      return;
    }
    try {
      await fn(this.createContext(step));
    } catch (error) {
      this.addFailure({ stepId: id, stepName: name, message: error.message, stack: error.stack });
    }
    step.status = step.checks.some((check) => !check.passed) || this.failures.some((failure) => failure.stepId === id) ? "failed" : "passed";
    step.finishedAt = new Date().toISOString();
    this.printStep(step);
    this.currentStep = null;
  }

  createContext(step) {
    const check = (name, passed, expected, actual) => {
      const sensitive = /password|token|otp|secret/i.test(name);
      const item = { name, passed: Boolean(passed), expected: sensitive ? "***" : expected, actual: sensitive ? "***" : actual };
      step.checks.push(item);
      const lastCall = step.calls.at(-1);
      if (lastCall) lastCall.checks.push(item);
      this.checks[item.passed ? "passed" : "failed"] += 1;
      if (!item.passed) this.failures.push({ stepId: step.id, stepName: step.name, message: `${name}: expected ${item.expected}, got ${item.actual}` });
      return item.passed;
    };
    const api = this.client;
    return {
      check,
      eq: (name, actual, expected) => check(name, actual === expected, expected, actual),
      truthy: (name, actual) => check(name, Boolean(actual), "truthy value", actual),
      money: (name, actual, expected, tolerance = 0) => check(name, moneyEquals(actual, expected, tolerance), expected, actual),
      includes: (name, values, expected) => check(name, Array.isArray(values) && values.includes(expected), `includes ${expected}`, values),
      skip: (reason) => { step.status = "skipped"; step.skipReason = reason; },
      get: (path, options) => api.get(path, options),
      post: (path, options) => api.post(path, options),
      put: (path, options) => api.put(path, options),
      patch: (path, options) => api.patch(path, options),
      delete: (path, options) => api.delete(path, options),
    };
  }

  check(call, name, passed, expected, actual) {
    const sensitive = /password|token|otp|secret/i.test(name);
    const item = { name, passed: Boolean(passed), expected: sensitive ? "***" : expected, actual: sensitive ? "***" : actual };
    call.checks.push(item);
    this.checks[item.passed ? "passed" : "failed"] += 1;
    if (!item.passed) this.failures.push({
      stepId: this.currentStep?.id || "00.00",
      stepName: this.currentStep?.name || "HTTP request",
      message: `${name}: expected ${item.expected}, got ${item.actual}`,
      call,
    });
  }

  addFailure(failure) {
    this.failures.push(failure);
  }

  recordCall(call) {
    this.calls.push(call);
    if (this.currentStep) this.currentStep.calls.push(call);
  }

  compareEndpointCatalog() {
    if (this.client.endpoints.length !== 105) {
      this.addFailure({ stepId: "00.02", stepName: "API coverage catalog", message: `Expected 105 catalog entries, found ${this.client.endpoints.length}` });
    }
  }

  printStep(step) {
    const mark = step.status === "passed" ? "✔" : step.status === "skipped" ? "↷" : "✘";
    console.log(`${mark} ${step.id} ${step.name}${step.skipReason ? ` — ${step.skipReason}` : ""}`);
    if (this.verbose) {
      for (const failure of this.failures.filter((item) => item.stepId === step.id)) console.log(`    └─ ${failure.message}`);
    }
  }
}
