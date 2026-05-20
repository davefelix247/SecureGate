"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";

export function SignUpForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [password, setPassword] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const passwordValue = formData.get("password") as string;

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password: passwordValue }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "An error occurred");
      } else {
        setSuccess(true);
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center">
        <h3 className="text-h2 text-ink mb-2">Check your email</h3>
        <p className="text-body text-ink-muted">
          We've sent a verification link. Please verify your email to continue.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormError message={error} />
      
      <Input
        label="Name"
        name="name"
        type="text"
        autoComplete="name"
        required
      />

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      
      <PasswordInput
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <PasswordStrengthIndicator password={password} />

      <div className="mt-2">
        <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
          Create account
        </Button>
      </div>
    </form>
  );
}
