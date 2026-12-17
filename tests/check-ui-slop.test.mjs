import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_CONFIG,
  detectProjectSetup,
  filterFindingsByChangedLines,
  parseUnifiedDiff,
  scanContent,
} from "../skills/ui-anti-slop/scripts/check-ui-slop.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(
  __dirname,
  "../skills/ui-anti-slop/scripts/check-ui-slop.mjs"
);

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ui-anti-slop-test-"));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("scanContent static rules", () => {
  it("flags decorative emojis in UI markup", () => {
    const code = `export function Hero() {\n  return <h1>\u{1F680} Launch faster</h1>;\n}`;
    const findings = scanContent(code, "src/Hero.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-ui-emoji");
    assert.equal(findings[0].severity, "error");
    assert.equal(findings[0].line, 2);
  });

  it("flags CSS and Tailwind gradients and rainbow clip text", () => {
    const code = [
      `<div className="bg-gradient-to-r from-indigo-500 to-purple-600" />`,
      `<h2 className="bg-clip-text text-transparent">Title</h2>`,
      `<div style={{ background: "linear-gradient(90deg, var(--a), var(--b))" }} />`,
    ].join("\n");
    const findings = scanContent(code, "src/Banner.tsx");
    assert.equal(findings.length, 3);
    for (const finding of findings) {
      assert.equal(finding.ruleId, "no-gradient-background");
      assert.equal(finding.severity, "error");
    }
  });

  it("flags hardcoded hex, rgb, and hsl colors while ignoring href anchors", () => {
    const code = [
      `<a href="#pricing">Pricing</a>`,
      `<div style={{ color: "#1976d2", background: "rgba(0, 0, 0, 0.5)" }} />`,
      `.badge { border-color: hsl(210, 50%, 40%); }`,
    ].join("\n");
    const findings = scanContent(code, "src/Card.tsx");
    assert.equal(findings.length, 2);
    assert.equal(findings[0].ruleId, "no-hardcoded-color");
    assert.equal(findings[0].severity, "warn");
    assert.equal(findings[0].line, 2);
    assert.equal(findings[1].line, 3);
  });

  it("flags animate-bounce anywhere and animate-pulse outside loading/skeleton files", () => {
    const code = `<span className="animate-bounce animate-pulse">New</span>`;
    const regularFindings = scanContent(code, "src/Badge.tsx");
    assert.equal(regularFindings.length, 1);
    assert.equal(regularFindings[0].ruleId, "no-slop-animation");
    assert.equal(regularFindings[0].severity, "warn");

    const pulseOnly = `<div className="animate-pulse h-4 w-24 bg-surface" />`;
    assert.equal(scanContent(pulseOnly, "src/Badge.tsx").length, 1);
    assert.equal(scanContent(pulseOnly, "src/TableSkeleton.tsx").length, 0);
  });

  it("flags placeholder and invented social proof strings", () => {
    const code = [
      `<p>Trusted by 10,000+ teams worldwide</p>`,
      `<p>10x faster than spreadsheets</p>`,
      `<p>99.9% uptime guaranteed</p>`,
      `<span>John Doe, Acme Corp</span>`,
      `<p>Lorem ipsum dolor sit amet</p>`,
    ].join("\n");
    const findings = scanContent(code, "src/Proof.tsx");
    assert.equal(findings.length, 5);
    for (const finding of findings) {
      assert.equal(finding.ruleId, "no-fake-social-proof");
      assert.equal(finding.severity, "error");
    }
  });

  it("flags colored left-border stat tiles", () => {
    const code = `<div className="border-l-4 border-indigo-500 p-4">42</div>`;
    const findings = scanContent(code, "src/StatTile.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-colored-left-border-stat");
    assert.equal(findings[0].severity, "warn");
  });

  it("flags clickable divs missing role and allows divs with explicit role", () => {
    const code = [
      `<div onClick={handleOpen}>Open</div>`,
      `<div role="button" tabIndex={0} onClick={handleOpen}>Open</div>`,
    ].join("\n");
    const findings = scanContent(code, "src/Row.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-clickable-div");
    assert.equal(findings[0].severity, "error");
    assert.equal(findings[0].line, 1);
  });

  it("flags outline-none without focus replacement and allows focus-visible ring", () => {
    const code = [
      `<button className="outline-none px-3 py-2">Save</button>`,
      `<button className="outline-none focus-visible:ring-2 px-3 py-2">Save</button>`,
    ].join("\n");
    const findings = scanContent(code, "src/Buttons.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-focus-strip");
    assert.equal(findings[0].severity, "error");
    assert.equal(findings[0].line, 1);
  });

  it("flags em dashes in UI strings while ignoring pure comment lines", () => {
    const code = [
      `// A comment with \u2014 is ignored`,
      `<p>Track jobs \u2014 without spreadsheets</p>`,
    ].join("\n");
    const findings = scanContent(code, "src/Copy.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-em-dash-ui");
    assert.equal(findings[0].severity, "warn");
    assert.equal(findings[0].line, 2);
  });

  it("passes a clean, tokenized, accessible React component with zero findings", () => {
    const code = `
export function PricingLink({ onSelect }) {
  return (
    <section className="border-t border-border bg-surface py-10">
      <h2 className="text-xl font-semibold text-ink">Simple workspace limits</h2>
      <p className="mt-2 text-muted">Track up to 50 active applications on the free tier.</p>
      <div className="mt-4 flex gap-3">
        <a href="#pricing" className="text-accent underline focus-visible:outline-2">
          Compare tiers
        </a>
        <button
          type="button"
          onClick={onSelect}
          className="rounded-md bg-accent px-4 py-2 text-on-accent focus-visible:ring-2"
        >
          Start tracking
        </button>
      </div>
    </section>
  );
}
`;
    const findings = scanContent(code, "src/PricingSection.tsx");
    assert.equal(findings.length, 0);
  });

  it("respects inline ui-anti-slop-ignore and file-level ui-anti-slop-ignore-file", () => {
    const inlineCode = [
      `// ui-anti-slop-ignore`,
      `<div className="bg-gradient-to-r from-surface to-bg" />`,
      `<span className="animate-bounce">Hi</span> /* ui-anti-slop-ignore */`,
    ].join("\n");
    assert.equal(scanContent(inlineCode, "src/Special.tsx").length, 0);

    const fileIgnoreCode = [
      `// ui-anti-slop-ignore-file`,
      `export const Demo = () => <h1>\u{1F680} Lorem ipsum</h1>;`,
    ].join("\n");
    assert.equal(scanContent(fileIgnoreCode, "src/Fixture.tsx").length, 0);
  });

  it("skips no-hardcoded-color for colorIgnorePaths but still catches emojis", () => {
    const code = [
      `export const palette = { primary: "#626739" };`,
      `export const icon = "\u{1F525}";`,
    ].join("\n");
    const findings = scanContent(code, "src/lib/theme/theme.ts", DEFAULT_CONFIG);
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-ui-emoji");
  });
});

