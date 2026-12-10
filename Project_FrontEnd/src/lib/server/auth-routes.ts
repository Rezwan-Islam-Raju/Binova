import "server-only";
import { getServerEnv } from "@/lib/server/env";
import { originError } from "@/lib/server/origin";
import {
  clearResetToken,
  clearSession,
  getResetToken,
  getToken,
  setResetToken,
  setSession,
} from "@/lib/server/session";

type TokenResponse = {
  access_token: string;
  expires_in: number;
  user: unknown;
};

function isTokenResponse(value: unknown): value is TokenResponse {
  if (!value || typeof value !== "object") return false;
  return (
    "access_token" in value &&
    typeof value.access_token === "string" &&
    value.access_token.length > 0 &&
    "expires_in" in value &&
    typeof value.expires_in === "number" &&
    value.expires_in > 0 &&
    "user" in value
  );
}

async function requestBody(request: Request): Promise<{ body?: string; error?: Response }> {
  try {
    const body = await request.text();
    JSON.parse(body);
    return { body };
  } catch {
    return {
      error: Response.json({ error: { code: "invalid_json", message: "A valid JSON body is required." } }, { status: 400 }),
    };
  }
}

function copyResponse(response: Response): Response {
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/json",
    },
  });
}

async function postBackend(path: string, body: string, token?: string): Promise<Response> {
  const { backendApiUrl } = getServerEnv();
  const headers = new Headers({ "content-type": "application/json", accept: "application/json" });
  if (token) headers.set("authorization", `Bearer ${token}`);

  try {
    return await fetch(`${backendApiUrl}/api/v1/auth/${path}`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error(`Binova auth request failed (${path}).`, error);
    return Response.json(
      { error: { code: "backend_unavailable", message: "The authentication service is unavailable." } },
      { status: 502 },
    );
  }
}

export async function createSession(request: Request, endpoint: "login" | "register"): Promise<Response> {
  const rejected = originError(request);
  if (rejected) return rejected;
  const parsed = await requestBody(request);
  if (parsed.error) return parsed.error;
  if (parsed.body === undefined) {
    return Response.json({ error: { code: "invalid_json", message: "A valid JSON body is required." } }, { status: 400 });
  }

  const response = await postBackend(endpoint, parsed.body);
  if (!response.ok) return copyResponse(response);

  let result: unknown;
  try {
    result = await response.json();
  } catch (error) {
    console.error(`Binova auth response was not valid JSON (${endpoint}).`, error);
    return Response.json(
      { error: { code: "invalid_backend_response", message: "The authentication service returned an invalid response." } },
      { status: 502 },
    );
  }
  if (!isTokenResponse(result)) {
    console.error(`Binova auth response is missing required fields (${endpoint}).`);
    return Response.json(
      { error: { code: "invalid_backend_response", message: "The authentication service returned an invalid response." } },
      { status: 502 },
    );
  }

  await setSession(result.access_token, result.expires_in);
  return Response.json({ user: result.user }, { status: response.status });
}

export async function forwardAuthRequest(request: Request, endpoint: string): Promise<Response> {
  const rejected = originError(request);
  if (rejected) return rejected;
  const parsed = await requestBody(request);
  if (parsed.error) return parsed.error;
  if (parsed.body === undefined) {
    return Response.json({ error: { code: "invalid_json", message: "A valid JSON body is required." } }, { status: 400 });
  }
  const response = await postBackend(endpoint, parsed.body);
  return copyResponse(response);
}

export async function verifyResetCode(request: Request): Promise<Response> {
  const rejected = originError(request);
  if (rejected) return rejected;
  const parsed = await requestBody(request);
  if (parsed.error) return parsed.error;
  if (parsed.body === undefined) {
    return Response.json({ error: { code: "invalid_json", message: "A valid JSON body is required." } }, { status: 400 });
  }
  const response = await postBackend("verify-otp", parsed.body);
  if (!response.ok) return copyResponse(response);

  let result: unknown;
  try {
    result = await response.json();
  } catch (error) {
    console.error("Binova OTP verification returned invalid JSON.", error);
    return Response.json(
      { error: { code: "invalid_backend_response", message: "The authentication service returned an invalid response." } },
      { status: 502 },
    );
  }
  if (
    !result ||
    typeof result !== "object" ||
    !("reset_token" in result) ||
    typeof result.reset_token !== "string" ||
    !("expires_in" in result) ||
    typeof result.expires_in !== "number" ||
    result.expires_in <= 0
  ) {
    console.error("Binova OTP verification response is missing required fields.");
    return Response.json(
      { error: { code: "invalid_backend_response", message: "The authentication service returned an invalid response." } },
      { status: 502 },
    );
  }

  await setResetToken(result.reset_token, result.expires_in);
  return Response.json({ expires_in: result.expires_in }, { status: response.status });
}

export async function resetPassword(request: Request): Promise<Response> {
  const rejected = originError(request);
  if (rejected) return rejected;
  const parsed = await requestBody(request);
  if (parsed.error) return parsed.error;
  if (parsed.body === undefined) {
    return Response.json({ error: { code: "invalid_json", message: "A valid JSON body is required." } }, { status: 400 });
  }
  const token = await getResetToken();
  if (!token) {
    return Response.json({ error: { code: "reset_expired", message: "Request a new password reset code." } }, { status: 401 });
  }

  const body = JSON.parse(parsed.body) as Record<string, unknown>;
  const response = await postBackend("reset-password", JSON.stringify({ ...body, reset_token: token }));
  if (response.ok) await clearResetToken();
  return copyResponse(response);
}

export async function logout(request: Request): Promise<Response> {
  const rejected = originError(request);
  if (rejected) return rejected;
  const token = await getToken();
  await clearSession();
  if (!token) return Response.json({ message: "Signed out." });

  const response = await postBackend("logout", "{}", token);
  return copyResponse(response);
}
