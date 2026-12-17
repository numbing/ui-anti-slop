// ui-anti-slop-ignore-file

export const SHOWCASE_SCENARIOS = {
  hero: {
    label: "SaaS Hero",
    beforeScore: "6 violations",
    afterScore: "0 violations",
    beforeHtml: `
      <div class="slop-frame">
        <div style="text-align:center">
          <span class="slop-pill">&#10024; AI-Powered Platform</span>
          <h3 class="slop-h">&#128640; Unlock 10x faster workflows</h3>
          <p class="slop-sub">Trusted by 10,000+ teams at Acme Corp to elevate productivity.</p>
        </div>
        <div class="slop-cards-3">
          <div class="slop-mini-card">&#128293; Smart Sync</div>
          <div class="slop-mini-card">&#127919; AI Magic</div>
          <div class="slop-mini-card">&#9889; 99.9% Uptime</div>
        </div>
      </div>
    `,
    beforeViolations: [
      { rule: "no-gradient-background", note: "Unsolicited purple-to-cyan gradient backdrop" },
      { rule: "no-ui-emoji", note: "Rocket, fire, target, and sparkle emojis used as icons" },
      { rule: "no-fake-social-proof", note: "Fabricated '10x faster', 'Trusted by 10,000+', 'Acme Corp'" },
      { rule: "no-hardcoded-color", note: "Raw hex/rgba values outside design tokens" },
    ],
    afterHtml: `
      <div class="clean-frame">
        <h3 class="clean-h">Track job applications in one table</h3>
        <p class="clean-sub">Save role links, interview stages, and follow-up dates in one calm workspace.</p>
        <div class="clean-rows">
          <div class="clean-row"><strong>Free plan</strong><span>Track up to 50 active applications</span></div>
          <div class="clean-row"><strong>Local &amp; exportable</strong><span>CSV export available anytime</span></div>
        </div>
        <button type="button" class="clean-cta">Start tracking</button>
      </div>
    `,
    afterNotes: [
      { rule: "Tokens", note: "Uses Warm Editorial surface, border, and accent variables" },
      { rule: "Layout", note: "Left-aligned hierarchy with hairline-divided facts instead of 3-card wall" },
      { rule: "Copy", note: "Verifiable product limits with zero fabricated stats" },
    ],
  },
  dashboard: {
    label: "Analytics Dashboard",
    beforeScore: "5 violations",
    afterScore: "0 violations",
    beforeHtml: `
      <div class="slop-frame">
        <h3 class="slop-h">&#128202; Growth Overview</h3>
        <div class="slop-cards-3">
          <div class="slop-stat-left"><strong>Total Users</strong><div>12,480</div></div>
          <div class="slop-stat-left slop-stat-left-alt"><strong>Revenue</strong><div>+240%</div></div>
          <div class="slop-stat-left slop-stat-left-warn"><strong>Latency</strong><div>12ms</div></div>
        </div>
      </div>
    `,
    beforeViolations: [
      { rule: "no-colored-left-border-stat", note: "Colored border-l-4 stat tiles (blue, green, amber)" },
      { rule: "no-hue-sprawl", note: "Mixes 4+ unrelated bright accent hues on one screen" },
      { rule: "no-missing-async-states", note: "Renders fetched list without loading, empty, or error states" },
      { rule: "no-clickable-div", note: "Interactive stat row built as <div onClick> without role" },
    ],
    afterHtml: `
      <div class="clean-frame">
        <h3 class="clean-h">Weekly pipeline summary</h3>
        <p class="clean-sub">Updated on each saved application or interview stage change.</p>
        <div class="clean-rows">
          <div class="clean-row"><span>Applications sent</span><strong>18</strong></div>
          <div class="clean-row"><span>Active interviews</span><strong>4</strong></div>
          <div class="clean-row"><span>Follow-ups due</span><strong>2</strong></div>
        </div>
      </div>
    `,
    afterNotes: [
      { rule: "Typography", note: "Tabular numbers aligned in a single hairline-divided table" },
      { rule: "States", note: "Pairs populated view with explicit loading, empty, and retry states" },
      { rule: "Semantics", note: "Keyboard-accessible buttons and clean single-accent hierarchy" },
    ],
  },
  pricing: {
    label: "Pricing & Limits",
    beforeScore: "4 violations",
    afterScore: "0 violations",
    beforeHtml: `
      <div class="slop-frame">
        <h3 class="slop-h">&#128142; Elevate Your Workflow</h3>
        <p class="slop-sub">Lorem ipsum dolor sit amet, seamless enterprise scale.</p>
        <div class="slop-cards-3">
          <div class="slop-mini-card">Starter $0</div>
          <div class="slop-mini-card">Pro $29 (Popular)</div>
          <div class="slop-mini-card">Enterprise Custom</div>
        </div>
      </div>
    `,
    beforeViolations: [
      { rule: "no-nested-cards", note: "Bordered feature boxes nested inside outer plan cards" },
      { rule: "no-fake-social-proof", note: "Placeholder 'Lorem ipsum' copy inside pricing table" },
      { rule: "no-focus-strip", note: "CTA button used outline-none with no focus-visible ring" },
      { rule: "no-broken-heading-order", note: "Skipped heading hierarchy (h1 straight to h4)" },
    ],
    afterHtml: `
      <div class="clean-frame">
        <h3 class="clean-h">Plan comparison</h3>
        <p class="clean-sub">Exact storage and export limits with no hidden feature walls.</p>
        <div class="clean-rows">
          <div class="clean-row"><strong>Free</strong><span>50 applications, 2 CV versions</span></div>
          <div class="clean-row"><strong>Pro</strong><span>Unlimited applications, AI feedback</span></div>
        </div>
      </div>
    `,
    afterNotes: [
      { rule: "Structure", note: "Clean comparison rows replace cramped 3-card checkmark walls" },
      { rule: "Focus", note: "Every button preserves a visible 2px focus-visible outline" },
      { rule: "Headings", note: "Sequential h1 -> h2 -> h3 order across the whole document" },
    ],
  },
};

