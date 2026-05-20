# Security Rules

SecureGate is an authentication system. Security is not a feature — it is the entire product. Every agent working on this codebase must follow these rules without exception. Murphy's Law is watching: anything that can go wrong in an auth system will go wrong.

## Passwords

**Never store plain text passwords.** Ever. Under any circumstance.

Hash all passwords with bcrypt via `bcryptjs`:

```ts
import bcrypt from 'bcryptjs';

// Hashing (on sign up and password reset)
const hashed = await bcrypt.hash(password, SALT_ROUNDS); // SALT_ROUNDS = 12

// Comparing (on login)
const isMatch = await bcrypt.compare(plainTextPassword, hashedPassword);
```

Salt rounds must be 12. This is set in `lib/tokens.ts` as `SALT_ROUNDS = 12` and imported everywhere. Never hardcode the number inline — it must be easy to find and change in one place.

bcrypt is intentionally slow. This is by design. Do not try to optimise it. The slowness is what makes brute force expensive.

Never log passwords, never return them in API responses, never include them in error messages.

## Token Generation

All security tokens (email verification, password reset) must be generated with Node's built-in `crypto` module:

```ts
import crypto from 'crypto';

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}
```

Never use `Math.random()` for tokens. It is not cryptographically secure.

## Token Expiry

Every token has a hard expiry. Check it on every use:

```ts
if (token.expires < new Date()) {
  // Delete the expired token
  await db.verificationToken.delete({ where: { token: token.token } });
  // Return error — do not process
}
```

- Verification tokens: 15 minutes (`VERIFICATION_TOKEN_EXPIRY_MS = 15 * 60 * 1000`)
- Reset tokens: 1 hour (`RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000`)

Delete the token after it is used or found to be expired. Tokens are single-use. Do not reuse them.

## Email Enumeration Prevention

The forgot-password endpoint must never reveal whether an email address is registered. Return the same success response regardless:

```ts
// CORRECT
const user = await db.user.findUnique({ where: { email } });
if (!user) {
  // Do not return an error. Return success.
  return NextResponse.json({ ok: true });
}
// proceed with token generation and email send
```

If the response differs based on whether the email exists, an attacker can enumerate all registered emails by probing the endpoint. This is a privacy and security violation.

The same principle applies to login error messages. Do not say "email not found" or "wrong password" — say "Invalid email or password" for both cases.

## Rate Limiting

Apply rate limiting to:
- `POST /api/auth/signin` (login) — max 5 attempts per IP per 10 minutes
- `POST /api/forgot-password` — max 5 attempts per IP per 10 minutes

Use Upstash Redis via `@upstash/ratelimit`:

```ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(LOGIN_MAX_ATTEMPTS, `${LOGIN_WINDOW_SECONDS}s`),
});

const { success } = await ratelimit.limit(ip);
if (!success) {
  return NextResponse.json(
    { ok: false, error: { code: 'rate_limited', message: 'Too many attempts. Please try again later.' } },
    { status: 429 }
  );
}
```

Rate limit by IP address. Get the IP from the request headers (`x-forwarded-for` on Vercel).

## Session Security

NextAuth session cookies must have:
- `httpOnly: true`
- `secure: true` in production
- `sameSite: 'lax'`

Set `NEXTAUTH_SECRET` to a strong random value (at least 32 characters). Rotate it if it is ever exposed.

## Email Verification Enforcement

A session alone is not sufficient to access `/dashboard`. The user's `emailVerified` field must be non-null. Enforce this in middleware:

```ts
// middleware.ts
export default withAuth({
  callbacks: {
    authorized({ token }) {
      return !!token && !!token.emailVerified;
    },
  },
});
```

A user who signed up but never verified their email cannot access the dashboard, even if they have a valid session.

## HTTP Security Headers

Set these in `next.config.js`:

```js
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'NOSNIFF' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];
```

## Input Validation

Every API route validates its input with Zod before touching the database. No exceptions.

```ts
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const result = schema.safeParse(body);
if (!result.success) {
  return NextResponse.json(
    { ok: false, error: { code: 'invalid_input', message: 'Check your input.' } },
    { status: 400 }
  );
}
```

The error message returned to the client never describes the specific validation failure in detail — do not tell an attacker which field failed or why.

## Environment Variables

Required variables — validated at boot in `lib/env.ts` using Zod:

```
DATABASE_URL
NEXTAUTH_SECRET
NEXTAUTH_URL
RESEND_API_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
```

If any variable is missing, the app refuses to start. Never run in a half-configured state.

Never prefix secrets with `NEXT_PUBLIC_`. That exposes them to the browser.

## SQL Injection

All database access goes through Prisma. Never use `$queryRawUnsafe`. Never concatenate strings into queries.

## What to Test Before Shipping

Try to break it yourself:
- Submit the login form with wrong credentials 6 times — confirm rate limiting blocks attempt 6
- Click a verification link after 15 minutes — confirm it shows an expired error
- Click a password reset link after 1 hour — confirm it shows an expired error
- Try accessing `/dashboard` in an incognito window — confirm redirect to `/login`
- Sign up but do not verify email, then try to log in — confirm dashboard is blocked
- Submit the forgot-password form with an email that does not exist — confirm success message still shows
- Check the database — confirm all passwords start with `$2b$` (bcrypt hash)
- Check the GitHub repo — confirm `.env.local` is not committed
