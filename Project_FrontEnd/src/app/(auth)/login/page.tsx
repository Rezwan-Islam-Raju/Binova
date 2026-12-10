import { AuthShell } from "@/components/layout/AuthShell";
import { LoginForm } from "@/features/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; session?: string; reset?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      brand={{
        eyebrow: "YOUR SHOP. IN SYNC.",
        headline: "Good business starts here.",
        lede: "Every sale, every stock layer, every customer balance—all in one place.",
      }}
      title="Welcome back."
      subtitle="Sign in to pick up where you left off."
    >
      <LoginForm
        nextPath={params.next}
        sessionExpired={params.session === "expired"}
        passwordReset={params.reset === "1"}
      />
    </AuthShell>
  );
}
