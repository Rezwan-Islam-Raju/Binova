export type ServerEnv = {
  backendApiUrl: string;
  sessionCookieSecure: boolean;
};

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;

  const backendApiUrl = process.env.BACKEND_API_URL?.trim();
  if (!backendApiUrl) {
    throw new Error("BACKEND_API_URL is required for server-side backend requests.");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(backendApiUrl);
  } catch {
    throw new Error("BACKEND_API_URL must be an absolute HTTP(S) URL.");
  }
  if (!["http:", "https:"].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
    throw new Error("BACKEND_API_URL must be an absolute HTTP(S) URL without credentials.");
  }

  const secureValue = process.env.SESSION_COOKIE_SECURE ?? (process.env.NODE_ENV === "production" ? "true" : "false");
  if (secureValue !== "true" && secureValue !== "false") {
    throw new Error("SESSION_COOKIE_SECURE must be either true or false.");
  }

  cached = {
    backendApiUrl: backendApiUrl.replace(/\/+$/, ""),
    sessionCookieSecure: secureValue === "true",
  };
  return cached;
}
