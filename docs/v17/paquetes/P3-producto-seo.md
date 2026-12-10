# P3 · Páginas de producto, pagos, SEO y fotos

**Modelo:** sonnet · **Rama:** `v17-producto` · **Depende de:** P0 fusionado (usa por contrato a P1, P2 y P4) · **Lee:**
`00-COMUN.md`; `PLAN.md` §§ 2–6 y 8; `MEDIOS.md` §§ 4, 5 y 7; `content/v17/{producto,pagos,seo}.mjs`; `src/ui/pay.ts`
(léelo entero antes de importarlo); `tools/paginas-seo/build.mjs` (sitemap, robots y llms de la v16: toma de ahí lo que
sirva).

## Objetivo
- Las cuatro páginas de producto:
  - `/recepcionista-ia` y `/en/ai-receptionist` (AI FrontDesk);
  - `/software-a-la-medida` y `/en/custom-software` (Business OS).
  - Son las páginas de captación de los correos y los anuncios.
- Pagos: `/pagos` y `/en/payments`.
- Todo el SEO: cabezas, JSON-LD, sitemap, robots, `llms.txt` y `llms-full.txt`.
- La franja de foto (con bucle opcional), la herramienta de fotos y las imágenes para compartir.

## Archivos que son tuyos
- `tools/v17/paginas/{producto,pagos}.mjs`
- `tools/v17/{seo,fotos,og}.mjs`
- `content/v17/{producto,pagos,seo}.mjs`
- `src/v17/{pagos,foto}.ts`, `src/styles/v17-producto.css`
- `public/v17/{img,loop,og}/*`, `media/v17/fotos/**`
- `qa/v17/paginas.cjs`

## Lo que construyes

### Páginas de producto
Orden de AI FrontDesk (sin dos papeles seguidos):
1. **Portada** (noche, `data-abismo="portada"`): estado mono, H1, entradilla, botón principal y
   `senal(ctx, {pagina:'frontdesk'})` de P1.
2. **«Cuatro cosas en cada llamada»** (papel): cuatro columnas con filete, el verbo en Geist 900 y la línea debajo.
3. **El dato** (cobalto, tipo F): la cifra «52 %» enorme, el texto, el detalle y **la fuente con la fecha y el enlace a
   la vista**. Sin fuente visible, esta sección no se publica.
4. **La franja de foto** (tipo G, a sangre):
   - la foto F1 (ES) o F2 (EN) con su frase en serif sobre el degradado horneado y el pie «Imagen ilustrativa»;
   - si `MEDIOS.fotos.<id>` es `null`, la franja va sin foto (la frase sobre noche): no la quites;
   - con `MEDIOS.bucles.<id>`, `data-bucle` y `src/v17/foto.ts` cargan el video.
5. **«Lo que no hace»** (papel).
6. **«Se conecta con lo que ya usas»** junto a «Para quién», en una sección de pizarra de dos columnas.
7. **`proceso(ctx)`** de P2.
8. **Preguntas:** `faq(ctx, {…})` de P2 con las preguntas de producto (incluida la de Florida).
9. **`cierre(ctx, {producto:'frontdesk'})`** de P2.

Business OS va igual, con estos cambios:
- `escena(ctx, {id:'bos-cartagena'|'bos-miami'})` en la portada;
- «Lo que construimos» (seis ítems en una retícula de 3×2 con filetes, no tarjetas);
- la franja de la foto F3;
- «Cómo se vende» en lugar de «Lo que no hace»;
- sin sección de dato.

Toda sección de noche lleva su `data-abismo`.

### Fotos y bucles (`tools/v17/fotos.mjs`)
`node tools/v17/fotos.mjs <original> <id>` hace lo siguiente con `sharp`:
- aplica la gradación OCEAN Azul (MEDIOS §4: saturación 0,9, contraste 1,05, sombras hacia `#0E1A24`) y hornea el
  degradado a noche en el 35 % inferior;
- recorta a 21:9 (escritorio) y 4:5 (teléfono);
- exporta `public/v17/img/<id>-{640,1280,1920}.{avif,webp}`;
- valida los pesos máximos y falla si se pasan.

La franja usa `<picture>` con `media` para el recorte, más `width`/`height`, `loading="lazy"` y `decoding="async"`.

`src/v17/foto.ts` carga el bucle solo si:
- está en vista;
- `movimientoPermitido()`;
- `effectiveType === '4g'` y no hay ahorro de datos.

