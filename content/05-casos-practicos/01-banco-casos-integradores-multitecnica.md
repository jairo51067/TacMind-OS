---
id: "caso-001"
titulo: "Banco de Casos Integradores: Resolución Multitécnica de Escenarios Críticos"
modulo: "05-casos-practicos-y-escenarios"
orden_estudio: 11
autores:
  - "Síntesis Doctrinal Integrada (Módulos 1–4)"
fuentes_primarias:
  - "Integración operativa de Flavell, Nelson & Narens, Zimmerman, Navarro, Mitnick, Hadnagy, Cialdini, Voss, Dreeke, FM 2-22.3 y Warmka."
etiquetas:
  - "casos-practicos"
  - "guiones"
  - "simulacion"
  - "integracion-multitecnica"
  - "estudio-de-comportamiento"
nivel_complejidad: "Avanzado / Integrador"
situaciones_disparadoras:
  - "Incidente crítico en producción con equipo bloqueado por miedo"
  - "Reunión hostil con cliente o stakeholder exigiendo imposibles"
  - "Intento encubierto de extracción de información en entorno social o laboral"
  - "Negociación de presupuesto o alcance con manipulación por urgencia y anclaje"
  - "Resistencia interna al cambio en un equipo técnico"
protocolo_resumen:
  - "Caso 1 (Crisis Técnica): Ciclo O-M-C-A + FM 2-22.3 (Fear-Down + Salida Racional) + Voss (Pregunta Calibrada)."
  - "Caso 2 (Extracción Encubierta): Nivel Meta + Hadnagy (Auditoría Pretexto) + Warmka (Anti-Elicitación D-N-D-R)."
  - "Caso 3 (Stakeholder Hostil): Navarro (Línea Base) + Voss (Auditoría Acusaciones + Etiquetado) + Dreeke (Inception)."
  - "Caso 4 (Manipulación Comercial): Kahneman (Freno Sistema 1) + Cialdini (Defensa Escasez/Anclaje) + Voss (No Táctico)."
  - "Caso 5 (Adopción de Arquitectura): Cialdini (Pre-Suasión + Unidad) + Dreeke (Suspensión Ego + Atribución)."
---

# Banco de Casos Integradores: Resolución Multitécnica de Escenarios Críticos

Este documento conecta los cuatro módulos teóricos en situaciones reales de alta complejidad, mostrando cómo encadenar distintas herramientas en una misma conversación.

---

## Caso 1: Crisis en Producción con Bloqueo por Miedo y Ocultamiento

### 1. Planteamiento y Contexto
* **Situación:** A las 16:30 de un viernes cae un servicio crítico de facturación. El ingeniero responsable de la última actualización niega haber tocado ese módulo, pero su postura está rígida, evita el contacto visual y tiene la respiración acelerada.
* **Objetivo Real:** Restaurar el servicio en menos de 20 minutos obteniendo la verdad técnica exacta sin humillar ni paralizar al ingeniero.

### 2. Diagnóstico (Módulos 1 y 2)
* **Observación (Navarro):** Ruptura clara de línea base (congelamiento corporal y tono defensivo). No indica malicia, sino **pánico ante el castigo**.
* **Metacognición (Flavell / Nelson-Narens):** Detectar tu propia urgencia e ira (*"¿Por qué desplegó sin avisar?"*). El Nivel Meta ordena suprimir el impulso punitivo y evitar la palabra *"¿Por qué?"*.

### 3. Ejecución Multitécnica
1. **Fear-Down + Etiquetado Emocional (FM 2-22.3 + Voss):**
   > *"Oye, veo que la situación está súper tensa y parece que te preocupa que te caiga toda la responsabilidad de esta caída encima."* *(Pausa de 3 segundos).*
2. **Salida Racional (FM 2-22.3):**
   > *"Con la cantidad de tickets urgentes que entraron hoy y las dependencias cruzadas del repositorio, es completamente normal que un commit arrastre cambios sin querer. Ahora mismo no me interesa buscar culpables, solo levantar el servicio antes de las 5:00."*
3. **Pregunta Calibrada de Acción (Voss):**
   > *"¿Qué archivos o variables de entorno recuerdas haber tocado en la última rama para que hagamos el rollback exacto ahora mismo?"*

### 4. Desenlace
Al desaparecer la amenaza de humillación pública y recibir una **Salida Racional**, el cerebro límbico del ingeniero se desbloquea, admite qué variable modificó y el sistema se restaura en 8 minutos.

---

## Caso 2: Intento de Elicitación en un Evento de Networking ("El Reclutador / Consultor Curioso")

### 1. Planteamiento y Contexto
* **Situación:** En un evento tecnológico, un desconocido muy carismático te aborda tras una charla: *"Increíble tu dominio sobre sistemas distribuidos. Me contaron que en tu empresa tuvieron que frenar el proyecto con el proveedor X porque hubo una brecha de seguridad en la API el mes pasado, qué duro lidiar con eso"*.
* **Objetivo Real:** Mantener una relación cordial sin confirmar ni negar incidentes internos, proveedores ni arquitectura.

### 2. Diagnóstico (Módulos 1, 2 y 4)
* **Vectores detectados (Warmka & Hadnagy):** Combina **Halago** (ego) + **Ancla de Verdad** (sabe que usas sistemas distribuidos) + **Afirmación Falsa Deliberada** (brecha con proveedor X) para provocarte a corregir el dato y revelar la arquitectura real.
* **Monitoreo Interno (Zimmerman):** Sientes el impulso automático de decir: *"¡Falso! No hubo ninguna brecha y nuestro proveedor es Y"*. Detienes el Sistema 1 con una pausa de 2 segundos.

