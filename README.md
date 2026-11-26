# TacMind OS — Base de Conocimiento Táctica & PWA

Aplicación web progresiva (PWA) modular y *local-first* diseñada para organizar, consultar y entrenar protocolos de inteligencia conductual, metacognición, negociación táctica, HUMINT y aprendizaje personal.

## Características Principales

- **Arquitectura Modular Vanilla ES Modules:** Sin dependencias externas pesadas ni pasos de compilación (*zero-build*), lista para despliegue estático en Vercel o GitHub Pages.
- **Motor Markdown + YAML (`js/md-parser.js`):** Convierte archivos `.md` estructurados en tarjetas interactivas y extrae términos automáticamente hacia el diccionario.
- **Diccionario Contextual Inline:** Subraya y enlaza términos técnicos dentro de cada protocolo para consulta inmediata mediante *toast* o vista de glosario filtrable.
- **Filtrado por Situación:** Selección rápida de protocolos según contexto operativo (*Provocación*, *Elicitación*, *Crisis / Miedo*, *Inception*).
- **Persistencia Híbrida:** Combina repositorio fijo (`kb-manifest.json` + `content/`) con almacenamiento local (`localStorage`), importación directa de `.md`, creación guiada y respaldo JSON.
- **Diseño Responsivo y Tema Adaptativo:** Tipografía optimizada para lectura móvil y cambio automático de tema día/noche según la hora del dispositivo.

## Despliegue Rápido

1. Sube este repositorio a GitHub.
2. Importa el repositorio en [Vercel](https://vercel.com) como proyecto estático (**Framework Preset:** `Other`, **Build Command:** vacío, **Output Directory:** `.`).
3. ¡Listo! La app quedará publicada con soporte PWA.

## Documentación Técnica

- [01. Arquitectura y Construcción](./docs/01-arquitectura-y-construccion.md)
- [02. Trazabilidad y Decisiones Técnicas](./docs/02-trazabilidad-y-decisiones.md)
- [03. Guía de Contenido y Prompt Maestro LLM](./docs/03-guia-contenido-y-prompt-llm.md)
