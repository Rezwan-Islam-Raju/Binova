import { logout } from "@/lib/server/auth-routes";

export async function POST(request: Request): Promise<Response> {
  return logout(request);
}
