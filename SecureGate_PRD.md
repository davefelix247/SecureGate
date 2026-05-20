# SecureGate — Product Requirements Document

> **Tagline:** Authenticate right. From day one.

---

## 1. Overview

SecureGate is a standalone, production-ready authentication system built with Next.js 14. It implements the full auth lifecycle — sign up, email verification, login, password reset, and session management — following security best practices at every step. It serves as both a working product and a reference implementation of secure authentication patterns.

---

## 2. Problem Statement

Most student and junior-developer projects implement authentication as an afterthought: plain text passwords, no email verification, no rate limiting, error messages that leak whether an email is registered. SecureGate demonstrates what correct authentication looks like, built to a standard that would pass a professional security review.

---

## 3. Target User

Junior-to-mid developers and CS students building applications with authentication requirements who need a secure, well-documented reference implementation.

---

## 4. Core Features (MVP)

| # | Feature | Description |
|---|---------|-------------|
| 1 | **Sign Up** | Zod validation, bcrypt hash (12 rounds), save user, generate verification token, send verification email via Resend |
| 2 | **Login** | NextAuth Credentials provider, bcrypt.compare, emailVerified check, generic error messages |
| 3 | **Email Verification** | crypto.randomBytes(32) token, 15-min expiry, verification link via Resend, mark emailVerified on use, delete token after use, resend option |
| 4 | **Protected Dashboard** | NextAuth middleware, redirect if unauthenticated or email unverified |
| 5 | **Forgot Password** | Zod-validated email input, reset token with 1-hour expiry, send reset email. Return success even if email not found |
| 6 | **Password Reset** | Validate token, check expiry, hash new password (bcrypt 12 rounds), update user, delete used token |
| 7 | **Rate Limiting** | Max 5 attempts per IP per 10 min on login and forgot-password (Upstash slidingWindow) |
| 8 | **Logout** | Clean session destruction, redirect to login |
| 9 | **HTTP Security Headers** | X-Frame-Options, X-Content-Type-Options, Referrer-Policy |
| 10 | **Password Strength Indicator** | Sign Up form only. Weak / Fair / Strong based on length and character variety |

---

## 5. Out of Scope

- Social login (Google, GitHub, etc.)
- Multi-factor authentication
- Audit logs
- Admin panel
- Payment integration
- User profile editing
- Account deletion
- Session management UI
- Magic link login

---

## 6. Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Auth | NextAuth.js (Credentials provider) |
| ORM / DB | Prisma + PostgreSQL |
| Password Hashing | bcryptjs (12 salt rounds) |
| Email | Resend + React Email |
| Validation | Zod |
| Rate Limiting | Upstash Redis (@upstash/ratelimit) |
| Styling | Tailwind CSS |
| Deployment | Vercel |

---

## 7. Data Models

| Model | Key Fields |
|-------|------------|
| **User** | id (cuid), name?, email (unique), password (bcrypt hash), emailVerified?, createdAt |
| **VerificationToken** | identifier (user email), token (unique), expires (15 min) |
| **PasswordResetToken** | email, token (unique), expires (1 hour) |

---

## 8. User Flows

**Sign Up → Verify → Login → Dashboard:**
1. User submits sign-up form → account created, verification email sent
2. User clicks email link → email verified
3. User logs in → redirected to dashboard

**Forgot Password → Reset → Login:**
1. User submits forgot-password form → reset email sent (or silent success if email unknown)
2. User clicks reset link → submits new password → password updated
3. User logs in with new password

---

## 9. Page Structure

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Landing, redirect to /login |
| `/login` | Public | Email + password login |
| `/signup` | Public | Create account |
| `/verify-email/[token]` | Public | Confirm email address |
| `/forgot-password` | Public | Request password reset |
| `/reset-password/[token]` | Public | Submit new password |
| `/dashboard` | Protected + Verified | Authenticated user dashboard |

---

## 10. API Routes

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/signup` | Create account, send verification email |
| POST | `/api/verify-email` | Verify token, mark user verified |
| POST | `/api/forgot-password` | Generate reset token, send email |
| POST | `/api/reset-password` | Validate token, update password |
| POST | `/api/resend-verification` | Resend verification email |
| GET/POST | `/api/auth/[...nextauth]` | NextAuth handler |

---

## 11. Success Criteria

- [ ] All passwords stored as bcrypt hashes (`$2b$12$...`)
- [ ] Email verification required before dashboard access
- [ ] Generic login errors — never reveal which field was wrong
- [ ] Forgot-password returns success even for unknown emails
- [ ] Verification tokens expire after 15 minutes
- [ ] Reset tokens expire after 1 hour
- [ ] All tokens single-use (deleted after use)
- [ ] Rate limiting blocks 6th attempt within 10 minutes
- [ ] HTTP security headers present
- [ ] `.env.local` not in the repository
- [ ] Deployed and functional on Vercel
