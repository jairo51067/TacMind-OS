// Prompt Maestro v2. Es la única fuente: la app lo copia ya relleno con tu título y material.
export function buildPrompt(title = "", material = "") {
  const t = title.trim() || "[PEGA AQUÍ EL TÍTULO]";
  return `Actúa como un estructurador de conocimiento para la app TacMind OS.
A partir del TÍTULO y el MATERIAL BRUTO del final, genera ÚNICAMENTE un documento Markdown dentro de un solo bloque de código, sin texto antes ni después.

Respeta EXACTAMENTE esta plantilla (conserva los guiones, asteriscos y encabezados):

\`\`\`markdown
---
titulo: "${t.replace(/"/g, "'")}"
modulo: "06-temas-propios"
moduloLabel: "06. Temas Propios"
autores: ["Tema Propio"]
scenarios: ["persuasion"]
---

# ${t}

## Fundamento Operativo
Resumen claro y práctico en 1 o 2 párrafos cortos.

## Protocolo de Ejecución Rápida
- 1. **Nombre corto del paso:** Acción concreta.
- 2. **Nombre corto del paso:** Acción concreta.
- 3. **Nombre corto del paso:** Acción concreta.

## Simulación de Campo
- **Fallo:** Qué ocurre al actuar sin aplicar el tema.
- **Éxito:** Cómo se aplica bien en una situación real.

## Glosario
* **Término uno:** Definición clara y breve.
* **Término dos:** Definición clara y breve.
\`\`\`

Reglas:
1. De 3 a 5 pasos y de 2 a 4 términos de glosario.
2. En "scenarios" deja SOLO los que de verdad apliquen (1 o 2, salvo que apliquen más): "provocacion" (me critican o provocan), "elicitacion" (intentan sacarme información), "miedo" (crisis, tensión o miedo), "persuasion" (quiero convencer o negociar).
3. Si el material cita un autor, ponlo en "autores".
4. Escribe en español claro, directo y fácil de entender.
5. No inventes datos que contradigan el material; si falta un ejemplo, deduce uno coherente.
6. Si el material es extenso y quieres conservar el detalle, añade después de la plantilla secciones extra con "## " (por ejemplo "## Lección ampliada"). La app las mostrará como lección completa.

TÍTULO DESEADO:
${t}

MATERIAL BRUTO:
${material.trim() || "[PEGA AQUÍ EL TEXTO]"}
`;
}

export const BLANK_TEMPLATE = `---
titulo: "Mi nuevo tema"
moduloLabel: "06. Temas Propios"
autores: ["Tema Propio"]
scenarios: ["persuasion"]
---

# Mi nuevo tema

## Fundamento Operativo


## Protocolo de Ejecución Rápida
- 1. 
- 2. 
- 3. 

## Simulación de Campo
- **Fallo:** 
- **Éxito:** 

## Glosario
* **Término:** Definición.
`;
