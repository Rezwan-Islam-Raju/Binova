import { AuthShell } from "@/components/layout/AuthShell";
import { ForgotPasswordFlow } from "@/features/auth";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      brand={{
        eyebrow: "ACCOUNT RECOVERY.",
        headline: "Get back into your workspace.",
        lede: "We’ll send a 4-digit verification code to your registered email address.",
      }}
      title="Reset your password."
      subtitle="Enter your email, verify the 4-digit code, and choose a new password."
    >
      <ForgotPasswordFlow />
    </AuthShell>
  );
}
