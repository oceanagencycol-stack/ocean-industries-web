# P0 · Fundación (primero; los demás arrancan cuando se fusione)

**Modelo:** opus · **Rama:** `v17-fundacion` → fusiona a `v17-demo` · **Lee:** `00-COMUN.md`; `PLAN.md` §§ 2, 3, 6, 7,
8, 9 (contrato), 10 y 11; `lamina.html`.

## Objetivo
Dejar el esqueleto de la v17 andando, para que P1–P6 trabajen en paralelo sin tocar archivos compartidos:
- el generador de páginas dentro de Vite;
- el layout común (cabeza, barra, pie);
- los tokens y el CSS base;
- el kit web de Ocean copiado;
- los contratos entre paquetes y los archivos de los demás creados vacíos («stubs»);
- la CSP y las redirecciones;
- las herramientas de QA.

Las páginas deben construirse y leerse completas con los stubs: cada sección muestra al menos su `h2` desde el
contenido.

## Archivos que son tuyos
- `vite.config.ts`, `vercel.json`, `package.json`, `package-lock.json`, `.gitignore`, `tsconfig.json`
- `CLAUDE.md` (sección v17 arriba; lo de v3–v16 queda como historia) y `DESIGN.md` (reescrito para la v17 desde el
  PLAN §§ 1, 6, 7)
- `tools/v17/build.mjs`, `tools/v17/html.mjs`, `tools/v17/layout.mjs`, `tools/v17/paginas/legales.mjs` (privacidad
  y 404, con el contenido de `content/v17/privacidad.mjs` y `comun.mjs`)
- `content/v17/sitio.mjs`, `content/v17/comun.mjs`
- `src/v17/main.ts`, `src/v17/contratos.ts`, `src/v17/base/*`, `src/styles/v17-base.css`,
  `src/styles/v17-fuentes.css`
- `src/lab/**` y `tools/lab/**` (copia del kit)
- `qa/v17/{servir.mjs,recorrido.cjs,peso.cjs,redirecciones.mjs,honestidad.mjs,auditoria.mjs,presupuestos.json}`
- Los borrados del PLAN §3.
- **Los stubs** de los demás paquetes, que creas vacíos y válidos; desde tu fusión son de su dueño (lista abajo).

## Lo que construyes

### 1. Dependencias
Exactas, sin `^`:
- `@fontsource/instrument-serif` `5.3.1`
- `@fontsource-variable/geist-mono` `5.3.1`
- `@elevenlabs/client` `1.27.0` (para P6)

No quites las existentes: el código viejo sigue en el repo y debe seguir pasando `typecheck`.

### 2. Copia del kit web de Ocean
Viene de la rama `assets/web-lab` de `ocean-brain`, commit `feedd50`, y es código propio de Ocean. Si el clon existe en
`/home/claude/ocean-brain`, usa `git -C /home/claude/ocean-brain show feedd50:<ruta>`; si no, clona esa rama.
- `src/core/*` → `src/lab/core/`
- `src/fx/*` → `src/lab/fx/`
- `src/ui/perf-hud.ts` → `src/lab/ui/`
- `tools/audit.mjs` y `tools/budgets.json` → `tools/lab/`

Escribe `src/lab/README.md` con el origen (repo, rama, commit, fecha), la lista de archivos y la regla: «no se edita
aquí; una mejora va al kit». Si algo no compila con el `tsconfig` de este repo, haz el arreglo mínimo y anótalo en ese
README. No importes nada de `src/lab` en el primer JS: lo usa P5 por `import()`.

### 3. El generador
`tools/v17/build.mjs` exporta `generar({ vivo })` y devuelve `{ paginas: [{ ruta, archivo, html }], archivos: { [nombre]: texto } }`.

- **Escribe estas páginas en la raíz del repo:** `index.html`, `en.html`, `recepcionista-ia.html`,
  `en/ai-receptionist.html`, `software-a-la-medida.html`, `en/custom-software.html`, `lab.html`, `en/lab.html`,
  `pagos.html`, `en/payments.html`, `privacidad.html`, `404.html`.
- **Rutas:** las de `RUTAS` de `content/v17/sitio.mjs`.
- **`.gitignore`:** agrega todas esas páginas y haz `git rm` de los HTML viejos versionados (PLAN §3).
- **`vivo`:** `process.env.OCEAN_DEMO_VIVO === '1'`. Pasa al contexto; la demo en vivo solo se renderiza si es
  verdadero y el escenario tiene agente.
