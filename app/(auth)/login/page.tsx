import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <Card>
      <PageHeader
        title="Sign in to SecureGate"
        description="Welcome back! Please enter your details."
      />
      <LoginForm />
      <div className="mt-4 text-center">
        <Link href="/forgot-password" className="text-body-sm text-brand hover:text-brand-hover font-medium">
          Forgot your password?
        </Link>
      </div>
      <p className="mt-6 text-center text-body-sm text-ink-muted">
        Don't have an account?{" "}
        <Link href="/signup" className="text-brand hover:text-brand-hover font-medium">
          Sign up
        </Link>
      </p>
    </Card>
  );
}
