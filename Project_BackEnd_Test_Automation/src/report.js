import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { utcRunFolder } from "./dates.js";

function endpointRows(client) {
  return client.endpoints.map((endpoint) => {
    const calls = client.calls.filter((call) => call.endpoint?.id === endpoint.id);
    const statuses = [...new Set(calls.map((call) => call.status).filter((status) => status !== null))].sort();
    const durations = calls.map((call) => call.durationMs).filter(Number.isFinite);
    const failures = calls.flatMap((call) => call.checks.filter((check) => !check.passed));
    return {
      ...endpoint,
      count: calls.length,
      statuses,
      averageMs: durations.length ? Math.round(durations.reduce((sum, duration) => sum + duration, 0) / durations.length) : null,
      maxMs: durations.length ? Math.max(...durations) : null,
      result: calls.length === 0 ? "untested" : failures.length ? "failed" : "passed",
    };
  });
}

function markdownReport(data) {
  const { config, startedAt, finishedAt, endpoints, runner, client } = data;
  const elapsed = Math.round(finishedAt - startedAt);
  const passedApis = endpoints.filter((item) => item.result === "passed").length;
  const failedApis = endpoints.filter((item) => item.result === "failed").length;
  const untestedApis = endpoints.filter((item) => item.result === "untested").length;
  const lines = [
    "# Binova Backend API Automation Report",
    "",
    `- Server: \`${config.baseUrl}\``,
    `- Environment: ${runner.context?.health?.environment || "unknown"}`,
    `- Application: ${runner.context?.health?.app || client.contract?.info?.title || "unknown"}`,
    `- Version: ${runner.context?.health?.version || client.contract?.info?.version || "unknown"}`,
    `- Started: ${startedAt.toISOString()}`,
    `- Duration: ${elapsed} ms`,
    `- Demo business: ${runner.context?.adminEmail || "not registered"}`,
    "",
    "## Summary",
    "",
    "| Metric | Total | Passed | Failed | Skipped / untested |",
    "|---|---:|---:|---:|---:|",
    `| API operations | ${endpoints.length} | ${passedApis} | ${failedApis} | ${untestedApis} |`,
    `| Steps | ${runner.steps.length} | ${runner.steps.filter((step) => step.status === "passed").length} | ${runner.steps.filter((step) => step.status === "failed").length} | ${runner.steps.filter((step) => step.status === "skipped").length} |`,
    `| Checks | ${runner.checks.passed + runner.checks.failed} | ${runner.checks.passed} | ${runner.checks.failed} | 0 |`,
    "",
    `**Verdict:** ${failedApis || untestedApis || runner.failures.length ? `Issues found (${runner.failures.length} failure(s), ${untestedApis} untested API(s)) ❌` : "All tested API operations passed ✅"}`,
    "",
    "## API matrix",
    "",
    "| # | Method | Path | Result | Calls | Status codes | Avg ms | Max ms |",
    "|---:|---|---|---|---:|---|---:|---:|",
    ...endpoints.map((item) =>
      `| ${item.id} | ${item.method} | \`${item.path}\` | ${item.result === "passed" ? "✅" : item.result === "failed" ? "❌" : "⚠ untested"} | ${item.count} | ${item.statuses.join(", ") || "—"} | ${item.averageMs ?? "—"} | ${item.maxMs ?? "—"} |`,
    ),
    "",
    "## Steps",
    "",
    ...runner.steps.map((step) => `- ${step.status === "passed" ? "✅" : step.status === "skipped" ? "↷" : "❌"} **${step.id} ${step.name}**${step.skipReason ? ` — ${step.skipReason}` : ""}`),
    "",
    "## Failures",
    "",
  ];
  if (!runner.failures.length) lines.push("No failures.");
  for (const failure of runner.failures) {
    lines.push(`### ${failure.stepId} ${failure.stepName}`, "", failure.message);
    if (failure.call) {
      lines.push("", `- Request: \`${failure.call.method} ${failure.call.url}\``, `- Status: ${failure.call.status ?? "network error"}`);
      if (failure.call.request?.body !== undefined) lines.push(`- Request body: \`${JSON.stringify(failure.call.request.body).slice(0, 2000)}\``);
      if (failure.call.response) lines.push(`- Response: \`${JSON.stringify(failure.call.response).slice(0, 2000)}\``);
    }
    lines.push("");
  }
  lines.push("## Warnings", "");
  lines.push(...(client.warnings.length ? client.warnings.map((warning) => `- ${warning}`) : ["No warnings."]));
  if (runner.context?.dashboardSummary) {
    const actual = runner.context.dashboardSummary;
    const expected = runner.context.expectedDashboard || {};
    lines.push("", "## Business summary", "", "| Metric | Expected | Server value |", "|---|---:|---:|");
    for (const key of [
      "sales", "vat_collected", "revenue", "cost_of_goods", "gross_profit", "returns",
      "wastage_loss", "expenses", "net_profit", "completed_invoices", "draft_invoices",
      "customers", "customer_due",
    ]) {
      lines.push(`| ${key} | ${expected[key] ?? "—"} | ${actual[key] ?? "—"} |`);
    }
  }
  lines.push("", "## Skipped steps", "");
  lines.push(...(runner.skips.length ? runner.skips.map((item) => `- ${item.stepId} ${item.stepName}: ${item.reason}`) : ["No skipped steps."]));
  return `${lines.join("\n")}\n`;
}

export async function writeReports({ runner, client, config, startedAt, finishedAt }) {
  const endpoints = endpointRows(client);
  const data = {
    server: config.baseUrl,
    environment: runner.context?.health?.environment || null,
    application: runner.context?.health?.app || client.contract?.info?.title || null,
    contract: client.contract ? { title: client.contract.info?.title, version: client.contract.info?.version } : null,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: Math.round(finishedAt - startedAt),
    demoBusinessEmail: runner.context?.adminEmail || null,
    summary: {
      apiTotal: endpoints.length,
      apiPassed: endpoints.filter((item) => item.result === "passed").length,
      apiFailed: endpoints.filter((item) => item.result === "failed").length,
      apiUntested: endpoints.filter((item) => item.result === "untested").length,
      steps: runner.steps,
      checks: runner.checks,
      failures: runner.failures,
      warnings: [...client.warnings, ...runner.warnings],
      skips: runner.skips,
    },
    endpoints,
    calls: client.calls,
    businessSummary: runner.context?.dashboardSummary
      ? { expected: runner.context.expectedDashboard || null, actual: runner.context.dashboardSummary }
      : null,
  };
  const runDir = path.join(config.reportDir, utcRunFolder(startedAt));
  await mkdir(runDir, { recursive: true });
  const markdown = markdownReport({ config, startedAt, finishedAt, endpoints, runner, client });
  const json = `${JSON.stringify(data, null, 2)}\n`;
  const markdownPath = path.join(config.reportDir, "latest.md");
  const jsonPath = path.join(config.reportDir, "latest.json");
  await Promise.all([
    writeFile(markdownPath, markdown, "utf8"),
    writeFile(jsonPath, json, "utf8"),
    writeFile(path.join(runDir, "report.md"), markdown, "utf8"),
    writeFile(path.join(runDir, "report.json"), json, "utf8"),
  ]);
  return { markdownPath, jsonPath };
}