- **`archivos`:** `sitemap.xml`, `robots.txt`, `llms.txt` y `llms-full.txt` los devuelve `tools/v17/seo.mjs` (P3). Tu
  stub devuelve versiones mínimas desde `RUTAS`.
- **El plugin `v17Paginas()` en `vite.config.ts`:**
  - en `config()` corre `generar` y fija `build.rolldownOptions.input` con todas las páginas (claves sin `/`);
  - en `configureServer` vigila `content/v17` y `tools/v17`, regenera y recarga la página;
  - en `generateBundle` emite `archivos`.
- **Limpieza de `vite.config.ts`:**
  - Quita del build las `DEV_PAGES` y el `readdirSync('servicios')`.
  - Conserva `oceanBrand`, `inlineCSS` y `bootScriptCSP`; este último ahora comprueba que **todas** las páginas traen el
    mismo script de arranque.
  - Extiende `preloadFonts` a Geist latín + Instrument Serif itálica latín.
  - En `devApiMocks` agrega `/api/lead` (`202 {ok:true, guardado:false}`) y `/api/voz-token` (`503 {error:'sin-llave'}`).
- **`ctx` de cada página (`tools/v17/html.mjs`):**
  - `{ idioma, pagina, ruta, alterna, sitio, vivo }`;
  - `t(modulo, 'ruta.a.la.clave')`: busca en `content/v17/<modulo>.mjs` del idioma, reemplaza los marcadores, convierte
    `*…*` en `<em class="ac">…</em>`, escapa el resto y usa la variante `…Min` solo si `AGENDA.minutos`;
  - `raw()` para listas y objetos;
  - `esc()`.
  - Documenta las firmas en la cabecera del archivo.

### 4. Layout (`tools/v17/layout.mjs`)
**Cabeza:**
- título y descripción (de `seo.mjs` de P3; stub: los de `content/v17/seo.mjs`);
- `canonical`, `hreflang` es/en/x-default y `robots`;
- `theme-color #05080B`, `color-scheme dark light`, íconos y `manifest` existentes;
- OG/Twitter;
- el estilo anti-FOUC `html{background:#05080B;color:#fff}`;
- el **script de arranque, idéntico en todas las páginas**:
  ```js
  try{var d=document.documentElement;d.classList.add('js');var m=matchMedia('(prefers-reduced-motion: reduce)').matches,p=null;try{p=localStorage.getItem('ocean-motion-paused')}catch(e){}if(m||p==='1')d.classList.add('no-motion')}catch(e){}
  ```
- el JSON-LD (de `seo.mjs`).

**Cuerpo:**
- enlace «Saltar al contenido»;
- **barra** (ver la lámina):
  - logo con `<!--LOGO:barra__logo-->`;
  - AI FrontDesk, Business OS y OCEAN LAB con las rutas del idioma;
  - enlace al otro idioma (ruta alterna, `hreflang`, `lang`);
  - botón «Agenda una demostración», que lleva a `#agenda` si la página tiene formulario y a `<home>#agenda` si no; en
    el teléfono dice «Agenda»;
  - menú del teléfono: botón + `nav`, Esc cierra, el foco vuelve;
- `<main id="contenido">` con el cuerpo de la página;
- **pie:**
  - OCEAN® a lo ancho con `<!--LOGO_R:pie__logo-->` y el lema;
  - columnas Soluciones (2 productos + LAB), OCEAN (pagos, privacidad, otro idioma) y Contacto (WhatsApp, línea de
    EE. UU., Instagram, perfil de Google);
  - «Ingeniería remota. Presencial cuando importa.»;
  - la línea legal, la nota de IA y el botón «Pausar el movimiento».

Todo el texto sale de `comun.mjs`.

### 5. Cliente (`src/v17/`)
- **`main.ts`:**
  - importa **en estático** todo el CSS: `fonts.css` existente, `v17-fuentes.css`, `v17-base.css` y los stubs
    `v17-senal.css`, `v17-secciones.css`, `v17-producto.css`, `v17-form.css`, `v17-abismo.css` y `v17-vivo.css`; así
    va en línea y no hay CLS;
  - arranca lo base;
  - carga por presencia en el DOM, con `import()`:

    | Si hay… | Carga | Dueño |
    |---|---|---|
    | `[data-senal],[data-escena]` | `./senal/index` | P1 |
    | `[data-lead]` | `./lead/index` | P4 |
    | `[data-proceso],[data-oceanlab]` | `./secciones/index` | P2 |
    | `#payForm` | `./pagos` | P3 |
    | `[data-bucle]` | `./foto` | P3 |
    | `[data-vivo-slot]` | `./vivo/index` | P6 |

  - con `whenCalm()`, `./abismo/index` → `montar()` (P5), solo si `html:not(.no-motion)`, sin ahorro de datos ni 2G/3G
    y con `deviceMemory ≥ 4`;
  - en la home, `#pay` → `/pagos` y `#book` → `#agenda`.
