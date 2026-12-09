import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { readOtp } from "../src/otp.js";

test("reads the latest OTP for an email from a local log file", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "binova-otp-"));
  const logFile = path.join(directory, "backend.log");
  const email = "sumon+test@example.com";
  await writeFile(
    logFile,
    [
      `[DEV EMAIL] to=${email} subject=Your Stock-Bin password reset code`,
      "Your Stock-Bin verification code is 1234.",
      `[DEV EMAIL] to=${email} subject=Your Stock-Bin password reset code`,
      "Your Stock-Bin verification code is 9876.",
    ].join("\n"),
    "utf8",
  );

  try {
    assert.equal(await readOtp({ email, source: "file", logFile }), "9876");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("does not return an OTP for a different email", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "binova-otp-"));
  const logFile = path.join(directory, "backend.log");
  await writeFile(logFile, "[DEV EMAIL] to=other@example.com\nverification code is 1234", "utf8");

  try {
    await assert.rejects(
      readOtp({ email: "sumon@example.com", source: "file", logFile }),
      /Could not find a recent OTP log entry/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("reads a local PowerShell UTF-16 log", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "binova-otp-"));
  const logFile = path.join(directory, "backend.log");
  const email = "sumon@example.com";
  const log = `[DEV EMAIL] to=${email} subject=Your Stock-Bin password reset code\nAt line 2 char 138\nYour Stock-Bin verification code is 5084.`;
  await writeFile(logFile, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(log, "utf16le")]));

  try {
    assert.equal(await readOtp({ email, source: "file", logFile }), "5084");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
