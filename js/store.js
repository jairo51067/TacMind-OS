import { DEFAULT_DOCS, DEFAULT_GLOSSARY } from "./seed-data.js";
import { parseMarkdownDocument, cleanMarkdown, slugify, OWN_FOLDER, OWN_LABEL, SCENARIOS } from "./md-parser.js";

const KEY_LOCAL = "tacmind_local_v2";
const KEY_HIDDEN = "tacmind_hidden_v2";
const KEY_REMOVED = "tacmind_removed_v2";
const KEY_FAVS = "tacmind_favs_v2";
const KEY_MIGRATED = "tacmind_migrated_v2";
// Tiempo que damos al despliegue para publicar un cambio hecho en la nube.
const DEPLOY_GRACE_MS = 30 * 60 * 1000;

export function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Devuelve false si el navegador no permite guardar (cuota llena o modo privado). */
export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const same = (a, b) => cleanMarkdown(a) === cleanMarkdown(b);

export class KnowledgeStore {
  constructor() {
    this.remote = [];   // [{ folder, file, raw }]
    this.docs = [];
    this.terms = [];
    this.loadError = "";
    this.local = readJson(KEY_LOCAL, []);   // [{ file, raw, savedAt, pending }]
    this.hidden = new Set(readJson(KEY_HIDDEN, []));
    this.removed = readJson(KEY_REMOVED, {}); // { archivo: fecha } borrados en la nube
    this.favs = new Set(readJson(KEY_FAVS, []));
  }

