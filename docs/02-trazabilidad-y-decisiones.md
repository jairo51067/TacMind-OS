# 02. Trazabilidad y Decisiones de Evolución

## Línea de Evolución del Proyecto

- **Fase 1 — Prototipo Monolítico (v1–v3):** Validación inicial del concepto en un único archivo HTML con lectura de protocolos, comparación *Piloto Automático vs. Protocolo* y diccionarios estáticos.
- **Fase 2 — Modularización y PWA (v4):** Separación de responsabilidades en `css/tokens.css`, `css/app.css`, `js/seed-data.js`, `js/md-parser.js`, `js/store.js` y `js/app.js`, incorporando `manifest.webmanifest` para instalación en dispositivos móviles.
- **Fase 3 — Optimización Móvil y Legibilidad:** Incremento de escala tipográfica en pantallas `< 768px` (cuerpo de lectura a `15px`, títulos a `21px`, inputs a `16px` para prevenir auto-zoom en iOS/Android y barra táctil inferior de `60px`).
- **Fase 4 — Saneamiento de Consola y Manifiesto:** Sustitución de rutas de íconos inexistentes por SVG embebido en `manifest.webmanifest` y limpieza de rutas vacías en `kb-manifest.json` para eliminar errores `404`.
- **Fase 5 — Ciclo de Vida CRUD y Filtrado Táctico:**
  - Implementación de borrado de temas (`deleteDoc`) con registro de persistencia (`tacmind_deleted_docs_v1`) para evitar reapariciones no deseadas.
  - Creación de carpeta dedicada `content/06-temas-propios/` para contenido generado por el usuario.
  - Incorporación de banner dinámico de situación (`renderScenarioBanner`) con chips navegables para visualizar de inmediato los temas asociados a cada escenario.
  - Protección contra inyección HTML (`escapeHtml`) y resaltado seguro de glosario mediante marcadores temporales.

## Decisiones de Persistencia

- **Repositorio vs. Navegador:** Las importaciones rápidas con `+.md` y `+ Nuevo` viven en `localStorage` del navegador actual para pruebas inmediatas. Para disponibilidad multi-dispositivo permanente tras el despliegue en Vercel, los archivos `.md` validados se alojan en `content/06-temas-propios/` y se declaran en `kb-manifest.json`.

- **Fase 6 — v2.0:** lectura móvil rediseñada, lecciones completas, guardado en la nube vía GitHub, manifiesto automático y modo sin conexión. Sustituye las decisiones de persistencia siguientes: la nube escribe en `content/06-temas-propios/` y el manifiesto ya no se edita a mano.
