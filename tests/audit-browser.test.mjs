import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  contrastRatio,
  evaluateDomMetrics,
  parseRgbColor,
} from "../skills/ui-anti-slop/scripts/audit-browser.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BROWSER_CLI_PATH = path.resolve(
  __dirname,
  "../skills/ui-anti-slop/scripts/audit-browser.mjs"
);

describe("audit-browser color & contrast helpers", () => {
  it("parses rgb() and rgba() strings accurately", () => {
    assert.deepEqual(parseRgbColor("rgb(47, 50, 28)"), {
      r: 47,
      g: 50,
      b: 28,
      a: 1,
    });
    assert.deepEqual(parseRgbColor("rgba(0, 0, 0, 0.5)"), {
      r: 0,
      g: 0,
      b: 0,
      a: 0.5,
    });
    assert.equal(parseRgbColor("not-a-color"), null);
  });

  it("computes WCAG 2.1 contrast ratios correctly", () => {
    const ratioBW = contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 });
    assert.equal(Math.round(ratioBW), 21);

    const lowRatio = contrastRatio(
      { r: 160, g: 160, b: 160 },
      { r: 255, g: 255, b: 255 }
    );
    assert.equal(lowRatio < 4.5, true);
  });
});

describe("evaluateDomMetrics", () => {
  it("flags horizontal overflow, multiple h1s, small tap targets, low contrast, and dead gaps", () => {
    const findings = evaluateDomMetrics({
      viewport: { width: 375, height: 812 },
      scrollWidth: 420,
      clientWidth: 375,
      visibleH1Count: 2,
      tapTargets: [{ selector: "button.tiny", width: 28, height: 28 }],
      textSamples: [
        {
          selector: "p.muted",
          fontSizePx: 14,
          fontWeight: 400,
          fg: "rgb(175, 175, 175)",
          bg: "rgb(255, 255, 255)",
        },
      ],
      sectionGaps: [{ selector: "section.spaced", gapPx: 150 }],
    });

    const ids = findings.map((f) => f.ruleId);
    assert.deepEqual(ids, [
      "horizontal-overflow",
      "multiple-h1-rendered",
      "small-tap-target",
      "low-contrast-text",
      "dead-whitespace-gap",
    ]);
  });

  it("passes a clean viewport snapshot with zero findings", () => {
    const findings = evaluateDomMetrics({
      viewport: { width: 375, height: 812 },
      scrollWidth: 375,
      clientWidth: 375,
      visibleH1Count: 1,
      tapTargets: [{ selector: "button.primary", width: 120, height: 42 }],
      textSamples: [
        {
          selector: "p.body",
          fontSizePx: 16,
          fontWeight: 400,
          fg: "rgb(47, 50, 28)",
          bg: "rgb(250, 239, 222)",
        },
      ],
      sectionGaps: [{ selector: "section.next", gapPx: 44 }],
    });

    assert.equal(findings.length, 0);
  });
});

describe("audit-browser CLI", () => {
  it("prints help and exits 0 for --help", () => {
    const res = spawnSync(process.execPath, [BROWSER_CLI_PATH, "--help"], {
      encoding: "utf8",
    });
    assert.equal(res.status, 0);
    assert.match(res.stdout, /audit-browser/);
    assert.match(res.stdout, /--viewports/);
  });
});
