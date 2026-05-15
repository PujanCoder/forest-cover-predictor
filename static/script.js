/* ============================================================
   ForestML — script.js
   All interactivity: form, prediction, history, dark mode,
   particles, soil buttons, wilderness radio, toasts, etc.
   ============================================================ */

"use strict";

/* ── Constants ─────────────────────────────────────────── */
const COVER_TYPES = {
  1: { name: "Spruce / Fir",        emoji: "🌲", color: "#1a6b3a" },
  2: { name: "Lodgepole Pine",       emoji: "🌳", color: "#2d8a52" },
  3: { name: "Ponderosa Pine",       emoji: "🌴", color: "#4aa86b" },
  4: { name: "Cottonwood / Willow",  emoji: "🍃", color: "#6abf85" },
  5: { name: "Aspen",                emoji: "🍂", color: "#f0a500" },
  6: { name: "Douglas Fir",          emoji: "🌿", color: "#3a7d44" },
  7: { name: "Krummholz",            emoji: "🏔️", color: "#7a9e7e" },
};

const WILDERNESS_NAMES = {
  1: "Rawah", 2: "Neota", 3: "Comanche Peak", 4: "Cache la Poudre"
};

const STORAGE_KEY = "forestml_history";

/* Keep track of selected soil type (1-based) */
let selectedSoil      = null;
/* Keep track of selected wilderness area (1-based) */
let selectedWilderness = null;
/* Last prediction result (for saving) */
let lastResult = null;

/* ── DOM-ready bootstrap ───────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  initSoilButtons();
  initWildernessRadios();
  initDarkMode();
  initSidebar();
  renderHistory();
  feather.replace();           // render Feather icons
});

/* ══════════════════════════════════════════════════════════
   1.  PARTICLE BACKGROUND
   ══════════════════════════════════════════════════════════ */
function initParticles() {
  const container = document.getElementById("particles");
  const symbols   = ["🍃", "🌿", "🍂", "🌱", "❄️", "✨", "🍀", "🌾"];
  const count     = 22;

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "particle";
    el.textContent = symbols[Math.floor(Math.random() * symbols.length)];

    const size  = 0.9 + Math.random() * 1.4;
    const left  = Math.random() * 100;
    const delay = Math.random() * 18;
    const dur   = 12 + Math.random() * 20;

    el.style.cssText = `
      left: ${left}%;
      font-size: ${size}rem;
      animation-duration: ${dur}s;
      animation-delay: -${delay}s;
      opacity: ${0.08 + Math.random() * 0.14};
    `;
    container.appendChild(el);
  }
}

/* ══════════════════════════════════════════════════════════
   2.  SOIL TYPE BUTTONS  (one-hot: only one selected at a time)
   ══════════════════════════════════════════════════════════ */
function initSoilButtons() {
  const grid = document.getElementById("soilGroup");
  if (!grid) return;

  for (let i = 1; i <= 40; i++) {
    const btn = document.createElement("button");
    btn.type      = "button";
    btn.className = "soil-btn";
    btn.id        = `SoilBtn${i}`;
    btn.dataset.soil = i;
    btn.textContent  = `Soil ${i}`;
    btn.title        = `Soil Type ${i} — click to select`;
    btn.addEventListener("click", () => selectSoil(i));
    grid.appendChild(btn);
  }
}

function selectSoil(num) {
  // Deselect previous
  if (selectedSoil !== null) {
    const prev = document.getElementById(`SoilBtn${selectedSoil}`);
    if (prev) prev.classList.remove("selected");
  }
  selectedSoil = num;
  const cur = document.getElementById(`SoilBtn${num}`);
  if (cur) {
    cur.classList.add("selected");
    cur.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

/* ══════════════════════════════════════════════════════════
   3.  WILDERNESS AREA RADIO CARDS
   ══════════════════════════════════════════════════════════ */
function initWildernessRadios() {
  document.querySelectorAll('input[name="wilderness"]').forEach(radio => {
    radio.addEventListener("change", () => {
      selectedWilderness = parseInt(radio.value);
    });
  });
}

/* ══════════════════════════════════════════════════════════
   4.  DARK MODE TOGGLE
   ══════════════════════════════════════════════════════════ */
function initDarkMode() {
  const btn  = document.getElementById("darkToggle");
  const root = document.documentElement;

  // Restore saved preference
  if (localStorage.getItem("forestml_dark") === "1") {
    root.setAttribute("data-theme", "dark");
    updateDarkIcon(true);
  }

  btn.addEventListener("click", () => {
    const isDark = root.getAttribute("data-theme") === "dark";
    root.setAttribute("data-theme", isDark ? "light" : "dark");
    localStorage.setItem("forestml_dark", isDark ? "0" : "1");
    updateDarkIcon(!isDark);
  });
}

function updateDarkIcon(isDark) {
  const btn = document.getElementById("darkToggle");
  btn.innerHTML = isDark
    ? '<i data-feather="sun"></i>'
    : '<i data-feather="moon"></i>';
  feather.replace();
}

/* ══════════════════════════════════════════════════════════
   5.  SIDEBAR / HAMBURGER  (mobile)
   ══════════════════════════════════════════════════════════ */
function initSidebar() {
  const ham     = document.getElementById("hamburger");
  const sidebar = document.getElementById("sidebar");

  ham.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  // Close sidebar when a nav link is clicked (mobile)
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => sidebar.classList.remove("open"));
  });

  // Active link on scroll
  const sections = document.querySelectorAll("section[id]");
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
          const active = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
          if (active) active.classList.add("active");
        }
      });
    },
    { threshold: 0.4 }
  );
  sections.forEach(s => observer.observe(s));
}

