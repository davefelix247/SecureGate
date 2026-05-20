"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FormError } from "@/components/ui/FormError";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function VerifyEmailPage({ params }: { params: { token: string } }) {
  const [status, setStatus] = useState<"loading" | "success" | "expired" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const initialized = useRef(false);

  const [resendLoading, setResendLoading] = useState(false);
  const [resendError, setResendError] = useState("");
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    async function verifyToken() {
      try {
        const res = await fetch("/api/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: params.token }),
        });
        const data = await res.json();

        if (res.ok) {
          setStatus("success");
        } else {
          if (data.error?.code === "expired") {
            setStatus("expired");
          } else {
            setStatus("error");
            setErrorMessage(data.error?.message || "Invalid or used token.");
          }
        }
      } catch (err) {
        setStatus("error");
        setErrorMessage("An unexpected error occurred.");
      }
    }

    verifyToken();
  }, [params.token]);

  async function handleResend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResendLoading(true);
    setResendError("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;

    try {
      const res = await fetch("/api/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (res.ok) {
        setResendSuccess(true);
      } else {
        setResendError(data.error?.message || "Failed to resend verification email.");
      }
    } catch (err) {
      setResendError("An unexpected error occurred.");
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <Card>
      {status === "loading" && (
        <div className="flex flex-col items-center justify-center py-8">
          <LoadingSpinner className="h-8 w-8 text-brand mb-4" />
          <p className="text-body text-ink-muted">Verifying your email...</p>
        </div>
      )}

      {status === "success" && (
        <div className="text-center flex flex-col gap-4">
          <PageHeader title="Email Verified" description="Your email address has been successfully verified." />
          <Link href="/login" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand bg-brand text-white hover:bg-brand-hover h-10 px-4 py-2 w-full mt-4">
            Proceed to Login
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="text-center flex flex-col gap-4">
          <PageHeader title="Verification Failed" />
          <FormError message={errorMessage} />
          <Link href="/login" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand bg-brand text-white hover:bg-brand-hover h-10 px-4 py-2 w-full mt-4">
            Return to Login
          </Link>
        </div>
      )}

      {status === "expired" && (
        <div className="text-center flex flex-col gap-4">
          <PageHeader title="Link Expired" description="This verification link has expired." />
          
          {resendSuccess ? (
            <div className="flex flex-col gap-4">
              <p className="text-body text-success font-medium">
                If an account exists, a new verification link has been sent.
              </p>
              <Link href="/login" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand bg-brand text-white hover:bg-brand-hover h-10 px-4 py-2 w-full mt-4">
                Go to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleResend} className="flex flex-col gap-4 text-left">
              <FormError message={resendError} />
              
              <Input
                label="Email Address"
                name="email"
                type="email"
                placeholder="name@example.com"
                required
              />

              <div className="mt-2">
                <Button type="submit" fullWidth size="lg" isLoading={resendLoading}>
                  Resend Verification Link
                </Button>
              </div>

              <div className="text-center mt-2">
                <Link href="/login" className="text-body-sm text-brand hover:text-brand-hover font-medium">
                  Return to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      )}
    </Card>
  );
}
