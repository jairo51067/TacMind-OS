export function parseMarkdownDocument(rawMd, fileName = "documento.md") {
  const fmMatch = rawMd.match(/^---\s*([\s\S]*?)\s*---/);
  const meta = {};
  let body = rawMd;

  if (fmMatch) {
    body = rawMd.slice(fmMatch[0].length).trim();
    const lines = fmMatch[1].split("\n");
    let currentKey = null;

    for (const line of lines) {
      const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
      if (kv) {
        currentKey = kv[1];
        const val = kv[2].trim();
        if (val.startsWith("[") && val.endsWith("]")) {
          meta[currentKey] = val.slice(1, -1).split(",")
            .map(s => s.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean);
        } else if (val) {
          meta[currentKey] = val.replace(/^["']|["']$/g, "");
        } else {
          meta[currentKey] = [];
        }
      } else if (currentKey && line.trim().startsWith("-")) {
        if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
        meta[currentKey].push(line.trim().replace(/^-\s*/, "").replace(/^["']|["']$/g, ""));
      }
    }
  }

  const h1Match = body.match(/^#\s+(.+)$/m);
  const titulo = meta.titulo || (h1Match ? h1Match[1].trim() : fileName.replace(/\.md$/i, ""));
  const id = meta.id || "doc-" + hashString(fileName + titulo);
  const moduloLabel = meta.moduloLabel || meta.categoria || "06. Temas Propios";
const modulo = meta.modulo || slugify(moduloLabel);

  const sections = body.split(/^##\s+/m);
  let resumen = "";
  let protocolo = [];
  let casoFallo = "Sin registro de fallo en el documento.";
  let casoExito = "Sin registro de ejecución en el documento.";
  const extractedTerms = [];

  for (const sec of sections) {
    const lines = sec.trim().split("\n");
    const heading = (lines[0] || "").toLowerCase();
    const content = lines.slice(1).join("\n").trim();

    if (heading.includes("fundamento") || heading.includes("planteamiento") || heading.includes("resumen")) {
      resumen = content.replace(/[#*`]/g, "").trim();
    } else if (heading.includes("protocolo") || heading.includes("pasos") || heading.includes("ejecución")) {
      protocolo = content.split("\n")
        .map(l => l.replace(/^[-*]\s*/, "").trim())
        .filter(Boolean);
    } else if (heading.includes("simulación") || heading.includes("comparativa") || heading.includes("campo")) {
      content.split("\n").forEach(l => {
        if (l.toLowerCase().includes("fallo")) {
          casoFallo = l.replace(/^[-*]\s*\*\*.*?\*\*:?\s*/i, "").trim();
        }
        if (l.toLowerCase().includes("éxito") || l.toLowerCase().includes("protocolo aplicado")) {
          casoExito = l.replace(/^[-*]\s*\*\*.*?\*\*:?\s*/i, "").trim();
        }
      });
    } else if (heading.includes("glosario") || heading.includes("diccionario")) {
      content.split("\n").forEach(l => {
        const match = l.match(/^[-*]\s*\*\*(.+?)\*\*:?\s*(.+)$/);
        if (match) {
          extractedTerms.push({
            termino: match[1].trim().replace(/:$/, ""),
            categoria: moduloLabel,
            docId: id,
            definicion: match[2].trim(),
            ejemplo: `Documentado en ${fileName}`
          });
        }
      });
    }
  }

  if (!resumen) {
    const firstPara = body.replace(/^#.*$/gm, "").trim().split("\n\n")[0] || "Documento Markdown.";
    resumen = firstPara.slice(0, 340);
  }
  if (!protocolo.length) {
    protocolo = ["1. Analizar contexto.", "2. Aplicar latencia metacognitiva.", "3. Ejecutar protocolo."];
  }

  return {
    doc: {
      id,
      modulo,
      moduloLabel,
      file: fileName,
      titulo,
      autores: Array.isArray(meta.autores) && meta.autores.length ? meta.autores : ["Base Personal"],
      fuentes: Array.isArray(meta.fuentes) && meta.fuentes.length ? meta.fuentes : [fileName],
      scenarios: Array.isArray(meta.scenarios) && meta.scenarios.length ? meta.scenarios : ["provocacion", "elicitacion", "miedo", "persuasion"],
      triggers: Array.isArray(meta.triggers) && meta.triggers.length ? meta.triggers : ["Aplicación táctica"],
      protocolo,
      resumen,
      casoFallo,
      casoExito
    },
    terms: extractedTerms
  };
}

function slugify(str) {
  return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36).slice(0, 5);
}