/* ══════════════════════════════════════════════════════════
   6.  LOAD SAMPLE  (fetch from Flask /sample/<name>)
   ══════════════════════════════════════════════════════════ */
async function loadSample(name) {
  try {
    showToast("Loading sample data…", "success");
    const res  = await fetch(`/sample/${name}`);
    const data = await res.json();
    if (data.error) { showToast(data.error); return; }
    populateForm(data);
    showToast(`✅ Sample loaded: ${name.replace("_", " ")}`, "success");
  } catch {
    showToast("Failed to load sample data.");
  }
}

function populateForm(data) {
  // Continuous fields
  const continuous = [
    "Id","Elevation","Aspect","Slope",
    "Horizontal_Distance_To_Hydrology",
    "Vertical_Distance_To_Hydrology",
    "Horizontal_Distance_To_Roadways",
    "Hillshade_9am","Hillshade_Noon","Hillshade_3pm",
    "Horizontal_Distance_To_Fire_Points"
  ];
  continuous.forEach(key => {
    const el = document.getElementById(key);
    if (el && data[key] !== undefined) {
      el.value = data[key];
      el.classList.remove("error");
    }
  });

  // Wilderness area
  for (let i = 1; i <= 4; i++) {
    const r = document.querySelector(`input[name="wilderness"][value="${i}"]`);
    if (r) {
      r.checked = data[`Wilderness_Area${i}`] === 1;
      if (r.checked) selectedWilderness = i;
    }
  }

  // Soil type
  let soilSelected = null;
  for (let i = 1; i <= 40; i++) {
    if (data[`Soil_Type${i}`] === 1) { soilSelected = i; break; }
  }
  if (soilSelected) selectSoil(soilSelected);
}

/* ══════════════════════════════════════════════════════════
   7.  CLEAR FORM
   ══════════════════════════════════════════════════════════ */
function clearForm() {
  // Clear numeric inputs
  document.querySelectorAll("#predictionForm input[type='number']").forEach(el => {
    el.value = "";
    el.classList.remove("error");
  });

  // Clear wilderness radios
  document.querySelectorAll('input[name="wilderness"]').forEach(r => r.checked = false);
  selectedWilderness = null;

  // Clear soil buttons
  if (selectedSoil !== null) {
    const btn = document.getElementById(`SoilBtn${selectedSoil}`);
    if (btn) btn.classList.remove("selected");
  }
  selectedSoil = null;

  // Hide result
  document.getElementById("resultSection").classList.add("hidden");
  lastResult = null;

  showToast("Form cleared.", "success");
}

/* ══════════════════════════════════════════════════════════
   8.  VALIDATION
   ══════════════════════════════════════════════════════════ */
