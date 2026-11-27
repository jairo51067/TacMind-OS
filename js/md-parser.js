// Motor de análisis de temas .md (sin dependencias; funciona en navegador y en Node).

export const SCENARIOS = ["provocacion", "elicitacion", "miedo", "persuasion"];
export const OWN_FOLDER = "06-temas-propios";
export const OWN_LABEL = "06. Temas Propios";
export const MAX_MD_BYTES = 200 * 1024;

export const MODULES = {
  "01-metacognicion": "01. Metacognición y Autorregulación",
  "02-observacion-conductual": "02. Observación e Ingeniería Social",
  "03-persuasion-negociacion": "03. Persuasión, Rapport y Negociación",
  "04-humint-contrainteligencia": "04. HUMINT y Contrainteligencia",
  "05-casos-practicos": "05. Casos Prácticos y Escenarios",
  [OWN_FOLDER]: OWN_LABEL
};

/** Limpia lo que suele romper la importación: BOM, CRLF y la respuesta del LLM envuelta en ```markdown. */
export function cleanMarkdown(raw = "") {
  let text = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!text.startsWith("---")) {
    const fenced = text.match(/(`{3,}|~{3,})[ \t]*(?:markdown|md|yaml)?[ \t]*\n(\s*---\n[\s\S]*)\n[ \t]*\1/i);
    if (fenced) {
      text = fenced[2].trim();
    } else {
      // Texto introductorio del LLM antes del encabezado YAML
      const start = text.search(/^---[ \t]*\n(?=[ \t]*titulo:)/m);
      if (start > 0) text = text.slice(start);
    }
  }
  return text + "\n";
}

const unquote = (s) => {
  const t = s.trim();
  const quoted = t.length > 1 && (t[0] === '"' || t[0] === "'") && t.at(-1) === t[0];
  return quoted ? t.slice(1, -1).replace(/\\"/g, '"') : t;
};

export function parseFrontmatter(text) {
  const match = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!match) return { meta: {}, body: text.trim(), found: false };

  const meta = {};
  let key = null;
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kv) {
      key = kv[1];
      const val = kv[2].trim();
      if (val.startsWith("[") && val.endsWith("]")) {
        meta[key] = (val.slice(1, -1).match(/"(?:\\.|[^"\\])*"|'[^']*'|[^,]+/g) || [])
          .map(unquote).filter(Boolean);
      } else {
        meta[key] = val ? unquote(val) : [];
      }
    } else if (key && /^\s*-\s+/.test(line)) {
      if (!Array.isArray(meta[key])) meta[key] = [];
      meta[key].push(unquote(line.replace(/^\s*-\s+/, "")));
    }
  }
  return { meta, body: text.slice(match[0].length).trim(), found: true };
}

/** Divide por encabezados "## ", ignorando los que estén dentro de bloques de código. */
function splitSections(body) {
  const sections = [];
  let current = null;
  let inFence = false;
  for (const line of body.split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const h2 = !inFence && line.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      current = { heading: h2[1], lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
  return sections;
}

const normalize = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function slugify(str = "") {
  return normalize(str).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}

// El orden importa: los encabezados de la plantilla deben empezar así.
// Esto evita confundir "## 3. Protocolo Operativo..." de las lecciones largas.
const TEMPLATE_KEYS = {
  resumen: /^(fundamento operativo|fundamento\s*\/?\s*planteamiento|resumen)$/,
  protocolo: /^(protocolo de ejecucion( rapida)?|pasos del protocolo)$/,
  simulacion: /^(simulacion de campo|comparativa)$/,
  glosario: /^(glosario|diccionario)( de terminos)?$/
};

function parseSteps(lines) {
  const steps = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^-{3,}$/.test(t)) continue;
    const isItem = /^([-*+]\s+|\d+[.)]\s+)/.test(t);
    if (!isItem && steps.length && /^\s{2,}/.test(line)) {
      steps[steps.length - 1] += " " + t;
      continue;
    }
    steps.push(t.replace(/^[-*+]\s+/, "").replace(/^\d+[.)]\s+/, "").trim());
  }
  return steps.filter(Boolean);
}

function parseSimulation(lines) {
  const out = { fallo: "", exito: "" };
  let current = null;
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^-{3,}$/.test(t)) continue;
    const m = t.match(/^(?:[-*+]\s+)?(?:\*\*)?\s*(fallo|éxito|exito)\b[^:]{0,40}:\s*(?:\*\*)?\s*(.*)$/i);
    if (m) {
      current = normalize(m[1]) === "fallo" ? "fallo" : "exito";
      out[current] = m[2].trim();
    } else if (current) {
      out[current] += (out[current] ? " " : "") + t;
    }
  }
  return out;
}

function parseGlossary(lines) {
  const terms = [];
  for (const line of lines) {
    // La viñeta es opcional: muchos LLM la omiten al copiar la respuesta.
    const m = line.trim().match(/^(?:[-*+]\s+)?\*\*(.+?)\*\*\s*:?\s*(.+)$/);
    if (m) terms.push({ termino: m[1].replace(/:\s*$/, "").trim(), definicion: m[2].trim() });
  }
  return terms;
}

const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);

export function parseMarkdownDocument(raw, fileName = "documento.md", folder = OWN_FOLDER) {
  const markdown = cleanMarkdown(raw);
  const { meta, body, found } = parseFrontmatter(markdown);
  const sections = splitSections(body);

  const picked = {};
  let extraSections = 0;
  for (const sec of sections) {
    const heading = normalize(sec.heading).replace(/[*_`]/g, "").trim();
    const key = Object.keys(TEMPLATE_KEYS).find((k) => TEMPLATE_KEYS[k].test(heading));
    if (key && !picked[key]) picked[key] = sec.lines;
    else extraSections++;
  }

  const h1 = body.match(/^#\s+(.+)$/m);
  const titulo = String(meta.titulo || h1?.[1] || fileName.replace(/\.md$/i, "")).trim();
  const baseName = fileName.replace(/\.md$/i, "");
  const id = String(meta.id?.length ? meta.id : `tema-${slugify(baseName) || slugify(titulo) || "sin-nombre"}`);
  const moduloLabel = String(
    (meta.moduloLabel?.length && meta.moduloLabel) || MODULES[folder] || OWN_LABEL
  );

  const resumen = (picked.resumen || []).join("\n").replace(/^-{3,}$/gm, "").trim();
  const protocolo = parseSteps(picked.protocolo || []);
  const sim = parseSimulation(picked.simulacion || []);
  const isTemplate = Boolean(resumen && protocolo.length);
  const terms = parseGlossary(picked.glosario || [])
    .map((t) => ({ ...t, categoria: moduloLabel, docId: id, ejemplo: "" }));

  const errors = [];
  const warnings = [];
  if (!body) errors.push("El archivo está vacío.");
  else if (!h1 && !meta.titulo) errors.push("Falta el título (campo «titulo» o línea «# Título»).");
  if (new TextEncoder().encode(markdown).length > MAX_MD_BYTES) errors.push("El archivo supera 200 KB.");
  if (!found) warnings.push("No tiene encabezado YAML (---) completo.");
  if (!resumen) warnings.push("Falta la sección «## Fundamento Operativo».");
  if (!protocolo.length) warnings.push("Falta la sección «## Protocolo de Ejecución Rápida».");
  if (!sim.fallo || !sim.exito) warnings.push("La «## Simulación de Campo» no tiene Fallo y Éxito.");
  if (!terms.length) warnings.push("No se detectaron términos en «## Glosario».");

  const scenarios = list(meta.scenarios).filter((s) => SCENARIOS.includes(s));
  const protocolSummary = list(meta.protocolo_resumen).map((s) => s.replace(/^\d+[.)]\s+/, ""));

  const doc = {
    id,
    titulo,
    moduloLabel,
    folder,
    file: fileName,
    autores: list(meta.autores),
    fuentes: list(meta.fuentes?.length ? meta.fuentes : meta.fuentes_primarias),
    scenarios,
    orden: Number(meta.orden_estudio) || 999,
    ficha: resumen || protocolo.length || protocolSummary.length
      ? {
          resumen,
          protocolo: protocolo.length ? protocolo : protocolSummary,
          casoFallo: sim.fallo,
          casoExito: sim.exito
        }
      : null,
    // La lección completa se muestra cuando el .md no es una ficha simple.
    lesson: !isTemplate || extraSections > 0 ? body.replace(/^#\s+.+\n?/, "").trim() : "",
    body
  };

  return { doc, terms, errors, warnings, markdown, hasFrontmatter: found };
}
