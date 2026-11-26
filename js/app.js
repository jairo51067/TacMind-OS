import { KnowledgeStore } from "./store.js";

const store = new KnowledgeStore();
const state = {
  activeDocId: store.docs[0]?.id || "",
  activeScenario: "all",
  searchQuery: "",
  isDictionaryOpen: false,
  dictCategory: "all",
  mobileTab: "lector"
};

const SCENARIO_LABELS = {
  all: "Todos",
  provocacion: "🔥 Provocación",
  elicitacion: "🕵️ Elicitación",
  miedo: "😰 Crisis / Miedo",
  persuasion: "🎯 Inception"
};

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveClockTheme() {
  const h = new Date().getHours();
  return (h >= 6 && h < 19) ? "light" : "dark";
}

function applyTheme(mode) {
  const effective = mode === "auto" ? resolveClockTheme() : mode;
  document.documentElement.setAttribute("data-theme", effective);
  localStorage.setItem("tacmind_theme_mode", mode);
  document.getElementById("metaThemeColor")?.setAttribute("content", effective === "light" ? "#f1f5f9" : "#080d18");

  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");
  if (!icon || !label) return;

  if (mode === "auto") {
    icon.textContent = effective === "light" ? "🕒☀️" : "🕒🌙";
    label.textContent = "Auto";
  } else if (mode === "light") {
    icon.textContent = "☀️";
    label.textContent = "Día";
  } else {
    icon.textContent = "🌙";
    label.textContent = "Noche";
  }
}

