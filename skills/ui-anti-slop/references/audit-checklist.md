# UI Anti-Slop Audit Checklist

Use this rubric in **Mode 1 (Audit)** and during **Step 5 (Visual Critique)** of **Mode 2**.

## P0: Critical (Must Fix Before Shipping)

- [ ] **No fabricated proof or placeholder copy**: Zero invented metrics, fake testimonials, `Lorem ipsum`, or placeholder company/person names.
- [ ] **Semantic interactive elements**: All clickable actions use `<button>` or `<a>` (no `<div onClick>` without explicit ARIA button/link semantics and keyboard handlers).
- [ ] **Keyboard focus preserved**: No `outline-none` without a clear `focus-visible` ring or outline replacement; Tab order matches visual reading order.
- [ ] **Accessible icon controls**: Every icon-only button or link has an accurate `aria-label` or `sr-only` text.
- [ ] **Readable contrast**: Primary body text and interactive labels meet WCAG AA contrast (`4.5:1` for normal text, `3:1` for large text and UI boundaries).
- [ ] **No horizontal overflow at `375px`**: Content, tables, nav bars, and code blocks wrap or scroll cleanly inside their container on mobile.
- [ ] **Real UI states covered**: Async views include loading, empty, and error states alongside the populated state.

## P1: High-Impact Craft (Fix in Polish Pass)

- [ ] **Design tokens respected**: Zero hardcoded `#hex`, `rgb()`, or `hsl()` colors outside theme/token files; surfaces, borders, and typography match neighboring pages.
- [ ] **Zero unsolicited gradients or emojis**: No default purple/indigo gradients, rainbow `bg-clip-text`, or emojis used as UI/feature icons.
- [ ] **Layout variety fits content**: Avoids repetitive 3-card icon walls, colored left-border stat tiles, and nested cards inside cards.
- [ ] **Heading hierarchy intact**: Single `<h1>` per page, sequential heading levels (`h1` -> `h2` -> `h3`), and tight pairing between headings and their own body blocks.
- [ ] **Linter passes cleanly**: `check-ui-slop.mjs` exits `0` on all touched files without unjustified `ui-anti-slop-ignore` comments.

## P2: Visual Polish

- [ ] **Balanced vertical rhythm**: Consistent gaps between sections with no double-stacked `padding` + `margin` voids.
- [ ] **Readable line lengths**: Body copy and prose blocks constrained to roughly `55ch` to `72ch`.
- [ ] **Restrained motion**: Only purposeful, short transitions (`150ms` to `200ms`); no bouncing or pulsing badges on static UI.
- [ ] **Tabular numerals in data**: Metrics, prices, dates, and table columns use `tabular-nums` for clean vertical alignment.
