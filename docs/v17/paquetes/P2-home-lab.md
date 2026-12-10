# P2 · La home y OCEAN LAB

**Modelo:** opus · **Rama:** `v17-home` · **Depende de:** P0 fusionado (usa por contrato a P1 y P4) · **Lee:**
`00-COMUN.md`; `PLAN.md` §§ 1, 4, 5, 6 y 7; `lamina.html` («Dos soluciones» y «OCEAN LAB» son tus referencias exactas);
`content/v17/{home,lab}.mjs`.

## Objetivo
La home (`/` y `/en`) con sus ocho secciones en el orden, tipo y superficie del PLAN §4, y la página OCEAN LAB (`/lab`,
`/en/lab`). Cada sección tiene un héroe, ≤ 3 recursos y su `id` del PLAN §4. Las secciones de P3 reutilizan tus
`proceso`, `faq` y `cierre`.

## Archivos que son tuyos
- `tools/v17/paginas/{home,lab}.mjs`
- `tools/v17/secciones/{portada,soluciones,proceso,oceanlab,juan,laboratorio,faq,cierre}.mjs`
- `content/v17/{home,lab}.mjs`
- `src/v17/secciones/*`, `src/styles/v17-secciones.css`, `public/v17/lab/*` y `qa/v17/secciones.cjs`

## Lo que construyes
**1. `portada`:**
- H1 y entradilla a la izquierda (`.ac` en cian).
- A la derecha, el botón principal y la línea «Miami · Cartagena — Ingeniería remota…».
- Debajo, a lo ancho, `senal(ctx, {pagina:'home'})` (de P1; no la reimplementes).
- La sección lleva `class="sec sec--noche" data-abismo="portada"`.

**2. `soluciones` (papel):**
- El H2.
- **Fila AI FrontDesk:**
  - la cita en serif con comillas angulares y su pie, con `00:05 · Huésped · llamada de prueba` (EN:
    `· Caller · test call`); toma el tiempo real de la línea `p1` de `content/v17/tiempos/<escenario>.json` si existe;
  - la ficha: estado, nombre, definición, «Para quién» (Miami / Cartagena) y el enlace a la página de producto.
- **Fila Business OS:** la ficha a la izquierda y `escena(ctx, {id})` de P1 a la derecha: `bos-cartagena` en ES y
  `bos-miami` en EN.

**3. `proceso` (noche, `data-abismo="proceso"`):**
- El H2 y los cinco pasos en una fila (en el teléfono, en columna).
- Un filete cian que se llena con el scroll: `animation-timeline: view()`, con respaldo de IO que pone
  `--avance`. Cada paso alcanzado pasa de `--mist` a blanco.
- Con reduced motion, completo.
- Exporta `proceso(ctx, {pasos})` para P3.
- El paso 1 usa `dMin` si hay `AGENDA.minutos`.

**4. `oceanlab` (cobalto):**
- El «10 empresas, *10 diagnósticos.*» con `--t-num`.
- La gráfica 10 → 2 en SVG accesible (`role="img"` y `aria-label` de `puntosAria`), con las etiquetas **en HTML**, no en
  `<text>` del SVG (en el teléfono quedaban diminutas en la lámina).
- El texto, el detalle y el botón blanco «Postula tu empresa», que lleva a la ruta del LAB.
- Animación de entrada: anillos y, 300 ms después, los dos puntos.

**5. `juan` (papel, tipo carta):**
- «*Hola, soy Juan.*» en serif grande, los tres párrafos (el segundo usa `cuerpo2Min` si hay minutos) y la firma
  tipográfica: nombre, cargo y lema de `FUNDADOR`.
- Si `FUNDADOR.foto`, un retrato a la derecha (`<picture>` AVIF/WebP, `width`/`height`). Si no, esa columna queda
  tipográfica: el lema en serif. Nunca un hueco vacío ni un avatar inventado.
- `FUNDADOR.enlaces` solo si hay. El botón «Agenda la demostración».

**6. `laboratorio` (pizarra, `data-abismo="laboratorio"`):**
- El héroe es `public/v17/lab/og001-agente.webp` (640×480, real):
  - grande, a 7 columnas, con su `alt` y su pie exactos del contenido;
  - el estado «Prototipo · no está a la venta» en mono;
  - el enlace a Instagram.
- Saca una versión de 320 px para el teléfono con `sharp` (ya es dependencia).
- Al lado, dos filas con filete:
  - Growth Studio: «En desarrollo» y el enlace de WhatsApp con el mensaje de `growth.whatsapp`;
  - METIQ, solo si `MOSTRAR.metiq`: «En producción» y el enlace a `METIQ_URL`.

**7. `faq` (papel):**
- `<details>`/`<summary>` nativos; el primero abierto.
- Exporta `faq(ctx, {h2, items, id})` para P3.
- El JSON-LD `FAQPage` lo arma P3 desde el mismo contenido: no lo dupliques.

**8. `cierre` (noche, `id="agenda"`, `data-abismo="cierre"`):**
- El H2 gigante y la entradilla.
- `formulario(ctx, {producto})` (de P4).
- Al lado, los canales: WhatsApp (mensaje de contexto «demo») y la línea de EE. UU.
- Exporta `cierre(ctx, {producto})`.

**La página OCEAN LAB** (`lab.mjs`):
- Portada en cobalto: H1, gráfica 10 → 2, entradilla y botón a `#agenda`.
- Después: «Cómo funciona» (noche, 4 pasos), «Quién puede postular» y «Lo que no es» (papel), preguntas (papel) y
  `cierre(ctx, {producto:'lab'})`.
- No pongas dos papeles seguidos: «Quién» y «No es» van en una sola sección de dos columnas.

**Cliente (`src/v17/secciones/`):** el respaldo IO del proceso y la entrada de los puntos del LAB, con
`movimientoPermitido()`. Nada más: el revelado de titulares lo da P0 con `[data-revelar]` (ponlo en H1/H2).

## Criterios de aceptación
1. `/`, `/en`, `/lab` y `/en/lab`, en el orden y la superficie del PLAN §4, sin dos tipos iguales seguidos ni dos papeles
   seguidos.
2. Las capturas a 1440×900, 1210×653 y 390×844 de cada sección, al lado de la lámina, sin diferencias de criterio.
   Revísalas tú con Read y adjúntalas.
3. Prueba de la skill v4 en la hoja de contactos de la home y del LAB: Word, IA y saturación. Escribe el resultado en tu
   reporte.
4. `node qa/v17/secciones.cjs`:
   - el filete del proceso avanza con el scroll y queda completo con reduced motion;
   - los puntos 2/10 aparecen;
   - las preguntas abren con teclado;
   - todas las secciones tienen `id`;
   - las de noche tienen `data-abismo`.
5. `node qa/v17/recorrido.cjs` y `honestidad.mjs` en verde.
6. **Sin JS:** todo el texto está. **CLS ≤ 0,02.**
7. Ni una cadena de texto fuera de `content/v17/`.
