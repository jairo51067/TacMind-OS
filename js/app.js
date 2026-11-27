import { KnowledgeStore, readJson, writeJson } from "./store.js";
import { parseMarkdownDocument, cleanMarkdown, slugify, MAX_MD_BYTES } from "./md-parser.js";
import { escapeHtml as esc, renderInline, renderMarkdown } from "./md-render.js";
import { buildPrompt, BLANK_TEMPLATE } from "./prompt.js";

const store = new KnowledgeStore();
const $ = (s, root = document) => root.querySelector(s);
const view = $("#view");
const sheet = $("#sheet");

const KEY_ADMIN = "tacmind_admin_key";
const KEY_LAST = "tacmind_last_read_v2";
const KEY_READING = "tacmind_reading_v2";
const SIZES = [16, 18, 20, 22, 24];
const SCENARIOS = {
  all: "Todas",
  provocacion: "🔥 Provocación",
  elicitacion: "🛡️ Elicitación",
  miedo: "🧊 Crisis / Miedo",
  persuasion: "🎯 Persuasión"
};

const ui = { query: "", scenario: "all", module: "all", dictQuery: "", dictCategory: "all" };
// Borrador de "Agregar": se conserva al cambiar de pestaña (p. ej. para ir a tu LLM).
const draft = { title: "", material: "", text: "", queue: [], filename: "", target: "cloud", overwrite: false, busy: false, message: null };
const scrollMemory = new Map();
let currentPath = "";
let navigations = 0;

const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const plain = (s) => String(s || "").replace(/[#>*`|_]/g, " ").replace(/\s+/g, " ").trim();

const getAdminKey = () => { try { return localStorage.getItem(KEY_ADMIN) || ""; } catch { return ""; } };
const setAdminKey = (v) => { try { v ? localStorage.setItem(KEY_ADMIN, v) : localStorage.removeItem(KEY_ADMIN); } catch { /* modo privado */ } };

let snackTimer;
function toast(message) {
  const el = $("#snackbar");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => (el.hidden = true), 4500);
}

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function cloud(method, body, key = getAdminKey()) {
  let res;
  try {
    res = await fetch("./api/temas", {
      method,
      headers: { "Content-Type": "application/json", "X-Admin-Key": key },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    return { ok: false, status: 0, error: "Sin conexión. Revisa tu internet." };
  }
  const data = await res.json().catch(() => null);
  if (res.ok && data?.ok) return { ok: true, status: res.status, ...data };
  return {
    ok: false, status: res.status,
    error: data?.error || "La función de nube no está disponible en este servidor (requiere el despliegue en Vercel)."
  };
}

/* ---------- Apariencia ---------- */
const themeMode = () => { try { return localStorage.getItem("tacmind_theme_mode") || "auto"; } catch { return "auto"; } };
function applyTheme(mode = themeMode()) {
  const h = new Date().getHours();
  const effective = mode === "auto" ? (h >= 6 && h < 19 ? "light" : "dark") : mode;
  document.documentElement.dataset.theme = effective;
  try { localStorage.setItem("tacmind_theme_mode", mode); } catch { /* sin almacenamiento */ }
  $("#metaThemeColor").content = { light: "#ffffff", dark: "#0f172a", sepia: "#fbf5e8" }[effective];
}
const reading = () => ({ size: 18, font: "sans", ...readJson(KEY_READING, {}) });
function setReading(patch) {
  const next = { ...reading(), ...patch };
  writeJson(KEY_READING, next);
  document.documentElement.style.setProperty("--read-size", `${next.size}px`);
  document.documentElement.dataset.font = next.font;
}

function openSheet(title, html) {
  $("#sheetTitle").textContent = title;
  $("#sheetContent").innerHTML = html;
  if (!sheet.open) sheet.showModal();
}

function openReadingSheet() {
  const r = reading();
  const opt = (action, value, label, active) =>
    `<button type="button" class="btn" data-action="${action}" data-value="${value}" aria-pressed="${active}">${label}</button>`;
  openSheet("Ajustes de lectura", `
    <div class="size-row">
      <button type="button" class="btn" data-action="size" data-value="-1" ${r.size <= SIZES[0] ? "disabled" : ""} aria-label="Letra más pequeña">A−</button>
      <strong>${r.size} px</strong>
      <button type="button" class="btn" data-action="size" data-value="1" ${r.size >= SIZES.at(-1) ? "disabled" : ""} aria-label="Letra más grande" style="font-size:20px">A+</button>
    </div>
    <p class="reading">Así se verá el texto al leer.</p>
    <p class="muted">Tipo de letra</p>
    <div class="options">${opt("font", "sans", "Moderna", r.font === "sans")}${opt("font", "serif", "Libro", r.font === "serif")}</div>
    <p class="muted">Tema</p>
    <div class="options">${[["auto", "Auto"], ["light", "Día"], ["sepia", "Sepia"], ["dark", "Noche"]]
      .map(([v, l]) => opt("theme", v, l, themeMode() === v)).join("")}</div>
  `);
}

/* ---------- Glosario en el texto ---------- */
function linkTerms(root) {
  const entries = [];
  for (const t of store.terms) {
    const names = new Set([t.termino, t.termino.replace(/\s*\([^)]*\)\s*/g, " ").trim()]);
    for (const n of names) if (n.length > 3) entries.push([n.toLowerCase(), t.termino]);
  }
  if (!entries.length) return;
  entries.sort((a, b) => b[0].length - a[0].length);
  const lookup = new Map(entries);
  const pattern = entries.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const regex = new RegExp(`(?<![\\p{L}\\p{N}])(${pattern})(?![\\p{L}\\p{N}])`, "giu");

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement.closest("button,a,code,pre,h1,h2,h3,h4,th")) nodes.push(walker.currentNode);
  }
  const seen = new Set(); // solo la primera aparición, para no saturar la lectura
  for (const node of nodes) {
    const text = node.nodeValue;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(regex)) {
      const term = lookup.get(m[1].toLowerCase());
      if (!term || seen.has(term)) continue;
      seen.add(term);
      const btn = Object.assign(document.createElement("button"), { type: "button", className: "term", textContent: m[0] });
      btn.dataset.term = term;
      frag.append(text.slice(last, m.index), btn);
      last = m.index + m[0].length;
    }
    if (last) {
      frag.append(text.slice(last));
      node.replaceWith(frag);
    }
  }
}

