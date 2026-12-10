import { verifyResetCode } from "@/lib/server/auth-routes";

export async function POST(request: Request): Promise<Response> {
  return verifyResetCode(request);
}