- **`base/barra.ts`:** estado `is-scrolled` y menú.
- **`base/movimiento.ts`:** `movimientoPermitido()`, el botón de pausa (`localStorage` en `try/catch`), la clase
  `no-motion` en vivo y el evento `movimiento` en el bus.
- **`base/revelar.ts`:** IO sobre `[data-revelar]` → `.is-in`. Lleva un seguro de 3,5 s que muestra todo
  (gotchas 2 y 14 del kit) y nunca oculta nada sin `html.js`.
- **`base/calma.ts`:** `whenCalm(fn)`, después de `load` + `requestIdleCallback` (tope 2 s).
- **`base/carga.ts`:** `importar(fn)` envuelve los `import()`. Si fallan y el `<meta name="ocean-build">` de `/`
  cambió, recarga una vez (gotcha 19).
- **`base/analitica.ts`:** GA4 `G-X204J5B0PQ`, solo en `oceanindustries.com.co`, nunca con `?qa`, con `gtag` después de
  `load`.
  - `track(nombre, params)` con el catálogo tipado: `page_view` (automático), `section_view`, `cta_click`,
    `contact_interaction`, `demo_start`, `demo_progress`, `demo_complete`, `demo_switch`, `demo_skip`,
    `preview_pause`, `lead_form_start`, `generate_lead`, `booking_open`, `booking_complete`, `booking_fallback`,
    `live_demo_open`, `live_demo_start`, `live_demo_tool`, `live_demo_end`, `live_demo_error`, `payment_start`,
    `payment_approved`.
  - Delegación de clics: `wa.me`, `tel:`, `mailto:`, `cal.com` y botones.
  - Ningún dato personal en los parámetros.
- **`contratos.ts`:** los tipos del PLAN §9 (`Senal`, `Quien`, `PasoId`, `Envolvente`), un `bus = new EventTarget()`
  con helpers tipados (`emitir`, `escuchar`) y el registro `senales()`, `registrarSenal()`.

### 6. CSS base (`v17-base.css`)
- Tokens del PLAN §6 como variables.
- Reset, tipografía, `.ac`, `.mono` y la retícula `.ret`.
- Superficies `.sec--noche`, `--pizarra`, `--papel` y `--cobalto`, con el `padding-block` del PLAN; grano solo en noche
  y pizarra.
- `.btn` y sus variantes; foco por superficie.
- `.barra`, `.menu`, `.pie` y el enlace de salto.
- `@view-transition { navigation: auto }`, que se apaga con reduced motion.
- `html.no-motion`, que apaga transiciones y animaciones.

Copia los valores de la lámina. `v17-fuentes.css` declara Instrument Serif itálica y Geist Mono (latín y latín
extendido con `unicode-range`), como `src/styles/fonts.css`.

### 7. `vercel.json`
- **CSP:**
  - `script-src`: `'self'`, el hash nuevo del arranque, `googletagmanager`, `checkout.wompi.co`, siftscience,
    clearsale y `https://app.cal.com`.
  - `connect-src`: agrega `https://app.cal.com`, `https://api.elevenlabs.io` y `wss://api.elevenlabs.io`.
  - `frame-src` igual.
  - `media-src 'self' blob: data:`.
  - `worker-src 'self' blob:`.
  - `form-action 'self' https://checkout.wompi.co https://cal.com`.
  - Quita los hashes de los arranques viejos.
- **`Permissions-Policy`:** `camera=(), microphone=(self), geolocation=()`.
- **`redirects`:** los de `REDIRECCIONES`.
- **Caché:** `/v17/(.*)` 7 días + `stale-while-revalidate`; `/v17/demo/(.*)` con `Accept-Ranges`.

### 8. Stubs para los demás
Cada uno es mínimo, válido y con la firma documentada. P1–P6 los reemplazan.