function showTerm(name) {
  const t = store.terms.find((x) => x.termino === name);
  if (!t) return;
  openSheet(t.termino, `
    <p class="reading">${renderInline(t.definicion)}</p>
    ${t.ejemplo ? `<p class="muted"><strong>Ejemplo:</strong> ${renderInline(t.ejemplo)}</p>` : ""}
    ${store.get(t.docId) ? `<a class="btn btn-block" href="#/leer/${encodeURIComponent(t.docId)}" data-action="close-sheet">Ir al tema</a>` : ""}
  `);
}

/* ---------- Biblioteca ---------- */
function groupByModule(docs) {
  const groups = new Map();
  for (const d of docs) {
    if (!groups.has(d.moduloLabel)) groups.set(d.moduloLabel, []);
    groups.get(d.moduloLabel).push(d);
  }
  return [...groups];
}

function snippet(doc, q) {
  const text = plain(`${doc.ficha?.resumen || ""} ${doc.body}`);
  const folded = fold(text);
  // Si al quitar acentos cambia la longitud, las posiciones no coinciden: no resaltamos.
  const i = folded.length === text.length ? folded.indexOf(q) : -1;
  if (i < 0) return "";
  const start = Math.max(0, i - 45);
  return `${start ? "…" : ""}${esc(text.slice(start, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length, i + q.length + 70))}…`;
}

const originTag = (d) =>
  d.origin === "pending" ? '<span class="tag">☁️ Publicando…</span> ' :
  d.origin === "local" ? '<span class="tag warn">📱 Solo en este dispositivo</span> ' : "";

function themeRow(d, q) {
  const sub = (q && snippet(d, q)) || esc(plain(d.ficha?.resumen || d.lesson).slice(0, 160));
  return `<li><a class="theme-row" href="#/leer/${encodeURIComponent(d.id)}">
    <span class="body"><span class="name">${store.favs.has(d.id) ? "⭐ " : ""}${esc(d.titulo)}</span>
    <span class="sub">${originTag(d)}${sub}</span></span><span class="arrow" aria-hidden="true">›</span></a></li>`;
}

function libraryResults() {
  const q = fold(ui.query.trim());
  const docs = store.docs.filter((d) =>
    (ui.scenario === "all" || d.scenarios.includes(ui.scenario)) &&
    (ui.module === "all" || (ui.module === "favs" ? store.favs.has(d.id) : d.moduloLabel === ui.module)) &&
    (!q || fold(`${d.titulo} ${d.autores.join(" ")} ${d.ficha?.resumen || ""} ${d.ficha?.protocolo.join(" ") || ""} ${d.body}`).includes(q)));
  if (!docs.length) {
    return `<div class="card stack"><p><strong>No hay temas con ese filtro.</strong></p>
      <button type="button" class="btn" data-action="clear-filters">Ver todos los temas</button></div>`;
  }
  return groupByModule(docs).map(([label, items]) => `
    <h2 class="group-title">${esc(label)} · ${items.length}</h2>
    <ul class="theme-list">${items.map((d) => themeRow(d, q)).join("")}</ul>`).join("");
}

