import { DEFAULT_DOCS, DEFAULT_GLOSSARY } from "./seed-data.js";
import { parseMarkdownDocument } from "./md-parser.js";

const STORAGE_DOCS_KEY = "tacmind_prod_docs_v1";
const STORAGE_TERMS_KEY = "tacmind_prod_terms_v1";

export class KnowledgeStore {
  constructor() {
    this.docs = [...DEFAULT_DOCS];
    this.terms = [...DEFAULT_GLOSSARY];
    this.loadFromLocalStorage();
  }

  loadFromLocalStorage() {
    try {
      const savedDocs = JSON.parse(localStorage.getItem(STORAGE_DOCS_KEY) || "[]");
      const savedTerms = JSON.parse(localStorage.getItem(STORAGE_TERMS_KEY) || "[]");
      savedDocs.forEach(d => this.upsertDoc(d, false));
      savedTerms.forEach(t => this.upsertTerm(t, false));
    } catch (err) {
      console.warn("No se pudo leer respaldo local:", err);
    }
  }

  saveToLocalStorage() {
    const customDocs = this.docs.filter(d => !DEFAULT_DOCS.some(def => def.id === d.id));
    const customTerms = this.terms.filter(t => !DEFAULT_GLOSSARY.some(def => def.termino.toLowerCase() === t.termino.toLowerCase()));
    localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(customDocs));
    localStorage.setItem(STORAGE_TERMS_KEY, JSON.stringify(customTerms));
  }

  upsertDoc(doc, persist = true) {
    const idx = this.docs.findIndex(d => d.id === doc.id || d.file === doc.file);
    if (idx >= 0) this.docs[idx] = doc;
    else this.docs.push(doc);
    if (persist) this.saveToLocalStorage();
  }

  upsertTerm(term, persist = true) {
    if (!term.termino || !term.definicion) return;
    const idx = this.terms.findIndex(t => t.termino.toLowerCase() === term.termino.toLowerCase());
    if (idx >= 0) this.terms[idx] = term;
    else this.terms.push(term);
    if (persist) this.saveToLocalStorage();
  }

  importMarkdown(rawMd, fileName) {
    const { doc, terms } = parseMarkdownDocument(rawMd, fileName);
    this.upsertDoc(doc, false);
    terms.forEach(t => this.upsertTerm(t, false));
    this.saveToLocalStorage();
    return doc;
  }

  deleteDoc(docId) {
  const target = this.docs.find(d => d.id === docId);
  if (!target) return false;

  this.docs = this.docs.filter(d => d.id !== docId);
  this.terms = this.terms.filter(t => t.docId !== docId);

  const deletedIds = JSON.parse(localStorage.getItem("tacmind_deleted_docs_v1") || "[]");
  if (!deletedIds.includes(docId)) {
    deletedIds.push(docId);
    localStorage.setItem("tacmind_deleted_docs_v1", JSON.stringify(deletedIds));
  }

  this.saveToLocalStorage();
  return true;
}

 async syncManifest(manifestUrl = "./kb-manifest.json") {
  try {
    const res = await fetch(manifestUrl, { cache: "no-store" });
    if (!res.ok) return false;
    const manifest = await res.json();
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) return false;

    let loadedCount = 0;
    for (const relPath of manifest.files) {
      try {
        const mdRes = await fetch((manifest.basePath || "./") + relPath);
        if (!mdRes.ok) continue;
        const text = await mdRes.text();
        this.importMarkdown(text, relPath.split("/").pop());
        loadedCount++;
      } catch {
        continue;
      }
    }
    return loadedCount > 0;
  } catch {
    return false;
  }
}

  exportBackupJson() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      docs: this.docs,
      glossary: this.terms
    }, null, 2);
  }
}