function validateForm() {
  let valid = true;
  const errors = [];

  // Continuous fields
  const fields = [
    { id: "Id",                                   label: "Record ID" },
    { id: "Elevation",                             label: "Elevation",            min: 0,    max: 4000 },
    { id: "Aspect",                                label: "Aspect",               min: 0,    max: 360  },
    { id: "Slope",                                 label: "Slope",                min: 0,    max: 90   },
    { id: "Horizontal_Distance_To_Hydrology",      label: "Horiz. Dist to Water", min: 0              },
    { id: "Vertical_Distance_To_Hydrology",        label: "Vert. Dist to Water",  min: -200, max: 700  },
    { id: "Horizontal_Distance_To_Roadways",       label: "Dist to Roadways",     min: 0              },
    { id: "Hillshade_9am",                         label: "Hillshade 9am",        min: 0,    max: 255  },
    { id: "Hillshade_Noon",                        label: "Hillshade Noon",       min: 0,    max: 255  },
    { id: "Hillshade_3pm",                         label: "Hillshade 3pm",        min: 0,    max: 255  },
    { id: "Horizontal_Distance_To_Fire_Points",    label: "Dist to Fire Points",  min: 0              },
  ];

  fields.forEach(({ id, label, min, max }) => {
    const el  = document.getElementById(id);
    const val = el ? el.value.trim() : "";

    if (val === "") {
      markError(el, `${label} is required`);
      errors.push(`${label} is required`);
      valid = false;
    } else {
      const num = parseFloat(val);
      if (isNaN(num)) {
        markError(el, `${label} must be a number`);
        errors.push(`${label} must be a number`);
        valid = false;
      } else if (min !== undefined && num < min) {
        markError(el, `${label} must be ≥ ${min}`);
        errors.push(`${label} must be ≥ ${min}`);
        valid = false;
      } else if (max !== undefined && num > max) {
        markError(el, `${label} must be ≤ ${max}`);
        errors.push(`${label} must be ≤ ${max}`);
        valid = false;
      } else {
        clearError(el);
      }
    }
  });

  if (selectedWilderness === null) {
    errors.push("Please select a Wilderness Area");
    valid = false;
    document.getElementById("wildernessGroup").style.outline = "2px solid #c0392b";
  } else {
    document.getElementById("wildernessGroup").style.outline = "";
  }

  if (selectedSoil === null) {
    errors.push("Please select a Soil Type");
    valid = false;
    document.getElementById("soilGroup").style.outline = "2px solid #c0392b";
  } else {
    document.getElementById("soilGroup").style.outline = "";
  }

  if (!valid && errors.length > 0) {
    showToast(`⚠️ ${errors[0]}`);
  }

  return valid;
}

function markError(el, msg) {
  if (!el) return;
  el.classList.add("error");
  el.title = msg;
}
function clearError(el) {
  if (!el) return;
  el.classList.remove("error");
  el.title = "";
}

/* ══════════════════════════════════════════════════════════
   9.  BUILD FEATURE PAYLOAD
   ══════════════════════════════════════════════════════════ */
function buildPayload() {
  const getValue = id => parseFloat(document.getElementById(id)?.value || 0);

  const payload = {
    Id:                                  getValue("Id"),
    Elevation:                           getValue("Elevation"),
    Aspect:                              getValue("Aspect"),
    Slope:                               getValue("Slope"),
    Horizontal_Distance_To_Hydrology:    getValue("Horizontal_Distance_To_Hydrology"),
    Vertical_Distance_To_Hydrology:      getValue("Vertical_Distance_To_Hydrology"),
    Horizontal_Distance_To_Roadways:     getValue("Horizontal_Distance_To_Roadways"),
    Hillshade_9am:                       getValue("Hillshade_9am"),
    Hillshade_Noon:                      getValue("Hillshade_Noon"),
    Hillshade_3pm:                       getValue("Hillshade_3pm"),
    Horizontal_Distance_To_Fire_Points:  getValue("Horizontal_Distance_To_Fire_Points"),
  };

  // Wilderness one-hot
  for (let i = 1; i <= 4; i++) {
    payload[`Wilderness_Area${i}`] = selectedWilderness === i ? 1 : 0;
  }

  // Soil one-hot
  for (let i = 1; i <= 40; i++) {
    payload[`Soil_Type${i}`] = selectedSoil === i ? 1 : 0;
  }

  return payload;
}

/* ══════════════════════════════════════════════════════════
   10. RUN PREDICTION  (main entry point from HTML)
   ══════════════════════════════════════════════════════════ */
async function runPrediction() {
  if (!validateForm()) return;

  const btn     = document.getElementById("predictBtn");
  const txtSpan = btn.querySelector(".btn-text");
  const ldSpan  = btn.querySelector(".btn-loading");

  // Show loading state
  txtSpan.classList.add("hidden");
  ldSpan.classList.remove("hidden");
  btn.disabled = true;

  try {
    const payload  = buildPayload();
    const response = await fetch("/predict", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });

    const result = await response.json();

    if (!result.success) {
      showToast(`❌ Prediction error: ${result.error}`);
      return;
    }

    lastResult = result;
    displayResult(result);

    // Smooth scroll to result
    document.getElementById("resultSection")
            .scrollIntoView({ behavior: "smooth", block: "start" });

  } catch (err) {
    showToast("❌ Network error — is Flask running?");
    console.error(err);
  } finally {
    txtSpan.classList.remove("hidden");
    ldSpan.classList.add("hidden");
    btn.disabled = false;
  }
}

/* ══════════════════════════════════════════════════════════
   11. DISPLAY RESULT
   ══════════════════════════════════════════════════════════ */