const chip = (action, value, label, active) =>
  `<button type="button" class="chip" data-action="${action}" data-value="${esc(value)}" aria-pressed="${active}">${esc(label)}</button>`;

function renderLibrary() {
  const last = store.get(readJson(KEY_LAST, ""));
  const modules = groupByModule(store.docs).map(([m]) => m);
  if (ui.module !== "all" && ui.module !== "favs" && !modules.includes(ui.module)) ui.module = "all";
  view.innerHTML = `<div class="page">
    ${store.loadError ? `<p class="notice">${esc(store.loadError)}</p>` : ""}
    <input id="search" class="input" type="search" placeholder="🔎 Buscar en todos los temas…" value="${esc(ui.query)}" aria-label="Buscar en todos los temas" enterkeyhint="search" />
    <div class="chips" role="group" aria-label="Filtrar por módulo">
      ${chip("module", "all", `Todos (${store.docs.length})`, ui.module === "all")}
      ${store.favs.size ? chip("module", "favs", "⭐ Favoritos", ui.module === "favs") : ""}
      ${modules.map((m) => chip("module", m, m.replace(/^(\d+\.\s*)([^,]+?)(\s+y\s+.*|,.*)?$/, "$1$2"), ui.module === m)).join("")}
    </div>
    <div class="field">
      <label for="scenarioSelect">¿Qué situación estás viviendo?</label>
      <select id="scenarioSelect" class="input">${Object.entries(SCENARIOS)
        .map(([v, l]) => `<option value="${v}" ${ui.scenario === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    </div>
    ${last && !ui.query ? `<a class="card continue" href="#/leer/${encodeURIComponent(last.id)}"><small>Continuar leyendo</small><span>${esc(last.titulo)}</span></a>` : ""}
    <div id="results" class="stack" aria-live="polite">${libraryResults()}</div>
  </div>`;
}

function renderSidebar(activeId = "") {
  $("#sidebar").innerHTML = groupByModule(store.docs).map(([label, items]) => `
    <p class="group-title">${esc(label)}</p>
    ${items.map((d) => `<a href="#/leer/${encodeURIComponent(d.id)}" ${d.id === activeId ? 'aria-current="page"' : ""}>${esc(d.titulo)}</a>`).join("")}
  `).join("");
}

/* ---------- Lector ---------- */
function fichaHtml(doc) {
  const f = doc.ficha;
  const related = store.terms.filter((t) => t.docId === doc.id);
  return `<div class="reading linkable">
    ${f.resumen ? `<h2 class="section-label">Fundamento operativo</h2>${renderMarkdown(f.resumen).html}` : ""}
    ${f.protocolo.length ? `<h2 class="section-label">Protocolo de ejecución rápida</h2>
      <ol class="steps">${f.protocolo.map((s) => `<li><div>${renderInline(s)}</div></li>`).join("")}</ol>` : ""}
    ${f.casoFallo || f.casoExito ? `<h2 class="section-label">Simulación de campo</h2>
      ${f.casoFallo ? `<div class="sim fail"><h3>❌ Piloto automático</h3><p>${renderInline(f.casoFallo)}</p></div>` : ""}
      ${f.casoExito ? `<div class="sim ok"><h3>✅ Con protocolo</h3><p>${renderInline(f.casoExito)}</p></div>` : ""}` : ""}
  </div>
  ${related.length ? `<div><h2 class="section-label">Términos clave</h2><div class="term-list">
    ${related.map((t) => `<button type="button" class="chip" data-term="${esc(t.termino)}">${esc(t.termino)}</button>`).join("")}</div></div>` : ""}`;
}

function renderReader(id, tab) {
  const doc = store.get(id) || store.get(readJson(KEY_LAST, "")) || store.docs[0];
  if (!doc) {
    view.innerHTML = `<div class="page"><div class="card stack"><p><strong>Aún no hay temas.</strong></p><a class="btn btn-primary" href="#/agregar">Agregar un tema</a></div></div>`;
    return null;
  }
  writeJson(KEY_LAST, doc.id);
  const showLesson = Boolean(doc.lesson) && (tab === "leccion" || !doc.ficha);
  const lesson = showLesson ? renderMarkdown(doc.lesson) : null;
  const href = `#/leer/${encodeURIComponent(doc.id)}`;
  const idx = store.docs.indexOf(doc);
  const prev = store.docs[idx - 1];
  const next = store.docs[idx + 1];

  view.innerHTML = `<article class="page">
    <header class="reader-head">
      <span class="tag">${esc(doc.moduloLabel)}</span> ${originTag(doc)}
      <h1>${esc(doc.titulo)}</h1>
      ${doc.autores.length ? `<p class="muted">${doc.autores.map(esc).join(" · ")}</p>` : ""}
    </header>
    ${doc.ficha && doc.lesson ? `<nav class="segmented" aria-label="Modo de lectura">
      <a href="${href}" data-replace aria-current="${!showLesson}">⚡ Ficha rápida</a>
      <a href="${href}/leccion" data-replace aria-current="${showLesson}">📖 Lección completa</a></nav>` : ""}
    ${showLesson ? `
      ${lesson.toc.length > 2 ? `<details class="toc"><summary>☰ Índice de la lección</summary>
        ${lesson.toc.map((t) => `<button type="button" data-action="goto" data-value="${t.id}">${esc(t.text)}</button>`).join("")}</details>` : ""}
      <div class="reading lesson linkable">${lesson.html}</div>`
    : doc.ficha ? fichaHtml(doc) : `<p class="muted">Este tema no tiene contenido.</p>`}
    ${doc.fuentes.length ? `<details class="toc"><summary>📚 Fuentes</summary><div style="padding:0 16px 14px">${doc.fuentes.map((f) => `<p class="muted">${esc(f)}</p>`).join("")}</div></details>` : ""}
    <div class="btn-row">
      ${prev ? `<a class="btn" href="#/leer/${encodeURIComponent(prev.id)}">← Anterior</a>` : ""}
      ${next ? `<a class="btn" href="#/leer/${encodeURIComponent(next.id)}">Siguiente →</a>` : ""}
    </div>
    <button type="button" class="btn" data-action="doc-menu" data-value="${esc(doc.id)}">⋯ Opciones del tema</button>
  </article>`;
  view.querySelectorAll(".linkable").forEach(linkTerms);
  return doc;
}

function openDocMenu(id) {
  const d = store.get(id);
  if (!d) return;
  const own = d.folder === "06-temas-propios";
  const btn = (action, label, cls = "") => `<button type="button" class="btn btn-block ${cls}" data-action="${action}" data-value="${esc(d.id)}">${label}</button>`;
  openSheet("Opciones del tema", `
    ${btn("download-md", "⬇️ Descargar .md")}
    ${own ? btn("edit-doc", "✏️ Editar o volver a guardar") : ""}
    ${d.origin === "local" ? btn("delete-local", "🗑️ Eliminar de este dispositivo", "btn-danger") : ""}
    ${d.origin !== "local" ? btn("hide-doc", "🙈 Ocultar en este dispositivo") : ""}
    ${own && d.origin !== "local" ? btn("delete-cloud", "🗑️ Eliminar de la nube (todos los dispositivos)", "btn-danger") : ""}
  `);
}

/* ---------- Glosario ---------- */
function dictResults() {
  const q = fold(ui.dictQuery.trim());
  const terms = store.terms
    .filter((t) => (ui.dictCategory === "all" || t.categoria === ui.dictCategory) &&
      (!q || fold(`${t.termino} ${t.definicion} ${t.ejemplo || ""}`).includes(q)))
    .sort((a, b) => a.termino.localeCompare(b.termino, "es"));
  if (!terms.length) return `<p class="card muted">Ningún término coincide.</p>`;
  return `<p class="muted">${terms.length} términos</p>` + terms.map((t) => `
    <article class="card dict-card">
      <h3>${esc(t.termino)}</h3>
      <p>${renderInline(t.definicion)}</p>
      ${t.ejemplo ? `<div class="example"><strong>Ejemplo:</strong> ${renderInline(t.ejemplo)}</div>` : ""}
      <footer><span class="tag">${esc(t.categoria || "General")}</span>
      <a class="link-btn" href="#/leer/${encodeURIComponent(t.docId)}">Ver tema →</a></footer>
    </article>`).join("");
}

function renderGlossary() {
  const cats = [...new Set(store.terms.map((t) => t.categoria).filter(Boolean))].sort();
  view.innerHTML = `<div class="page">
    <input id="dictSearch" class="input" type="search" placeholder="🔎 Buscar un término…" value="${esc(ui.dictQuery)}" aria-label="Buscar un término" />
    <select id="dictCategory" class="input" aria-label="Filtrar por área">
      <option value="all">Todas las áreas</option>
      ${cats.map((c) => `<option ${ui.dictCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
    </select>
    <div id="dictResults" class="stack">${dictResults()}</div>
  </div>`;
}

/* ---------- Agregar ---------- */
const suggestName = (parsed) => `${slugify(parsed.doc.titulo) || "tema"}.md`;
function safeFileName(name) {
  const base = String(name).replace(/\.(md|markdown|txt)$/i, "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^[-_]+|-+$/g, "").slice(0, 90);
  return `${base || "tema"}.md`;
}

function setDraftText(text, filename = "") {
  draft.nameLocked = Boolean(filename);
  draft.text = text;
  draft.message = null;
  draft.overwrite = false;
  draft.filename = filename ? safeFileName(filename) : text.trim() ? suggestName(parseMarkdownDocument(text)) : "";
}

function reviewHtml() {
  if (!draft.text.trim()) return `<p class="muted">Aquí verás la revisión antes de guardar.</p>`;
  const p = parseMarkdownDocument(draft.text, draft.filename || "tema.md");
  const exists = store.fileExists(draft.filename);
  return `
    ${p.errors.length ? `<div class="notice error"><strong>No se puede guardar:</strong><ul>${p.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
    <div class="notice ok"><strong>${esc(p.doc.titulo)}</strong><br>
      ${p.doc.ficha?.protocolo.length || 0} pasos · ${p.terms.length} ${p.terms.length === 1 ? "término" : "términos"}${p.doc.lesson ? " · con lección completa" : ""}</div>
    ${p.warnings.length && !p.errors.length ? `<div class="notice"><strong>Revisa (puedes guardar igualmente):</strong><ul>${p.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
    <div class="field"><label for="fileName">Nombre del archivo</label>
      <input id="fileName" class="input" value="${esc(draft.filename)}" autocapitalize="off" autocomplete="off" spellcheck="false" /></div>
    ${exists ? `<label class="check"><input type="checkbox" id="overwrite" ${draft.overwrite ? "checked" : ""}> Ya existe un tema con este nombre. Reemplazarlo.</label>` : ""}
    <fieldset class="stack" style="border:0"><legend class="sr-only">Dónde guardar</legend>
      <label class="radio"><input type="radio" name="target" value="cloud" ${draft.target === "cloud" ? "checked" : ""}>
        <span><strong>☁️ En la nube (todos mis dispositivos)</strong><small>Se guarda en content/06-temas-propios/</small></span></label>
      <label class="radio"><input type="radio" name="target" value="local" ${draft.target === "local" ? "checked" : ""}>
        <span><strong>📱 Solo en este dispositivo</strong><small>Para probar. Se pierde si borras los datos del navegador.</small></span></label>
    </fieldset>
    ${draft.target === "cloud" && !getAdminKey() ? `<div class="field"><label for="adminKey">Clave de la nube (se pide una vez)</label>
      <input id="adminKey" class="input" type="password" autocomplete="current-password" /></div>` : ""}
    <button type="button" class="btn btn-primary btn-block" data-action="save-draft" ${p.errors.length || draft.busy || (exists && !draft.overwrite) ? "disabled" : ""}>
      ${draft.busy ? "Guardando…" : "Guardar tema"}</button>`;
}
const refreshReview = () => { const el = $("#review"); if (el) el.innerHTML = reviewHtml(); };

function renderAdd() {
  view.innerHTML = `<div class="page">
    <details class="toc" ${draft.title || draft.material ? "open" : ""}>
      <summary>🤖 ¿Aún no tienes el .md? Crear el prompt</summary>
      <div class="stack" style="padding:4px 16px 16px">
        <div class="field"><label for="promptTitle">Título del tema</label><input id="promptTitle" class="input" value="${esc(draft.title)}" /></div>
        <div class="field"><label for="promptMaterial">Material (opcional; también puedes pegarlo en tu LLM)</label>
          <textarea id="promptMaterial" class="input" rows="4">${esc(draft.material)}</textarea></div>
        <button type="button" class="btn btn-block" data-action="copy-prompt">📋 Copiar Prompt Maestro</button>
        <p class="muted">Pégalo en tu LLM, copia su respuesta y vuelve aquí.</p>
      </div>
    </details>

    <section class="card stack step-card">
      <h2><b>1</b> Trae tu tema</h2>
      <label class="drop" id="dropZone" tabindex="0">
        <span style="font-size:30px" aria-hidden="true">📥</span>
        <strong>Elegir archivo .md</strong>
        <span class="muted">del teléfono, tableta o PC (también .txt)</span>
        <!-- Sin "accept": muchos móviles desactivan los .md si se filtra por extensión. -->
        <input type="file" id="fileInput" multiple hidden />
      </label>
      <button type="button" class="btn btn-block" data-action="paste">📋 Pegar respuesta del LLM</button>
      <div class="field"><label for="mdText">…o pega / edita el texto aquí</label>
        <textarea id="mdText" class="input mono" rows="9" spellcheck="false" placeholder="---&#10;titulo: &quot;Mi tema&quot;&#10;---">${esc(draft.text)}</textarea></div>
      <button type="button" class="link-btn" data-action="blank">Usar plantilla en blanco</button>
    </section>

    <section class="card stack step-card">
      <h2><b>2</b> Revisar y guardar${draft.queue.length ? ` <span class="tag">+${draft.queue.length} en cola</span>` : ""}</h2>
      ${draft.message ? `<div class="notice ${draft.message.type}">${esc(draft.message.text)}</div>` : ""}
      <div id="review" class="stack">${reviewHtml()}</div>
    </section>
  </div>`;
}

async function loadFiles(fileList) {
  const items = [];
  for (const file of fileList) {
    if (file.size > MAX_MD_BYTES) { toast(`${file.name} supera 200 KB.`); continue; }
    const text = await file.text();
    if (text.includes("\u0000")) { toast(`${file.name} no es un archivo de texto.`); continue; }
    items.push({ name: file.name, text });
  }
  if (!items.length) return;
  const [first, ...rest] = items;
  draft.queue = rest;
  setDraftText(first.text, first.name);
  renderAdd();
  $("#review").scrollIntoView({ block: "center" });
}

function nextInQueue() {
  const item = draft.queue.shift();
  setDraftText(item?.text || "", item?.name || "");
}

async function saveDraft() {
  const parsed = parseMarkdownDocument(draft.text, draft.filename || "tema.md");
  if (parsed.errors.length || draft.busy) return;
  const filename = safeFileName(draft.filename || suggestName(parsed));
  const exists = store.fileExists(filename);
  draft.filename = filename;
  if (exists && !draft.overwrite) return refreshReview();
  const raw = cleanMarkdown(draft.text);
  const toCloud = draft.target === "cloud";

  if (toCloud) {
    const key = $("#adminKey")?.value.trim() || getAdminKey();
    if (!key) return toast("Escribe la clave de la nube.");
    draft.busy = true;
    draft.message = null;
    refreshReview();
    const res = await cloud("POST", { filename, content: raw, overwrite: draft.overwrite }, key);
    draft.busy = false;
    if (!res.ok) {
      if (res.status === 401) setAdminKey("");
      draft.message = {
        type: "error",
        text: res.status === 409 ? `${res.error} Cambia el nombre o marca «Reemplazarlo».` : `${res.error} Tu texto sigue aquí; también puedes guardarlo solo en este dispositivo.`
      };
      // El archivo puede existir en la nube aunque este dispositivo aún no lo vea.
      if (res.status === 409) draft.overwrite = window.confirm(`Ya existe «${filename}» en la nube. ¿Reemplazarlo? (Pulsa Guardar otra vez después de aceptar)`);
      return renderAdd();
    }
    setAdminKey(key);
  }

  const doc = store.saveLocal(filename, raw, { pending: toCloud });
  if (!doc && !toCloud) {
    draft.message = { type: "error", text: "El navegador no permitió guardar (sin espacio o modo privado)." };
    return renderAdd();
  }
  const done = toCloud ? "Guardado en la nube. En 1–2 minutos aparecerá en tus otros dispositivos." : "Guardado en este dispositivo.";
  const hasQueue = draft.queue.length > 0;
  nextInQueue();
  toast(done);
  renderSidebar();
  if (hasQueue || !doc) {
    draft.message = { type: "ok", text: done };
    renderAdd();
  } else {
    location.hash = `#/leer/${encodeURIComponent(doc.id)}`;
  }
}

/* ---------- Ajustes ---------- */
function renderSettings() {
  view.innerHTML = `<div class="page">
    <section class="card stack">
      <h2>☁️ Guardado en la nube</h2>
      <p class="muted">La clave es la variable ADMIN_KEY que definiste en Vercel. Se recuerda solo en este dispositivo.</p>
      <div class="field"><label for="settingsKey">Clave</label>
        <input id="settingsKey" class="input" type="password" autocomplete="current-password" placeholder="${getAdminKey() ? "Ya hay una clave guardada" : ""}" /></div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-action="test-key">Probar y guardar</button>
        <button type="button" class="btn" data-action="forget-key">Olvidar clave</button>
      </div>
      <div id="keyStatus" aria-live="polite"></div>
    </section>
    <section class="card stack">
      <h2>💾 Respaldo</h2>
      <p class="muted">Incluye los temas guardados en este dispositivo, favoritos y ocultos.</p>
      <div class="btn-row">
        <button type="button" class="btn" data-action="export">Descargar respaldo</button>
        <label class="btn">Restaurar respaldo<input type="file" id="backupInput" hidden /></label>
      </div>
    </section>
    ${store.hidden.size ? `<section class="card stack"><h2>🙈 Temas ocultos: ${store.hidden.size}</h2>
      <button type="button" class="btn" data-action="restore-hidden">Mostrarlos de nuevo</button></section>` : ""}
    <p class="muted">TacMind OS 2.0 · ${store.docs.length} temas · ${store.terms.length} términos</p>
  </div>`;
}

/* ---------- Rutas (el botón «atrás» del teléfono funciona) ---------- */
function route() {
  const [, name = "temas", rawId = "", tab = ""] = location.hash.split("/");
  let id = "";
  try { id = decodeURIComponent(rawId); } catch { /* enlace mal formado */ }
  const page = ["temas", "leer", "glosario", "agregar", "ajustes"].includes(name) ? name : "temas";

  if (sheet.open) sheet.close();
  if (currentPath) scrollMemory.set(currentPath, view.scrollTop);
  currentPath = `${page}/${id}/${tab}`;

  let doc = null;
  if (page === "leer") doc = renderReader(id, tab);
  else ({ temas: renderLibrary, glosario: renderGlossary, agregar: renderAdd, ajustes: renderSettings })[page]();

  $("#topTitle").textContent = { temas: "TacMind OS", leer: doc?.moduloLabel || "Leer", glosario: "Glosario", agregar: "Agregar tema", ajustes: "Ajustes" }[page];
  document.title = doc ? `${doc.titulo} — TacMind OS` : "TacMind OS";
  $("#backBtn").hidden = !["leer", "ajustes"].includes(page);
  $("#settingsBtn").hidden = page === "leer";
  const fav = $("#favBtn");
  fav.hidden = !doc;
  if (doc) updateFav(doc.id);
  document.querySelectorAll("[data-nav]").forEach((a) =>
    a.dataset.nav === page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  renderSidebar(doc?.id);
  view.scrollTop = scrollMemory.get(currentPath) || 0;
  updateProgress();
}

function updateFav(id) {
  const on = store.favs.has(id);
  const fav = $("#favBtn");
  fav.dataset.id = id;
  fav.textContent = on ? "⭐" : "☆";
  fav.setAttribute("aria-label", on ? "Quitar de favoritos" : "Marcar como favorito");
  fav.setAttribute("aria-pressed", String(on));
}

function updateProgress() {
  const max = view.scrollHeight - view.clientHeight;
  const show = currentPath.startsWith("leer") && max > 40;
  $("#progressBar").style.transform = `scaleX(${show ? Math.min(1, view.scrollTop / max) : 0})`;
}

/* ---------- Eventos ---------- */
const actions = {
  "close-sheet": () => sheet.close(),
  module: (v) => { ui.module = v; renderLibrary(); },
  "clear-filters": () => { Object.assign(ui, { query: "", scenario: "all", module: "all" }); renderLibrary(); },
  goto: (v) => { const el = document.getElementById(v); el?.closest(".page").querySelector("details.toc")?.removeAttribute("open"); el?.scrollIntoView(); },
  size: (v) => {
    const i = Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(reading().size) + Number(v)));
    setReading({ size: SIZES[i] });
    openReadingSheet();
  },
  font: (v) => { setReading({ font: v }); openReadingSheet(); },
  theme: (v) => { applyTheme(v); openReadingSheet(); },
  "doc-menu": openDocMenu,
  "download-md": (id) => { const d = store.get(id); download(d.raw, d.file, "text/markdown;charset=utf-8"); sheet.close(); },
  "edit-doc": (id) => {
    const d = store.get(id);
    draft.queue = [];
    setDraftText(d.raw, d.file);
    draft.target = d.origin === "local" ? "local" : "cloud";
    location.hash = "#/agregar";
  },
  "hide-doc": (id) => { store.setHidden(id, true); toast("Tema oculto. Puedes recuperarlo en Ajustes ⚙️"); location.hash = "#/temas"; },
  "delete-local": (id) => {
    const d = store.get(id);
    if (!window.confirm(`¿Eliminar «${d.titulo}» de este dispositivo?`)) return;
    store.removeLocal(d.file);
    toast("Tema eliminado.");
    location.hash = "#/temas";
  },
  "delete-cloud": async (id) => {
    const d = store.get(id);
    if (!getAdminKey()) { toast("Primero guarda tu clave en Ajustes."); location.hash = "#/ajustes"; return; }
    if (!window.confirm(`¿Eliminar «${d.titulo}» del repositorio? Desaparecerá en todos tus dispositivos.`)) return;
    sheet.close();
    toast("Eliminando…");
    const res = await cloud("DELETE", { filename: d.file });
    if (!res.ok) return toast(res.error);
    store.markRemovedFromCloud(d.file);
    toast("Eliminado de la nube.");
    location.hash = "#/temas";
  },
  "copy-prompt": async () => {
    const prompt = buildPrompt(draft.title, draft.material);
    if (await copyText(prompt)) return toast("Prompt copiado. Pégalo en tu LLM.");
    openSheet("Copia el prompt", `<textarea class="input" rows="12" readonly>${esc(prompt)}</textarea>`);
  },
  paste: async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return toast("El portapapeles está vacío.");
      setDraftText(text);
      renderAdd();
      $("#review").scrollIntoView({ block: "center" });
    } catch {
      $("#mdText").focus();
      toast("Mantén pulsado el cuadro de texto y elige «Pegar».");
    }
  },
  blank: () => {
    if (draft.text.trim() && !window.confirm("¿Reemplazar el texto actual por la plantilla?")) return;
    setDraftText(BLANK_TEMPLATE);
    renderAdd();
    $("#mdText").focus();
  },
  "save-draft": saveDraft,
  "test-key": async () => {
    const key = $("#settingsKey").value.trim() || getAdminKey();
    const status = $("#keyStatus");
    if (!key) return void (status.innerHTML = `<p class="notice">Escribe la clave.</p>`);
    status.innerHTML = `<p class="muted">Comprobando…</p>`;
    const res = await cloud("GET", null, key);
    if (res.ok) setAdminKey(key);
    status.innerHTML = res.ok
      ? `<p class="notice ok">✅ Conexión correcta. Ya puedes guardar en la nube.</p>`
      : `<p class="notice error">${esc(res.error)}</p>`;
  },
  "forget-key": () => { setAdminKey(""); renderSettings(); toast("Clave olvidada en este dispositivo."); },
  export: () => download(store.exportBackup(), `tacmind-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json"),
  "restore-hidden": () => { store.restoreHidden(); renderSettings(); renderSidebar(); toast("Temas restaurados."); }
};

document.addEventListener("click", (e) => {
  const term = e.target.closest("[data-term]");
  if (term) return showTerm(term.dataset.term);
  const action = e.target.closest("[data-action]");
  if (action) return void actions[action.dataset.action]?.(action.dataset.value);
  // Cambiar entre Ficha y Lección no llena el historial.
  const replace = e.target.closest("a[data-replace]");
  if (replace) {
    e.preventDefault();
    history.replaceState(history.state, "", replace.getAttribute("href"));
    return route();
  }
  if (e.target === sheet) sheet.close();
});

document.addEventListener("input", (e) => {
  const { id, value } = e.target;
  if (id === "search") { ui.query = value; $("#results").innerHTML = libraryResults(); $(".continue")?.toggleAttribute("hidden", Boolean(value)); }
  else if (id === "dictSearch") { ui.dictQuery = value; $("#dictResults").innerHTML = dictResults(); }
  else if (id === "promptTitle") draft.title = value;
  else if (id === "promptMaterial") draft.material = value;
  else if (id === "mdText") {
    // Si el nombre viene de un archivo, de editar un tema o lo escribiste tú, no se cambia.
    const keep = draft.nameLocked && value.trim() ? draft.filename : "";
    setDraftText(value, keep);
    refreshReview();
  }
});

document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "scenarioSelect") { ui.scenario = el.value; $("#results").innerHTML = libraryResults(); }
  else if (el.id === "dictCategory") { ui.dictCategory = el.value; $("#dictResults").innerHTML = dictResults(); }
  else if (el.id === "fileName") { draft.filename = safeFileName(el.value); draft.nameLocked = true; draft.overwrite = false; setTimeout(refreshReview); }
  else if (el.id === "overwrite") { draft.overwrite = el.checked; refreshReview(); }
  else if (el.name === "target") { draft.target = el.value; refreshReview(); }
  else if (el.id === "fileInput") loadFiles([...el.files]);
  else if (el.id === "backupInput" && el.files[0]) {
    el.files[0].text()
      .then((t) => { const n = store.importBackup(t); renderSettings(); renderSidebar(); toast(`Respaldo restaurado: ${n} tema(s).`); })
      .catch(() => toast("No es un respaldo válido."));
  }
});

// Arrastrar y soltar en PC / tableta
for (const type of ["dragover", "drop"]) {
  document.addEventListener(type, (e) => {
    if (!e.dataTransfer?.types.includes("Files")) return;
    e.preventDefault();
    $("#dropZone")?.classList.toggle("over", type === "dragover");
    if (type === "drop" && e.dataTransfer.files.length) {
      if (!currentPath.startsWith("agregar")) location.hash = "#/agregar";
      loadFiles([...e.dataTransfer.files]);
    }
  });
}
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.id === "dropZone") { e.preventDefault(); $("#fileInput").click(); }
});

$("#readingBtn").addEventListener("click", openReadingSheet);
$("#favBtn").addEventListener("click", (e) => { const id = e.currentTarget.dataset.id; store.toggleFav(id); updateFav(id); });
$("#backBtn").addEventListener("click", () => (navigations > 0 ? history.back() : (location.hash = "#/temas")));
view.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("hashchange", () => { navigations++; route(); });
setInterval(() => { if (themeMode() === "auto") applyTheme("auto"); }, 5 * 60 * 1000);

applyTheme();
await store.load();
route();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((err) => console.warn("Sin modo offline:", err));
}