describe("scanContent structural rules", () => {
  it("flags no-hue-sprawl when 4+ unrelated Tailwind hues appear in one file", () => {
    const code = [
      `<span className="text-red-600">A</span>`,
      `<span className="bg-emerald-500">B</span>`,
      `<span className="border-amber-400">C</span>`,
      `<span className="text-purple-600">D</span>`,
    ].join("\n");
    const findings = scanContent(code, "src/Rainbow.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-hue-sprawl");
    assert.equal(findings[0].severity, "warn");
    assert.equal(findings[0].line, 4);
  });

  it("flags no-nested-cards when a card wrapper sits inside another card wrapper", () => {
    const nestedDivs = [
      `<div className="rounded-xl border p-6">`,
      `  <div className="mt-4">`,
      `    <div className="rounded-lg shadow-sm p-4">Inner</div>`,
      `  </div>`,
      `</div>`,
    ].join("\n");
    const findings = scanContent(nestedDivs, "src/Cards.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-nested-cards");
    assert.equal(findings[0].line, 3);

    const siblingCards = [
      `<Card>One</Card>`,
      `<Card>Two</Card>`,
    ].join("\n");
    assert.equal(scanContent(siblingCards, "src/Siblings.tsx").length, 0);
  });

  it("flags no-broken-heading-order for multiple h1s and skipped heading levels", () => {
    const code = [
      `<h1>Main Title</h1>`,
      `<h4>Skipped Subheading</h4>`,
      `<h1>Duplicate Hero</h1>`,
    ].join("\n");
    const findings = scanContent(code, "src/Page.tsx");
    assert.equal(findings.length, 2);
    assert.equal(findings[0].ruleId, "no-broken-heading-order");
    assert.equal(findings[0].severity, "error");
    assert.equal(findings[0].line, 2);
    assert.equal(findings[1].line, 3);
  });

  it("flags no-missing-async-states when fetched list omits empty or error handling", () => {
    const missingBoth = [
      `export function JobsList() {`,
      `  const { data, isLoading } = useQuery({ queryKey: ["jobs"] });`,
      `  if (isLoading) return <p>Loading</p>;`,
      `  return <ul>{data.map((job) => <li key={job.id}>{job.title}</li>)}</ul>;`,
      `}`,
    ].join("\n");
    const findings = scanContent(missingBoth, "src/JobsList.tsx");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].ruleId, "no-missing-async-states");
    assert.equal(findings[0].severity, "warn");
    assert.equal(findings[0].line, 4);

    const complete = [
      `export function JobsList() {`,
      `  const { data, isLoading, isError } = useQuery({ queryKey: ["jobs"] });`,
      `  if (isLoading) return <p>Loading</p>;`,
      `  if (isError) return <p>Failed to load</p>;`,
      `  if (data.length === 0) return <p>No jobs saved yet</p>;`,
      `  return <ul>{data.map((job) => <li key={job.id}>{job.title}</li>)}</ul>;`,
      `}`,
    ].join("\n");
    assert.equal(scanContent(complete, "src/JobsList.tsx").length, 0);
  });
});

