// Conversor Markdown -> HTML seguro: TODO el texto se escapa antes de aplicar formato.
import { slugify } from "./md-parser.js";

export function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function renderInline(text = "") {
  const codes = [];
  let out = String(text).replace(/\u0000/g, "").replace(/`([^`]+)`/g, (_, c) => {
    codes.push(`<code>${escapeHtml(c)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = escapeHtml(out)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?![*\w])/g, "$1<em>$2</em>")
    .replace(/-&gt;/g, "→");
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TABLE_SEP = /^\s*\|?[\s:|-]*-{3,}[\s:|-]*\|?\s*$/;
const cells = (row) => row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
const startsBlock = (line) => /^(\s*```|#{1,6}\s|\s*>|\s*-{3,}\s*$|\s*\|)/.test(line) || LIST_ITEM.test(line);

function renderList(lines, start) {
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = lines[i].match(LIST_ITEM);
    if (m) {
      items.push({ indent: m[1].length, ordered: /\d/.test(m[2]), number: parseInt(m[2], 10), text: m[3] });
      i++;
    } else if (!lines[i].trim()) {
      // Listas "sueltas": una línea en blanco no corta la lista.
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      if (j < lines.length && LIST_ITEM.test(lines[j])) i = j;
      else break;
    } else if (/^\s{2,}/.test(lines[i]) && !/^\s*(```|\||>)/.test(lines[i])) {
      items.at(-1).text += " " + lines[i].trim();
      i++;
    } else break;
  }

  let html = "";
  const stack = [];
  for (const it of items) {
    while (stack.length && it.indent < stack.at(-1).indent) html += `</li></${stack.pop().tag}>`;
    const tag = it.ordered ? "ol" : "ul";
    const top = stack.at(-1);
    if (!top || it.indent > top.indent) {
      html += `<${tag}${it.ordered && it.number > 1 ? ` start="${it.number}"` : ""}>`;
      stack.push({ tag, indent: it.indent });
    } else if (top.tag !== tag) {
      html += `</li></${stack.pop().tag}><${tag}${it.ordered && it.number > 1 ? ` start="${it.number}"` : ""}>`;
      stack.push({ tag, indent: it.indent });
    } else {
      html += "</li>";
    }
    html += `<li>${renderInline(it.text)}`;
  }
  while (stack.length) html += `</li></${stack.pop().tag}>`;
  return { html, next: i };
}

/** Devuelve { html, toc } donde toc lista los encabezados "##" para el índice. */
export function renderMarkdown(md = "") {
  const toc = [];
  const used = new Set();

  function blocks(lines) {
    let html = "";
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }

      if (/^\s*```/.test(line)) {
        const code = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
        i++;
        html += `<div class="diagram-hint">Desliza para ver el diagrama →</div><pre tabindex="0"><code>${escapeHtml(code.join("\n"))}</code></pre>`;
        continue;
      }
      const h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const level = Math.min(Math.max(h[1].length, 2), 4);
        let anchor = `s-${slugify(h[2]) || "seccion"}`;
        while (used.has(anchor)) anchor += "-x";
        used.add(anchor);
        if (level === 2) toc.push({ id: anchor, text: h[2].replace(/[*_`]/g, "") });
        html += `<h${level} id="${anchor}">${renderInline(h[2])}</h${level}>`;
        i++;
        continue;
      }
      if (/^\s*-{3,}\s*$/.test(line)) { html += "<hr>"; i++; continue; }

      if (/^\s*>/.test(line)) {
        const quote = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ""));
        html += `<blockquote>${blocks(quote)}</blockquote>`;
        continue;
      }
      if (line.trim().startsWith("|") && TABLE_SEP.test(lines[i + 1] || "")) {
        const head = cells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
        // En móvil cada fila se convierte en una tarjeta (ver CSS .table-cards).
        html += `<table class="table-cards"><thead><tr>${head.map((c) => `<th>${renderInline(c)}</th>`).join("")}</tr></thead><tbody>${
          rows.map((r) => `<tr>${r.map((c, k) => `<td data-label="${escapeHtml((head[k] || "").replace(/[*_`]/g, ""))}">${renderInline(c)}</td>`).join("")}</tr>`).join("")
        }</tbody></table>`;
        continue;
      }
      if (LIST_ITEM.test(line)) {
        const res = renderList(lines, i);
        html += res.html;
        i = res.next;
        continue;
      }
      const para = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) para.push(lines[i++].trim());
      html += `<p>${renderInline(para.join(" "))}</p>`;
    }
    return html;
  }

  return { html: blocks(String(md).split("\n")), toc };
}
