import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage({ params }: { params: { token: string } }) {
  return (
    <Card>
      <PageHeader
        title="Reset password"
        description="Choose a new secure password for your account."
      />
      <ResetPasswordForm token={params.token} />
      <p className="mt-6 text-center text-body-sm text-ink-muted">
        Remember your password?{" "}
        <Link href="/login" className="text-brand hover:text-brand-hover font-medium">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