export const TASTE_PRESETS = {
  "warm-editorial": {
    name: "Warm Editorial",
    summary: "Best for content products, career tools, and calm SaaS landing pages.",
    heading: "Calm reading hierarchy with warm cream surfaces",
    body: "Pairs Fraunces headings with Plus Jakarta Sans body copy, 1px warm borders, and a single earthy olive accent.",
    cta: "Save draft",
    tokens: `--bg: #faefde;\n--surface: #fff9ef;\n--border: #dfd3be;\n--ink: #2f321c;\n--muted: #5d6048;\n--accent: #626739;`,
  },
  "dense-utility": {
    name: "Dense Utility Tool",
    summary: "Best for trackers, tables, and productivity dashboards.",
    heading: "Compact data density with tabular numerals",
    body: "Uses crisp neutral white surfaces, 4px spacing rhythm, hairline table dividers, and a restrained slate-blue accent.",
    cta: "Export CSV",
    tokens: `--bg: #f6f7f8;\n--surface: #ffffff;\n--border: #dfe3e8;\n--ink: #161b22;\n--muted: #57606a;\n--accent: #1f5f8b;`,
  },
  "technical-mono": {
    name: "Technical Mono",
    summary: "Best for developer tools, CLIs, and API documentation.",
    heading: "release-v1.4.0 // schema check passed",
    body: "Combines paper-toned surfaces, crisp 4px corners, monospace metadata labels, and high-contrast burnt-orange actions.",
    cta: "Run check",
    tokens: `--bg: #f4f4f1;\n--surface: #fcfcfa;\n--border: #d6d5ce;\n--ink: #181816;\n--muted: #5a5952;\n--accent: #9a3412;`,
  },
  "dark-studio": {
    name: "High-Contrast Dark Studio",
    summary: "Use only when dark mode is requested. Matte charcoal, zero neon glow.",
    heading: "Focused low-glare workspace without purple gradients",
    body: "Replaces pure #000 and neon cyan glows with matte charcoal layers, 1px structural borders, and warm copper accents.",
    cta: "Render clip",
    tokens: `--bg: #141517;\n--surface: #1d1f22;\n--border: #2e3238;\n--ink: #eef0f3;\n--muted: #a1a7b3;\n--accent: #d97745;`,
  },
};
