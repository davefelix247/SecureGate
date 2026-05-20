import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { SignUpForm } from "@/components/auth/SignUpForm";

export default function SignUpPage() {
  return (
    <Card>
      <PageHeader
        title="Create an account"
        description="Enter your details to get started."
      />
      <SignUpForm />
      <p className="mt-6 text-center text-body-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-brand hover:text-brand-hover font-medium">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
