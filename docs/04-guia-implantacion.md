# TacMind OS 2.0 — Mejoras e implantación

## 1. Fallos corregidos (comprobados en la versión anterior)
| Fallo | Causa | Solución |
|---|---|---|
| Solo cargaba 1 de tus 3 temas propios | Rutas erróneas en `kb-manifest.json` | El manifiesto se genera solo en cada despliegue |
| Las lecciones completas de 01–05 no se veían | La app mostraba solo los resúmenes de `seed-data.js` | Pestañas **Ficha rápida** y **Lección completa** |
| `+.md` no guardaba en `content/06-temas-propios/` | Solo usaba `localStorage` | Función `api/temas.js`, que guarda en tu repositorio |
| Un tema borrado reaparecía | La lista de borrados se escribía pero no se leía | Ocultar (local) y Eliminar (nube) persistentes |
| Glosarios de «Ventas» y «Reglas de vida» vacíos | El lector exigía viñeta `*` | La viñeta es opcional |
| Voss y Dreeke con encabezado dañado | Faltaba `---` (en Voss, además, listas deformadas) | Archivos reparados |
| La respuesta del LLM en bloque de código no se interpretaba bien | No se quitaba el bloque | Limpieza automática |

## 2. Mejoras
- **Lectura móvil:** letra de 18 px por defecto (ajustable de 16 a 24), letra tipo libro, temas Auto/Día/Sepia/Noche, botones grandes, barra de progreso, índice por lección y tablas convertidas en tarjetas.
- **Navegación:** Temas · Leer · Glosario · Agregar. Funciona el botón «atrás» del teléfono.
- **Biblioteca:** búsqueda en todo el texto, filtros por módulo y situación, favoritos y «Continuar leyendo».
- **Agregar:** archivo (.md o .txt), pegar desde el portapapeles, arrastrar en PC, revisión previa y Prompt Maestro v2 con botón de copiar.
- **Profesional:** modo sin conexión, iconos de instalación PNG, cabeceras de seguridad (CSP), restauración de respaldos y pruebas automáticas.

### Cambios de funciones que conocías
- La pestaña **Casos** ahora es el filtro «05. Casos Prácticos» en Temas.
- El formulario **+ Nuevo** se sustituye por «Usar plantilla en blanco» en Agregar.
- El panel derecho «Protocolo de Bolsillo» se sustituye por la Ficha rápida.
- **Backup** y restauración están en ⚙️ Ajustes.
- `mis-notas/`, `mis-nuevos-temas/`, `docs/` y `tests/` ya no se publican en la web (`.vercelignore`). Siguen en el repositorio. Puedes borrar `mis-nuevos-temas/` si ya no lo usas.

## 3. Implantación (Vercel + GitHub)

### Paso 1. Protege lo que tienes
- En la app actual, desde la PC, pulsa **Backup** en cada navegador donde hayas importado temas.
- Crea una rama: `git checkout -b v2`.

### Paso 2. Copia los archivos
Descomprime `tacmind-os-v2.zip` sobre tu repositorio.
**Atención:** si tu repositorio tiene temas más recientes que el archivo que compartiste, consérvalos. El zip no borra archivos, pero sí reemplaza los que tengan el mismo nombre.

Después ejecuta `npm test` y `npm run build` (requiere Node 20 o superior) y haz commit. Sube la rama y revisa la vista previa de Vercel. La vista previa usa otro dominio, así que allí no verás los temas guardados en tu navegador.

### Paso 3. Crea el token de GitHub
GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens**.
- Repository access: **solo** el repositorio de TacMind.
- Permissions → Repository → **Contents: Read and write**.
- Anota la fecha de caducidad. Cuando caduque, deja de funcionar el guardado en la nube.

### Paso 4. Variables en Vercel
Project → Settings → Environment Variables. Márcalas **solo para Production**: si las activas en Preview, las pruebas escribirían en tu rama principal.

| Variable | Valor |
|---|---|
| `ADMIN_KEY` | Frase larga y única (mínimo 12 caracteres, recomendado 16 o más). Es la clave que escribirás en la app |
| `GITHUB_TOKEN` | El token del paso 3 |
| `GITHUB_REPO` | `usuario/repositorio` |
| `GITHUB_BRANCH` | La rama de producción, normalmente `main` |
| `GITHUB_BASE_PATH` | Vacío si `index.html` está en la raíz del repositorio; `tacmind-os` si está en esa subcarpeta |

Si usas subcarpeta, el **Root Directory** del proyecto en Vercel también debe ser esa carpeta.
Si la rama principal está protegida contra commits directos, el guardado será rechazado.

### Paso 5. Publica
Une `v2` con `main`. `vercel.json` ya define el comando de construcción. Si las variables se crearon después del despliegue, vuelve a desplegar.

### Paso 6. Comprueba en tu teléfono
1. Abre la app en el mismo dominio de siempre. Los temas importados antes se recuperan solos, marcados «Solo en este dispositivo». Para subirlos: ⋯ Opciones → Editar → En la nube → Guardar.
2. ⚙️ → escribe tu `ADMIN_KEY` → **Probar y guardar**.
3. Agrega un tema de prueba en la nube. Verifica el commit en GitHub.
4. Espera 1–2 minutos y ábrelo desde otro dispositivo.
5. Elimina el tema de prueba desde ⋯ Opciones.
6. Instala la app: Android (Chrome) → «Instalar aplicación»; iPhone (Safari) → Compartir → «Añadir a pantalla de inicio».
7. Activa el modo avión y comprueba que los temas abren.

### Si algo falla
Vercel → Deployments → despliegue anterior → **Instant Rollback**. La v2 no borra los datos locales de la versión anterior.

## 4. Uso diario
1. **Agregar → Crear el prompt:** escribe el título y pulsa **Copiar Prompt Maestro**.
2. Pégalo en tu LLM junto con el material y copia la respuesta.
3. **Pegar respuesta del LLM**, revisa y pulsa **Guardar tema**.

Ya no tienes que editar `kb-manifest.json`.

## 5. Seguridad y límites
- La clave protege **escribir y borrar**. Cualquiera que tenga la dirección de la app puede **leer** los temas. No subas notas privadas. Para restringir la lectura haría falta añadir inicio de sesión.
- La clave se recuerda en el navegador. No la guardes en equipos ajenos.
- La función solo escribe archivos `.md` dentro de `content/06-temas-propios/`, hasta 200 KB. No tiene un límite estricto de intentos (solo una pausa tras cada clave errónea): usa una clave larga.
- Favoritos, temas ocultos y ajustes de lectura son de cada dispositivo.
- El guardado en la nube no funciona en GitHub Pages porque necesita la función de Vercel.
- La Ficha rápida de 01–05 sale de `js/seed-data.js`. Si editas esos `.md`, cambia la lección, pero la ficha no.
- Al publicar cambios de código, sube el número de `CACHE` en `sw.js`.

## 6. Siguientes pasos posibles
1. Inicio de sesión si quieres contenido privado.
2. Modo repaso con tarjetas del glosario.
3. Pasar las fichas de `seed-data.js` a cada `.md`.
4. Notas personales y resaltados sincronizados (requiere base de datos).
