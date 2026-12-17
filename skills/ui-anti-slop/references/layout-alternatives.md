# Layout Alternatives to Default AI Templates

Use these structures whenever an AI model's first instinct would be a centered gradient hero, a 3-card icon grid, or a wall of stat boxes.

---

## 1. Replacing the 3-Column Icon Card Wall

When presenting 3 to 6 product features or capabilities:

- **Option A: 2-Column Hairline-Divided List**
  - Left column: concise section heading + 1-sentence summary (`max-width: 36ch`).
  - Right column: stacked rows separated by `1px` borders, each with a bold title on one line and a plain 1-to-2-line description below. No background boxes, no oversized icon squares.
- **Option B: Live Preview + 3 Tight Bullets**
  - Asymmetric split (`55%` / `45%` on desktop, stacked on mobile): show a real UI panel, table, or code snippet on one side and 3 concise capability items on the other.
- **Option C: Structured Comparison Table**
  - When comparing plans, workflows, or before/after states, use a clean `<table>` with `1px` row dividers, left-aligned labels, and concise cells instead of 3 side-by-side pricing/feature cards crammed with checkmarks.

---

## 2. Replacing Colored Left-Border Stat Tiles

When showing 3 to 5 metrics on a dashboard or overview:

- **Typographic Metric Bar**: Place metrics in a single horizontal container divided by `1px` vertical rules on desktop (`2-column` grid on mobile). Use muted `12px` to `13px` labels above tabular numbers (`font-variant-numeric: tabular-nums`) in the primary ink color.
- **Delta Indicator Without Noise**: Put positive/negative change in plain text (`+12% vs. last month`) next to the number instead of wrapping the entire card in a bright border.

---

## 3. Replacing the Centered Gradient Hero

When designing a product or tool landing page above the fold:

- **Editorial Left-Aligned Hero**: Eyebrow label (plain text, not a glowing pill) -> crisp `<h1>` (`max-width: 18ch` to `22ch`) -> 1-to-2-sentence subtitle (`max-width: 54ch`) -> primary CTA + optional secondary text link -> free-tier or requirement note in muted text.
- **Product-First Split**: Place the headline and single primary CTA on the left and a working interactive control or crisp product screenshot on the right so the visitor immediately sees what the tool does.

---

## 4. Replacing Fake Social Proof & Empty Dashboards

When there are no real customer quotes or data yet:

- **Verifiable Product Facts**: List concrete specs that are true in the codebase (for example: supported export formats, keyboard shortcuts, local-first storage, or exact free plan limits).
- **Honest Empty State**: Show a calm, centered empty-state container (`max-width: 420px`) explaining why there are no items yet and providing one clear primary action button to create the first item.

---

## 5. Vertical Rhythm Without Double-Stacked Gaps

- Set outer vertical spacing on the parent container (`gap` / `Stack spacing`) or on one edge of each section (`margin-bottom`), not both `padding-bottom` on section A and `padding-top` on section B.
- Keep heading-to-subtitle gaps tight (`8px` to `12px`) and subtitle-to-content gaps medium (`20px` to `28px`) so headings visually belong to the content they introduce.
- Pair adjacent banded sections with subtle surface contrast (`background` alternating with `surface`) rather than heavy drop shadows.
