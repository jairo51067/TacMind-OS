# 01. Arquitectura de TacMind OS 2.0
Vanilla ES Modules, sin dependencias. El único paso de construcción genera `kb-manifest.json`.

- `content/**.md`: fuente de los temas.
- `js/md-parser.js`: lectura y validación (lo usan el navegador y la API).
- `js/md-render.js`: Markdown a HTML seguro.
- `js/store.js`: carga, copias locales, favoritos, ocultos, migración y respaldo.
- `js/app.js`: vistas y rutas (`#/temas`, `#/leer/:id`, `#/glosario`, `#/agregar`, `#/ajustes`).
- `js/prompt.js`: Prompt Maestro v2.
- `js/seed-data.js`: fichas curadas de 01–05 y glosario base.
- `sw.js`: modo sin conexión (primero la red).
- `api/temas.js`: guardado y borrado en GitHub.
- `scripts/build-manifest.mjs`, `tests/`: construcción y pruebas.
