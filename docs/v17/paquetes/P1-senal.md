# P1 · La señal (la firma)

**Modelo:** opus · **Rama:** `v17-senal` · **Depende de:** P0 fusionado · **Lee:** `00-COMUN.md`; `PLAN.md` §§ 1, 6, 7
y 9; `lamina.html` (la portada es tu referencia exacta); `content/v17/{escenarios,demo}.mjs`; `MEDIOS.md` §2.

## Objetivo
La llamada de prueba como firma de la web.
- Sin JS: la transcripción completa y el registro final, legibles.
- Con JS:
  - la vista previa muda corre al entrar en vista;
  - «Escuchar» reproduce la llamada sincronizada (onda, transcripción y registro);
  - las pestañas cambian de escenario.
- La escena de Business OS usa la misma gramática, sin audio.
- Implementas el contrato `Senal` y la envolvente que usan P5 (el abismo) y P6 (la demo en vivo).

## Archivos que son tuyos
- `tools/v17/senal.mjs`: el renderizador del build.
- `tools/v17/llamada.py`: el montaje del despacho; ya llega hecho y no hace falta correrlo.
- `content/v17/demo.mjs`, `content/v17/escenarios.mjs` (**guiones congelados**: el audio ya existe) y
  `content/v17/tiempos/*.json`.
- `src/v17/senal/*`, `src/styles/v17-senal.css`, `public/v17/demo/*` y `qa/v17/senal.cjs`.

## Entradas
- **Audio:** `public/v17/demo/{cartagena-hotel,miami-hvac-en,miami-hvac-es}.m4a` (AAC mono, 256–282 KB, 44–48 s).
- **Tiempos:** `content/v17/tiempos/<id>.json`. El despacho los copia al fusionar P0; si aún no están, pídelos en tu
  reporte y trabaja con los tiempos estimados.
  - `{name, lang, duration, audio, ring:[ini,fin]}`;
  - `lines[] {id, who:'ai'|'caller', start, end, text}`;
  - `cues[] {id, t}`;
  - `envelope {fps:30, data:[0–100]}`.
- **Sin tiempos:** estima 2,6 palabras/s (ES) o 2,8 (EN) más las `pausa`, y una envolvente sintética por línea.
- **Escenarios por página:** `ESCENARIOS_POR_PAGINA` y `DEMO_PARAM` de `content/v17/sitio.mjs`.

## Lo que construyes

### `senal(ctx, {pagina})` → HTML
Es la anatomía de la lámina:
- Cabecera mono: «Llamada entrante · <encabezado>» y «Simulación · datos de ejemplo».
- Botón cuadrado de 56 px con play/pausa y nombre accesible.
- Onda SVG:
  - barras desde `envelope`, reducidas a 160 (escritorio) y 64 (teléfono), con dos SVG y media query;
  - la barra se pinta de cian si cae en una línea de la IA y de blanco si cae en una de la persona; el tramo sin
    reproducir va en `#1E2D3A`;
  - el progreso es un recorte de ancho más un cabezal.
- Tiempo `mm:ss / mm:ss`.
- Transcripción: todas las líneas en el HTML, cada una con `mm:ss · rol`, la persona en serif y la IA en Geist 500.
- Registro «Lo que quedó registrado»: los cuatro pasos con número, nombre, estado («Listo») y valor final.
- Pestañas de escenario: botones con `aria-pressed`, subrayado cian.
- `<div class="senal__vivo" data-vivo-slot data-escenario data-agente>` **solo** si `ctx.vivo` y el escenario tiene
  agente; su lugar queda reservado en CSS para que no haya CLS.
- La nota «Llamada simulada…».
- Un `<details>` «Leer la transcripción completa» para el teléfono.

Atributos y comportamiento del HTML:
- La raíz lleva `data-senal`, `data-escenarios` (JSON), los textos de la interfaz que el JS necesita como `data-*` y
  `id="escuchar"` en el botón.
- Lleva `data-abismo="portada"` si vive en la portada, para que el abismo sepa dónde está.
- Sin JS, todo se ve en su estado final.
- Con JS, lo futuro se oculta **solo visualmente**: sigue en el árbol de accesibilidad y no hay `aria-live`.
- Los alternos (otros escenarios) van en `<template>`.

