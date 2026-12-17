#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const SCANNABLE_EXTENSIONS = new Set([
  ".tsx",
  ".jsx",
  ".ts",
  ".js",
  ".vue",
  ".svelte",
  ".html",
  ".css",
  ".scss",
]);

const ASYNC_COMPONENT_EXTENSIONS = new Set([".tsx", ".jsx", ".vue", ".svelte"]);

export const DEFAULT_SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
]);

export const DEFAULT_CONFIG = {
  ignorePaths: [
    "**/theme.*",
    "**/tokens.*",
    "**/opengraph-image.*",
    "**/pdf/**",
  ],
  colorIgnorePaths: [
    "**/theme.*",
    "**/tokens.*",
    "**/cv-templates/**",
    "**/opengraph-image.*",
    "**/pdf/**",
  ],
  maxHueFamilies: 4,
  rules: {
    "no-ui-emoji": "error",
    "no-gradient-background": "error",
    "no-hardcoded-color": "warn",
    "no-slop-animation": "warn",
    "no-fake-social-proof": "error",
    "no-colored-left-border-stat": "warn",
    "no-clickable-div": "error",
    "no-focus-strip": "error",
    "no-em-dash-ui": "warn",
    "no-hue-sprawl": "warn",
    "no-nested-cards": "warn",
    "no-broken-heading-order": "error",
    "no-missing-async-states": "warn",
  },
  extraBannedStrings: [],
};

const RULE_METADATA = {
  "no-ui-emoji": "Avoid emojis as UI or feature icons; use your SVG icon library or plain text.",
  "no-gradient-background":
    "Avoid unsolicited gradients or rainbow gradient text; use flat surfaces and theme tokens.",
  "no-hardcoded-color":
    "Avoid hardcoded hex/rgb/hsl colors in UI files; reference design tokens or CSS variables.",
  "no-slop-animation":
    "Avoid animate-bounce or decorative animate-pulse outside loading/skeleton components.",
  "no-fake-social-proof":
    "Remove placeholder copy or invented proof/metrics; state only verifiable facts.",
  "no-colored-left-border-stat":
    "Avoid colored left-border stat cards; use typographic metric bars or clean dividers.",
  "no-clickable-div":
    "Use semantic <button> or <a> elements instead of clickable <div> tags (or provide explicit ARIA role).",
  "no-focus-strip":
    "Never strip outline without a visible focus-visible or ring replacement.",
  "no-em-dash-ui":
    "Avoid em dash characters in UI copy; use a comma, colon, period, or parentheses.",
  "no-hue-sprawl":
    "Too many unrelated Tailwind hue families in one file; consolidate around a restrained palette.",
  "no-nested-cards":
    "Avoid nesting bordered/shadowed cards inside other cards; use flat dividers or spacing steps.",
  "no-broken-heading-order":
    "Keep a single <h1> per file and avoid skipping heading levels (for example h1 directly to h3).",
  "no-missing-async-states":
    "Fetched list components should handle loading, empty, and error states explicitly.",
};

const DEFAULT_FAKE_PROOF_PATTERNS = [
  /\blorem\s+ipsum\b/i,
  /\bacme\s+corp\b/i,
  /\bjohn\s+doe\b/i,
  /\bjane\s+doe\b/i,
  /\b10x\s+faster\b/i,
  /\b99\.9%\s+uptime\b/i,
  /\btrusted\s+by\s+\d[\d,]*\+/i,
];

const HUE_UTILITY_REGEX =
  /\b(?:bg|text|border|from|to|via|ring|decoration)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g;

