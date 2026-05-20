# Workflow: Creating a New API Route

Follow this workflow when you need to add a new API route or server action to SecureGate. It chains the architecture, security, and code style rules with the route scaffolder skill so the new endpoint fits the codebase and does not introduce a security hole.

## Before You Touch Any File

**Step 1. Decide: route handler or server action?**

- Called by the canvas client component (flow saves, simulation trigger) → **route handler** in `app/api/.../route.ts`.
- Called by our own dashboard UI as a form submit or button click (rename flow, delete flow) → **server action** in `app/(dashboard)/.../actions.ts`.

Route handlers are the default for anything called from a client component. Server actions are for simple dashboard mutations triggered by server-rendered forms.

The simulation endpoint is always a route handler — it calls the Claude API, calls Resend, and needs to return structured progress data.

**Step 2. Decide on the data model.**

Sketch the input and the output before writing code. What fields come in? What gets validated? What database rows are read or written? What does success look like? What does failure look like?

If the route calls the Claude API: what is the prompt structure? What is the expected response shape? Define the zod schema for the Claude response before you write the call.

If the route triggers an email via Resend: what happens if Resend fails? The report should still be stored; email failure is recoverable. The reverse (email sent, report not stored) is not acceptable.

**Step 3. Load the right context.**

Open and read in order:

1. `.agents/rules/architecture.md` — where the route lives, data flow conventions.
2. `.agents/rules/security.md` — the non-negotiables for input validation, auth, and Claude API key handling.
3. `.agents/rules/code-style.md` — naming, error handling, logging patterns.
4. `skills/api-route-scaffolder/SKILL.md` — the route template and envelope convention.
5. If the route changes the schema: `skills/db-migration-runner/SKILL.md`.

## Build It

**Step 4. Create the file.**

Use the appropriate template from `skills/api-route-scaffolder/SKILL.md`. Route handlers go at `app/api/<resource>/<action>/route.ts`. Server actions go in a sibling `actions.ts` of the page that triggers them, with `"use server"` at the top.

**Step 5. Write the zod schema first.**

Before any business logic, define the `inputSchema`. Every field the endpoint accepts is in the schema. Nothing outside the schema is trusted.

For the simulation endpoint, also define the Claude response schema:

```ts
const claudeResponseSchema = z.object({
  findings: z.array(findingSchema),
  overallSeverity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  summary: z.string(),
});
```

If Claude's response does not match this schema, return an error. Do not store a malformed report.

**Step 6. Authenticate, then authorize.**

Authenticate: is there a valid NextAuth session? If not, return `401`.

Authorize: does this session have permission to act on this specific resource? Check ownership: `flow.userId === session.user.id`. Do not rely on the URL to enforce ownership.

**Step 7. Validate at every boundary.**

URL parameters (flow ID, report ID) must be validated as UUIDs before use in database queries. Query strings must be validated for type and range.

**Step 8. Keep the route handler thin.**

Business logic — Claude prompt construction, finding parsing, email formatting — lives in `lib/`. The route handler's job is to translate HTTP into function calls and structured responses.

- Claude prompt logic → `lib/claude.ts`
- Email template → `lib/resend.ts`
- Flow/report validation → `lib/flow-validator.ts`

**Step 9. Return the consistent envelope.**

Success: `{ ok: true, data }`.
Failure: `{ ok: false, error: { code, message } }`.

Use proper HTTP status codes (see `skills/api-route-scaffolder/SKILL.md`).

**Step 10. Log the right things.**

```ts
// Good
logger.info('simulation.complete', { flowId, reportId, attackType });
logger.error('simulation.claude_parse_failed', { flowId, attackType });

// Bad — never log these
logger.info('Claude response:', claudeRawResponse);  // may contain sensitive details
logger.info('Simulating flow:', JSON.stringify(nodes));  // logs user data
```

## Check Your Work

**Step 11. Walk the security checklist.**

- [ ] Input validated with zod (request body, URL params, query strings).
- [ ] Session checked via `getServerSession()`.
- [ ] Ownership check in place (`flow.userId === session.user.id`).
- [ ] Rate limit in place for the simulation endpoint.
- [ ] Claude API key only used in `lib/claude.ts`, never in client-reachable code.
- [ ] No raw error messages returned to the client.
- [ ] No flow contents or Claude API responses logged.
- [ ] Claude response validated with zod before storing.
- [ ] Resend failure handled gracefully (report stored; email marked as unsent).

**Step 12. Test the happy path and the unhappy paths.**

Hit the route with valid input → confirm success and correct data shape.
Hit it with missing fields → confirm `400`.
Hit it without a session → confirm `401`.
Hit it with a valid session but a flow that belongs to another user → confirm `403`.
Hit the simulation endpoint twice rapidly → confirm rate limiting kicks in.

**Step 13. Check the network tab.**

Confirm the HTTP status code matches what you intended. Confirm the response body matches the envelope. Confirm no Claude API response content or flow data is leaking in the error response.

**Step 14. Commit.**

Commit message says what the route does in one line. If it is part of a larger feature, reference the feature in the body. Schema changes get their own commit, separate from the route that depends on them.

## When Things Go Wrong

If the simulation route starts doing too many things inline (building the prompt, calling Claude, parsing the response, storing the report, sending the email, logging), stop. Each of those steps belongs in `lib/`. The route handler calls them in sequence; it does not implement them.

If the Claude API call fails intermittently, add retry logic in `lib/claude.ts` with exponential backoff — but expose that as a single awaitable function to the route handler. The route handler should not contain retry loops.

If you need to change the database schema to support this route, stop and read `skills/db-migration-runner/SKILL.md` before touching `prisma/schema.prisma`. Schema changes deserve their own commit and their own migration, separate from the route that depends on them.
