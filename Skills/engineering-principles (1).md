# Engineering Principles Rules

These rules encode the software engineering laws that govern how SecureGate is built. Every agent must apply them to every task. They are not optional — they are the standard of quality this codebase is held to.

---

## 1. SOLID Principles

### Single Responsibility (S)
Every file, function, and component does one thing.

- `lib/tokens.ts` generates and saves tokens only. It does not send emails.
- `lib/resend.ts` sends emails only. It does not generate tokens or touch the database.
- `lib/rate-limit.ts` checks rate limits only. It does not handle auth logic.
- API route handlers validate input, call lib/ functions, return responses. They do not contain business logic inline.
- Form components render and collect input. They do not contain hashing or token logic.

If a route handler is longer than ~30 lines of logic, it is doing too much. Move the logic to `lib/`.

### Open/Closed (O)
Code is open for extension, closed for modification. Adding a new token type (e.g. magic link) should require adding a new function in `lib/tokens.ts` — not rewriting existing token functions.

### Liskov Substitution (L)
Components that share a props interface are interchangeable. If two form components both accept an `onSubmit` prop, both must handle the same signature.

### Interface Segregation (I)
Components receive only the props they need. Do not pass the full User object to a component that only needs the email address.

### Dependency Inversion (D)
Route handlers depend on abstractions in `lib/`, not on infrastructure directly.

- Route handlers do not import `@prisma/client` — they import `db` from `lib/db.ts`
- Route handlers do not instantiate `new Resend()` — they call functions from `lib/resend.ts`
- Route handlers do not call `bcrypt` directly — they call helpers from `lib/tokens.ts`

If adding a new email provider requires changing a route handler, Dependency Inversion has been violated. Only `lib/resend.ts` should need to change.

---

## 2. Murphy's Law

*Anything that can go wrong in an auth system will go wrong.*

Applied to SecureGate specifically:

| What can go wrong | How SecureGate handles it |
|---|---|
| Bot makes 10,000 login attempts | Rate limiting: max 5 per IP per 10 minutes |
| User clicks an expired verification link | Token expiry check + clear error + resend option |
| User clicks a used reset link | Token deleted on use — second click returns not found |
| Two requests arrive simultaneously for the same token | Prisma unique constraint on token field prevents duplicates |
| Resend API is down | Error is caught and logged; user sees a helpful message |
| NEXTAUTH_SECRET is not set | `lib/env.ts` validation crashes the app at boot, not at runtime |
| User manually deletes session cookie | Middleware redirects to login — no crash |
| Attacker probes forgot-password to find registered emails | Same success response regardless of whether email exists |
| Client sends a manipulated request body | Zod validation rejects it before it reaches the database |
| bcrypt is bypassed | It cannot be — passwords are always hashed before saving, always compared with bcrypt.compare |

### Murphy's Law Checklist

Before shipping any auth feature:

- [ ] What happens if the database is unavailable?
- [ ] What happens if Resend fails to send the email?
- [ ] What happens if the token is expired?
- [ ] What happens if the same token is used twice?
- [ ] What happens if the rate limit is hit?
- [ ] What happens if the session cookie is missing or tampered with?
- [ ] What happens if a required environment variable is missing?
- [ ] What happens if the request body is malformed?

If any answer is "the app crashes" or "we don't know," fix it before shipping.

---

## 3. YAGNI — You Aren't Gonna Need It

SecureGate's scope is fixed. The following are explicitly out of scope and must not be built:

- Social login (Google, GitHub, Twitter)
- Multi-factor authentication
- Audit logs
- Admin panel
- Payment integration
- User profile editing
- Account deletion
- Session management UI
- Magic link login

If a task involves any of the above, stop. Do not build it. It is not in the brief.

Signs of YAGNI violations to watch for:
- Unused components defined but never imported
- API routes with no UI caller
- Utility functions exported but never called
- Type definitions declared but never referenced
- Commented-out code blocks
- Duplicate implementations of the same helper

### YAGNI Audit Prompts

Run this when the codebase starts to feel heavy:

> "Define and explain the YAGNI law in software engineering."

Then:

> "Using the YAGNI law, audit my codebase for bloat."

Delete everything identified. No exceptions.

---

## 4. Kerckhoffs's Principle

*Security must not depend on the secrecy of the design — only on the secrecy of the key.*

Applied to SecureGate:

- The security of password storage does not come from hiding the hashing algorithm. It comes from bcrypt's strength and the salt rounds configuration.
- The security of session management does not come from obscuring NextAuth's internals. It comes from the strength of `NEXTAUTH_SECRET`.
- The security of tokens does not come from hiding the generation logic. It comes from the 32 bytes of cryptographic randomness.

Do not rely on obscurity. If the entire codebase was public, the system would still be secure — because the secrets live in environment variables, not in the code.

---

## 5. Gall's Law

*A complex system that works evolved from a simple system that worked.*

The phases in the brief exist for a reason. Follow them in order:

1. Scaffold and schema — nothing else
2. Auth core — no email flows yet
3. Email verification — no password reset yet
4. Password reset — no rate limiting yet
5. Rate limiting and hardening — no UI polish yet
6. UI polish and deployment

Do not skip ahead. A broken phase 2 built on a shaky phase 1 is worse than a solid phase 1 alone. Complete and test each phase before starting the next.

---

## 6. The Audit Protocol

Run this full audit before final deployment.

### SOLID Audit
> "Define and explain the SOLID principles in software engineering."
> "Run an audit on the codebase against the SOLID principles and give me a report with a rating for each principle."

Target: 8/10 or higher on each. Watch for Dependency Inversion failures (direct Prisma/bcrypt/Resend imports in route handlers).

### Murphy's Law Audit
> "Define and explain Murphy's Law in software engineering."
> "Rate my codebase by Murphy's Law. Audit and rate my codebase by Murphy's Law."

Target: 8/10 or higher. Any identified gap is a guaranteed production failure.

### YAGNI Audit
> "Define and explain the YAGNI law in software engineering."
> "Using the YAGNI law, audit my codebase for bloat."

Remove everything identified.

---

## 7. The Standard

A distinction-level submission is one where you can open `REFLECTION.md` in front of a senior engineer and walk through every decision line by line. You know why you chose 12 salt rounds. You know what happens when a reset token expires. You know why the forgot-password endpoint returns success even when the email does not exist. You know which law told you to do each of those things.

That is the standard. Build to it.