### 3. Ejecución Multitécnica
1. **Suspensión del Ego (Dreeke) + Neutralización sin Confirmar ni Negar (Warmka):**
   > *"Muchas gracias por tus palabras sobre la charla. Siempre circulan historias muy creativas en el sector sobre lo que pasa dentro de las empresas."*
2. **Deflexión con Pregunta Abierta (Warmka):**
   > *"¿Qué te llevó a escuchar ese rumor? Y cuéntame, ¿en qué tipo de proyectos de arquitectura está enfocada tu firma este año?"*

### 4. Desenlace
Neutralizas la trampa de corrección con absoluta cortesía, proteges el OPSEC de tu organización y pasas a auditar las intenciones del interlocutor.

---

## Caso 3: Stakeholder Hostil Exigiendo Alcance Irreal bajo Presión Política

### 1. Planteamiento y Contexto
* **Situación:** Un director de área entra a tu oficina molesto exigiendo que entregues en 5 días un módulo complejo que requiere 3 semanas, amenazando con escalar el tema a gerencia general.
* **Objetivo Real:** Desactivar su hostilidad, proteger la integridad técnica del equipo y lograr que él mismo proponga un MVP viable por fases.

### 2. Diagnóstico (Módulos 1, 3 y 4)
* **Estado del otro:** Alta presión externa (miedo a quedar mal ante gerencia general) disfrazada de agresividad (*Fear-Up* hacia ti).
* **Control Metacognitivo:** Mantener **Voz de DJ Nocturno** (grave, lenta, calmada). No defenderse con tecnicismos.

### 3. Ejecución Multitécnica
1. **Auditoría de Acusaciones + Etiquetado (Voss):**
   > *"Sé que desde tu ángulo puede parecer que desarrollo está frenando el negocio y que no entendemos la presión que tienes encima con gerencia general esta semana."* *(Silencio de 4 segundos).*
2. **Validación sin Juicio (Dreeke):**
   > *"Tiene todo el sentido que quieras llegar a la reunión del viernes con un resultado tangible para mostrar."*
3. **Iluminación de la Amenaza + Pregunta Calibrada de Inception (FM 2-22.3 + Dreeke):**
   > *"Si subimos todo el código completo el viernes sin pruebas de integración, el sistema de cobros corre el riesgo real de caerse en vivo frente a tus clientes principales. Pensando en llegar al viernes con una victoria segura y sin riesgo de caída, ¿qué funcionalidad puntual del módulo es la que más impacto visual te daría mostrar primero?"*

### 4. Desenlace
El director deja de atacar, asume el riesgo operativo como propio y define un entregable acotado de 3 días (Inception Conversacional), atribuyéndose la solución.

---

## Caso 4: Negociación con Anclaje, Urgencia Artificial y Prueba Social Fabricada

### 1. Planteamiento y Contexto
* **Situación:** Un proveedor estratégico te envía una propuesta diciendo: *"Tenemos que firmar antes de las 6:00 PM para mantener el descuento; tres empresas de tu sector ya cerraron hoy bajo estas condiciones y el presupuesto base es de $50,000"*.
* **Objetivo Real:** Romper la presión temporal, eliminar el ancla de $50,000 y negociar términos reales sin perder la relación.

### 2. Diagnóstico (Módulos 1, 2 y 3)
* **Sesgos y Palancas (Kahneman, Hadnagy & Cialdini):** Intento deliberado de forzar el **Sistema 1** mediante **Escasez Temporal** (6:00 PM), **Prueba Social** (tres empresas) y **Anclaje Numérico** ($50,000).

### 3. Ejecución Multitécnica
1. **Freno de Urgencia (Protocolo F-V-A-M):**
   > *"Agradezco la transparencia con los tiempos. Por política de arquitectura y compras, nunca firmamos compromisos de este calibre bajo ventanas de horas; preferimos perder un descuento temporal antes que comprometer una mala integración."*
2. **Desactivación de Ancla con Pregunta Calibrada (Voss):**
   > *"Revisando el alcance con calma la próxima semana, ¿cómo podemos ajustar los módulos iniciales para que la inversión se alinee con un piloto de menor escala antes de escalar al paquete completo?"*

### 4. Desenlace
Al demostrar inmunidad ante la escasez artificial, el proveedor retira el ultimátum de las 6:00 PM y abre una negociación flexible por fases.

---

## Caso 5: Liderar un Cambio de Proceso en un Equipo Escéptico (Sin Imposición Jerárquica)

### 1. Planteamiento y Contexto
* **Situación:** Quieres que un equipo de desarrolladores adopte revisiones de seguridad y pruebas automatizadas antes de cada merge, pero ellos lo perciben como "burocracia que les quita velocidad".
* **Objetivo Real:** Que el equipo diseñe y adopte el estándar como una herramienta de protección propia.

### 2. Ejecución Multitécnica
1. **Pre-Suasión (Cialdini):** Antes de hablar de reglas, preguntas en la retrospectiva: *"¿Qué es lo que más les frustra cuando tienen que quedarse conectados un sábado arreglando un bug urgente?"*.
2. **Unidad y Suspensión del Ego (Cialdini + Dreeke):**
   > *"Totalmente de acuerdo, nadie quiere perder fines de semana apagando incendios ni llenarse de formularios burocráticos."*
3. **Micro-Compromiso + Inception (Cialdini + Dreeke):**
   > *"Si pudiéramos automatizar dos chequeos rápidos que bloqueen el 80% de esos errores antes de llegar a producción sin que ustedes tengan que llenar ningún documento, ¿cómo los configurarían ustedes mismos para que no les frenen el flujo diario?"*
4. **Atribución Total (Dreeke):** Cuando dos miembros proponen los linters y tests exactos, respondes: *"Brillante, armen ustedes esa regla en el pipeline y la tomamos como estándar del equipo"*.