### `escena(ctx, {id})` → HTML
Igual, para `bos-cartagena` y `bos-miami`:
- un bloque negro de esquina recta dentro del papel;
- cabecera mono, mensajes (la persona en serif, el sistema en Geist) y cinco pasos con valor y estado;
- reloj propio de 20 s, sin audio y sin botón de audio;
- la nota «Escena de ejemplo…» debajo del bloque.

### Motor (`src/v17/senal/`)
- **Estados:** reposo, vista previa (muda), reproduciendo, pausa y fin.
- **Vista previa muda:**
  - arranca con IO ≥ 0,4 si `movimientoPermitido()`;
  - reloj virtual con los tiempos del JSON; 3 vueltas máx. con 3 s de pausa al final, y queda en el final;
  - se detiene fuera de vista, con la pestaña oculta y con la pausa global;
  - botón «Pausar la vista previa» (WCAG 2.2.2).
- **Reproducir:**
  - el `<audio preload="none">` se crea al primer clic (cero bytes de audio antes);
  - un solo `requestAnimationFrame` mientras suena;
  - `currentTime` manda; el paso se enciende en su `cue` (el valor se escribe a 18 ms/carácter, máx. 600 ms; luego
    «Listo» con punto verde);
  - la línea actual entra con 8 px + opacidad en 240 ms y las anteriores bajan a 0,38/0,2;
  - «Ver el resultado» salta al final; «Escuchar de nuevo» reinicia.
- **Cambio de escenario:** cambia todo sin recargar la página.
- **Parámetros de URL:** `?demo=miami|cartagena` elige al cargar; `#escuchar` enfoca el botón.
- **Reduced motion:** estado final quieto y sin vista previa; el audio funciona igual al tocar.
- **Contrato** (`src/v17/contratos.ts`, de P0): registra cada señal con `registrarSenal()` e implementa:
  - `modo('grabada'|'vivo'|'reposo')`; en `vivo` pausa la grabada y deja el control a P6;
  - `limpiar()`;
  - `linea(quien, texto, final)`;
  - `paso(id, valor)`;
  - `nivel(quien, v)`, que en modo vivo mueve la onda como una cinta que corre.
- **Envolvente:** emite `senal:envolvente {nivel 0–1, quien}` en cada cuadro mientras suena o corre la vista previa.
  - Al sonar, desde un `AnalyserNode` sobre el `<audio>` (mismo origen) suavizado con `1 − e^(−k·dt)`.
  - En la vista previa, desde `envelope.data`.
  - También emite `senal:estado`.
- **GA4** (con `track` de P0): `demo_start {scenario}`, `demo_progress {scenario, pct:50}`, `demo_complete`,
  `demo_switch`, `demo_skip` y `preview_pause`.

### CSS (`v17-senal.css`)
Exactamente la lámina, más:
- el estado activo del paso (filete cian y cursor que escribe);
- la versión del teléfono (cabecera en dos líneas, 64 barras, transcripción de dos líneas, registro debajo);
- el lugar reservado del slot de vivo.

## Criterios de aceptación (`node qa/v17/senal.cjs http://localhost:4175`)
1. **Sin JS:** la transcripción completa y los cuatro valores finales están en el texto de `/` y `/en`.
2. **Antes de cualquier clic:** cero peticiones a `.m4a`. Al tocar «Escuchar», una sola.
3. **Sincronía:** con `audio.currentTime` puesto en cada `cue + 0,2 s`, ese paso está «Listo» y los siguientes
   pendientes. El tiempo mostrado coincide con ±0,1 s.
4. **Vista previa:**
   - corre en vista y para fuera de vista;
   - después de 3 vueltas queda quieta en el final (reloj simulado con `page.clock`);
   - el botón la pausa y la reanuda.
5. **Reduced motion:** sin vista previa, estado final.
6. **Escenarios:** `?demo=miami` en `/` elige `miami-hvac-es`; las pestañas cambian cabecera, transcripción y audio.
7. **Contrato:** `senales()[0].paso('agenda', 'x')` muestra «x»; llegan los eventos `senal:envolvente` con niveles > 0
   al sonar.
8. **Analítica:** los eventos de GA4 se emiten (con `gtag` simulado en la prueba).
9. **Sin CLS:** la altura del módulo no cambia entre el estado inicial y el final (diferencia ≤ 2 px). Sin errores de
   consola.
10. **Capturas** a 1440×900 y 390×844 de `/`: a mitad de la llamada y al final, comparadas con la lámina (adjúntalas).
11. **Peso:** el trozo JS de la señal ≤ 18 KB gzip.
