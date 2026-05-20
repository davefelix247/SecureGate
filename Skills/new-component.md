# Workflow: Creating a New Component

Follow this workflow when you need to build a new React component for SecureGate. It chains the relevant rules and skills together so you end up with something that fits the codebase.

## Before You Touch Any File

**Step 1. Check whether the component already exists.**

Search `components/` for anything with a similar name or purpose. If a similar component exists, the right move is almost always to extend it (add a variant, add a prop) rather than create a new one. Two slightly different `SeverityBadge` components is the start of a mess.

**Step 2. Decide where it goes.**

- Primitive (Button, Input, Badge, SeverityBadge) → `components/ui/`
- Canvas-related (NodePanel, NodePalette, EdgeControls) → `components/flow/`
- Report-related (FindingCard, RemediationList, FlowSnapshot) → `components/report/`
- Composite used across domains (EmptyState, PageHeader, LoadingSpinner) → `components/shared/`
- Used exactly once in a page and complex → `app/.../_components/` alongside that page

**Step 3. Decide: server or client component?**

Canvas components are always client components (`"use client"` required). Everything else defaults to server. If you are unsure, start without `"use client"` and let TypeScript tell you if you need it.

**Step 4. Load the right context.**

Open and read these files in order:

1. `.agents/rules/design-system.md` — tokens, node colors, severity colors, typography.
2. `.agents/rules/code-style.md` — naming, file organization, TypeScript conventions.
3. `skills/component-builder/SKILL.md` — the component template and variant patterns.

Do not skip these. They are the difference between a component that fits and one that does not.

## Build It

**Step 5. Create the file.**

Use the template from `skills/component-builder/SKILL.md`:

```tsx
import { cn } from '@/lib/cn';

type ComponentNameProps = {
  // required props first
  // optional props after
  className?: string;
};

export function ComponentName({ /* ... */, className }: ComponentNameProps) {
  return (
    <div className={cn('base-classes-here', className)}>
      {/* ... */}
    </div>
  );
}
```

**Step 6. Style with design tokens.**

Tailwind classes only. Use token classes (`bg-surface`, `text-ink`, `text-ink-muted`, `bg-brand`, `text-critical`, `text-high`, etc.). If you find yourself reaching for an arbitrary value like `bg-[#1A1D27]`, pause and check whether there is a token for it. There almost always is.

For severity-colored components, always include a text label alongside the color — never convey severity by color alone.

For node-type-colored components, use the typed color map from `skills/component-builder/SKILL.md`. Do not hard-code color classes inline.

**Step 7. Handle variants with `cva` if needed.**

If the component has variants (sizes, severity levels, node types), use `class-variance-authority`. See the `SeverityBadge` example in `skills/component-builder/SKILL.md`. Do not stack conditional class strings.

**Step 8. Wire accessibility.**

- Interactive elements get a visible focus state (`focus-visible:ring-2 focus-visible:ring-brand`).
- Severity information is never color-only — always include the text label.
- Icon-only buttons get `aria-label`.
- Canvas drag handles get `aria-label` and keyboard alternatives where possible.
- Images get `alt` text.

**Step 9. Guard against XSS.**

User-supplied content (flow node labels, notes) must always be rendered as text, never as HTML. Do not use `dangerouslySetInnerHTML` for any content that originates from a user or from the Claude API.

## Check Your Work

**Step 10. Manually verify.**

If it is a primitive, import it into a dev route and render every variant and state. View at a sensible desktop viewport (SecureGate is a developer tool, not a mobile-first consumer app).

If it is a canvas component, test it on the flow builder page. Drag nodes, connect edges, open the properties panel.

If it is a report component, test it on the report page with a real or mocked set of findings. Verify findings sort by severity correctly. Verify the remediation list is readable.

**Step 11. Cross-check against the rules.**

Quick mental pass before committing:

- [ ] Named export, not default.
- [ ] `className` prop accepted and merged with `cn()`.
- [ ] No hardcoded hex colors or pixel values — tokens only.
- [ ] No `any` types.
- [ ] Canvas components have `"use client"`. Everything else does not, unless needed.
- [ ] Severity information is not conveyed by color alone.
- [ ] User-supplied text rendered as plain text, not HTML.
- [ ] Focus state visible.
- [ ] No `console.log` left behind.

**Step 12. Commit.**

Descriptive commit message. If the component is non-trivial, mention the intended use case in the body so future agents know why it exists.

## When Things Go Wrong

If you are stuck on something that does not fit the design system, do not invent new tokens or color patterns. Ask the developer. The design system exists so the app feels coherent — unchecked growth defeats that purpose.

If a canvas interaction feels wrong (snapping, edge routing, zoom behavior), check whether React Flow (or whichever canvas library is in use) has a built-in prop for it before writing custom logic.
