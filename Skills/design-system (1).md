# Design System Rules

SecureGate is an authentication system. The design must feel secure, clean, and trustworthy. Users are handing over their credentials — the interface must make that feel safe, not stressful.

## Design Principles

**Trust through clarity.** Clean forms, clear labels, honest error messages. Nothing ambiguous on an auth screen. The user should always know exactly what to do next.

**Calm and professional.** No heavy animations, no decorative complexity. An auth screen that looks like a toy erodes confidence. Simple, well-spaced, and deliberate.

**Feedback at every step.** The user must always know what is happening — loading states on submit, success confirmation after email send, clear guidance when a token expires.

**Accessible by default.** Every input has a label. Every error is linked to its field. Every interactive element is keyboard reachable.

## Color System

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-bg` | `#F9FAFB` | Page background |
| `--color-surface` | `#FFFFFF` | Auth card background |
| `--color-ink` | `#111827` | Primary text, headings |
| `--color-ink-muted` | `#6B7280` | Labels, secondary text |
| `--color-ink-subtle` | `#9CA3AF` | Placeholder, captions |
| `--color-border` | `#E5E7EB` | Input borders, dividers |
| `--color-brand` | `#2563EB` | Primary buttons, links, focus rings |
| `--color-brand-hover` | `#1D4ED8` | Hover on brand elements |
| `--color-success` | `#16A34A` | Verified state, success messages |
| `--color-warning` | `#D97706` | Expiry warnings |
| `--color-danger` | `#DC2626` | Errors, failed states |

Password strength indicator colors:
- Weak: `--color-danger` (`#DC2626`)
- Fair: `--color-warning` (`#D97706`)
- Strong: `--color-success` (`#16A34A`)

## Typography

Inter, loaded as a variable font. System sans-serif fallback.

| Token | Size | Weight | Usage |
|-------|------|--------|-------|
| `text-h1` | 24px | 700 | Auth card heading (Sign In, Create Account) |
| `text-h2` | 18px | 600 | Section headings |
| `text-body` | 15px | 400 | Default body, form help text |
| `text-body-sm` | 13px | 400 | Labels, secondary text |
| `text-caption` | 11px | 500 | Password strength label, character counts |

## Layout

Auth pages are centered on the screen. A single card holds the form. No sidebars, no navigation.

```
Page: bg-[--color-bg], min-h-screen, flex items-center justify-center, px-4
Card: bg-[--color-surface], rounded-xl, border border-[--color-border], shadow-sm
      w-full max-w-md, p-8
```

The dashboard page has a simple top nav (logo + logout button) and a centered content area (`max-w-2xl`). It is a placeholder for a future product. Keep it simple.

## Components

### Button

Two variants: `primary`, `ghost`. One destructive: `danger`. Two sizes: `md`, `lg`. Default `md`. Full-width inside auth forms.

- Primary: `bg-brand`, white text, `hover:bg-brand-hover`
- Ghost: transparent, `text-brand`, no border until hover
- Loading state: show a spinner, disable the button, prevent double-submit

### Input

Label always above the input, never inside. Placeholder text is supplementary, not a replacement for a label.

- Default: `border-[--color-border]`, `text-ink`
- Focus: `ring-2 ring-brand border-brand`
- Error: `border-danger ring-1 ring-danger`
- Error message: below the input, `text-danger text-body-sm`, linked via `aria-describedby`
- Height: minimum 44px (touch target)

### PasswordInput

Extends Input. Adds a show/hide toggle button on the right side (eye icon). The toggle must have an `aria-label` that updates: "Show password" / "Hide password".

### PasswordStrengthIndicator

Appears below the password field on the Sign Up form only. Not on Login or Reset Password.

Three levels based on password content:
- **Weak:** fewer than 8 characters, or only one character type
- **Fair:** 8+ characters, two character types (e.g. letters + numbers)
- **Strong:** 8+ characters, three or more character types (uppercase, lowercase, numbers, symbols)

Visual: a segmented bar with 3 segments. Filled segments match the level. Color matches strength (danger / warning / success). A text label ("Weak", "Fair", "Strong") accompanies the bar — never color alone.

### FormError

A component for form-level error messages (not field-level). Used for "Invalid credentials" on the login form. Renders a red box with an icon and a message. Always links to the form via `role="alert"` so screen readers announce it.

### LoadingSpinner

Small inline spinner used inside buttons during form submission. 16px, white on primary buttons, brand-colored on ghost buttons.

## Auth Form Layout

Each form follows the same structure:

1. Card heading (`text-h1`)
2. Optional subheading or description (`text-body text-ink-muted`)
3. Form fields with labels and error messages
4. Primary submit button (full-width, `lg` size)
5. Secondary links ("Already have an account? Sign in")

Spacing between fields: `gap-5`. Spacing between button and links: `mt-4`.

## States Every Auth Page Must Handle

Every auth page must handle and visibly communicate:
- **Loading** — button disabled with spinner while request is in flight
- **Success** — clear confirmation message (e.g. "Check your email")
- **Error** — specific but safe message (never leak whether email exists)
- **Expired** — for token pages, a clear expiry message with a "try again" option

## What Not to Do

- Do not use color alone to communicate status — always pair with text
- Do not auto-focus inputs with `autoFocus` on mobile — it triggers the keyboard unexpectedly
- Do not show different error messages for wrong email vs wrong password on the login form
- Do not disable the form submit button just because fields are empty — show the error on submit attempt
- Do not add decorative illustrations or animations to the auth pages — keep focus on the form
- Do not use placeholder text as a label substitute
