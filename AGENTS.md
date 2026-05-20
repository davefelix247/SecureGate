# AGENTS.md — SecureGate

This file is the entry point for any AI agent working on the SecureGate codebase. Read this first, then load the rule files in `Skills/` before taking any action.

## What SecureGate Is

SecureGate is a standalone, production-ready authentication system. One job: identity and access management done correctly. Users can sign up, verify their email, log in, reset their password, and access a protected dashboard. That is the whole product. It is not a flow builder, not a threat simulator, not a security scanner. Every feature decision should be measured against one question: does this make the authentication system more secure and more usable?

## Who We Are Building For

Junior-to-mid developers and CS students who need a reference implementation of secure authentication. They understand code but may not know why bcrypt uses 12 salt rounds, why forgot-password should return success even for unknown emails, or how token expiry prevents replay attacks. SecureGate demonstrates these patterns correctly.

## Tech Stack

- Next.js 14 (App Router) with React and TypeScript
- PostgreSQL for the database
- Prisma as the ORM
- NextAuth.js for authentication (Credentials provider)
- bcryptjs for password hashing (12 salt rounds)
- Resend + React Email for transactional emails
- Zod for server-side input validation
- Upstash Redis for rate limiting (@upstash/ratelimit)
- Tailwind CSS for styling
- Vercel for deployment

## Project Structure

```
securegate/
├── AGENTS.md                      (this file)
├── Skills/                        (rules, skills, and workflows)
│   ├── architecture.md
│   ├── code-style.md
│   ├── design-system.md
│   ├── security.md
│   └── engineering-principles.md
├── app/
│   ├── (auth)/                    auth pages: login, signup, verify, reset
│   ├── (dashboard)/               protected dashboard
│   ├── api/                       API route handlers
│   └── layout.tsx                 root layout
├── components/
│   ├── ui/                        Button, Input, PasswordInput, FormError, LoadingSpinner
│   ├── auth/                      SignUpForm, LoginForm, ForgotPasswordForm, ResetPasswordForm
│   └── shared/                    PageHeader, Card
├── lib/
│   ├── db.ts                      Prisma client singleton
│   ├── auth.ts                    NextAuth config (authOptions)
│   ├── resend.ts                  Resend client + send helpers
│   ├── tokens.ts                  Token generation, password hashing, expiry constants
│   ├── rate-limit.ts              Upstash rate limiter wrapper
│   ├── env.ts                     Zod-validated environment variables
│   ├── logger.ts                  Structured server-side logger
│   ├── types.ts                   ApiSuccess, ApiFailure, ApiResponse
│   └── validators/                Zod schemas for each API route
├── emails/                        React Email templates
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── middleware.ts                  NextAuth middleware — protects /dashboard
```

## How to Use These Files

**Rule files in `Skills/` are always in effect.** Read all five before starting any task:
- `architecture.md` — directory layout, data models, auth flows, rendering rules
- `code-style.md` — naming, TypeScript conventions, constants, error handling
- `design-system.md` — colors, typography, component specs, form layout
- `security.md` — passwords, tokens, rate limiting, email enumeration prevention
- `engineering-principles.md` — SOLID, Murphy's Law, YAGNI, Kerckhoffs's, Gall's Law

Do not override them without explicit permission from the developer.

## Non-Negotiables

1. NextAuth.js with Credentials provider is the auth layer. Do not build a custom session system.
2. All passwords hashed with bcrypt (12 salt rounds). Never store plain text.
3. All tokens generated with `crypto.randomBytes(32)`. Never use `Math.random()`.
4. Verification tokens expire in 15 minutes. Reset tokens expire in 1 hour.
5. Tokens are single-use — delete after use or expiry.
6. Login errors are generic: "Invalid email or password." Never reveal which field was wrong.
7. Forgot-password returns success even if the email is not registered. Never confirm email existence.
8. Rate limiting on login and forgot-password: max 5 attempts per IP per 10 minutes.
9. `emailVerified` check in middleware — a session alone is not enough for dashboard access.
10. Sensitive data (API keys, DB URL, NextAuth secret) lives in environment variables, validated at boot.
11. Resend is the email provider. React Email for templates.
12. No features beyond what is in the brief: no social login, no MFA, no admin panel, no audit logs.

## When in Doubt

Ask the developer. Do not guess at NextAuth configuration, token logic, or security decisions. Small guesses in auth systems create vulnerabilities that are hard to trace.
