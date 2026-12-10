import { forwardAuthRequest } from "@/lib/server/auth-routes";

export async function POST(request: Request): Promise<Response> {
  return forwardAuthRequest(request, "forgot-password");
}
