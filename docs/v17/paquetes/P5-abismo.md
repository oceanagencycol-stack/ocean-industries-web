# P5 · El abismo (el lienzo de fondo, con el kit web de Ocean)

**Modelo:** opus · **Rama:** `v17-abismo` · **Depende de:** P0 fusionado (el kit está en `src/lab/`) · **Lee:**
`00-COMUN.md`; `PLAN.md` §§ 2.1, 2.2, 7, 8 y 9 (envolvente); `src/lab/README.md`, `src/lab/core/{loop,quality,renderer,a11y}.ts`
y `src/lab/fx/{abyss,fullscreen}.ts`. Si tienes el brain, también `brain/proyectos/web-inmersiva/estandares.md` y los
gotchas 1, 2, 11, 15 y 19 de `brain/aprendizajes/craft-web-awwwards.md`.

## Objetivo
Un solo lienzo fijo detrás del contenido, modelo content-first del kit. Pinta el abismo del kit en OCEAN Azul y
acompaña la lectura:
- cambia de preset según la sección de noche que esté en pantalla;
- responde con suavidad a la envolvente de la voz (la llamada grabada o la demo en vivo).

Es acompañamiento, no héroe: la firma es la señal. En tier 0 queda el degradado CSS de la lámina.

## Archivos que son tuyos
- `src/v17/abismo/*`: `index.ts` exporta `montar()`.
- `src/styles/v17-abismo.css`: el tier 0 de las secciones de noche y la capa del lienzo.
- `qa/v17/abismo.cjs`.

No edites `src/lab/` (es la copia del kit); si necesitas un cambio, descríbelo en el reporte.

## Lo que construyes
1. **Montaje:** P0 llama `montar()` en `whenCalm()`, nunca antes de `load`.
   - Decides el tier con `src/lab/core/quality.ts`: tier 0 en GPU de software, ahorro de datos, 2G/3G o memoria < 4.
     `?tier=` lo fuerza.
   - Con tier 0 o `no-motion` no montas nada: queda el CSS.
   - Si montas, `<canvas aria-hidden="true">` fijo con `inset:0` y `z-index:-1`, y `html.abismo-on`.
2. **Escena:** `Abyss` + `Plankton` de `src/lab/fx/abyss.ts`. Son 2 draws: **ningún efecto más del kit**.
   - Colores: arriba `#0E1A24` teñido por el preset, abajo `#05080B`, brillo `#00B4F0`.
   - Haces y bruma por debajo del contraste del texto.
   - Mide con la sonda que el texto `--mist` sobre el peor cuadro del abismo sigue en AA (≥ 4,5); si no, baja la
     intensidad.
3. **Presets por sección** (las secciones de noche y pizarra llevan `data-abismo`):

   | Preset | Tinte | Haces | Bruma | Plancton |
   |---|---|---|---|---|
   | `portada` | `#13304F` | 1,0 | 0,02 | sí |
   | `proceso` | `#0F2238` | 0,5 | 0,03 | sí |
   | `laboratorio` | `#0E1A24` | 0,25 | 0,05 (hondo) | poco |
   | `cierre` | `#102A45` | 0,7 | 0,03 | sí |

   - Transición de 1,2 s entre presets, por `dt`.
   - El papel y el cobalto son opacos. Si ninguna sección de noche está en pantalla (IO), **el bucle duerme**: cero rAF.
4. **Voz:** escucha `senal:envolvente` en el bus de `src/v17/contratos.ts`.
   - `uVoz` suavizado (ataque de 60 ms, caída de 300 ms).
   - Sube haces y bruma hasta un +30 %, con un leve tinte más blanco si habla la persona.
   - Sin envolvente, `uVoz → 0`.
5. **Disciplina del kit:**
   - un solo bucle (`src/lab/core/loop.ts`) que se duerme con la pestaña oculta y con la pausa global (evento
     `movimiento`);
   - DPR con el tope por tier y por área;
   - `warmup` antes del primer cuadro;
   - pérdida y recuperación de contexto;
   - `?debug` muestra `src/lab/ui/perf-hud.ts`;
   - `forceContextLoss()` al soltar.
6. **three.js:** importa solo las clases que usas (tree shaking). El trozo del abismo ≤ 220 KB gzip. Nada de
   `modulepreload`.
7. **CSS de tier 0** (`v17-abismo.css`):
   - `.sec--noche` lleva el degradado de la lámina (radial azul arriba a la derecha, radial cian abajo, y lineal
     `#0E1A24`→`#05080B`);
   - con `html.abismo-on`, las secciones de noche pasan a transparentes y el lienzo se ve detrás;
   - el grano sigue encima.

## Criterios de aceptación
1. `node qa/v17/abismo.cjs http://localhost:4175` revisa:
   - **Monta o no monta:**
     - `?tier=0`, reduced motion, ahorro de datos y SwiftShader → no hay `<canvas>` y el degradado se ve;
     - `?tier=2` → monta después de `load`; el trozo no se pide antes.
   - **El bucle duerme** (cuenta los rAF por segundo con un parche): en una sección de papel, 0; en la portada, > 0;
     con la pestaña oculta, 0; con la pausa global, 0.
   - **Los presets** cambian al pasar por `proceso` y `cierre` (lee los uniformes con un gancho de QA).
   - **`uVoz`** sube al emitir `senal:envolvente` y vuelve a 0.
2. `node qa/v17/auditoria.mjs` en `?tier=3`: draws ≤ 6 y pasadas ≤ 4 por cuadro; LCP sin cambio frente a `?tier=0`
   (±100 ms); CLS 0.
3. `peso.cjs`: el JS antes de `load` no crece por tu paquete.
4. Capturas de la portada, el proceso y el cierre en tier 0 y en tier 3, a 1440 y 390. Revísalas: el texto se lee
   igual de bien con abismo que sin él.
5. **No verificable en el sandbox:** los fps (SwiftShader). Escribe en el reporte que hace falta la prueba en un Android
   económico real (estándar del kit: p95 ≤ 20 ms en tier 2).