El bucle es `muted`, `playsinline`, `loop`, sin controles, con la foto de póster, y se pausa fuera de vista.

### Pagos (`pagos.mjs` + `src/v17/pagos.ts`)
- La página reutiliza `initPay()` de `src/ui/pay.ts` **sin cambiar ese archivo**. Pon el marcado con **todos** los `id`
  y `data-*` que `pay.ts` espera (léelo) y un `#toast`.
- El idioma de los textos que escribe `pay.ts` sale de `src/ui/i18n.ts`. En `/en/payments` llama `setLang('en')`
  **antes** de `initPay`, y pon en `<html>` el atributo `data-title-en` con el título EN, porque `setLang` reescribe
  el título.
- Comprueba que nada más de `setLang` estorba (en la v17 no hay `[data-es]`).
- El widget de Wompi solo se pide al pagar. No hagas pagos reales.

### SEO (`tools/v17/seo.mjs`)
- **`cabeza(ctx)`:** título (≤ 60) y descripción (≤ 160) de `seo.mjs`; la imagen OG de la página; `og:locale`
  `es_CO`/`en_US`.
- **`ld(ctx)`:** un `@graph` por página.
  - `Organization`: `@id` `<sitio>/#org`, `name` OCEAN, `legalName` Ocean Industries, logo, `sameAs` Instagram y perfil
    de Google, `contactPoint` (WhatsApp CO y línea de EE. UU.), descripción de `seo.organizacion`.
  - `WebSite`.
  - En la home, `Person` (Juan Cuero, `jobTitle` del contenido, `worksFor` `#org`; sin `image` mientras no haya foto
    real).
  - En las de producto, `Service` (`serviceType` «AI receptionist» / «Custom business software», `areaServed` Miami,
    Cartagena, United States y Colombia, `provider` `#org`, sin `offers` ni precios) más `BreadcrumbList`.
  - `FAQPage` desde las preguntas visibles de esa página.
- **`archivos(paginas)`:**
  - `sitemap.xml` con todas las rutas, `xhtml:link` `hreflang` es/en/x-default recíprocos y `lastmod` `ACTUALIZADO`.
  - `robots.txt`: el mismo de hoy, con los bots de IA permitidos y `Disallow: /api/`.
  - `llms.txt` y `llms-full.txt` en ES y EN: el resumen de `seo.llms`, las dos soluciones con enlace, OCEAN LAB, «en el
    laboratorio» con sus estados, contacto, y que la llamada es una simulación con voces sintéticas. **Sin** los
    clientes de antes.
- Comprueba que `tools/indexnow.mjs` sigue leyendo el sitemap. Ahora sale en `dist/`: ajusta la ruta en tu reporte,
  porque ese archivo no es tuyo.

### Imágenes para compartir (`tools/v17/og.mjs`)
Playwright sobre una plantilla HTML con los tokens:
- titular y acento;
- la onda de la señal dibujada con la envolvente de `content/v17/tiempos`;
- el logotipo de `marca/v3/logo-sin-r.svg` en línea (no lo redibujes).

Salidas en `public/v17/og/`, de 1200×630 y ≤ 150 KB: `og-es.jpg`, `og-en.jpg`, `frontdesk-es.jpg`, `frontdesk-en.jpg`,
`businessos-es.jpg`, `businessos-en.jpg`, `lab-es.jpg` y `lab-en.jpg`.

## Criterios de aceptación
1. `node qa/v17/paginas.cjs http://localhost:4175` revisa, por página:
   - título y descripción en rango, un `h1`, `canonical` propio y `hreflang` recíproco (ES↔EN);
   - JSON-LD válido (`JSON.parse` + tipos esperados) y sin precios;
   - que el sitemap tiene las 10 rutas indexables (no la 404), `robots` y `llms*.txt`, y las imágenes OG de 1200×630;
   - en `/pagos`, que el script de Wompi no se pide al cargar y que el total se calcula al escribir un monto;
   - en `/en/payments`, los textos del formulario en inglés y el título EN.
2. El dato de Invoca se ve con su fuente y fecha en las dos páginas de AI FrontDesk.
3. Las franjas se ven con y sin foto (prueba los dos estados). El bucle no se pide sin `4g` ni con reduced motion.
4. `peso.cjs`: cada página de producto en el teléfono ≤ 1,2 MB hasta el fondo sin clic (sin contar el bucle).
5. `recorrido.cjs` y `honestidad.mjs` en verde. Capturas de las 6 páginas a 1440 y 390, revisadas por ti.
