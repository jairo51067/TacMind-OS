# TacMind OS — Base de Conocimiento Táctica & PWA

Aplicación web progresiva (PWA) modular y *local-first* diseñada para organizar, consultar y entrenar protocolos de inteligencia conductual, metacognición, negociación táctica, HUMINT y aprendizaje personal.

## Versión 2.0

- Lectura pensada para móvil: letra ajustable, temas Auto/Día/Sepia/Noche.
- Ficha rápida y lección completa generadas desde `content/`.
- Agregar temas desde cualquier dispositivo y guardarlos en `content/06-temas-propios/`.
- Funciona sin conexión. Sin dependencias.

## Comandos

```bash
npm test        # pruebas
npm run build   # regenera kb-manifest.json
python3 -m http.server 8080   # vista local (sin guardado en la nube)
```

## Despliegue

Sigue la [guía de mejoras e implantación](./docs/04-guia-implantacion.md).
