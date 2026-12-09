import { config } from "./src/config.js";
import { ApiClient } from "./src/client.js";
import { endpointCatalog } from "./src/endpoints.js";
import { Runner } from "./src/runner.js";
import { writeReports } from "./src/report.js";
import { suites } from "./suites/index.js";
import { ctx } from "./data/context.js";

const startedAt = new Date();
const runner = new Runner({ verbose: config.verbose });
runner.context = ctx;
const client = new ApiClient({ config, runner, endpoints: endpointCatalog });
runner.setClient(client);

try {
  await client.loadContract();
} catch (error) {
  runner.addFailure({
    stepId: "00.01",
    stepName: "OpenAPI কন্ট্রাক্ট লোড",
    message: `OpenAPI contract unavailable: ${error.message}`,
  });
}

if (client.contract) {
  runner.compareEndpointCatalog();
}

const only = config.only;
const targetIndex = only ? suites.findIndex((suite) => suite.tags.includes(only)) : -1;
const selected = only ? suites.slice(0, targetIndex + 1) : suites;
if (only && targetIndex < 0) {
  console.error(`Unknown suite "${only}". Available: ${suites.flatMap((suite) => suite.tags).join(", ")}`);
  process.exitCode = 1;
} else {
  for (const suite of selected) {
    if (runner.unreachable) break;
    await suite.run(runner, client);
  }
}

const report = await writeReports({
  runner,
  client,
  config,
  startedAt,
  finishedAt: new Date(),
});

console.log(`\nReports: ${report.markdownPath} | ${report.jsonPath}`);
if (runner.unreachable) {
  process.exitCode = 2;
} else if (runner.failures.length > 0) {
  process.exitCode = 1;
}