| Paquete | Archivos | Firma o contenido |
|---|---|---|
| P1 | `tools/v17/senal.mjs` | `senal(ctx, {pagina})` → `<div data-senal>` con la transcripción del primer escenario; `escena(ctx, {id})` |
| P1 | `src/v17/senal/index.ts` | — |
| P1 | `src/styles/v17-senal.css` | vacío |
| P2 | `tools/v17/paginas/{home,lab}.mjs` | `pagina(ctx)` → cuerpo |
| P2 | `tools/v17/secciones/{portada,soluciones,proceso,oceanlab,juan,laboratorio,faq,cierre}.mjs` | `proceso(ctx)`, `faq(ctx, {h2, items, id})`, `cierre(ctx, {producto})` |
| P2 | `src/v17/secciones/index.ts`, `src/styles/v17-secciones.css` | — |
| P3 | `tools/v17/paginas/{producto,pagos}.mjs` | `frontdesk(ctx)`, `businessos(ctx)`, `pagos(ctx)` |
| P3 | `tools/v17/seo.mjs` | `cabeza(ctx)` → `{titulo, descripcion, og}`, `ld(ctx)`, `archivos(paginas)` |
| P3 | `src/v17/{pagos,foto}.ts`, `src/styles/v17-producto.css` | — |
| P4 | `tools/v17/form.mjs` | `formulario(ctx, {producto})` |
| P4 | `src/v17/lead/index.ts`, `src/styles/v17-form.css` | — |
| P5 | `src/v17/abismo/index.ts` | `montar()` sin efecto |
| P5 | `src/styles/v17-abismo.css` | ya con el degradado de tier 0 de la lámina en `.sec--noche` |
| P6 | `src/v17/vivo/index.ts`, `src/styles/v17-vivo.css` | — |

Las páginas de producto y del LAB se arman con esas firmas aunque estén vacías.

### 9. QA (`qa/v17/`)
- **`servir.mjs <puerto>`:** sirve `dist/` como Vercel: `cleanUrls`, `trailingSlash:false`, `redirects`, `headers` (con
  CSP) y `404.html` en cualquier ruta inexistente.
- **`recorrido.cjs <url>`:** todas las rutas ES/EN a 1440×900, 1210×653 y 390×844.
  - Captura de primera pantalla y de la página completa en `qa/v17/capturas/`.
  - Errores de consola, violaciones de CSP y peticiones fallidas.
  - Un `h1` con texto y `lang` correcto.
  - Desborde de 320 a 1440.
  - **Contacto visible en cada parada de scroll** (el elemento de `elementFromPoint` es un CTA).
  - Sin JS (el texto completo está), reduced motion y `?tier=0`.
  - Termina en «v17: sin problemas» o lista los fallos y sale con código ≠ 0.
- **`peso.cjs <url>`:** teléfono 390×844 con red 4G lenta. Cuenta lo que baja hasta el fondo sin hacer clic, por página
  y por tipo, contra `presupuestos.json` (PLAN §8); separa el JS antes de `load` del trozo del lienzo.
- **`auditoria.mjs <url>`:** adapta `tools/lab/audit.mjs` (posiciones = secciones de cada página; draws, pasadas, LCP,
  CLS; JSON y capturas en `qa/v17/auditoria/`).
- **`redirecciones.mjs <url>`:** cada redirección con su código y destino, y que `vercel.json` coincide con
  `REDIRECCIONES`.
- **`honestidad.mjs dist`:**
  - Falla si aparecen Súper Machi, Sancho, Outstanding, Qora, Humberto, Pleamar o «portugu», un `$` o `USD` seguido de
    cifra fuera de `/pagos`, o una ruta de las capturas borradas.
  - Exige el rótulo de simulación junto a cada señal, «Escena de ejemplo» junto a cada escena e «Imagen ilustrativa»
    junto a cada foto de `/v17/img/`.

## Criterios de aceptación
1. `npm run typecheck && npm run build` limpio; `dist/` trae las 12 páginas, `sitemap.xml`, `robots.txt` y los
   `llms*.txt`.
2. `node qa/v17/recorrido.cjs`, `redirecciones.mjs` y `honestidad.mjs` en verde con los stubs.
3. `peso.cjs`: la home en el teléfono ≤ 300 KB (sin señal real ni lienzo todavía) y JS antes de `load` ≤ 30 KB gzip.
4. La barra, el pie y la tipografía, comparados con `lamina.html` a 1440 y 390, se ven iguales (adjunta las capturas).
5. `CLAUDE.md` y `DESIGN.md` al día para la v17. El kit, con su README de origen.
6. Push a `v17-fundacion`. En el reporte, la lista de stubs con su firma, para que el despacho la reparta.