describe("git diff helpers", () => {
  it("parses unified diffs across multi-hunk changes and ignores deletions", () => {
    const diff = [
      `diff --git a/src/Hero.tsx b/src/Hero.tsx`,
      `--- a/src/Hero.tsx`,
      `+++ b/src/Hero.tsx`,
      `@@ -3,0 +4,2 @@`,
      `+  <h1>One</h1>`,
      `+  <div onClick={go}>Click</div>`,
      `@@ -20,2 +22,0 @@`,
      `-  old line`,
      `-  old line 2`,
      `diff --git a/src/Old.tsx b/dev/null`,
      `--- a/src/Old.tsx`,
      `+++ /dev/null`,
      `@@ -1,2 +0,0 @@`,
      `-  removed`,
    ].join("\n");

    const map = parseUnifiedDiff(diff);
    assert.equal(map.has("src/Hero.tsx"), true);
    assert.equal(map.has("src/Old.tsx"), false);
    assert.deepEqual(Array.from(map.get("src/Hero.tsx")), [4, 5]);

    const filtered = filterFindingsByChangedLines(
      [
        { file: "src/Hero.tsx", line: 2, ruleId: "no-ui-emoji" },
        { file: "src/Hero.tsx", line: 5, ruleId: "no-clickable-div" },
        { file: "src/Other.tsx", line: 5, ruleId: "no-ui-emoji" },
      ],
      map
    );
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].ruleId, "no-clickable-div");
  });
});

