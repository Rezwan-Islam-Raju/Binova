import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

/** Structure doc section 5: who may import whom */
const featureInternals = {
  group: ["@/features/*/components/*", "@/features/*/api", "@/features/*/utils", "@/features/*/constants"],
  message: "অন্য ফিচারের ভেতরে ঢোকা নিষেধ; শুধু '@/features/<x>' (index.ts) বা পেজ থেকে 'server/queries' ব্যবহার করুন।",
};

const config = [
  { ignores: [".next/**", "node_modules/**", "playwright-report/**", "test-results/**", "src/types/api.ts", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-imports": ["error", { patterns: [featureInternals] }],
    },
  },
  {
    // Shared components never know about any feature
    files: ["src/components/**", "src/hooks/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["@/features/**"], message: "কমন কোড ফিচার ইমপোর্ট করতে পারে না।" }] }],
    },
  },
  {
    // A feature's own files may use its internals (relative import)
    files: ["src/features/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [featureInternals] }] },
  },
];

export default config;
