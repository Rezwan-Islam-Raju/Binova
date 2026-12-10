import { AuthShell } from "@/components/layout/AuthShell";
import { RegisterForm } from "@/features/auth";

export default function RegisterPage() {
  return (
    <AuthShell
      brand={{
        eyebrow: "START IN SECONDS.",
        headline: "Open your shop on Binova.",
        lede: "Set up your store, add products with FIFO inventory, and start billing right away.",
      }}
      title="Open your shop."
      subtitle="Create your owner account to set up your business."
    >
      <RegisterForm />
    </AuthShell>
  );
}
