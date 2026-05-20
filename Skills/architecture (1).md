# Architecture Rules

These rules describe how SecureGate is structured. Every agent building features must follow this architecture without deviation.

## The Stack

SecureGate is a Next.js 14 App Router application written in TypeScript, backed by PostgreSQL through Prisma. Authentication is handled by NextAuth.js with the Credentials provider. Passwords are hashed with bcryptjs. Emails are sent via Resend with React Email templates. Rate limiting uses Upstash Redis. There is no separate backend. Everything lives in the Next.js app.

## Directory Layout

```
app/
├── (auth)/                        grouped auth pages, shared layout
│   ├── login/
│   │   └── page.tsx
│   ├── signup/
│   │   └── page.tsx
│   ├── verify-email/
│   │   └── [token]/
│   │       └── page.tsx
│   ├── forgot-password/
│   │   └── page.tsx
│   └── reset-password/
│       └── [token]/
│           └── page.tsx
├── (dashboard)/                   protected area, requires verified session
│   └── dashboard/
│       └── page.tsx
├── api/
│   ├── auth/
│   │   └── [...nextauth]/
│   │       └── route.ts           NextAuth handler
│   ├── signup/
│   │   └── route.ts               POST: validate, hash, create user, send verification email
│   ├── verify-email/
│   │   └── route.ts               POST: validate token, mark user verified, delete token
│   ├── forgot-password/
│   │   └── route.ts               POST: generate reset token, send reset email
│   ├── reset-password/
│   │   └── route.ts               POST: validate token, hash new password, delete token
│   └── resend-verification/
│       └── route.ts               POST: resend verification email if token expired
└── layout.tsx

components/
├── ui/                            Button, Input, PasswordInput, FormError, LoadingSpinner
├── auth/                          SignUpForm, LoginForm, ForgotPasswordForm, ResetPasswordForm
│                                  PasswordStrengthIndicator
└── shared/                        PageHeader, Card

lib/
├── db.ts                          Prisma client singleton
├── auth.ts                        NextAuth config (authOptions)
├── resend.ts                      Resend client + send helpers
├── tokens.ts                      generateToken(), saveVerificationToken(), saveResetToken()
├── rate-limit.ts                  Upstash rate limiter wrapper
├── env.ts                         Zod-validated environment variables
├── logger.ts                      Structured server-side logger
└── validators/
    ├── signup.ts                  Zod schema for sign up input
    ├── login.ts                   Zod schema for login input
    ├── forgot-password.ts         Zod schema for forgot password input
    └── reset-password.ts          Zod schema for reset password input

emails/
├── VerificationEmail.tsx          React Email template for email verification
└── PasswordResetEmail.tsx         React Email template for password reset

middleware.ts                      NextAuth middleware — protects /dashboard routes
prisma/
├── schema.prisma
└── migrations/

public/
```

## Page Routes

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Landing / redirect to login |
| `/login` | Public | Email + password login |
| `/signup` | Public | Create account |
| `/verify-email/[token]` | Public | Confirm email address |
| `/forgot-password` | Public | Request password reset |
| `/reset-password/[token]` | Public | Submit new password |
| `/dashboard` | Protected + Verified | Authenticated user dashboard |

## Data Models

```prisma
model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  password      String                        // bcrypt hash only, never plain text
  emailVerified DateTime?                     // null = unverified
  createdAt     DateTime  @default(now())
}

model VerificationToken {
  identifier    String                        // user email
  token         String    @unique
  expires       DateTime                      // 15 minutes from creation
}

model PasswordResetToken {
  email         String
  token         String    @unique
  expires       DateTime                      // 1 hour from creation
}
```

## Auth Flow

**Sign Up:**
1. POST /api/signup — validate with Zod, hash password (bcrypt, 12 rounds), create User
2. Generate verification token (crypto.randomBytes), save to VerificationToken with 15-min expiry
3. Send verification email via Resend
4. Redirect user to a "check your email" page

**Email Verification:**
1. User clicks link → GET /verify-email/[token]
2. Look up token in VerificationToken, check expiry
3. If valid: set User.emailVerified = now(), delete token, redirect to login
4. If expired/invalid: show error, offer resend option

**Login:**
1. NextAuth Credentials provider calls authorize()
2. Find user by email, compare password with bcryptjs.compare()
3. If emailVerified is null: reject with a message to check email
4. If credentials wrong: return generic error — never reveal which field was wrong
5. Rate limit: max 5 attempts per IP per 10 minutes

**Forgot Password:**
1. POST /api/forgot-password — validate email with Zod
2. Look up user — if not found, still return success (never confirm email existence)
3. If found: generate reset token, save to PasswordResetToken with 1-hour expiry, send email
4. Rate limit this endpoint

**Password Reset:**
1. User clicks link → GET /reset-password/[token]
2. POST /api/reset-password — validate token, check expiry
3. If valid: hash new password (bcrypt, 12 rounds), update User.password, delete token
4. Redirect to login

## Middleware

`middleware.ts` uses NextAuth's `withAuth` helper to protect all `/dashboard` routes. Unauthenticated requests redirect to `/login`. The middleware also checks `emailVerified` — a session without a verified email redirects to a "verify your email" page, not the dashboard.

## Rendering Rules

Auth pages (`/login`, `/signup`, etc.) are server components by default. Forms within them are client components — they need state for validation feedback, loading states, and password strength calculation.

The dashboard page is a server component that fetches session data server-side.

## Error Handling

All API route handlers return a consistent envelope:
- Success: `{ ok: true, data? }`
- Failure: `{ ok: false, error: { code, message } }`

Error messages returned to the client are generic and never reveal:
- Whether an email address is registered
- Whether the password or email was the wrong field
- Internal Prisma errors, stack traces, or DB structure

Log the full error server-side. Return a sanitised message to the client.

## What Not to Do

- Do not store plain text passwords under any circumstances
- Do not use Math.random() for token generation — use crypto.randomBytes
- Do not skip token expiry checks — always validate the `expires` field
- Do not confirm email existence in the forgot-password response
- Do not show different error messages for wrong email vs wrong password on the login form
- Do not protect routes only in the UI — middleware.ts is the enforcement layer
- Do not add features not in the brief (social login, MFA, audit logs, payments)
