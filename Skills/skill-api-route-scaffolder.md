# API Route Scaffolder Skill

Load this skill when creating or modifying a Next.js route handler (`app/api/**/route.ts`) or a server action in SecureGate. It tells you the exact shape every route should have so they behave consistently whether they handle a flow save, a simulation trigger, or a report fetch.

## Before You Start

Read `.agents/rules/architecture.md` and `.agents/rules/security.md`. This skill assumes you know the difference between a server action and a route handler, and that you will validate input and handle errors the way those rules describe.

Ask: should this be a server action or a route handler?
- **Server action** if the caller is our own dashboard UI and the action is a form submit or a UI-triggered mutation (e.g. renaming a flow, deleting a flow).
- **Route handler** if the caller is the canvas client component (flow saves), a third party, or any endpoint that needs fine-grained HTTP status codes (e.g. the simulation endpoint).

The simulation endpoint (`/api/simulate/`) is always a route handler — it calls the Claude API, calls Resend, and needs to return structured progress or error data.

## Route Handler Template

```ts
// app/api/<resource>/<action>/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

const inputSchema = z.object({
  // Describe every field you expect from the client.
});

type Success<T> = { ok: true; data: T };
type Failure = { ok: false; error: { code: string; message: string } };

export async function POST(req: NextRequest) {
  try {
    // 1. Parse and validate input.
    const body = await req.json().catch(() => null);
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json<Failure>(
        { ok: false, error: { code: 'invalid_input', message: 'Check your input and try again.' } },
        { status: 400 }
      );
    }

    // 2. Authenticate.
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json<Failure>(
        { ok: false, error: { code: 'unauthorized', message: 'Please sign in.' } },
        { status: 401 }
      );
    }

    // 3. Authorize: confirm the user owns the resource they are trying to touch.
    //    Do this explicitly. Do not rely on the URL structure.

    // 4. Do the work. Keep this block small; extract to lib/ if it gets long.
    const result = await /* ... */;

    // 5. Return a structured success response.
    return NextResponse.json<Success<typeof result>>({ ok: true, data: result });
  } catch (error) {
    logger.error('api.<resource>.<action>.failed', { error });
    return NextResponse.json<Failure>(
      { ok: false, error: { code: 'server_error', message: 'Something went wrong. Please try again.' } },
      { status: 500 }
    );
  }
}
```

## Simulation Endpoint Shape

The simulation endpoint is the most important route in the app. It must:

1. Validate the request (flow ID + attack type).
2. Authenticate and authorize (confirm the flow belongs to the requesting user).
3. Load the flow from the database.
4. Build the Claude prompt using the flow snapshot and attack type.
5. Call the Claude API **server-side** via `lib/claude.ts`.
6. Parse and validate the Claude response with zod.
7. Store the report in the database.
8. Send the report email via `lib/resend.ts`.
9. Return the report ID to the client.

If any step fails, return a structured error. Do not partially store a report and return success.

```ts
// app/api/simulate/route.ts (skeleton)

const simulateSchema = z.object({
  flowId: z.string().uuid(),
  attackType: z.enum(['BRUTE_FORCE', 'TOKEN_REPLAY', 'SESSION_HIJACK', 'CREDENTIAL_STUFFING']),
});
```

Rate-limit this endpoint. One simulation per user per 60 seconds is a reasonable starting point.

## Flow Save Endpoint Shape

The canvas calls this endpoint on explicit save. Validate the entire node/edge structure using `lib/flow-validator.ts` before writing.

```ts
// app/api/flows/[id]/route.ts (PATCH)

import { flowSchema } from '@/lib/flow-validator';

const saveSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  nodes: flowSchema.shape.nodes,
  edges: flowSchema.shape.edges,
});
```

Store `nodes` and `edges` as JSON columns. Do not flatten the structure into relational rows — it complicates the canvas serialization and gains nothing.

## The Rules

**Always validate with zod.** Request bodies, query params, path params, and Claude API responses all come from outside TypeScript's reach.

**Always authenticate before authorizing.** Check the session exists, then check the session has permission to touch this specific resource. Authorization is per-resource: `flow.userId === session.user.id`.

**Always return a consistent envelope.** Success is `{ ok: true, data }`. Failure is `{ ok: false, error: { code, message } }`.

**Never return raw error messages.** Log the real error on the server, return a sanitized message to the client. Claude API errors and Prisma errors may contain internal details.

**Use proper HTTP status codes.**
- `200` for success
- `201` for resource creation (new flow, new report)
- `400` for validation errors
- `401` for unauthenticated
- `403` for unauthorized (signed in but does not own the resource)
- `404` for not found
- `409` for conflicts
- `429` for rate limit hits
- `500` for server errors

**Rate-limit the simulation endpoint.** It is the most expensive call in the app.

**Log structured data.**
- Good: `logger.info('simulation.complete', { flowId, reportId, attackType })`
- Bad: `logger.info('Simulation done for flow 123')`

Never log flow node contents, Claude prompts, or API keys.

## Server Action Template

```ts
// app/(dashboard)/<area>/actions.ts

'use server';

import { z } from 'zod';
import { revalidateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

const inputSchema = z.object({
  // ...
});

type ActionResult =
  | { ok: true; data?: unknown }
  | { ok: false; error: { code: string; message: string } };

export async function doSomething(formData: FormData): Promise<ActionResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { ok: false, error: { code: 'unauthorized', message: 'Please sign in.' } };
    }

    const parsed = inputSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      return { ok: false, error: { code: 'invalid_input', message: 'Please check your entries.' } };
    }

    const result = await db.flow.create({
      data: { ...parsed.data, userId: session.user.id },
    });

    revalidateTag('flows');
    return { ok: true, data: result };
  } catch (error) {
    logger.error('action.do_something.failed', { error });
    return { ok: false, error: { code: 'server_error', message: 'Something went wrong.' } };
  }
}
```

## Common Mistakes

- Calling the Claude API from a client component or from a server action that could be inspected in the browser bundle. Always call via the route handler.
- Skipping zod validation and trusting TypeScript. TypeScript does not run at runtime.
- Authenticating but forgetting to authorize. Any signed-in user could read another user's flow without the ownership check.
- Storing a partially-generated report if the Claude response fails to parse. Either the full report is stored or nothing is.
- Forgetting to `revalidateTag` or `revalidatePath` after server actions mutate data.
- Putting Claude prompt construction logic inline in the route handler. Move it to `lib/claude.ts`.
- Using `GET` for the simulation trigger. Simulation is a mutation — use `POST`.