function displayResult(result) {
  const section = document.getElementById("resultSection");
  section.classList.remove("hidden");

  // Basic info
  document.getElementById("resultEmoji").textContent = result.emoji;
  document.getElementById("resultBadge").textContent = `Type ${result.prediction}`;
  document.getElementById("resultName").textContent  = result.name;
  document.getElementById("resultDesc").textContent  = result.description;

  // Card accent color
  const card = document.getElementById("resultCard");
  card.style.setProperty("--result-color", result.color);
  card.querySelector("::before"); // trigger repaint (style already applied via CSS var)

  // Confidence
  const confEl = document.getElementById("resultConfidence");
  if (result.confidence !== null && result.confidence !== undefined) {
    confEl.innerHTML = `
      <div class="confidence-pct">${result.confidence}%</div>
      <div class="confidence-label">Confidence</div>
    `;
  } else {
    confEl.innerHTML = "";
  }

  // Probability bars
  const probaSection = document.getElementById("probaSection");
  const probaBars    = document.getElementById("probaBars");
  probaBars.innerHTML = "";

  const probs = result.all_probabilities || {};
  if (Object.keys(probs).length > 0) {
    probaSection.style.display = "";
    // Sort by descending probability
    const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
    sorted.forEach(([typeId, pct]) => {
      const ct = COVER_TYPES[parseInt(typeId)] || { name: `Type ${typeId}`, emoji: "🌲" };
      const isTop = parseInt(typeId) === result.prediction;

      const row = document.createElement("div");
      row.className = "proba-row";
      row.innerHTML = `
        <div class="proba-label">${ct.emoji} ${ct.name}</div>
        <div class="proba-track">
          <div class="proba-fill" style="width:0%;${isTop ? "background:linear-gradient(90deg,var(--primary),var(--accent));" : "background:var(--border);"}"></div>
        </div>
        <div class="proba-pct">${pct}%</div>
      `;
      probaBars.appendChild(row);

      // Animate bar fill after paint
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          row.querySelector(".proba-fill").style.width = `${pct}%`;
        });
      });
    });
  } else {
    probaSection.style.display = "none";
  }

  // Trigger entrance animation
  section.style.animation = "none";
  section.offsetHeight;                        // reflow
  section.style.animation = "";

  feather.replace();
}

/* ══════════════════════════════════════════════════════════
   12. HISTORY  (localStorage)
   ══════════════════════════════════════════════════════════ */
function loadHistoryData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHistoryData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function saveToHistory() {
  if (!lastResult) { showToast("No prediction to save yet."); return; }

  const history = loadHistoryData();
  const entry   = {
    id:          Date.now(),
    prediction:  lastResult.prediction,
    name:        lastResult.name,
    emoji:       lastResult.emoji,
    confidence:  lastResult.confidence,
    wilderness:  selectedWilderness,
    elevation:   parseFloat(document.getElementById("Elevation")?.value || 0),
    timestamp:   new Date().toLocaleString(),
  };

  history.unshift(entry);        // newest first
  if (history.length > 20) history.pop();   // cap at 20
  saveHistoryData(history);
  renderHistory();
  showToast("✅ Saved to history!", "success");

  // Scroll to history
  document.getElementById("history").scrollIntoView({ behavior: "smooth" });
}

function renderHistory() {
  const list    = document.getElementById("historyList");
  const history = loadHistoryData();

  if (history.length === 0) {
    list.innerHTML = `
      <div class="history-empty">
        <span>🌿</span>
        <p>No predictions saved yet. Run a prediction and click <em>Save to History</em>.</p>
      </div>`;
    return;
  }

  list.innerHTML = history.map(entry => `
    <div class="history-item">
      <div class="history-emoji">${entry.emoji}</div>
      <div class="history-info">
        <div class="history-name">${entry.name}</div>
        <div class="history-meta">
          Elevation: ${entry.elevation} m ·
          Wilderness Area ${entry.wilderness || "—"} ·
          ${entry.timestamp}
        </div>
      </div>
      <div class="history-badge">
        Type ${entry.prediction}
        ${entry.confidence !== null && entry.confidence !== undefined
          ? ` · ${entry.confidence}%`
          : ""}
      </div>
      <button class="btn-clear-history" title="Remove" onclick="removeHistoryItem(${entry.id})">
        <i data-feather="x"></i>
      </button>
    </div>
  `).join("");

  feather.replace();
}

function removeHistoryItem(id) {
  const history = loadHistoryData().filter(e => e.id !== id);
  saveHistoryData(history);
  renderHistory();
}

function clearHistory() {
  if (!confirm("Clear all prediction history?")) return;
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
  showToast("History cleared.", "success");
}

/* ══════════════════════════════════════════════════════════
   13. TOAST NOTIFICATIONS
   ══════════════════════════════════════════════════════════ */
let toastTimer = null;

function showToast(message, type = "error") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className   = `toast ${type === "success" ? "success" : ""}`;
  toast.classList.remove("hidden");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

/* ══════════════════════════════════════════════════════════
   14. INPUT REAL-TIME VALIDATION (remove error on fix)
   ══════════════════════════════════════════════════════════ */
document.addEventListener("input", e => {
  if (e.target.type === "number") {
    clearError(e.target);
  }
});