function highlightTerms(text = "") {
  if (!text) return "";
  const safeText = escapeHtml(text);
  const placeholders = [];
  const sorted = [...store.terms]
    .filter(item => item?.termino && item?.definicion)
    .sort((a, b) => b.termino.length - a.termino.length);

  let working = safeText;
  for (const item of sorted) {
    const escapedTerm = escapeHtml(item.termino).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b(${escapedTerm})\\b`, "gi");
    working = working.replace(regex, (match) => {
      const idx = placeholders.length;
      placeholders.push(
        `<button type="button" class="glossary-inline" data-term="${escapeHtml(item.termino)}">${match}</button>`
      );
      return `@@GLOSSARY_${idx}@@`;
    });
  }

  return working.replace(/@@GLOSSARY_(\d+)@@/g, (_, idx) => placeholders[Number(idx)] || "");
}

function renderTree() {
  const container = document.getElementById("moduleTreeContainer");
  const countBadge = document.getElementById("docCountBadge");
  if (countBadge) countBadge.textContent = String(store.docs.length);
  if (!container) return;

  if (!store.docs.length) {
    container.innerHTML = `<p style="padding:8px;font-size:12px;color:var(--text-muted);">No hay temas cargados.</p>`;
    return;
  }

  const grouped = {};
  for (const d of store.docs) {
    const modLabel = d.moduloLabel || "06. Temas Propios";
    if (!grouped[modLabel]) grouped[modLabel] = [];
    grouped[modLabel].push(d);
  }

  container.innerHTML = Object.entries(grouped).map(([mod, items]) => `
    <div>
      <div class="module-label"><span>📁</span><span>${escapeHtml(mod)}</span></div>
      <div style="padding-left:8px;">
        ${items.map(doc => `
          <button type="button" class="doc-btn ${!state.isDictionaryOpen && doc.id === state.activeDocId ? "active" : ""}" data-doc-id="${escapeHtml(doc.id)}">
            <span>📄</span><span>${escapeHtml(doc.titulo)}</span>
          </button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderPocket(doc) {
  const idBadge = document.getElementById("pocketIdBadge");
  const stepsEl = document.getElementById("pocketProtocolSteps");
  const termsEl = document.getElementById("pocketGlossaryTerms");
  const sourcesEl = document.getElementById("pocketSources");

  if (!doc) {
    if (idBadge) idBadge.textContent = "---";
    if (stepsEl) stepsEl.innerHTML = "";
    if (termsEl) termsEl.innerHTML = "";
    if (sourcesEl) sourcesEl.innerHTML = "";
    return;
  }

  if (idBadge) idBadge.textContent = doc.id;
  if (stepsEl) {
    stepsEl.innerHTML = (doc.protocolo || [])
      .map(s => `<div class="step-box" style="font-size:12px;">${escapeHtml(s)}</div>`).join("");
  }

  if (termsEl) {
    const related = store.terms.filter(t => t.docId === doc.id);
    termsEl.innerHTML = related.length
      ? related.map(t => `
        <button type="button" class="step-box" data-term="${escapeHtml(t.termino)}" style="text-align:left;font-size:12px;padding:8px 10px;">
          <strong style="color:var(--accent-primary);">📕 ${escapeHtml(t.termino)}</strong>
          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(t.definicion.slice(0, 75))}${t.definicion.length > 75 ? "..." : ""}</div>
        </button>
      `).join("")
      : `<p style="font-size:12px;color:var(--text-muted);">Explora todos los términos en el Diccionario.</p>`;
  }

  if (sourcesEl) {
    const authors = (doc.autores || []).map(escapeHtml).join(", ");
    const sources = (doc.fuentes || []).map(f => `<li>${escapeHtml(f)}</li>`).join("");
    sourcesEl.innerHTML = `
      <p style="font-weight:700;color:var(--text-primary);margin-bottom:4px;">${authors}</p>
      <ul style="padding-left:16px;color:var(--text-muted);">${sources}</ul>
    `;
  }
}

function renderScenarioBanner(filteredDocs, activeDocId) {
  if (state.activeScenario === "all") return "";

  const label = SCENARIO_LABELS[state.activeScenario] || state.activeScenario;
  const count = filteredDocs.length;

  if (!count) {
    return `
      <div class="scenario-banner">
        <div class="scenario-banner-top">
          <strong>Situación activa: ${escapeHtml(label)}</strong>
          <span class="badge-info">0 temas</span>
        </div>
        <p style="font-size:13px;color:var(--text-secondary);">
          Ningún tema actual está etiquetado con esta situación. Puedes asignar <code>${escapeHtml(state.activeScenario)}</code> en el YAML de tus archivos <code>.md</code>.
        </p>
      </div>
    `;
  }

  return `
    <div class="scenario-banner">
      <div class="scenario-banner-top">
        <strong>Situación activa: ${escapeHtml(label)}</strong>
        <span class="badge-mod">${count} ${count === 1 ? "tema" : "temas"}</span>
      </div>
      <div class="scenario-results-list">
        ${filteredDocs.map(item => `
          <button
            type="button"
            class="scenario-result-chip ${item.id === activeDocId ? "active" : ""}"
            data-doc-id="${escapeHtml(item.id)}"
          >
            ${escapeHtml(item.titulo)}
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function renderMain() {
  const container = document.getElementById("mainContentArea");
  if (!container) return;
  const q = state.searchQuery.trim().toLowerCase();

  if (state.isDictionaryOpen || (window.innerWidth < 1024 && state.mobileTab === "diccionario")) {
    const cats = ["all", ...new Set(store.terms.map(t => t.categoria).filter(Boolean))];
    const terms = store.terms
      .filter(t => (state.dictCategory === "all" || t.categoria === state.dictCategory) &&
        (!q ||
          (t.termino || "").toLowerCase().includes(q) ||
          (t.definicion || "").toLowerCase().includes(q) ||
          (t.ejemplo || "").toLowerCase().includes(q)))
      .sort((a, b) => a.termino.localeCompare(b.termino, "es"));

    container.innerHTML = `
      <div class="card-article" style="gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <span class="badge-info">📕 Diccionario Táctico (${terms.length} términos)</span>
            <h2 class="article-title" style="margin-top:6px;">Glosario de Comportamiento, Negociación y HUMINT</h2>
          </div>
          <button type="button" id="exitDictBtn" class="btn-secondary">← Volver al lector</button>
        </div>
        <select id="dictCatSelect" class="scenario-select" style="max-width:300px;" aria-label="Filtrar diccionario por área">
          ${cats.map(c => `<option value="${escapeHtml(c)}" ${state.dictCategory === c ? "selected" : ""}>${c === "all" ? "Todas las áreas" : escapeHtml(c)}</option>`).join("")}
        </select>
      </div>
      <div class="grid-2">
        ${terms.length ? terms.map(t => `
          <article class="dict-card">
            <div class="dict-term-header">
              <h3 class="dict-term-title">${escapeHtml(t.termino)}</h3>
              <span class="badge-mod" style="font-size:10px;">${escapeHtml(t.categoria || "General")}</span>
            </div>
            <p style="font-size:13px;color:var(--text-secondary);">${escapeHtml(t.definicion)}</p>
            ${t.ejemplo ? `<div class="dict-example"><strong>Ejemplo:</strong> ${escapeHtml(t.ejemplo)}</div>` : ""}
            <button type="button" class="link-accent" data-jump-doc="${escapeHtml(t.docId)}" style="align-self:flex-end;margin-top:auto;">Ver protocolo →</button>
          </article>
        `).join("") : `<div class="card-article"><p style="color:var(--text-muted);">No hay términos que coincidan con el filtro.</p></div>`}
      </div>
    `;
    return;
  }

  const filtered = store.docs.filter(d => {
    const scenarios = Array.isArray(d.scenarios) ? d.scenarios : [];
    const matchSc = state.activeScenario === "all" || scenarios.includes(state.activeScenario);
    const matchQ = !q ||
      (d.titulo || "").toLowerCase().includes(q) ||
      (d.resumen || "").toLowerCase().includes(q) ||
      (d.autores || []).some(a => a.toLowerCase().includes(q));
    return matchSc && matchQ;
  });

  if (window.innerWidth < 1024 && state.mobileTab === "modulos") {
    container.innerHTML = `
      <div class="stack-sm">
        <h2 style="font-size:15px;font-weight:700;">Módulos (${filtered.length} archivos .md)</h2>
        ${filtered.map(d => `
          <button type="button" class="card-article" data-open-mobile-doc="${escapeHtml(d.id)}" style="text-align:left;padding:14px;gap:6px;">
            <div class="article-meta"><span class="badge-mod">${escapeHtml(d.moduloLabel)}</span><span>${escapeHtml(d.id)}</span></div>
            <div style="font-size:14px;font-weight:700;">${escapeHtml(d.titulo)}</div>
            <p style="font-size:12px;color:var(--text-secondary);">${escapeHtml(d.resumen)}</p>
          </button>
        `).join("")}
      </div>
    `;
    return;
  }

  const doc = state.activeScenario === "all"
    ? (filtered.find(d => d.id === state.activeDocId) || filtered[0] || store.docs[0])
    : (filtered.find(d => d.id === state.activeDocId) || filtered[0] || null);

  renderPocket(doc);

  if (!doc) {
    container.innerHTML = `
      ${renderScenarioBanner(filtered, "")}
      <div class="card-article">
        <h2 class="article-title">${state.activeScenario === "all" ? "Sin temas disponibles" : "Sin coincidencias para esta situación"}</h2>
        <p style="color:var(--text-secondary);">
          ${state.activeScenario === "all"
            ? "Crea un nuevo tema o importa un archivo .md para comenzar."
            : "Cambia a 'Todos' o agrega esta situación al campo scenarios de algún tema."}
        </p>
        <div>
          <button type="button" id="${state.activeScenario === "all" ? "emptyCreateBtn" : "resetScenarioBtn"}" class="btn-primary">
            ${state.activeScenario === "all" ? "+ Crear Tema" : "Ver todos los temas"}
          </button>
        </div>
      </div>
    `;
    return;
  }

  state.activeDocId = doc.id;
  renderTree();

  container.innerHTML = `
    ${renderScenarioBanner(filtered, doc.id)}
    <article class="card-article">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--border-subtle);padding-bottom:14px;">
        <div>
          <div class="article-meta"><span class="badge-mod">${escapeHtml(doc.modulo)}</span><span>/${escapeHtml(doc.file)}</span></div>
          <h2 class="article-title">${escapeHtml(doc.titulo)}</h2>
          <p class="article-authors">Autores: <strong>${(doc.autores || []).map(escapeHtml).join(" • ")}</strong></p>
        </div>
        <button type="button" class="btn-secondary" data-delete-doc="${escapeHtml(doc.id)}" title="Eliminar este tema">
          <span>🗑</span><span>Eliminar</span>
        </button>
      </div>
      <div>
        <h3 class="section-heading">Fundamento Operativo</h3>
        <p style="font-size:14px;color:var(--text-secondary);">${highlightTerms(doc.resumen)}</p>
      </div>
      <div>
        <h3 class="section-heading accent">Protocolo de Ejecución Rápida</h3>
        <div class="grid-2">${(doc.protocolo || []).map(s => `<div class="step-box">${highlightTerms(s)}</div>`).join("")}</div>
      </div>
      <div>
        <h3 class="section-heading">Simulación de Campo</h3>
        <div class="grid-2">
          <div class="sim-fail"><div class="sim-fail-title">❌ Piloto Automático</div><p>${highlightTerms(doc.casoFallo)}</p></div>
          <div class="sim-ok"><div class="sim-ok-title">✅ Ejecución con Protocolo</div><p>${highlightTerms(doc.casoExito)}</p></div>
        </div>
      </div>
    </article>
  `;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Delegación global de eventos
document.addEventListener("click", (e) => {
  const docBtn = e.target.closest("[data-doc-id]");
  if (docBtn) {
    state.activeDocId = docBtn.dataset.docId;
    state.isDictionaryOpen = false;
    renderTree();
    renderMain();
    return;
  }

  const mobileDocBtn = e.target.closest("[data-open-mobile-doc]");
  if (mobileDocBtn) {
    state.activeDocId = mobileDocBtn.dataset.openMobileDoc;
    state.mobileTab = "lector";
    renderTree();
    renderMain();
    return;
  }

  const delBtn = e.target.closest("[data-delete-doc]");
  if (delBtn) {
    const docId = delBtn.dataset.deleteDoc;
    const targetDoc = store.docs.find(d => d.id === docId);
    const confirmed = window.confirm(
      `¿Eliminar "${targetDoc?.titulo || "este tema"}"? También se quitarán sus términos asociados del diccionario.`
    );
    if (!confirmed) return;

    if (typeof store.deleteDoc === "function") {
      store.deleteDoc(docId);
    } else {
      store.docs = store.docs.filter(d => d.id !== docId);
      store.terms = store.terms.filter(t => t.docId !== docId);
      store.saveToLocalStorage?.();
    }

    if (state.activeDocId === docId) {
      state.activeDocId = store.docs[0]?.id || "";
    }
    renderTree();
    renderMain();
    return;
  }

  const termBtn = e.target.closest("[data-term]");
  if (termBtn) {
    const found = store.terms.find(t => t.termino.toLowerCase() === termBtn.dataset.term.toLowerCase());
    const toastTitle = document.getElementById("toastTermTitle");
    const toastDef = document.getElementById("toastTermDef");
    const toastEl = document.getElementById("termToast");
    if (found && toastTitle && toastDef && toastEl) {
      toastTitle.textContent = `📕 ${found.termino}`;
      toastDef.textContent = found.definicion;
      toastEl.classList.add("open");
    }
    return;
  }

  const jumpBtn = e.target.closest("[data-jump-doc]");
  if (jumpBtn) {
    state.activeDocId = jumpBtn.dataset.jumpDoc;
    state.isDictionaryOpen = false;
    state.mobileTab = "lector";
    renderTree();
    renderMain();
    return;
  }

  const pillBtn = e.target.closest("[data-scenario]");
  if (pillBtn) {
    state.activeScenario = pillBtn.dataset.scenario;
    state.isDictionaryOpen = false;
    const selectEl = document.getElementById("scenarioSelect");
    if (selectEl) selectEl.value = state.activeScenario;
    document.querySelectorAll(".pill").forEach(p => p.classList.toggle("active", p.dataset.scenario === state.activeScenario));
    renderMain();
    return;
  }

  if (e.target.id === "resetScenarioBtn") {
    state.activeScenario = "all";
    const selectEl = document.getElementById("scenarioSelect");
    if (selectEl) selectEl.value = "all";
    document.querySelectorAll(".pill").forEach(p => p.classList.toggle("active", p.dataset.scenario === "all"));
    renderMain();
    return;
  }

  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn) {
    state.mobileTab = tabBtn.dataset.tab;
    state.isDictionaryOpen = state.mobileTab === "diccionario";
    document.querySelectorAll(".mobile-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === state.mobileTab));
    if (state.mobileTab === "casos") {
      const casoDoc = store.docs.find(d => d.id === "casos-001");
      if (casoDoc) state.activeDocId = casoDoc.id;
    }
    renderMain();
    return;
  }

  if (e.target.id === "exitDictBtn") {
    state.isDictionaryOpen = false;
    state.mobileTab = "lector";
    renderMain();
    return;
  }

  if (e.target.id === "emptyCreateBtn") {
    document.getElementById("openModalBtn")?.click();
  }
});

document.addEventListener("change", (e) => {
  if (e.target.id === "dictCatSelect") {
    state.dictCategory = e.target.value;
    renderMain();
  }
});

document.getElementById("dictViewBtn")?.addEventListener("click", () => {
  state.isDictionaryOpen = !state.isDictionaryOpen;
  renderMain();
});

document.getElementById("scenarioSelect")?.addEventListener("change", (e) => {
  state.activeScenario = e.target.value;
  state.isDictionaryOpen = false;
  document.querySelectorAll(".pill").forEach(p => p.classList.toggle("active", p.dataset.scenario === state.activeScenario));
  renderMain();
});

document.getElementById("globalSearch")?.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  renderMain();
});

document.getElementById("mdFileInput")?.addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  for (const file of files) {
    try {
      const doc = store.importMarkdown(await file.text(), file.name);
      if (doc?.id) state.activeDocId = doc.id;
    } catch (err) {
      console.error(`Error importando ${file.name}:`, err);
    }
  }
  e.target.value = "";
  state.isDictionaryOpen = false;
  renderTree();
  renderMain();
});

document.getElementById("exportBackupBtn")?.addEventListener("click", () => {
  triggerDownload(
    store.exportBackupJson(),
    `tacmind-backup-${new Date().toISOString().slice(0, 10)}.json`,
    "application/json;charset=utf-8"
  );
});

document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
  const cur = localStorage.getItem("tacmind_theme_mode") || "auto";
  applyTheme(cur === "auto" ? "light" : (cur === "light" ? "dark" : "auto"));
});

document.getElementById("closeToastBtn")?.addEventListener("click", () => {
  document.getElementById("termToast")?.classList.remove("open");
});

// Modal handlers
const modal = document.getElementById("caseModal");
document.getElementById("openModalBtn")?.addEventListener("click", () => {
  modal?.classList.add("open");
  updatePreview();
});
document.getElementById("closeModalBtn")?.addEventListener("click", () => modal?.classList.remove("open"));
document.getElementById("cancelModalBtn")?.addEventListener("click", () => modal?.classList.remove("open"));

function buildMdFromModal() {
  const title = document.getElementById("caseTitle")?.value.trim() || "Nuevo Tema Conductual";
  const cat = document.getElementById("caseCategory")?.value.trim() || "06. Temas Propios";
  const prob = document.getElementById("caseProblem")?.value.trim() || "Fundamento del tema...";
  const rawSteps = document.getElementById("caseSteps")?.value.trim() || "1. Latencia deliberada.\n2. Ejecución controlada.";
  const steps = rawSteps.split("\n").filter(Boolean).map(l => `- ${l.replace(/^[-*]\s*/, "")}`).join("\n");
  const term = document.getElementById("caseNewTerm")?.value.trim();
  const def = document.getElementById("caseNewTermDef")?.value.trim();
  const fail = document.getElementById("caseFail")?.value.trim() || "Respuesta impulsiva sin monitoreo.";
  const succ = document.getElementById("caseSuccess")?.value.trim() || "Aplicación estructurada del protocolo.";

  const safeTitle = title.replace(/"/g, '\\"');
  const safeCat = cat.replace(/"/g, '\\"');

  return `---
titulo: "${safeTitle}"
moduloLabel: "${safeCat}"
autores: ["Base Personal"]
scenarios: ["provocacion", "elicitacion", "miedo", "persuasion"]
---

# ${title}

## Fundamento Operativo
${prob}

## Protocolo de Ejecución Rápida
${steps}

## Simulación de Campo
* **Fallo:** ${fail}
* **Éxito:** ${succ}
${term && def ? `\n## Glosario\n* **${term}:** ${def}` : ""}`;
}

function updatePreview() {
  const preview = document.getElementById("generatedMdPreview");
  if (preview) preview.textContent = buildMdFromModal();
}

["caseTitle", "caseCategory", "caseProblem", "caseSteps", "caseNewTerm", "caseNewTermDef", "caseFail", "caseSuccess"]
  .forEach(id => document.getElementById(id)?.addEventListener("input", updatePreview));

document.getElementById("downloadMdBtn")?.addEventListener("click", () => {
  const md = buildMdFromModal();
  const slug = (document.getElementById("caseTitle")?.value || "tema").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tema";
  triggerDownload(md, `${slug}.md`, "text/markdown;charset=utf-8");
});

document.getElementById("saveCaseBtn")?.addEventListener("click", () => {
  const titleInput = document.getElementById("caseTitle");
  const title = titleInput?.value.trim();
  if (!title) {
    window.alert("Escribe un título.");
    titleInput?.focus();
    return;
  }
  const md = buildMdFromModal();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nuevo-tema";
  const doc = store.importMarkdown(md, `${slug}.md`);
  if (doc?.id) state.activeDocId = doc.id;
  modal?.classList.remove("open");
  renderTree();
  renderMain();
});

// Inicialización
applyTheme(localStorage.getItem("tacmind_theme_mode") || "auto");
renderTree();
renderMain();
store.syncManifest?.().then(updated => {
  if (updated) {
    if (!store.docs.some(d => d.id === state.activeDocId)) {
      state.activeDocId = store.docs[0]?.id || "";
    }
    renderTree();
    renderMain();
  }
}).catch(err => console.error("Error sincronizando manifiesto:", err));