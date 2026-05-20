# Component Builder Skill

Load this skill whenever you are creating or modifying a React component in SecureGate. It tells you where the component goes, how it should be structured, and how to wire it up to the design system without reinventing anything.

## Before You Start

Read `.agents/rules/design-system.md` first. Components that do not follow the design system get rejected at review. This skill assumes you already know the tokens, the spacing scale, the node color system, and the component primitives.

Then ask: does this component already exist? Search `components/` before adding a new one. Two slightly different `Button` components is how codebases rot.

## Where Components Live

```
components/
├── ui/          primitives: Button, Input, Card, Badge, SeverityBadge, etc.
├── flow/        canvas components: FlowCanvas, NodePanel, NodePalette, EdgeControls
├── report/      report components: FindingCard, RemediationList, SeverityBadge, FlowSnapshot
└── shared/      composites used across more than one domain: PageHeader, EmptyState, LoadingSpinner
```

If a component is used exactly once and it is complex, it can live next to the page that uses it in `app/.../_components/`. Promote it to `components/` when a second caller shows up.

## Component File Template

```tsx
// components/<folder>/<ComponentName>.tsx

import { cn } from '@/lib/cn';

type <ComponentName>Props = {
  // Props go here. Required props first, optional after.
  children?: React.ReactNode;
  className?: string;
};

export function <ComponentName>({ children, className }: <ComponentName>Props) {
  return (
    <div className={cn('<base-classes>', className)}>
      {children}
    </div>
  );
}
```

Notes:
- Named export, not default export.
- `className` prop is always accepted on components that render a single root element, merged with `cn()`.
- Props type goes above the component, named `<ComponentName>Props`.
- Required props come before optional ones.

## Server vs. Client Components

Default to server components. A component becomes a client component only when it needs:
- React state (`useState`, `useReducer`)
- Effects (`useEffect`, `useLayoutEffect`)
- Browser-only APIs (`window`, `document`)
- Real event handlers (`onClick`, `onChange`, drag events)
- Context consumption for interactivity

All `flow/` components are client components by necessity — the canvas is inherently interactive. All `report/` and `shared/` components should be server components unless there is a clear reason otherwise.

Keep the client boundary as low in the tree as possible. The `FlowCanvas` is a client component; its parent page (`/flow/[id]/page.tsx`) should be a server component that passes the initial flow data as a prop.

## Styling

Tailwind only. Use the design tokens from `tailwind.config.ts`:
- `bg-surface`, `bg-surface-raised`, `bg-bg`
- `text-ink`, `text-ink-muted`, `text-ink-subtle`
- `border-border`
- `text-brand`, `bg-brand`
- Severity: `text-critical`, `text-high`, `text-medium`, `text-low`, `text-info`
- Typography: `text-display`, `text-h1`, `text-h2`, `text-body`, `text-body-sm`, `text-caption`, `text-mono`

If you find yourself writing arbitrary hex values like `text-[#4F6EF7]`, stop and use the token instead.

## Variants

For components with variants (Button, Badge, SeverityBadge), use `class-variance-authority`:

```tsx
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const severityBadge = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-caption font-medium uppercase tracking-wide',
  {
    variants: {
      severity: {
        critical: 'bg-critical/15 text-critical',
        high: 'bg-high/15 text-high',
        medium: 'bg-medium/15 text-medium',
        low: 'bg-low/15 text-low',
        info: 'bg-info/15 text-info',
      },
    },
  }
);

type SeverityBadgeProps = VariantProps<typeof severityBadge> & {
  className?: string;
};

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  return (
    <span className={cn(severityBadge({ severity }), className)}>
      {severity}
    </span>
  );
}
```

## Node Type Badges

Node type badges use the node accent colors from `design-system.md`. Define the color map as a typed constant:

```tsx
const NODE_COLORS: Record<NodeType, string> = {
  login: 'bg-blue-500/15 text-blue-400',
  mfa: 'bg-purple-500/15 text-purple-400',
  oauth: 'bg-orange-500/15 text-orange-400',
  session: 'bg-teal-500/15 text-teal-400',
  token: 'bg-yellow-500/15 text-yellow-400',
  logout: 'bg-gray-500/15 text-gray-400',
};
```

Do not hard-code color classes inline in JSX. Use the map.

## Accessibility

Every interactive element needs a visible focus state. Use `focus-visible:ring-2 focus-visible:ring-brand` for the common case.

Severity information must never be conveyed by color alone. The severity label (text) must always accompany the severity color.

Icon-only buttons need `aria-label`. The node palette drag handles need `aria-label` and keyboard alternatives.

Form inputs need associated labels via `htmlFor`/`id`.

## Testing a New Component

For primitives in `ui/`, verify in a dev-only route:
- Default appearance
- Every variant
- Disabled state (if applicable)
- Focus state (tab into it)
- Hover state

For `flow/` components, verify on the canvas page directly. Check that drag-and-drop works, that node selection shows the right panel, and that edge creation connects nodes correctly.

For `report/` components, verify on the report page with a real or mocked finding set. Check that findings sort by severity correctly and that the remediation list is readable.

## Common Mistakes

- Making a canvas component a server component. Everything in `flow/` needs `"use client"`.
- Using the wrong severity color — double-check against `design-system.md`.
- Forgetting `className` prop on a component that might need layout adjustments.
- Hard-coding node type strings instead of using the `NodeType` type from `lib/types.ts`.
- Adding complex logic inside JSX. Extract to a named constant or helper above the return.
- Rendering user-supplied text (node labels, notes) with `dangerouslySetInnerHTML`. Always render as plain text.
