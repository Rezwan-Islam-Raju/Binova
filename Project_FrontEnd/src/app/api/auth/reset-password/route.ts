import { resetPassword } from "@/lib/server/auth-routes";

export async function POST(request: Request): Promise<Response> {
  return resetPassword(request);
}
