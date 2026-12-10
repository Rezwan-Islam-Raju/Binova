import { createSession } from "@/lib/server/auth-routes";

export async function POST(request: Request): Promise<Response> {
  return createSession(request, "register");
}
