---
name: ui-anti-slop
description: >-
  Eliminates generic AI UI slop when building, redesigning, auditing, or
  polishing web components, landing pages, dashboards, and frontend layouts.
  Enforces existing design tokens, content-driven layouts, accessible semantic
  markup, verifiable copy, real loading/empty/error states, and deterministic
  static and browser linting. Activate when creating or reviewing any UI.
---

# UI Anti-Slop Workflow

Choose the mode matching the request. Default to **Mode 1 (Audit)** when asked for a review or critique; use **Mode 2 (Build / Polish)** when creating or editing UI code.

## Mode 1: Audit (Read-Only)

1. **Inspect tokens and existing screens**: Read the project's theme or CSS variable files, typography setup, icon library, and 2 to 3 existing pages or components.
2. **Run the static & structural linter**: Execute the bundled linter without modifying files:
   ```bash
   node <skill-dir>/scripts/check-ui-slop.mjs <target-paths>
   ```
   Use `--diff` when reviewing an active branch or PR so legacy files do not drown out new changes.
3. **Evaluate layout and states**: Compare the target UI against `references/banned-patterns.md` and `references/audit-checklist.md`.
4. **Report findings by priority**: Group issues into **P0 (Critical)**, **P1 (High-Impact)**, and **P2 (Polish)** with exact `file:line` references and concrete replacements from `references/layout-alternatives.md`.

## Mode 2: Build / Polish

### Step 1: Inspect the Existing Design System First
Before writing any markup or styles:
- If the repo does not have `.ui-antislop.json` yet, run `node <skill-dir>/scripts/check-ui-slop.mjs --init` (or inspect `package.json`, theme/token files, CSS variables, font setup, and icon library directly).
- Read 2 to 3 neighboring components or routes so spacing, borders, and surface contrast match the product.
- **Greenfield fallback**: When no design system exists yet, choose one preset from `references/visual-directions.md` and place its variables in a dedicated `tokens.css` or `theme.ts` file before writing components.

### Step 2: Select a Content-Fit Layout
Open `references/layout-alternatives.md` and pick a structure that fits the data:
- Never default to repeating 3-column icon-in-a-box card walls, colored left-border stat tiles, nested cards inside cards, or forced bento grids.
- Use left-aligned reading hierarchy, hairline-divided lists, clean tables, or real product UI previews where they communicate faster.
- Keep section padding balanced; never double-stack margins and paddings between consecutive sections.

### Step 3: Build with Craft and Real States
Follow `references/banned-patterns.md`:
- **Surfaces & color**: Use theme tokens or CSS variables only, keep Tailwind hues restrained (fewer than 4 unrelated hues per file), and never introduce unsolicited gradients, rainbow text, or decorative blob SVGs.
- **Iconography & copy**: Never use emojis as UI icons. State only verifiable product facts; never invent stats ("10x faster", "99.9% uptime") or fake testimonials ("Sarah M., CEO at Acme").
- **Semantics & states**: Keep one `<h1>` per page with sequential heading order, use `<button>` and `<a>` instead of clickable `<div>` elements, keep visible focus styles, ensure icon-only buttons have `aria-label`, and implement real loading, empty, and error states for async data views.

### Step 4: Run the Deterministic Linter
Run the checker across all 13 static and structural rules on touched files (or `--diff` in an existing repo):

```bash
node <skill-dir>/scripts/check-ui-slop.mjs <touched-files>
# or on an existing git repo:
node <skill-dir>/scripts/check-ui-slop.mjs --diff
```

Fix every genuine violation and re-run until the command exits `0`. Only add `// ui-anti-slop-ignore` when the user explicitly requested that visual pattern.

### Step 5: Live Browser & Visual Critique
When a local dev URL or Playwright is available, run the live viewport audit across mobile (`375px`) and desktop (`1440px`) against `references/audit-checklist.md`:

```bash
node <skill-dir>/scripts/audit-browser.mjs <url>
```

Confirm zero horizontal overflow, clean tap target sizing, passing WCAG contrast, and balanced vertical rhythm before finishing.

---

Maintained by [Apply Tracker](https://www.apply-tracker.com).
