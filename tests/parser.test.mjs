import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { parseMarkdownDocument, cleanMarkdown } from "../js/md-parser.js";
import { renderMarkdown } from "../js/md-render.js";
import { buildPrompt } from "../js/prompt.js";

const dir = new URL("../content/", import.meta.url);

test("todos los temas del repositorio se leen sin errores y con id único", () => {
  const ids = new Set();
  for (const folder of readdirSync(dir)) {
    for (const f of readdirSync(new URL(`${folder}/`, dir))) {
      const p = parseMarkdownDocument(readFileSync(new URL(`${folder}/${f}`, dir), "utf8"), f, folder);
      assert.deepEqual(p.errors, [], f);
      assert.ok(p.hasFrontmatter, `${f}: encabezado YAML`);
      assert.ok(!ids.has(p.doc.id), `${f}: id repetido`);
      ids.add(p.doc.id);
    }
  }
});

test("temas propios: pasos, fallo/éxito y 4 términos (con o sin viñeta)", () => {
  for (const f of readdirSync(new URL("06-temas-propios/", dir))) {
    const p = parseMarkdownDocument(readFileSync(new URL(`06-temas-propios/${f}`, dir), "utf8"), f);
    assert.equal(p.doc.ficha.protocolo.length, 5, f);
    assert.equal(p.terms.length, 4, f);
    assert.ok(p.doc.ficha.casoFallo && p.doc.ficha.casoExito, f);
    assert.equal(p.doc.lesson, "", f);
  }
});

test("acepta la respuesta del LLM con bloque de código, texto previo, CRLF y BOM", () => {
  const md = '---\ntitulo: "X"\n---\n\n# X\n\n## Fundamento Operativo\nHola\n\n## Protocolo de Ejecución Rápida\n- 1. Uno';
  for (const raw of [`\`\`\`markdown\n${md}\n\`\`\``, `Aquí tienes:\n\n\`\`\`md\n${md}\n\`\`\`\nSuerte`, "﻿" + md.replace(/\n/g, "\r\n")]) {
    const p = parseMarkdownDocument(raw, "x.md");
    assert.equal(p.doc.titulo, "X");
    assert.deepEqual(p.doc.ficha.protocolo, ["Uno"]);
    assert.ok(cleanMarkdown(raw).startsWith("---\n"));
  }
});

test("el ejemplo del Prompt Maestro es válido para la app", () => {
  const example = buildPrompt("Prueba").match(/```markdown\n([\s\S]*?)\n```/)[1];
  const p = parseMarkdownDocument(example, "prueba.md");
  assert.deepEqual([p.errors, p.warnings], [[], []]);
});

test("el HTML escrito en un .md no se ejecuta", () => {
  const { html } = renderMarkdown('<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1))\n\n| <script> |\n|---|\n| "<b>" |\n\n`<i>`');
  assert.ok(!/<img|<script|<b>|<i>|href="javascript/i.test(html), html);
});