  async load() {
    try {
      const res = await fetch("./kb-manifest.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`manifiesto ${res.status}`);
      const manifest = await res.json();
      const results = await Promise.all((manifest.files || []).map(async (path) => {
        try {
          const r = await fetch("./" + path.split("/").map(encodeURIComponent).join("/"), { cache: "no-cache" });
          if (!r.ok) return null;
          const parts = path.split("/");
          return { file: parts.at(-1), folder: parts.at(-2), raw: await r.text() };
        } catch {
          return null;
        }
      }));
      this.remote = results.filter(Boolean);
      const failed = results.length - this.remote.length;
      this.loadError = failed ? `${failed} archivo(s) del manifiesto no se pudieron cargar.` : "";
      this.reconcile();
      if (!failed) this.migrateV1();
    } catch (err) {
      console.warn("No se pudo cargar el contenido del servidor:", err);
      this.loadError = "No se pudo cargar el contenido del servidor. Se muestra lo guardado en este dispositivo.";
    }
    this.rebuild();
  }

  /** Quita las copias locales que el servidor ya publicó. */
  reconcile() {
    const now = Date.now();
    this.local = this.local.filter((item) => {
      const server = this.remote.find((r) => r.folder === OWN_FOLDER && r.file === item.file);
      if (server && same(server.raw, item.raw)) return false;
      // Se publicó, pero el servidor ya tiene otra versión más reciente: manda el servidor.
      if (server && item.pending && now - item.savedAt > DEPLOY_GRACE_MS) return false;
      return true;
    });
    writeJson(KEY_LOCAL, this.local);

    for (const [file, at] of Object.entries(this.removed)) {
      const stillThere = this.remote.some((r) => r.folder === OWN_FOLDER && r.file === file);
      if (!stillThere || now - at > DEPLOY_GRACE_MS) delete this.removed[file];
    }
    writeJson(KEY_REMOVED, this.removed);
  }

  /** Recupera los temas importados con la versión anterior. No borra los datos antiguos. */
  migrateV1() {
    if (readJson(KEY_MIGRATED, false)) return;
    const oldDocs = readJson("tacmind_prod_docs_v1", []);
    const oldTerms = readJson("tacmind_prod_terms_v1", []);
    if (!oldDocs.length) return void writeJson(KEY_MIGRATED, true);

    const key = (t) => slugify(String(t || ""));
    const known = new Set([
      ...this.remote.map((r) => key(parseMarkdownDocument(r.raw, r.file, r.folder).doc.titulo)),
      ...DEFAULT_DOCS.map((d) => key(d.titulo)),
      ...this.local.map((l) => key(parseMarkdownDocument(l.raw, l.file).doc.titulo))
    ]);
    for (const d of oldDocs) {
      if (!d?.titulo || known.has(key(d.titulo))) continue;
      known.add(key(d.titulo));
      const q = (s) => `"${String(s).replace(/"/g, '\\"')}"`;
      const gloss = oldTerms.filter((t) => t.docId === d.id)
        .map((t) => `* **${t.termino}:** ${t.definicion}`).join("\n");
      const raw = `---
titulo: ${q(d.titulo)}
moduloLabel: ${q(d.moduloLabel || OWN_LABEL)}
autores: [${(d.autores || []).map(q).join(", ")}]
scenarios: [${(d.scenarios || SCENARIOS).map(q).join(", ")}]
---

# ${d.titulo}

## Fundamento Operativo
${d.resumen || ""}

## Protocolo de Ejecución Rápida
${(d.protocolo || []).map((s) => `- ${s}`).join("\n")}

## Simulación de Campo
- **Fallo:** ${d.casoFallo || ""}
- **Éxito:** ${d.casoExito || ""}

## Glosario
${gloss}
`;
      this.local.push({ file: `${slugify(d.titulo) || "tema"}.md`, raw, savedAt: Date.now(), pending: false });
    }
    if (writeJson(KEY_LOCAL, this.local)) writeJson(KEY_MIGRATED, true);
  }

  rebuild() {
    const entries = new Map();
    for (const r of this.remote) {
      if (r.folder === OWN_FOLDER && this.removed[r.file]) continue;
      entries.set(`${r.folder}/${r.file}`, { ...r, origin: "repo" });
    }
    for (const l of this.local) {
      entries.set(`${OWN_FOLDER}/${l.file}`, {
        file: l.file, folder: OWN_FOLDER, raw: l.raw, origin: l.pending ? "pending" : "local"
      });
    }

    const docs = [];
    const docTerms = [];
    const ids = new Set();
    for (const e of entries.values()) {
      const { doc, terms } = parseMarkdownDocument(e.raw, e.file, e.folder);
      while (ids.has(doc.id)) {
        doc.id += "-2";
        terms.forEach((t) => (t.docId = doc.id));
      }
      ids.add(doc.id);

      // La ficha curada de los módulos 01-05 complementa a la lección completa.
      const seed = e.origin === "repo" && DEFAULT_DOCS.find((s) => s.id === doc.id);
      if (seed) {
        doc.ficha = { resumen: seed.resumen, protocolo: seed.protocolo.map((s) => s.replace(/^\d+\.\s+/, "")), casoFallo: seed.casoFallo, casoExito: seed.casoExito };
        doc.lesson = doc.body.replace(/^#\s+.+\n?/, "").trim();
        if (!doc.scenarios.length) doc.scenarios = seed.scenarios;
        if (!doc.autores.length) doc.autores = seed.autores;
      }
      if (!doc.scenarios.length) doc.scenarios = [...SCENARIOS];
      doc.origin = e.origin;
      doc.raw = e.raw;
      docs.push(doc);
      docTerms.push(...terms);
    }

    docs.sort((a, b) =>
      a.moduloLabel.localeCompare(b.moduloLabel, "es", { numeric: true }) ||
      a.orden - b.orden || a.titulo.localeCompare(b.titulo, "es"));

    this.allDocs = docs;
    this.docs = docs.filter((d) => !this.hidden.has(d.id));

    const visible = new Set(this.docs.map((d) => d.id));
    const byName = new Map();
    for (const t of [...DEFAULT_GLOSSARY, ...docTerms]) {
      const k = t.termino.toLowerCase();
      if (visible.has(t.docId) && !byName.has(k)) byName.set(k, t);
    }
    this.terms = [...byName.values()];
  }

  get(id) {
    return this.docs.find((d) => d.id === id);
  }

  /** Guarda un .md en este dispositivo. pending = ya enviado a la nube, esperando despliegue. */
  saveLocal(file, raw, { pending = false } = {}) {
    const item = { file, raw: cleanMarkdown(raw), savedAt: Date.now(), pending };
    const next = [...this.local.filter((l) => l.file !== file), item];
    if (!writeJson(KEY_LOCAL, next)) return null;
    this.local = next;
    delete this.removed[file];
    writeJson(KEY_REMOVED, this.removed);
    this.rebuild();
    const doc = this.allDocs.find((d) => d.folder === OWN_FOLDER && d.file === file);
    if (doc && this.hidden.has(doc.id)) this.setHidden(doc.id, false);
    return doc;
  }

  fileExists(file) {
    return this.allDocs?.some((d) => d.folder === OWN_FOLDER && d.file === file);
  }

  removeLocal(file) {
    this.local = this.local.filter((l) => l.file !== file);
    writeJson(KEY_LOCAL, this.local);
    this.rebuild();
  }

  markRemovedFromCloud(file) {
    this.removed[file] = Date.now();
    writeJson(KEY_REMOVED, this.removed);
    this.removeLocal(file);
  }

  setHidden(id, hide) {
    hide ? this.hidden.add(id) : this.hidden.delete(id);
    writeJson(KEY_HIDDEN, [...this.hidden]);
    this.rebuild();
  }

  restoreHidden() {
    this.hidden.clear();
    writeJson(KEY_HIDDEN, []);
    this.rebuild();
  }

  toggleFav(id) {
    this.favs.has(id) ? this.favs.delete(id) : this.favs.add(id);
    writeJson(KEY_FAVS, [...this.favs]);
  }

  exportBackup() {
    return JSON.stringify({
      app: "tacmind-os", version: 2, exportedAt: new Date().toISOString(),
      local: this.local, hidden: [...this.hidden], favs: [...this.favs]
    }, null, 2);
  }

  /** Acepta respaldos v2 y también los generados por la versión anterior. */
  importBackup(text) {
    const data = JSON.parse(text);
    let items = [];
    if (data?.version === 2 && Array.isArray(data.local)) {
      items = data.local.filter((l) => typeof l?.file === "string" && typeof l?.raw === "string");
      (data.favs || []).forEach((id) => this.favs.add(String(id)));
      writeJson(KEY_FAVS, [...this.favs]);
    } else if (Array.isArray(data?.docs)) {
      writeJson("tacmind_prod_docs_v1", data.docs);
      writeJson("tacmind_prod_terms_v1", data.glossary || []);
      writeJson(KEY_MIGRATED, false);
      const before = this.local.length;
      this.migrateV1();
      this.rebuild();
      return this.local.length - before;
    } else {
      throw new Error("No es un respaldo de TacMind OS.");
    }
    for (const l of items) this.saveLocal(l.file, l.raw);
    return items.length;
  }
}
