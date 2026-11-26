# 01. Arquitectura y Construcción de TacMind OS

## 1. Filosofía Técnica
TacMind OS está construido bajo un enfoque **Zero-Build, Local-First y Modular** utilizando HTML5, CSS3 con variables semánticas (`tokens.css`) y JavaScript nativo (ES Modules). Esto elimina la deuda técnica de *bundlers* y permite desplegar directamente en cualquier CDN estático (Vercel, Netlify, GitHub Pages) con carga instantánea.

## 2. Mapa de Archivos del Proyecto
- `index.html`: Estructura base de la PWA, barra superior responsiva, panel lateral de módulos, lector central, bolsillo táctico derecho, navegación inferior móvil y modal de creación.
- `manifest.webmanifest`: Configuración de instalación PWA (nombre, colores de tema, modo `standalone` e ícono SVG embebido sin dependencias externas).
- `kb-manifest.json`: Registro declarativo de módulos y lista de archivos `.md` que se sincronizan automáticamente desde el servidor al iniciar.
- `css/tokens.css`: Sistema de diseño basado en *Custom Properties* para los temas `light` y `dark`.
- `css/app.css`: Estilos responsivos (*mobile-first*), tipografía ampliada para lectura en pantalla móvil, banners de situación, tarjetas de glosario y modales.
- `js/seed-data.js`: Base de conocimiento inicial (`DEFAULT_DOCS`) y glosario base (`DEFAULT_GLOSSARY`) precargados en la primera ejecución.
- `js/md-parser.js`: Motor de análisis de Frontmatter YAML y secciones Markdown (`## Fundamento Operativo`, `## Protocolo de Ejecución Rápida`, `## Simulación de Campo`, `## Glosario`).
- `js/store.js`: Capa de estado y persistencia (`KnowledgeStore`) que unifica datos semilla, sincronización con `kb-manifest.json`, `localStorage`, control de registros eliminados y exportación de respaldos JSON.
- `js/app.js`: Controlador principal de interfaz, delegación de eventos, resaltado dinámico de términos en texto plano (`highlightTerms`), filtrado por situación y gestión del modal.
- `content/06-temas-propios/`: Carpeta dedicada para almacenar archivos `.md` generados por el usuario o mediante LLMs.

## 3. Flujo de Datos
1. **Inicialización:** `KnowledgeStore` carga `DEFAULT_DOCS` y `DEFAULT_GLOSSARY`, aplica los cambios guardados en `localStorage` y descarta los IDs/archivos marcados como eliminados.
2. **Sincronización Remota:** `store.syncManifest()` lee `./kb-manifest.json` e importa cada `.md` listado en `"files"` mediante `parseMarkdownDocument()`.
3. **Renderizado Reactivo:** `app.js` agrupa documentos por `moduloLabel`, filtra por escenario activo o búsqueda global, inyecta botones interactivos sobre términos del glosario y actualiza el panel de bolsillo.