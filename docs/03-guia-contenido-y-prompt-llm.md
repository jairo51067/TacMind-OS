# 03. Guía de Creación de Contenido y Prompt Maestro LLM

## 1. Flujo para Agregar Nuevos Temas al Repositorio
1. **Generación:** Toma cualquier fuente (PDF, DOCX, TXT o notas) y pásala a un LLM usando el **Prompt Maestro** de abajo.
2. **Guardado limpio:** Guarda el resultado como archivo `.md` dentro de `content/06-temas-propios/` usando nombres en minúsculas, sin espacios ni emojis (ejemplo: `claves-de-atraccion-y-desarrollo-personal.md`).
3. **Prueba local (opcional):** Usa el botón `+.md` en la app para previsualizar cómo se renderiza el tema y sus términos antes de subirlo.
4. **Registro permanente:** Agrega la ruta relativa al arreglo `"files"` de `kb-manifest.json`:
   ```json
   {
     "name": "TacMind OS",
     "version": "1.0.0",
     "modules": [
       "01-metacognicion",
       "02-observacion-conductual",
       "03-persuasion-negociacion",
       "04-humint-contrainteligencia",
       "05-casos-practicos",
       "06-temas-propios"
     ],
     "files": [
       "content/06-temas-propios/claves-de-atraccion-y-desarrollo-personal.md"
     ]
   }