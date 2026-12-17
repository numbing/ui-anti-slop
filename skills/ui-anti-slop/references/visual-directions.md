# Greenfield Visual Directions

When a project already has design tokens, match them. When starting from scratch, do not leave a bare unstyled wireframe and do not default to purple gradients. Pick **one** direction below and put its variables in a dedicated `tokens.css` or `theme.ts` file.

---

## 1. Warm Editorial

Best for: content products, career tools, documentation, calm SaaS landing pages.

```css
:root {
  --bg: #faefde;
  --surface: #fff9ef;
  --border: #dfd3be;
  --ink: #2f321c;
  --muted: #61644b;
  --accent: #626739;
  --on-accent: #fff9ef;
}
```

- **Typography**: Serif display headings (`Fraunces` or `Newsreader`) paired with clean geometric sans body (`Plus Jakarta Sans` or `Inter`).
- **Craft rules**: `8px` to `12px` radius, `1px` warm borders, subtle elevation only on interactive overlays, generous reading width (`62ch` max).

---

## 2. Dense Utility Tool

Best for: dashboards, trackers, data tables, CRM/admin tools, productivity apps.

```css
:root {
  --bg: #f6f7f8;
  --surface: #ffffff;
  --border: #dfe3e8;
  --ink: #161b22;
  --muted: #57606a;
  --accent: #1f5f8b;
  --on-accent: #ffffff;
}
```

- **Typography**: Single clean sans (`Plus Jakarta Sans` or `Inter`) with `tabular-nums` on every metric, date, price, and table cell.
- **Craft rules**: `6px` to `8px` radius, `4px` spacing grid, `1px` row dividers instead of heavy card shadows, compact sticky headers.

---

## 3. Technical Mono

Best for: developer tools, CLIs, API portals, release logs, observability views.

```css
:root {
  --bg: #f4f4f1;
  --surface: #fcfcfa;
  --border: #d6d5ce;
  --ink: #181816;
  --muted: #5a5952;
  --accent: #9a3412;
  --on-accent: #fcfcfa;
}
```

- **Typography**: Crisp grotesque sans for prose + monospace (`JetBrains Mono` or `IBM Plex Mono`) for eyebrow labels, badges, counts, and code blocks.
- **Craft rules**: Sharp `4px` radius, uppercase tracked metadata labels (`12px`), keyboard shortcuts visible next to primary actions.

---

## 4. High-Contrast Dark Studio

Best for: audio/video editors, terminal-adjacent tools, or projects where the user explicitly asks for dark mode.

```css
:root {
  --bg: #141517;
  --surface: #1d1f22;
  --border: #2e3238;
  --ink: #eef0f3;
  --muted: #a1a7b3;
  --accent: #d97745;
  --on-accent: #141517;
}
```

- **Typography**: Neutral sans with slightly relaxed letter-spacing on dark surfaces for legibility.
- **Craft rules**: Matte charcoal surfaces instead of pitch black (`#000`), `1px` structural hairlines instead of neon glows, and zero purple/cyan gradient backdrops.