describe("auto-detect and --init", () => {
  it("detects styling stack, icons, and theme files and creates .ui-antislop.json", () => {
    withTempDir((dir) => {
      fs.writeFileSync(
        path.join(dir, "package.json"),
        JSON.stringify({
          dependencies: { tailwindcss: "^4.0.0", "lucide-react": "^0.400.0" },
        }),
        "utf8"
      );
      fs.mkdirSync(path.join(dir, "src"), { recursive: true });
      fs.writeFileSync(path.join(dir, "src/theme.ts"), "export const x = 1;", "utf8");

      const detected = detectProjectSetup(dir);
      assert.equal(detected.styling, "tailwindcss");
      assert.deepEqual(detected.iconLibraries, ["lucide-react"]);
      assert.equal(detected.discoveredThemeFiles.includes("src/theme.ts"), true);

      const firstInit = spawnSync(process.execPath, [CLI_PATH, "--init"], {
        cwd: dir,
        encoding: "utf8",
      });
      assert.equal(firstInit.status, 0);
      assert.equal(fs.existsSync(path.join(dir, ".ui-antislop.json")), true);

      const secondInit = spawnSync(process.execPath, [CLI_PATH, "--init"], {
        cwd: dir,
        encoding: "utf8",
      });
      assert.equal(secondInit.status, 1);

      const forcedInit = spawnSync(process.execPath, [CLI_PATH, "--init", "--force"], {
        cwd: dir,
        encoding: "utf8",
      });
      assert.equal(forcedInit.status, 0);
    });
  });
});

describe("CLI execution", () => {
  it("exits 1 and prints file:line in text mode when errors exist", () => {
    withTempDir((dir) => {
      const target = path.join(dir, "Bad.tsx");
      fs.writeFileSync(
        target,
        `export const Bad = () => <div onClick={() => {}}>Click</div>;\n`,
        "utf8"
      );

      const res = spawnSync(process.execPath, [CLI_PATH, target], {
        encoding: "utf8",
      });

      assert.equal(res.status, 1);
      assert.match(res.stdout, /Bad\.tsx:1 \[error\] no-clickable-div/);
    });
  });

  it("outputs valid JSON with findings and summary for --format json", () => {
    withTempDir((dir) => {
      const target = path.join(dir, "Hero.tsx");
      fs.writeFileSync(
        target,
        `export const Hero = () => <h1>\u{2728} Magic</h1>;\n`,
        "utf8"
      );

      const res = spawnSync(
        process.execPath,
        [CLI_PATH, target, "--format", "json"],
        { encoding: "utf8" }
      );

      assert.equal(res.status, 1);
      const parsed = JSON.parse(res.stdout);
      assert.equal(parsed.summary.filesScanned, 1);
      assert.equal(parsed.summary.errors, 1);
      assert.equal(parsed.findings[0].ruleId, "no-ui-emoji");
    });
  });

  it("exits 0 on warnings by default and exits 1 with --strict", () => {
    withTempDir((dir) => {
      const target = path.join(dir, "WarnOnly.tsx");
      fs.writeFileSync(
        target,
        `export const WarnOnly = () => <div style={{ color: "#333" }} />;\n`,
        "utf8"
      );

      const normalRes = spawnSync(process.execPath, [CLI_PATH, target], {
        encoding: "utf8",
      });
      assert.equal(normalRes.status, 0);

      const strictRes = spawnSync(
        process.execPath,
        [CLI_PATH, target, "--strict"],
        { encoding: "utf8" }
      );
      assert.equal(strictRes.status, 1);
    });
  });

  it("respects custom --config disabling a rule", () => {
    withTempDir((dir) => {
      const target = path.join(dir, "Gradient.tsx");
      const configPath = path.join(dir, "custom.json");
      fs.writeFileSync(
        target,
        `export const G = () => <div className="bg-gradient-to-r from-a to-b" />;\n`,
        "utf8"
      );
      fs.writeFileSync(
        configPath,
        JSON.stringify({ rules: { "no-gradient-background": "off" } }),
        "utf8"
      );

      const res = spawnSync(
        process.execPath,
        [CLI_PATH, target, "--config", configPath],
        { encoding: "utf8" }
      );
      assert.equal(res.status, 0);
    });
  });

  it("prints help and exits 0 for --help", () => {
    const res = spawnSync(process.execPath, [CLI_PATH, "--help"], {
      encoding: "utf8",
    });
    assert.equal(res.status, 0);
    assert.match(res.stdout, /check-ui-slop/);
    assert.match(res.stdout, /--diff/);
    assert.match(res.stdout, /--init/);
  });
});
