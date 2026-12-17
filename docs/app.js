import { SHOWCASE_SCENARIOS, TASTE_PRESETS } from "./showcase-data.js";

const scenarioTabs = document.querySelectorAll("[data-scenario]");
const viewButtons = document.querySelectorAll("[data-view-mode]");
const presetButtons = document.querySelectorAll("[data-preset-choice]");

const showcaseGrid = document.getElementById("showcase-grid");
const beforeScore = document.getElementById("before-score");
const afterScore = document.getElementById("after-score");
const beforePreview = document.getElementById("before-preview");
const afterPreview = document.getElementById("after-preview");
const beforeViolations = document.getElementById("before-violations");
const afterNotes = document.getElementById("after-notes");

const presetStage = document.getElementById("preset-stage");
const presetHeading = document.getElementById("preset-heading");
const presetBody = document.getElementById("preset-body");
const presetCta = document.getElementById("preset-cta");
const presetSummary = document.getElementById("preset-summary");
const presetTokens = document.getElementById("preset-tokens");

function renderListItems(container, items) {
  container.innerHTML = "";
  for (const item of items) {
    const li = document.createElement("li");
    const code = document.createElement("code");
    code.className = "rule-pill";
    code.textContent = item.rule;
    const span = document.createElement("span");
    span.textContent = item.note;
    li.append(code, span);
    container.appendChild(li);
  }
}

function selectScenario(key) {
  const data = SHOWCASE_SCENARIOS[key];
  if (!data) return;

  for (const btn of scenarioTabs) {
    const active = btn.dataset.scenario === key;
    btn.setAttribute("aria-selected", active ? "true" : "false");
  }

  beforeScore.textContent = data.beforeScore;
  afterScore.textContent = data.afterScore;
  beforePreview.innerHTML = data.beforeHtml;
  afterPreview.innerHTML = data.afterHtml;
  renderListItems(beforeViolations, data.beforeViolations);
  renderListItems(afterNotes, data.afterNotes);
}

function selectViewMode(mode) {
  showcaseGrid.dataset.view = mode;
  for (const btn of viewButtons) {
    const active = btn.dataset.viewMode === mode;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

function selectPreset(key) {
  const preset = TASTE_PRESETS[key];
  if (!preset) return;

  for (const btn of presetButtons) {
    const active = btn.dataset.presetChoice === key;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }

  presetStage.dataset.preset = key;
  presetHeading.textContent = preset.heading;
  presetBody.textContent = preset.body;
  presetCta.textContent = preset.cta;
  presetSummary.textContent = preset.summary;
  presetTokens.textContent = preset.tokens;
}

for (const btn of scenarioTabs) {
  btn.addEventListener("click", () => selectScenario(btn.dataset.scenario));
}

for (const btn of viewButtons) {
  btn.addEventListener("click", () => selectViewMode(btn.dataset.viewMode));
}

for (const btn of presetButtons) {
  btn.addEventListener("click", () => selectPreset(btn.dataset.presetChoice));
}

const copyBtn = document.getElementById("copy-install-btn");
const installCmd = document.getElementById("install-cmd");
if (copyBtn && installCmd) {
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(installCmd.textContent.trim());
      copyBtn.textContent = "Copied";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    } catch {
      copyBtn.textContent = "Select & copy";
    }
  });
}

selectScenario("hero");
selectViewMode("both");
selectPreset("warm-editorial");
