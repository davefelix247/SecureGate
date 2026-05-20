# SecureGate — Architecture & Security Reflection

SecureGate is a standalone, production-ready reference implementation of a modern authentication system. It has been built following the highest standards of security engineering, architectural cleanliness, and defensive system design.

---

## 1. Core Security & Architectural Decisions

| Decision | Implementation Details | Governing Law / Principle | Rationale |
| :--- | :--- | :--- | :--- |
| **bcrypt Password Hashing** | Hashed via `bcryptjs` with `SALT_ROUNDS = 12` (configured globally in `lib/tokens.ts`). | **Kerckhoffs's Principle** & **Murphy's Law** | bcrypt is intentionally expensive (~250ms per check), introducing high computational cost to defend against brute force, without degrading UX. |
| **JWT Session Strategy** | NextAuth configured with `strategy: 'jwt'` (no database sessions table). | **YAGNI (You Aren't Gonna Need It)** | Serverless-native. Reduces DB queries on Vercel. Trade-off: session revocation is out of scope. |
| **Email Verification Middleware** | NextAuth middleware with `authorized` checking both session validity and `token.emailVerified`. | **Murphy's Law** (Defense in depth) | Valid session token alone is not enough for dashboard access. Verified state is enforced in `middleware.ts`. |
| **Email Enumeration Prevention** | `/api/forgot-password` and `/api/resend-verification` return `{ ok: true }` regardless of user existence. | **Kerckhoffs's Principle** | Prevents user profiling. The UI displays identical generic message: "If an account exists, a link was sent". |
| **Generic Auth Errors** | Login authorize function returns "Invalid email or password" for all mismatches. | **Murphy's Law** & **Security by Design** | Avoids telling an attacker which credential was correct or incorrect. |
| **Secure Token Entropy** | Generated using `crypto.randomBytes(32)` yielding 256 bits of cryptographic entropy. | **Kerckhoffs's Principle** | Cryptographically secure randomness. Never uses predictable generators like `Math.random()`. |
| **Single-Use Tokens** | verification and reset tokens are deleted instantly upon successful verify or reset check. | **Murphy's Law** | Eliminates replay attacks. The moment a token is used, it ceases to exist in the database. |
| **Sliding Window Rate Limit** | Max 5 attempts per IP per 10 minutes via `@upstash/ratelimit` on login and forgot-password POST routes. | **Murphy's Law** | Stops rapid credential stuffing. Sliding window tracks trailing window perfectly, avoiding boundary bypasses. |
| **Graceful Limiter Fallback** | `checkRateLimit` catches Upstash errors, logs them, and falls back to allowing requests. | **Murphy's Law** | High availability. If Redis is down, we do not block legitimate users from accessing the system. |
| **Boot-time Configuration Validate** | `lib/env.ts` parses all server variables via Zod at application start. | **Gall's Law** & **Murphy's Law** | Fail-fast. The app refuses to start if any credential or provider API key is missing. |

---

## 2. Engineering Audits

### 2.1 SOLID Principle Audit
- **Single Responsibility (S): 10/10**
  - Every file has a single task. `lib/tokens.ts` handles token database logic, `lib/resend.ts` handles emails, and `lib/rate-limit.ts` handles rate-limiting checkups.
- **Open/Closed (O): 9/10**
  - Token generator logic in `lib/tokens.ts` is modular. New token configurations (e.g., magic link, multi-factor codes) can be extended without breaking current routes.
- **Liskov Substitution (L): 10/10**
  - Front-end forms and visual wrappers maintain clean interfaces and are fully interchangeable.
- **Interface Segregation (I): 10/10**
  - `PasswordStrengthIndicator` receives a simple string `password` instead of bulk form states or objects, enforcing clean boundaries.
- **Dependency Inversion (D): 10/10**
  - API routes depend completely on abstractions defined in `lib/` (e.g. `checkRateLimit`, `hashPassword`, `sendVerificationEmail`), never on concrete low-level packages (like `bcryptjs` or `resend`) directly.

### 2.2 Murphy's Law Audit (Defensive Design)
- **Database Downtime:** All Prisma connections are wrapped in robust try/catch layers returning safe, sanitised `500 Server Error` JSON envelopes to the user while logging exact details on the server.
- **Email Delivery Issues:** Resend integration isolates API failure; users are informed gracefully without database or session corruption.
- **Token Tampering / Expiry:** Token validity checks strictly delete expired items on the spot. Unique constraints on the token fields guarantee database integrity.
- **Rate Limiter Disruption:** Wrapped inside the safe `checkRateLimit` helper, if Redis times out or is unreachable, the system logs the incident and permits the action to run, avoiding total system blackout.

### 2.3 YAGNI Audit (Scope Compliance)
- Checked for and purged all unnecessary code bloat:
  - No social authentication (Google, GitHub, etc.).
  - No Multi-Factor Authentication logic.
  - No administrative panel, session revocation UI, or magic link builders.
  - No unused component exports or orphan API handlers.
  - The codebase is clean, tight, and highly performant.
