# Database Migration Runner Skill

Load this skill when changing the database schema, creating a new model, adding a column, adding an index, or backfilling data in SecureGate. Migrations are the hardest kind of change to undo and can take the app down if done wrong. Treat every schema change as a serious commit.

## The Stack

SecureGate uses PostgreSQL with Prisma. The schema lives at `prisma/schema.prisma`. Migrations live at `prisma/migrations/`. The Prisma client is regenerated on every migration and imported from `lib/db.ts`.

## The Workflow

Schema changes always follow the same sequence:

1. Edit `prisma/schema.prisma`.
2. Run `npx prisma migrate dev --name <descriptive_name>` to generate a migration locally.
3. Read the generated SQL in `prisma/migrations/<timestamp>_<name>/migration.sql` end to end. Do not skip this step. Prisma is usually right, but "usually" is not "always."
4. Run the app locally, hit the affected pages, and confirm nothing broke.
5. Commit the schema change and the migration file together.
6. Deploy. `npx prisma migrate deploy` applies the migration to production on Vercel.

Never edit a migration file that has already been applied anywhere. If you need to fix a mistake, write a new migration that corrects it.

## Naming

Migrations are named in snake_case, describing the change:
- `add_report_severity_column`
- `add_unique_flow_name_per_user`
- `add_simulation_count_to_flows`

Good names make `git log` readable. Bad names like `update_schema` or `fix_stuff` are useless six months later.

## SecureGate Data Models

The three core models and their key design decisions:

### User

Managed by NextAuth. Do not add custom password fields — NextAuth handles credentials. Add columns to `User` only when they are truly user-level attributes (e.g. `emailReportsEnabled` preference).

### Flow

```prisma
model Flow {
  id        String   @id @default(uuid())
  userId    String
  name      String
  nodes     Json
  edges     Json
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  reports   Report[]

  @@index([userId])
}
```

`nodes` and `edges` are stored as JSON. Do not normalize them into relational rows — the canvas serializes and deserializes them as a unit. Validate their shape in `lib/flow-validator.ts` before every save, not at the database level.

### Report

```prisma
model Report {
  id         String   @id @default(uuid())
  flowId     String
  attackType String
  findings   Json
  severity   String   -- overall severity: critical | high | medium | low | info
  emailSent  Boolean  @default(false)
  createdAt  DateTime @default(now())
  flow       Flow     @relation(fields: [flowId], references: [id], onDelete: Cascade)

  @@index([flowId])
}
```

`findings` is a JSON array of finding objects (title, severity, affectedNodes, description, remediation). Validate the shape of Claude's response against a zod schema before inserting.

`emailSent` tracks whether Resend has delivered the report email. If the email fails, the report is still stored; a retry can be triggered separately.

## Common Schema Patterns

### Adding a nullable column (safe)

```prisma
model Flow {
  // ...
  archivedAt DateTime?
}
```

Nullable columns are additive and safe. Existing rows get `NULL`. No backfill needed.

### Adding a non-nullable column (careful)

You cannot add a `NOT NULL` column to a table with existing rows without a default or a backfill. Do it in two migrations:

1. Add the column as nullable.
2. Backfill existing rows via a script or default value.
3. In a second migration, set the column to `NOT NULL`.

On a fresh database this does not matter. On production it does.

### Adding a unique constraint

Use unique constraints to enforce data integrity at the database level, not just the application level.

```prisma
model Flow {
  // ...
  @@unique([userId, name])  // prevent duplicate flow names per user
}
```

Before adding a unique constraint to an existing column with data, confirm the existing data does not already contain duplicates. The migration will fail if it does.

### Adding an index

Add an index when a query gets slow. Do not speculatively index every column — each index costs write performance.

```prisma
model Report {
  // ...
  @@index([flowId])  // reports are almost always queried by flowId
}
```

### JSON column validation

Prisma stores `Json` columns without schema enforcement. The shape guarantee lives in the application, not the database. Define zod schemas for all JSON columns in `lib/flow-validator.ts` and validate on every read and write path.

```ts
// lib/flow-validator.ts
import { z } from 'zod';

export const nodeSchema = z.object({
  id: z.string(),
  type: z.enum(['login', 'mfa', 'oauth', 'session', 'token', 'logout']),
  position: z.object({ x: z.number(), y: z.number() }),
  data: z.record(z.unknown()),
});

export const edgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
});

export const flowSchema = z.object({
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
});

export const findingSchema = z.object({
  title: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  affectedNodes: z.array(z.string()),
  description: z.string(),
  remediation: z.array(z.string()),
});

export const reportFindingsSchema = z.array(findingSchema);
```

## Environments

- **Development:** `npx prisma migrate dev` creates and applies migrations locally. Can reset the DB if confirmed. Never run against production.
- **Production (Vercel):** `npx prisma migrate deploy` applies pending migrations. Does not reset. This runs automatically on deploy.

The two commands are not interchangeable. `migrate dev` can reset the database. `migrate deploy` cannot.

## Rollback

Prisma does not generate down migrations. Roll forward by writing a new migration that reverses the change. Before shipping a risky migration, think about how you would undo it.

For risky changes (dropping a column, changing JSON shape, adding a unique constraint to existing data), use the expand-contract pattern:
1. Deploy app code that works against both old and new schema.
2. Run the migration.
3. Deploy app code that only uses the new schema.

## Common Mistakes

- Editing a migration file after it has been applied somewhere. Always write a new one.
- Adding a non-nullable column to an existing table without a default or backfill, then being surprised when the migration fails on production.
- Changing the JSON shape of `nodes`, `edges`, or `findings` without updating the corresponding zod schema in `lib/flow-validator.ts`. The database will accept the new shape; the application will break.
- Running `prisma migrate reset` on anything other than a local dev database. It drops everything.
- Committing `prisma/schema.prisma` without the generated migration file. The schema file alone does not migrate anything.
- Adding indexes speculatively. Query first, optimize second.
- Renaming a column via Prisma's default drop-and-add behavior, which loses data. Prefer the expand-contract pattern for renames.