function normalizePath(filePath) {
  return filePath.replace(/\\/g, "/");
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesGlob(filePath, pattern) {
  const normalizedFile = normalizePath(filePath).replace(/^\.\//, "");
  const normalizedPattern = normalizePath(pattern).replace(/^\.\//, "");

  let regexStr = "^";
  let i = 0;
  while (i < normalizedPattern.length) {
    const ch = normalizedPattern[i];
    if (ch === "*") {
      if (normalizedPattern[i + 1] === "*") {
        if (normalizedPattern[i + 2] === "/") {
          regexStr += "(?:.*/)?";
          i += 3;
          continue;
        }
        regexStr += ".*";
        i += 2;
        continue;
      }
      regexStr += "[^/]*";
      i += 1;
      continue;
    }
    if (ch === "?") {
      regexStr += "[^/]";
      i += 1;
      continue;
    }
    regexStr += escapeRegex(ch);
    i += 1;
  }
  regexStr += "$";

  const regex = new RegExp(regexStr);
  if (regex.test(normalizedFile)) {
    return true;
  }
  const parts = normalizedFile.split("/");
  for (let idx = 1; idx < parts.length; idx += 1) {
    if (regex.test(parts.slice(idx).join("/"))) {
      return true;
    }
  }
  return false;
}

function matchesAnyGlob(filePath, patterns) {
  return (patterns || []).some((pattern) => matchesGlob(filePath, pattern));
}

export function mergeConfig(userConfig = {}) {
  const rawMaxHues = Number(userConfig.maxHueFamilies);
  return {
    ignorePaths: Array.isArray(userConfig.ignorePaths)
      ? userConfig.ignorePaths
      : DEFAULT_CONFIG.ignorePaths,
    colorIgnorePaths: Array.isArray(userConfig.colorIgnorePaths)
      ? userConfig.colorIgnorePaths
      : DEFAULT_CONFIG.colorIgnorePaths,
    maxHueFamilies:
      Number.isFinite(rawMaxHues) && rawMaxHues >= 2
        ? rawMaxHues
        : DEFAULT_CONFIG.maxHueFamilies,
    rules: {
      ...DEFAULT_CONFIG.rules,
      ...(userConfig.rules || {}),
    },
    extraBannedStrings: Array.isArray(userConfig.extraBannedStrings)
      ? userConfig.extraBannedStrings
      : [],
  };
}

export function loadConfig(configPath, cwd = process.cwd()) {
  if (configPath) {
    const resolved = path.resolve(cwd, configPath);
    const raw = fs.readFileSync(resolved, "utf8");
    return mergeConfig(JSON.parse(raw));
  }

  const defaultCandidate = path.join(cwd, ".ui-antislop.json");
  if (fs.existsSync(defaultCandidate)) {
    const raw = fs.readFileSync(defaultCandidate, "utf8");
    return mergeConfig(JSON.parse(raw));
  }

  return mergeConfig();
}

function isPureCommentLine(trimmedLine) {
  return (
    trimmedLine.startsWith("//") ||
    trimmedLine.startsWith("/*") ||
    trimmedLine.startsWith("*") ||
    trimmedLine.startsWith("*/") ||
    trimmedLine.startsWith("<!--") ||
    trimmedLine.startsWith("{/*")
  );
}

function stripUrlAnchors(line) {
  return line
    .replace(/\b(?:href|to)\s*=\s*["'`][^"'`]*["'`]/gi, "")
    .replace(/\burl\(\s*#[^)]*\)/gi, "");
}

function getRuleSeverity(config, ruleId) {
  const severity = config.rules?.[ruleId] ?? DEFAULT_CONFIG.rules[ruleId] ?? "off";
  if (severity === "error" || severity === "warn" || severity === "off") {
    return severity;
  }
  return "warn";
}

function addFinding(findings, config, { file, line, ruleId, snippet, customMessage }) {
  const severity = getRuleSeverity(config, ruleId);
  if (severity === "off") {
    return;
  }
  findings.push({
    file: normalizePath(file),
    line,
    ruleId,
    severity,
    message: customMessage || RULE_METADATA[ruleId] || ruleId,
    snippet: snippet.trim().slice(0, 120),
  });
}

function isCardLikeOpenTag(tagName, attrs) {
  if (tagName === "Card" || tagName === "Paper" || tagName === "Panel") {
    return true;
  }
  const hasRounded = /\brounded-(?:lg|xl|2xl|3xl)\b/.test(attrs);
  const hasSurfaceEdge = /\bborder\b/.test(attrs) || /\bshadow(?:-\w+)?\b/.test(attrs);
  return hasRounded && hasSurfaceEdge;
}

export function scanContent(content, filePath, rawConfig = DEFAULT_CONFIG) {
  const config = mergeConfig(rawConfig);
  const findings = [];
  const normalizedFile = normalizePath(filePath);
  const lowerFile = normalizedFile.toLowerCase();
  const ext = path.extname(lowerFile);
  const skipColorCheck = matchesAnyGlob(normalizedFile, config.colorIgnorePaths);
  const isSkeletonOrLoading =
    lowerFile.includes("skeleton") || lowerFile.includes("loading");

  const lines = content.split(/\r?\n/);

  if (lines.slice(0, 5).some((l) => l.includes("ui-anti-slop-ignore-file"))) {
    return findings;
  }

  const extraPatterns = (config.extraBannedStrings || [])
    .filter((entry) => typeof entry === "string" && entry.trim().length > 0)
    .map((entry) => new RegExp(escapeRegex(entry.trim()), "i"));

  const fakeProofPatterns = [...DEFAULT_FAKE_PROOF_PATTERNS, ...extraPatterns];

  const distinctHues = new Set();
  let hueSprawlReported = false;
  const tagStack = [];
  let seenH1 = false;
  let prevHeadingLevel = null;
  let firstMapLine = null;
  let firstMapSnippet = "";
  const activeLines = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const prevLine = idx > 0 ? lines[idx - 1] : "";
    const lineNumber = idx + 1;

    if (
      line.includes("ui-anti-slop-ignore") ||
      prevLine.includes("ui-anti-slop-ignore")
    ) {
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed || isPureCommentLine(trimmed)) {
      continue;
    }

    activeLines.push({ lineNumber, line });

    if (/\p{Extended_Pictographic}/u.test(line)) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-ui-emoji",
        snippet: line,
      });
    }

    const hasCssGradient = /(?:linear|radial|conic)-gradient\s*\(/i.test(line);
    const hasTailwindGradient =
      /\bbg-gradient-to-(?:t|tr|r|br|b|bl|l|tl)\b/.test(line) ||
      /\bbg-(?:linear|radial|conic)\b/.test(line);
    const hasRainbowClipText =
      /\bbg-clip-text\b/.test(line) && /\btext-transparent\b/.test(line);

    if (hasCssGradient || hasTailwindGradient || hasRainbowClipText) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-gradient-background",
        snippet: line,
      });
    }

    if (!skipColorCheck) {
      const sanitizedForColor = stripUrlAnchors(line);
      const hasFuncColor = /\b(?:rgb|rgba|hsl|hsla)\s*\(/i.test(sanitizedForColor);
      const hasHexColor =
        /(?:^|[:'"`(\[\s,=])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-fA-F\w-])/.test(
          sanitizedForColor
        );

      if (hasFuncColor || hasHexColor) {
        addFinding(findings, config, {
          file: normalizedFile,
          line: lineNumber,
          ruleId: "no-hardcoded-color",
          snippet: line,
        });
      }

      if (!hueSprawlReported) {
        HUE_UTILITY_REGEX.lastIndex = 0;
        let match;
        while ((match = HUE_UTILITY_REGEX.exec(line)) !== null) {
          distinctHues.add(match[1]);
        }
        if (distinctHues.size >= config.maxHueFamilies) {
          hueSprawlReported = true;
          addFinding(findings, config, {
            file: normalizedFile,
            line: lineNumber,
            ruleId: "no-hue-sprawl",
            snippet: line,
            customMessage: `Detected ${distinctHues.size} unrelated Tailwind hues (${Array.from(
              distinctHues
            ).join(", ")}); consolidate around a restrained palette.`,
          });
        }
      }
    }

    const hasBounce = /\banimate-bounce\b/.test(line);
    const hasPulse = !isSkeletonOrLoading && /\banimate-pulse\b/.test(line);
    if (hasBounce || hasPulse) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-slop-animation",
        snippet: line,
      });
    }

    if (fakeProofPatterns.some((pattern) => pattern.test(line))) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-fake-social-proof",
        snippet: line,
      });
    }

    if (
      /\bborder-l-(?:2|4)\b/.test(line) &&
      /\bborder-(?:red|blue|green|indigo|purple|violet|pink|amber|yellow|emerald|cyan|teal|sky|orange|rose)-\d{2,3}\b/.test(
        line
      )
    ) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-colored-left-border-stat",
        snippet: line,
      });
    }

    if (
      /<div\b[^>]*\b(?:onClick|@click|v-on:click)\b/.test(line) &&
      !/\brole\s*=/.test(line)
    ) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-clickable-div",
        snippet: line,
      });
    }

    if (
      /(?:\boutline-none\b|\boutline\s*:\s*(?:none|0)\b)/.test(line) &&
      !/\b(?:focus-visible:|focus:|ring\b|ring-)/.test(line)
    ) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-focus-strip",
        snippet: line,
      });
    }

    if (/\u2014/.test(line)) {
      addFinding(findings, config, {
        file: normalizedFile,
        line: lineNumber,
        ruleId: "no-em-dash-ui",
        snippet: line,
      });
    }

    // Structural rule: no-nested-cards
    const tagRegex = /<(\/?)(Card|Paper|Panel|div|section|article)\b([^>]*)>/g;
    let tagMatch;
    while ((tagMatch = tagRegex.exec(line)) !== null) {
      const isClosing = tagMatch[1] === "/";
      const tagName = tagMatch[2];
      const attrs = tagMatch[3] || "";

      if (isClosing) {
        for (let s = tagStack.length - 1; s >= 0; s -= 1) {
          if (tagStack[s].tagName === tagName) {
            tagStack.splice(s, 1);
            break;
          }
        }
        continue;
      }

      const isSelfClosing = attrs.trimEnd().endsWith("/");
      const isCard = isCardLikeOpenTag(tagName, attrs);
      const insideCard = tagStack.some((entry) => entry.isCard);

      if (isCard && insideCard) {
        addFinding(findings, config, {
          file: normalizedFile,
          line: lineNumber,
          ruleId: "no-nested-cards",
          snippet: line,
        });
      }

      if (!isSelfClosing) {
        tagStack.push({ tagName, isCard });
      }
    }

    // Structural rule: no-broken-heading-order
    const headingRegex = /<h([1-6])\b/g;
    let headingMatch;
    while ((headingMatch = headingRegex.exec(line)) !== null) {
      const level = Number(headingMatch[1]);
      if (level === 1) {
        if (seenH1) {
          addFinding(findings, config, {
            file: normalizedFile,
            line: lineNumber,
            ruleId: "no-broken-heading-order",
            snippet: line,
            customMessage: "Multiple <h1> elements detected in the same file.",
          });
        } else {
          seenH1 = true;
        }
      }
      if (prevHeadingLevel !== null && level > prevHeadingLevel + 1) {
        addFinding(findings, config, {
          file: normalizedFile,
          line: lineNumber,
          ruleId: "no-broken-heading-order",
          snippet: line,
          customMessage: `Heading level skipped from <h${prevHeadingLevel}> to <h${level}>.`,
        });
      }
      prevHeadingLevel = level;
    }

    if (firstMapLine === null && /\.map\s*\(/.test(line)) {
      firstMapLine = lineNumber;
      firstMapSnippet = line;
    }
  }

  // Structural rule: no-missing-async-states
  if (ASYNC_COMPONENT_EXTENSIONS.has(ext) && firstMapLine !== null) {
    const joined = activeLines.map((entry) => entry.line).join("\n");
    const hasAsyncSignal =
      /\b(?:useQuery|useSWR|isLoading)\b/.test(joined) || /\bfetch\s*\(/.test(joined);

    if (hasAsyncSignal) {
      const hasErrorBranch = /\b(?:isError|hasError|error|failed)\b/i.test(joined);
      const hasEmptyBranch =
        /(?:\.length\s*===?\s*0\b|\bempty\b|!\s*[\w.]+\.length\b)/i.test(joined);

      if (!hasErrorBranch || !hasEmptyBranch) {
        const missing = [];
        if (!hasEmptyBranch) missing.push("empty");
        if (!hasErrorBranch) missing.push("error");
        addFinding(findings, config, {
          file: normalizedFile,
          line: firstMapLine,
          ruleId: "no-missing-async-states",
          snippet: firstMapSnippet,
          customMessage: `Async list render appears to be missing ${missing.join(
            " and "
          )} state handling.`,
        });
      }
    }
  }

  return findings;
}

