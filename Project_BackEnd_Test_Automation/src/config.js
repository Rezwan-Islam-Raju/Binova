import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const resolveFromRoot = (value) => path.resolve(root, value);

const args = process.argv.slice(2);
const onlyArg = args.find((arg) => arg.startsWith("--only="));

export const config = {
  root,
  baseUrl: (process.env.BASE_URL || "http://localhost:8000").replace(/\/+$/, ""),
  openApiFile: resolveFromRoot(process.env.OPENAPI_FILE || "../Project_Backend/docs/openapi.json"),
  fallbackOpenApiFile: resolveFromRoot("data/openapi.json"),
  otpSource: process.env.OTP_SOURCE || "docker",
  otpLogFile: resolveFromRoot(process.env.OTP_LOG_FILE || "reports/backend.log"),
  backendDir: resolveFromRoot(process.env.BACKEND_DIR || "../Project_Backend"),
  slowMs: Number(process.env.SLOW_MS || 1000),
  reportDir: resolveFromRoot(process.env.REPORT_DIR || "reports"),
  verbose: args.includes("--verbose"),
  only: onlyArg ? onlyArg.slice("--only=".length) : null,
};
