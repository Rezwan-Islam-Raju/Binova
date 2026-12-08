import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // /uploads/... (লোগো, ছবি) rewrite নয়, app/uploads/[...path]/route.ts:
  // rewrite বিল্ডের সময় ঠিকানা বসিয়ে দেয়, route handler চালানোর সময় env পড়ে (একই ইমেজ সব জায়গায়)
};

export default nextConfig;