function collectFiles(targetPath, config, cwd, collected) {
  const resolved = path.resolve(cwd, targetPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Path does not exist: ${targetPath}`);
  }

  const stat = fs.statSync(resolved);
  const relPath = normalizePath(path.relative(cwd, resolved)) || ".";

  if (stat.isDirectory()) {
    const dirName = path.basename(resolved);
    if (DEFAULT_SKIP_DIRS.has(dirName)) {
      return;
    }
    const entries = fs.readdirSync(resolved, { withFileTypes: true });
    for (const entry of entries) {
      collectFiles(path.join(resolved, entry.name), config, cwd, collected);
    }
    return;
  }

  if (!stat.isFile()) {
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  if (!SCANNABLE_EXTENSIONS.has(ext)) {
    return;
  }

  if (matchesAnyGlob(relPath, config.ignorePaths)) {
    return;
  }

  collected.push({ absolutePath: resolved, displayPath: relPath });
}

export function scanPaths(targets, rawConfig = DEFAULT_CONFIG, cwd = process.cwd()) {
  const config = mergeConfig(rawConfig);
  const effectiveTargets = targets && targets.length > 0 ? targets : ["."];
  const filesToScan = [];
  const seen = new Set();

  for (const target of effectiveTargets) {
    const batch = [];
    collectFiles(target, config, cwd, batch);
    for (const item of batch) {
      if (!seen.has(item.absolutePath)) {
        seen.add(item.absolutePath);
        filesToScan.push(item);
      }
    }
  }

  const findings = [];
  for (const fileInfo of filesToScan) {
    const content = fs.readFileSync(fileInfo.absolutePath, "utf8");
    const fileFindings = scanContent(content, fileInfo.displayPath, config);
    findings.push(...fileFindings);
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;

  return {
    findings,
    summary: {
      filesScanned: filesToScan.length,
      errors,
      warnings,
    },
  };
}

export function parseUnifiedDiff(diffText) {
  const changedLinesMap = new Map();
  let currentFile = null;

  const lines = (diffText || "").split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith("+++ ")) {
      const rawTarget = line.slice(4).trim();
      if (rawTarget === "/dev/null") {
        currentFile = null;
        continue;
      }
      const cleaned = rawTarget.startsWith("b/") ? rawTarget.slice(2) : rawTarget;
      currentFile = normalizePath(cleaned);
      if (!changedLinesMap.has(currentFile)) {
        changedLinesMap.set(currentFile, new Set());
      }
      continue;
    }

    if (line.startsWith("@@ ") && currentFile) {
      const match = /@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (!match) {
        continue;
      }
      const start = Number(match[1]);
      const count = match[2] !== undefined ? Number(match[2]) : 1;
      if (count === 0) {
        continue;
      }
      const lineSet = changedLinesMap.get(currentFile);
      for (let offset = 0; offset < count; offset += 1) {
        lineSet.add(start + offset);
      }
    }
  }

  return changedLinesMap;
}

export function filterFindingsByChangedLines(findings, changedLinesMap) {
  return findings.filter((finding) => {
    const normalized = normalizePath(finding.file).replace(/^\.\//, "");
    const changedSet = changedLinesMap.get(normalized);
    if (!changedSet) {
      return false;
    }
    return changedSet.has(finding.line);
  });
}

function scanDiffTargets(options, config, cwd = process.cwd()) {
  const gitArgs = ["diff", "--unified=0", "--no-color"];
  if (options.staged) {
    gitArgs.push("--cached");
  } else {
    gitArgs.push(options.base || "HEAD");
  }

  let diffOutput;
  try {
    diffOutput = execFileSync("git", gitArgs, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    const stderr = err.stderr ? String(err.stderr).trim() : err.message;
    throw new Error(`Unable to read git diff: ${stderr}`);
  }

  const changedLinesMap = parseUnifiedDiff(diffOutput);
  const candidateFiles = [];
  for (const relPath of changedLinesMap.keys()) {
    const resolved = path.resolve(cwd, relPath);
    if (!fs.existsSync(resolved)) {
      continue;
    }
    const ext = path.extname(resolved).toLowerCase();
    if (!SCANNABLE_EXTENSIONS.has(ext)) {
      continue;
    }
    if (matchesAnyGlob(relPath, config.ignorePaths)) {
      continue;
    }
    candidateFiles.push(relPath);
  }

  if (candidateFiles.length === 0) {
    return {
      findings: [],
      summary: {
        filesScanned: 0,
        errors: 0,
        warnings: 0,
      },
    };
  }

  const rawResult = scanPaths(candidateFiles, config, cwd);
  const filteredFindings = filterFindingsByChangedLines(
    rawResult.findings,
    changedLinesMap
  );
  const errors = filteredFindings.filter((f) => f.severity === "error").length;
  const warnings = filteredFindings.filter((f) => f.severity === "warn").length;

  return {
    findings: filteredFindings,
    summary: {
      filesScanned: rawResult.summary.filesScanned,
      errors,
      warnings,
    },
  };
}

function shallowDiscoverThemeFiles(cwd, currentDir = cwd, depth = 0, found = []) {
  if (depth > 4) {
    return found;
  }
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (DEFAULT_SKIP_DIRS.has(entry.name)) {
        continue;
      }
      shallowDiscoverThemeFiles(
        cwd,
        path.join(currentDir, entry.name),
        depth + 1,
        found
      );
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const lower = entry.name.toLowerCase();
    if (
      lower.startsWith("tailwind.config.") ||
      lower.includes("theme.") ||
      lower.includes("tokens.") ||
      lower === "globals.css" ||
      lower === "variables.css" ||
      lower.startsWith("opengraph-image.")
    ) {
      found.push(normalizePath(path.relative(cwd, path.join(currentDir, entry.name))));
    }
  }
  return found;
}

export function detectProjectSetup(cwd = process.cwd()) {
  const pkgPath = path.join(cwd, "package.json");
  let deps = {};
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch {
      deps = {};
    }
  }

  let styling = "css";
  if (deps.tailwindcss || deps["@tailwindcss/postcss"]) {
    styling = "tailwindcss";
  } else if (deps["@mui/material"]) {
    styling = "mui";
  } else if (deps["@chakra-ui/react"]) {
    styling = "chakra";
  } else if (deps["styled-components"]) {
    styling = "styled-components";
  }

  const iconLibraries = [];
  for (const pkgName of [
    "lucide-react",
    "@mui/icons-material",
    "@heroicons/react",
    "react-icons",
    "@phosphor-icons/react",
  ]) {
    if (deps[pkgName]) {
      iconLibraries.push(pkgName);
    }
  }

  const discoveredThemeFiles = shallowDiscoverThemeFiles(cwd);
  return {
    styling,
    iconLibraries,
    discoveredThemeFiles,
  };
}

export function initConfig(cwd = process.cwd(), { force = false } = {}) {
  const targetPath = path.join(cwd, ".ui-antislop.json");
  if (fs.existsSync(targetPath) && !force) {
    return {
      created: false,
      configPath: targetPath,
      reason: "exists",
    };
  }

  const detected = detectProjectSetup(cwd);
  const colorIgnorePaths = Array.from(
    new Set([
      ...DEFAULT_CONFIG.colorIgnorePaths,
      ...detected.discoveredThemeFiles.filter(
        (file) =>
          file.toLowerCase().includes("theme") ||
          file.toLowerCase().includes("token") ||
          file.toLowerCase().includes("variables") ||
          file.toLowerCase().includes("globals.css") ||
          file.toLowerCase().includes("tailwind.config")
      ),
    ])
  );

  const generated = {
    detectedStack: {
      styling: detected.styling,
      iconLibraries: detected.iconLibraries,
      themeFiles: detected.discoveredThemeFiles,
    },
    ignorePaths: DEFAULT_CONFIG.ignorePaths,
    colorIgnorePaths,
    maxHueFamilies: DEFAULT_CONFIG.maxHueFamilies,
    rules: DEFAULT_CONFIG.rules,
    extraBannedStrings: [],
  };

  fs.writeFileSync(targetPath, `${JSON.stringify(generated, null, 2)}\n`, "utf8");
  return {
    created: true,
    configPath: targetPath,
    detected: generated.detectedStack,
  };
}

export function formatTextReport(result) {
  const lines = [];
  for (const finding of result.findings) {
    lines.push(
      `${finding.file}:${finding.line} [${finding.severity}] ${finding.ruleId}: ${finding.message}`
    );
  }
  lines.push(
    `Scanned ${result.summary.filesScanned} file(s): ${result.summary.errors} error(s), ${result.summary.warnings} warning(s).`
  );
  return lines.join("\n");
}

function parseCliArgs(argv) {
  const options = {
    targets: [],
    configPath: null,
    format: "text",
    strict: false,
    diff: false,
    staged: false,
    base: "HEAD",
    init: false,
    force: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--strict") {
      options.strict = true;
    } else if (arg === "--diff") {
      options.diff = true;
    } else if (arg === "--staged") {
      options.staged = true;
    } else if (arg === "--init") {
      options.init = true;
    } else if (arg === "--force") {
      options.force = true;
    } else if (arg === "--base") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--base requires a git ref");
      }
      options.base = next;
      options.diff = true;
      i += 1;
    } else if (arg === "--config") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--config requires a file path");
      }
      options.configPath = next;
      i += 1;
    } else if (arg === "--format") {
      const next = argv[i + 1];
      if (next !== "text" && next !== "json") {
        throw new Error("--format must be 'text' or 'json'");
      }
      options.format = next;
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      options.targets.push(arg);
    }
  }

  return options;
}

function printHelp() {
  console.log(`check-ui-slop - Deterministic UI anti-slop linter

Usage:
  node check-ui-slop.mjs [paths...] [options]

Options:
  --init                Auto-detect stack and create .ui-antislop.json
  --force               Overwrite an existing .ui-antislop.json when using --init
  --diff                Lint only added/modified lines vs. HEAD (or --base <ref>)
  --staged              Lint only staged added/modified lines
  --base <ref>          Compare diff against <ref> (implies --diff)
  --config <path>       Load JSON config (auto-detects .ui-antislop.json in cwd)
  --format text|json    Output format (default: text)
  --strict              Exit with code 1 on warnings as well as errors
  -h, --help            Show this help message
`);
}

export function runCli(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 2;
  }

  if (options.help) {
    printHelp();
    return 0;
  }

  if (options.init) {
    const res = initConfig(process.cwd(), { force: options.force });
    if (!res.created) {
      console.error(
        `Error: ${res.configPath} already exists. Pass --force to overwrite.`
      );
      return 1;
    }
    console.log(
      `Created ${res.configPath} (styling: ${res.detected.styling}, icons: ${
        res.detected.iconLibraries.join(", ") || "none detected"
      }).`
    );
    return 0;
  }

  let config;
  let result;
  try {
    config = loadConfig(options.configPath);
    if (options.diff || options.staged) {
      result = scanDiffTargets(options, config);
    } else {
      result = scanPaths(options.targets, config);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 2;
  }

  if (options.format === "json") {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatTextReport(result));
  }

  if (result.summary.errors > 0) {
    return 1;
  }
  if (options.strict && result.summary.warnings > 0) {
    return 1;
  }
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
  const exitCode = runCli();
  process.exit(exitCode);
}
