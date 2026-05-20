import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <Card>
      <PageHeader
        title="Forgot password?"
        description="No worries! Enter your email and we will send you a reset link."
      />
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-body-sm text-ink-muted">
        Remember your password?{" "}
        <Link href="/login" className="text-brand hover:text-brand-hover font-medium">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
