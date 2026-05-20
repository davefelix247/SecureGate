# Code Style Rules

These are the code-style rules for SecureGate. Consistency matters more than personal preference.

## Language

TypeScript everywhere. No JavaScript files in `app/`, `components/`, or `lib/`. Strict mode is on. Do not disable `strict`, `noImplicitAny`, or `strictNullChecks`. Fix the type instead.

## Naming

- Components: `PascalCase` in `PascalCase.tsx` files
- Hooks: start with `use`, e.g. `usePasswordStrength`
- Utility functions: `camelCase` in `camelCase.ts` files
- Constants: `SCREAMING_SNAKE_CASE` for fixed config values (e.g. `SALT_ROUNDS`, `TOKEN_EXPIRY_MS`)
- Database models: `PascalCase` singular — `User`, `VerificationToken`, `PasswordResetToken`
- Boolean variables: read as yes/no questions — `isLoading`, `isVerified`, `hasError`

## Key Constants (define once in lib/, use everywhere)

```ts
// lib/tokens.ts
export const SALT_ROUNDS = 12;
export const VERIFICATION_TOKEN_EXPIRY_MS = 15 * 60 * 1000;   // 15 minutes
export const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000;           // 1 hour

// lib/rate-limit.ts
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_SECONDS = 600; // 10 minutes
```

Never hardcode these values inline. If the salt rounds need to change, it changes in one place.

## File Organization

One component per file. Helper functions used only inside one component stay in that file. Functions used elsewhere go in `lib/`.

Order inside a file:
1. Imports (React, third-party, local — separated by blank lines)
2. Types and interfaces
3. Constants
4. The component or function
5. Local helpers

## TypeScript

Prefer `type` over `interface`. Use `unknown` over `any` — narrow with a type guard. Use Zod for all external input: form bodies, API request bodies, environment variables.

Key shared types:

```ts
// lib/types.ts
export type ApiSuccess<T = undefined> = { ok: true; data?: T };
export type ApiFailure = { ok: false; error: { code: string; message: string } };
export type ApiResponse<T = undefined> = ApiSuccess<T> | ApiFailure;
```

## React

Function components only. Destructure props in the signature. Server components are the default. Add `"use client"` only when the component needs state, effects, or browser APIs.

Auth forms are client components — they need `useState` for validation, loading states, and password strength. Their parent page can remain a server component.

Keep components under ~150 lines. Extract if longer.

## Formatting

Prettier handles formatting. Two-space indentation, single quotes, semicolons required, trailing commas where valid. Imports sorted: Node built-ins, third-party, local (`@/` alias).

## Comments

Explain *why*, not *what*.

Good: `// bcrypt.compare is intentionally slow — this is by design to resist brute force`
Good: `// Return success even if email not found — never confirm whether an email is registered`
Bad: `// Hash the password`

These two patterns in particular must always have a comment explaining the security reasoning, because they look like bugs to anyone who does not know why they are written that way.

## Error Handling

Try/catch around every external call: Prisma, Resend, bcrypt, crypto. Log the real error server-side. Return a sanitised message to the client. Never swallow errors silently.

## Async

Prefer `async/await` over `.then()`. Always await promises — do not fire and forget without a comment explaining why.

## Imports

Use the `@/` alias for all local imports. No relative path climbing (`../../`).

## Styling

Tailwind only. No inline styles, no CSS modules. If a pattern repeats across auth forms, extract it into a component.

## What Not to Do

- Do not use `Math.random()` for anything security-related — use `crypto.randomBytes`
- Do not log passwords, tokens, or session secrets even during debugging
- Do not add `console.log` to committed code — use `lib/logger.ts`
- Do not add dependencies without discussing with the developer
- Do not use `any` — use `unknown` and narrow it
