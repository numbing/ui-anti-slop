# Banned UI Slop Patterns & Replacements

Every rule here pairs a recognizable AI cliché with why it hurts the interface and what to build instead. Do not replace slop with unstyled wireframes; replace it with intentional, restrained UI craft.

---

## 1. Color & Surface Slop

| Slop Pattern | Why It Fails | Build This Instead |
| --- | --- | --- |
| Unsolicited purple, indigo, or cyan gradients (`bg-gradient-to-r from-purple-600 ...`, `linear-gradient(...)`) | Signals a generic template instead of a real product brand and reduces text contrast across stops. | Flat surface tokens (`bg-surface`), a `1px` border (`border-border`), and a single deliberate accent reserved for primary actions. |
| Rainbow gradient headlines (`bg-clip-text text-transparent`) | Hard to scan, fails contrast checks at light stops, and looks like promo filler. | High-contrast solid ink typography with clear size and weight hierarchy. |
| Hardcoded hex, `rgb()`, or `hsl()` colors in components | Breaks theme consistency, dark/light adaptation, and global palette updates. | Reference semantic tokens (`theme.palette.*`, CSS variables, or Tailwind theme tokens). Keep raw values confined to theme/token files. |
| Decorative blob and wave SVGs behind sections | Adds visual noise and page weight without conveying product information. | Generous whitespace, subtle surface tint shifts, or an actual cropped UI preview. |
| Blanket glassmorphism (`backdrop-blur` on every card) | Hurts legibility over varied backgrounds and slows rendering on low-end devices. | Reserve translucency for sticky headers or overlays that genuinely sit over scrolling content. |

---

## 2. Layout & Spacing Slop

| Slop Pattern | Why It Fails | Build This Instead |
| --- | --- | --- |
| Identical 3-column icon-in-a-box card walls in every section | Forces unrelated features into identical boxes and creates visual fatigue down the page. | Vary layout by content: 2-column hairline-divided feature lists, asymmetric text + UI preview splits, or compact tables. |
| Colored left-border stat tiles (`border-l-4 border-blue-500`) | Looks like an auto-generated admin template and wastes horizontal space on decoration. | Clean typographic KPI row separated by `1px` vertical or horizontal hairlines, or a structured summary table. |
| Cards nested inside cards | Creates redundant borders, cramped inner padding, and muddy elevation hierarchy. | One container surface with internal dividers (`border-t`) or spacing steps instead of nested boxes. |
| Forced bento grids with mismatched filler tiles | Pads empty grid cells with vague slogans or oversized icons just to fill a rectangle. | Show only real capabilities in a straightforward grid or list that collapses cleanly on mobile. |
| Double-stacked section padding and center-aligned walls of text | Creates huge dead voids between sections and forces eyes to hunt for line starts. | Consistent section rhythm (for example, `32px` to `48px` vertical gaps) and left-aligned reading columns (`60ch` to `72ch` max width). |

---

## 3. Iconography & Fake Content Slop

| Slop Pattern | Why It Fails | Build This Instead |
| --- | --- | --- |
| Emojis used as UI or feature icons | Renders inconsistently across OSes, clashes with typography, and reads as low-effort AI output. | Use the project's SVG icon library sparingly, or omit icons when plain labels are clearer. |
| Sparkle icons on every button and pill eyebrows above every heading | Trains users to ignore labels and makes non-AI actions look like gimmicks. | Clear verb-first button labels (`Save changes`, `Export CSV`) and plain section headings. |
| Invented stats (`10x faster`, `99.9% uptime`, `Trusted by 10,000+`) | Fabricated proof destroys user trust and violates accuracy standards. | State verifiable product facts (supported formats, real limits, exact counts) or omit the metric strip entirely. |
| Placeholder testimonials (`Sarah M., CEO at Acme`, `John Doe`, `Lorem ipsum`) | Instantly signals an unfinished or dishonest template. | Show a concrete workflow walkthrough, live sample data clearly marked as sample, or an honest empty state. |
| Generic marketing filler (`Unlock your potential`, `Elevate your workflow`, `Game-changer`) | Says nothing concrete about what the software actually does. | Plain, specific copy naming the user action and outcome. |

---

## 4. Interaction & Accessibility Slop

| Slop Pattern | Why It Fails | Build This Instead |
| --- | --- | --- |
| Happy-path-only screens | Leaves users staring at blank panels or broken layouts during fetches, empty lists, or API errors. | Always build explicit loading, empty (with next action), and error (with retry) states. |
| `animate-bounce` or decorative `animate-pulse` on live controls | Distracts reading and creates motion discomfort for sensitive users. | Reserve `animate-pulse` strictly for skeleton loaders; keep hover and active transitions subtle (`150ms` to `200ms`). |
| `<div onClick={...}>` instead of `<button>` or `<a>` | Breaks keyboard focus, Enter/Space activation, and screen reader announcements. | Use `<button type="button">` for actions and `<a href="...">` for navigation. |
| `outline-none` without a focus replacement | Traps keyboard users with no visible indicator of where focus sits. | Keep native focus rings or replace with `focus-visible:outline-2` / `focus-visible:ring-2`. |
| Icon-only buttons without `aria-label` and horizontal overflow at `375px` | Makes controls invisible to assistive tech and forces horizontal scrolling on phones. | Add clear `aria-label` text on every icon button, meet `44px` tap targets on mobile controls, and test wrapping at `375px`. |
