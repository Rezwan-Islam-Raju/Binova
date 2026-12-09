import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function decodeLog(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) {
    return buffer.subarray(2).toString("utf16le");
  }
  if (buffer[0] === 0xfe && buffer[1] === 0xff) {
    const bytes = Buffer.from(buffer.subarray(2));
    for (let index = 0; index + 1 < bytes.length; index += 2) {
      [bytes[index], bytes[index + 1]] = [bytes[index + 1], bytes[index]];
    }
    return bytes.toString("utf16le");
  }

  let oddByteNulls = 0;
  for (let index = 1; index < buffer.length; index += 2) {
    if (buffer[index] === 0) oddByteNulls += 1;
  }
  return oddByteNulls > buffer.length / 8 ? buffer.toString("utf16le") : buffer.toString("utf8");
}

export async function readOtp({ backendDir, email, source = "docker", logFile }) {
  let log;
  if (source === "file") {
    if (!logFile) throw new Error("OTP_LOG_FILE is required when OTP_SOURCE=file");
    log = decodeLog(await readFile(logFile));
  } else if (source === "docker") {
    const { stdout, stderr } = await execFileAsync("docker", ["compose", "logs", "--no-color", "api"], {
      cwd: backendDir,
      timeout: 15000,
      maxBuffer: 2 * 1024 * 1024,
    });
    log = `${stdout}\n${stderr}`;
  } else {
    throw new Error(`Unsupported OTP_SOURCE "${source}". Use "docker", "file" or "skip".`);
  }

  const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...log.matchAll(new RegExp(
    `${escapedEmail}[\\s\\S]{0,4096}?verification code is\\s+(\\d{4})`,
    "gi",
  ))];
  const otp = matches.at(-1)?.[1];
  if (!otp) throw new Error(`Could not find a recent OTP log entry for ${email}`);
  return otp;
}
