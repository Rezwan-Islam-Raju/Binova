import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

/** স্ট্রাকচার ডকের সেকশন ৫: কে কাকে ইমপোর্ট করতে পারে */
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
    // কমন কম্পোনেন্ট কখনো কোনো ফিচার জানে না
    files: ["src/components/**", "src/hooks/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["@/features/**"], message: "কমন কোড ফিচার ইমপোর্ট করতে পারে না।" }] }],
    },
  },
  {
    // ফিচারের নিজের ফাইল নিজের ভেতরের অংশ ব্যবহার করতে পারে (relative import)
    files: ["src/features/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [featureInternals] }] },
  },
];

export default config;
