#!/usr/bin/env node

import fs from "node:fs";
import { fileURLToPath } from "node:url";

export function parseRgbColor(cssColor) {
  if (typeof cssColor !== "string") {
    return null;
  }
  const match =
    /rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d*(?:\.\d+)?))?\s*\)/i.exec(
      cssColor.trim()
    );
  if (!match) {
    return null;
  }
  const r = Math.min(255, Math.max(0, Number(match[1])));
  const g = Math.min(255, Math.max(0, Number(match[2])));
  const b = Math.min(255, Math.max(0, Number(match[3])));
  const a = match[4] !== undefined ? Math.min(1, Math.max(0, Number(match[4]))) : 1;
  return { r, g, b, a };
}

function linearizeChannel(channel255) {
  const srgb = channel255 / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }) {
  const R = linearizeChannel(r);
  const G = linearizeChannel(g);
  const B = linearizeChannel(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateDomMetrics(snapshot) {
  const findings = [];
  const viewport = snapshot?.viewport || { width: 1440, height: 900 };
  const viewportLabel = `${viewport.width}x${viewport.height}`;

  if (
    typeof snapshot?.scrollWidth === "number" &&
    typeof snapshot?.clientWidth === "number" &&
    snapshot.scrollWidth > snapshot.clientWidth + 1
  ) {
    findings.push({
      viewport: viewportLabel,
      ruleId: "horizontal-overflow",
      severity: "error",
      selector: "document.documentElement",
      message: `Horizontal overflow detected (${snapshot.scrollWidth}px > ${snapshot.clientWidth}px).`,
    });
  }

  if (typeof snapshot?.visibleH1Count === "number" && snapshot.visibleH1Count > 1) {
    findings.push({
      viewport: viewportLabel,
      ruleId: "multiple-h1-rendered",
      severity: "error",
      selector: "h1",
      message: `Rendered ${snapshot.visibleH1Count} visible <h1> headings; keep exactly 1.`,
    });
  }

  if (viewport.width <= 480 && Array.isArray(snapshot?.tapTargets)) {
    for (const target of snapshot.tapTargets) {
      if (target.width < 40 || target.height < 36) {
        findings.push({
          viewport: viewportLabel,
          ruleId: "small-tap-target",
          severity: "warn",
          selector: target.selector || "interactive-control",
          message: `Tap target too small (${Math.round(target.width)}x${Math.round(
            target.height
          )}px); aim for at least 40x36px on mobile.`,
        });
      }
    }
  }

  if (Array.isArray(snapshot?.textSamples)) {
    for (const sample of snapshot.textSamples) {
      const fg = parseRgbColor(sample.fg);
      const bg = parseRgbColor(sample.bg);
      if (!fg || !bg || fg.a === 0 || bg.a === 0) {
        continue;
      }
      const ratio = contrastRatio(fg, bg);
      const fontSize = Number(sample.fontSizePx) || 16;
      const fontWeight = Number(sample.fontWeight) || 400;
      const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const threshold = isLargeText ? 3.0 : 4.5;

      if (ratio < threshold) {
        findings.push({
          viewport: viewportLabel,
          ruleId: "low-contrast-text",
          severity: "error",
          selector: sample.selector || "text",
          message: `Text contrast ${ratio.toFixed(2)}:1 is below WCAG AA (${threshold}:1).`,
        });
      }
    }
  }

  if (Array.isArray(snapshot?.sectionGaps)) {
    for (const gap of snapshot.sectionGaps) {
      if (typeof gap.gapPx === "number" && gap.gapPx > 120) {
        findings.push({
          viewport: viewportLabel,
          ruleId: "dead-whitespace-gap",
          severity: "warn",
          selector: gap.selector || "section",
          message: `Large vertical gap (${Math.round(
            gap.gapPx
          )}px > 120px) suggests double-stacked margins/paddings.`,
        });
      }
    }
  }

  return findings;
}

function parseViewports(raw) {
  return raw.split(",").map((token) => {
    const match = /^(\d+)x(\d+)$/i.exec(token.trim());
    if (!match) {
      throw new Error(`Invalid viewport '${token}'. Expected WxH (e.g. 375x812).`);
    }
    return { width: Number(match[1]), height: Number(match[2]) };
  });
}

function parseBrowserArgs(argv) {
  const options = {
    url: null,
    viewports: [
      { width: 375, height: 812 },
      { width: 1440, height: 900 },
    ],
    format: "text",
    strict: false,
    timeout: 15000,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--strict") {
      options.strict = true;
    } else if (arg === "--viewports") {
      const next = argv[i + 1];
      if (!next) throw new Error("--viewports requires a comma-separated WxH list");
      options.viewports = parseViewports(next);
      i += 1;
    } else if (arg === "--format") {
      const next = argv[i + 1];
      if (next !== "text" && next !== "json") {
        throw new Error("--format must be 'text' or 'json'");
      }
      options.format = next;
      i += 1;
    } else if (arg === "--timeout") {
      const next = Number(argv[i + 1]);
      if (!Number.isFinite(next) || next <= 0) {
        throw new Error("--timeout requires a positive millisecond number");
      }
      options.timeout = next;
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!options.url) {
      options.url = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }

  return options;
}

function printHelp() {
  console.log(`audit-browser - Live viewport layout & WCAG contrast audit (optional Playwright)

Usage:
  node audit-browser.mjs <url> [options]

Options:
  --viewports <list>    Comma-separated WxH viewports (default: 375x812,1440x900)
  --format text|json    Output format (default: text)
  --strict              Exit with code 1 on warnings as well as errors
  --timeout <ms>        Navigation timeout in milliseconds (default: 15000)
  -h, --help            Show this help message
`);
}

function formatTextReport(url, findings, viewports) {
  const lines = [];
  for (const finding of findings) {
    lines.push(
      `[${finding.viewport}] [${finding.severity}] ${finding.ruleId} (${finding.selector}): ${finding.message}`
    );
  }
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;
  lines.push(
    `Audited ${url} across ${viewports.length} viewport(s): ${errors} error(s), ${warnings} warning(s).`
  );
  return lines.join("\n");
}

async function collectViewportSnapshot(page, viewport) {
  await page.setViewportSize(viewport);
  return page.evaluate((vp) => {
    function describeElement(el) {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : "";
      const cls =
        typeof el.className === "string" && el.className.trim()
          ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}`
          : "";
      return `${tag}${id}${cls}`;
    }

    function resolveOpaqueBg(el) {
      let current = el;
      while (current && current instanceof Element) {
        const bg = getComputedStyle(current).backgroundColor;
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
          return bg;
        }
        current = current.parentElement;
      }
      return "rgb(255, 255, 255)";
    }

    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;

    const visibleH1Count = Array.from(document.querySelectorAll("h1")).filter((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0
      );
    }).length;

    const tapTargets = Array.from(
      document.querySelectorAll("a, button, input, select, textarea, [role='button']")
    )
      .slice(0, 80)
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          selector: describeElement(el),
          width: rect.width,
          height: rect.height,
        };
      })
      .filter((t) => t.width > 0 && t.height > 0);

    const textSamples = Array.from(
      document.querySelectorAll("h1, h2, h3, p, a, button, label, li, td, th")
    )
      .slice(0, 100)
      .filter((el) => el.textContent && el.textContent.trim().length > 0)
      .map((el) => {
        const style = getComputedStyle(el);
        return {
          selector: describeElement(el),
          fontSizePx: parseFloat(style.fontSize) || 16,
          fontWeight: parseInt(style.fontWeight, 10) || 400,
          fg: style.color,
          bg: resolveOpaqueBg(el),
        };
      });

    const sections = Array.from(document.querySelectorAll("main > section, section")).slice(
      0,
      20
    );
    const sectionGaps = [];
    for (let i = 1; i < sections.length; i += 1) {
      const prevRect = sections[i - 1].getBoundingClientRect();
      const currRect = sections[i].getBoundingClientRect();
      const gapPx = currRect.top - prevRect.bottom;
      if (gapPx > 0) {
        sectionGaps.push({
          selector: describeElement(sections[i]),
          gapPx,
        });
      }
    }

    return {
      viewport: vp,
      scrollWidth,
      clientWidth,
      visibleH1Count,
      tapTargets,
      textSamples,
      sectionGaps,
    };
  }, viewport);
}

export async function runBrowserAuditCli(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseBrowserArgs(argv);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 2;
  }

  if (options.help) {
    printHelp();
    return 0;
  }

  if (!options.url) {
    console.error("Error: Missing <url>. Run with --help for usage.");
    return 2;
  }

  let playwright;
  try {
    playwright = await import("playwright");
  } catch {
    console.error(
      "Install Playwright to run live browser audits: npm install -D playwright"
    );
    return 2;
  }

  const browser = await playwright.chromium.launch({ headless: true });
  const findings = [];
  try {
    const page = await browser.newPage();
    await page.goto(options.url, {
      waitUntil: "networkidle",
      timeout: options.timeout,
    });

    for (const viewport of options.viewports) {
      const snapshot = await collectViewportSnapshot(page, viewport);
      findings.push(...evaluateDomMetrics(snapshot));
    }
  } finally {
    await browser.close();
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          url: options.url,
          viewports: options.viewports,
          findings,
          summary: { errors, warnings },
        },
        null,
        2
      )
    );
  } else {
    console.log(formatTextReport(options.url, findings, options.viewports));
  }

  if (errors > 0) return 1;
  if (options.strict && warnings > 0) return 1;
  return 0;
}

function isExecutedDirectly() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    const entryPath = fs.realpathSync(process.argv[1]);
    const selfPath = fs.realpathSync(fileURLToPath(import.meta.url));
    return entryPath === selfPath;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  runBrowserAuditCli()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error(`Error: ${err.message}`);
      process.exit(2);
    });
}
