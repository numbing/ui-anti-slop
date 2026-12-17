# ui-anti-slop

An open-source Agent Skill and zero-dependency linter that stops AI coding agents from generating generic UI slop and enforces real design tokens, content-driven layouts, accessible markup, and live viewport quality.

**Live interactive showcase:** https://numbing.github.io/ui-anti-slop/

[![Before vs. After comparison showing 6 UI slop violations reduced to 0 with ui-anti-slop](./docs/before-after.jpg)](https://numbing.github.io/ui-anti-slop/)

## Why this is different from prompt-only skills

Most anti-slop prompts fail for two reasons: models ignore vague style advice, and teams cannot turn a strict linter on across an existing repo full of legacy files.

`ui-anti-slop` solves both:

1. **13 static & structural rules** (`check-ui-slop.mjs`) covering emojis, gradients, raw colors, Tailwind hue sprawl, nested cards, broken heading hierarchy, and missing loading/empty/error states.
2. **Git diff mode (`--diff` / `--staged`)** so teams can drop it into a production repo today and block only newly introduced slop in pull requests.
3. **One-command auto-setup (`--init`)** that inspects `package.json`, theme files, and icon libraries to generate `.ui-antislop.json`.
4. **4 greenfield visual directions** (*Warm Editorial*, *Dense Utility Tool*, *Technical Mono*, *High-Contrast Dark Studio*) so removing gradients never produces gray wireframes.
5. **Optional live browser audit (`audit-browser.mjs`)** using Playwright to catch horizontal overflow, undersized mobile tap targets, WCAG AA contrast failures, multiple rendered `<h1>` tags, and dead whitespace gaps at `375px` and `1440px`.

## Installation

### Using the Skills CLI

```bash
npx skills add numbing/ui-anti-slop
```

### Manual installation

Copy `skills/ui-anti-slop/` into the skills folder for your agent:

- **Antigravity, Codex, Gemini CLI**: `.agents/skills/ui-anti-slop/`
- **Claude Code**: `.claude/skills/ui-anti-slop/`
- **Cursor**: `.cursor/skills/ui-anti-slop/`

## Quick start

Requires Node.js 18 or newer, with zero required npm dependencies:

```bash
# 1. Auto-detect your styling stack & theme files, and create .ui-antislop.json
node skills/ui-anti-slop/scripts/check-ui-slop.mjs --init

# 2. Lint specific directories or files
node skills/ui-anti-slop/scripts/check-ui-slop.mjs src/

# 3. Lint only newly added or modified lines in git (ideal for existing repos & PRs)
node skills/ui-anti-slop/scripts/check-ui-slop.mjs --diff

# 4. Optional live Playwright viewport & WCAG contrast audit
node skills/ui-anti-slop/scripts/audit-browser.mjs http://localhost:3000
```

## Before vs. After

| Dimension | Default AI Slop | With `ui-anti-slop` |
| --- | --- | --- |
| Surfaces & Color | Unsolicited `bg-gradient-to-r from-purple-600`, hardcoded `#hex`, 5+ mixed Tailwind hues | Existing theme tokens, flat surfaces, `1px` borders, one deliberate accent |
| Layout | Repeated 3-card icon walls, nested cards inside cards, colored left-border stat tiles | Hairline-divided lists, typographic metric bars, real product UI or tables |
| Content & States | Emoji icons, "10x faster", "Acme Corp", happy-path-only data lists | Project icon set used sparingly, verifiable facts, explicit loading/empty/error states |
| Accessibility | `<div onClick={...}>`, `outline-none` without focus replacement, skipped headings | Semantic `<button>` / `<a>`, `focus-visible` ring, sequential `h1 -> h2 -> h3` |

Example diff caught by the linter:

```tsx
// Before: fails 5 rules (gradient, emoji, fake proof, clickable div, focus strip)
<section className="bg-gradient-to-r from-indigo-600 to-purple-600 p-12 text-center">
  <h2>🚀 Built to be 10x faster</h2>
  <div onClick={openDemo} className="outline-none cursor-pointer">
    Trusted by 10,000+ teams
  </div>
</section>

// After: passes with zero violations
<section className="border-t border-border bg-surface py-10">
  <div className="mx-auto max-w-4xl px-4">
    <h2 className="text-2xl font-semibold text-ink">Track applications in one table</h2>
    <p className="mt-2 text-muted">
      Save job links, interview dates, and follow-ups without spreadsheet clutter.
    </p>
    <button
      type="button"
      onClick={openDemo}
      className="mt-4 rounded-md bg-accent px-4 py-2 text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      Open interactive preview
    </button>
  </div>
</section>
```

## Linter rules

| Rule ID | Scope | Default | What it catches |
| --- | --- | --- | --- |
| `no-ui-emoji` | Static | `error` | Decorative emojis in JSX, HTML, or UI strings |
| `no-gradient-background` | Static | `error` | CSS/Tailwind gradients and rainbow `bg-clip-text` + `text-transparent` |
| `no-hardcoded-color` | Static | `warn` | Hardcoded `#hex`, `rgb()`, `rgba()`, `hsl()`, `hsla()` outside theme/token files |
| `no-slop-animation` | Static | `warn` | `animate-bounce` anywhere, or `animate-pulse` outside skeleton/loading files |
| `no-fake-social-proof` | Static | `error` | Placeholder and vanity claims (`Acme Corp`, `John Doe`, `10x faster`, `99.9% uptime`, `Trusted by 10,000+`, `Lorem ipsum`) |
| `no-colored-left-border-stat` | Static | `warn` | `border-l-2` / `border-l-4` paired with bright Tailwind color borders |
| `no-clickable-div` | Static | `error` | `<div` with `onClick`, `@click`, or `v-on:click` missing a `role=` attribute |
| `no-focus-strip` | Static | `error` | `outline-none` or `outline: none` without `focus:`, `focus-visible:`, or `ring` |
| `no-em-dash-ui` | Static | `warn` | Em dash characters in UI markup or user-facing strings |
| `no-hue-sprawl` | Structural | `warn` | 4 or more unrelated Tailwind color hues mixed inside a single file |
| `no-nested-cards` | Structural | `warn` | Bordered or shadowed cards nested inside other cards |
| `no-broken-heading-order` | Structural | `error` | Multiple `<h1>` elements or skipped heading levels in a file |
| `no-missing-async-states` | Structural | `warn` | Async/fetched list renders missing explicit empty or error states |

## GitHub Action (PR Diff Gate)

Add `.github/workflows/ui-anti-slop.yml` to catch new AI UI slop in pull requests without failing on older files:

```yaml
name: UI Anti-Slop
on: [pull_request]

jobs:
  lint-ui:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npx skills add numbing/ui-anti-slop -y
      - run: node .agents/skills/ui-anti-slop/scripts/check-ui-slop.mjs --diff --base origin/main
```

## Configuration & overrides

Run `--init` or copy `.ui-antislop.example.json` to `.ui-antislop.json` to override rule severities (`"error"`, `"warn"`, `"off"`), adjust `maxHueFamilies`, skip theme/token paths, or add project-specific banned phrases.

Inline and file-level escapes for intentional exceptions:

```tsx
// ui-anti-slop-ignore
<div className="bg-gradient-to-b from-surface to-bg" />
```

Place `// ui-anti-slop-ignore-file` in the first 5 lines of a fixture file to skip scanning that file entirely.

## Hosting the interactive showcase on GitHub Pages

The `docs/` folder contains a zero-build static showcase site served at https://numbing.github.io/ui-anti-slop/. In your GitHub repository settings, go to **Settings -> Pages**, choose **Deploy from a branch**, and select `main` with the `/docs` folder.

## Built at Apply Tracker

This skill was extracted from the production UI craft and anti-slop rules used at [Apply Tracker](https://www.apply-tracker.com), a job application tracker, CV maker, and resume checker.

## License

MIT
