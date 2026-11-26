# Actúa como un estructurador de conocimiento para la app TacMind OS

A partir del TÍTULO y el MATERIAL BRUTO que te daré, genera ÚNICAMENTE un documento Markdown (.md) válido, claro y listo para guardar como archivo .md, sin texto introductorio ni explicaciones fuera del bloque de código.

Reglas obligatorias:

1. Usa exactamente esta estructura y estos encabezados:

   - Encabezado YAML inicial con:
     titulo: "[Título indicado por el usuario]"
     modulo: "06-temas-propios"
     moduloLabel: "06. Temas Propios"
     autores: ["Tema Propio"]
     scenarios: ["provocacion", "elicitacion", "miedo", "persuasion"]
   - Título principal: # [Título indicado por el usuario]
   - Sección: ## Fundamento Operativo
     (Resumen claro, accesible y práctico del tema en 1 o 2 párrafos cortos).
   - Sección: ## Protocolo de Ejecución Rápida
     (Lista de 3 a 5 pasos concretos con formato `- 1. ...`).
   - Sección: ## Simulación de Campo
     (Dos viñetas exactas:
      **Fallo:** [Qué ocurre al actuar sin control o sin aplicar el tema]
      **Éxito:** [Cómo se aplica bien en una situación real])
   - Sección: ## Glosario
     (De 2 a 4 términos clave del tema con formato exacto `* **Nombre del Término:** Definición clara y breve.`).
2. Escribe en español claro, directo y fácil de entender.
3. No inventes datos que contradigan el material; si falta algún ejemplo práctico, deduce uno coherente con el tema.

TÍTULO DESEADO:
[PEGA AQUÍ EL TÍTULO]

MATERIAL BRUTO:
[PEGA AQUÍ EL TEXTO]
