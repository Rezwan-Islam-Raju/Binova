export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { getServerEnv } = await import("@/lib/server/env");
    getServerEnv();
  }
}
