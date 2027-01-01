# CLAUDE.md — ocean-industries-web

## Estado actual: v19 (24 al 29-dic-2026), la v18 con contenido para buscadores e IA, tres trabajos más, el Ocean Gadget en 3D (con voz natural) y páginas por tipo de negocio y para empresas grandes
Lee esto primero; lo que sigue más abajo es la historia (v5–v17) y conserva reglas de marca y de honestidad que siguen vigentes.
Detalle: `docs/v19/NOTAS.md` (contenido, SEO, AEO y GEO; trabajos, 3D, clips y pie; Ocean Gadget; páginas por tipo de negocio, para empresas y «Cómo trabajamos») y `docs/v18/NOTAS.md` (diseño, contacto, medición).
La rama `v20-azul` es una propuesta de rediseño archivada: **no es la web** (pedido del 24-dic: se mejora la que ya teníamos, no se rehace).

- **Comunicación con Juan en español.** Contenido de la web en español (fuente), inglés y chino. Producción (`main`) solo con visto
  bueno explícito; el trabajo va en una rama y Vercel arma la vista previa.
- **Letra**: Unbounded (titulares; la segunda voz en peso 300) y Lexend (texto). Sin cursivas ni rótulos en mayúsculas con aire. Papel
  `#F4F2EC`, tinta `#111316`; azul `#1951FC` para la voz de la IA y el mar del pie; `--sea` y `--sun` como acentos chicos.
- **Dónde se cambia cada cosa**: portada en `index.html` + `src/pilotos/c/` + `src/v18/pulido.css`; traducciones en
  `content/v17/i18n/pagina.json` (el build falla si falta una); **páginas internas en `content/paginas/`** (un archivo por tema, español e
  inglés; las reglas están en `index.mjs`) con plantilla en `tools/v18/pagina.mjs` y `bloques.mjs`; trabajos en
  `content/v17/obras.json` (solo salen los `aprobado: si`) y su caso en `content/paginas/proyectos.mjs`; su clip en `tools/v19/clips`; el
  teléfono y el portátil en `tools/v19/3d` y `tools/v19/pantallas`; el pie a media agua en `tools/v19/mar.mjs` y `src/v19/`.
- **Ocean Gadget** (`#innovacion`): funciona de verdad en el navegador (cotiza, agenda, tareas, tiempo, notas; por voz, texto o toque). Código en
  `src/v19/gadget/` (`trato.ts` pasa el usted y el vos a una sola forma, `entiende.ts` lee la frase, `charla.ts` la conversación, `sistema.ts` la ejecuta, `textos.ts` todo lo que dice); una frase que falle va primero a
  `qa/gadget-entiende.test.mjs`, a `qa/gadget-vida.test.mjs` o a `CHARLAS` en `qa/gadget-sistema.test.mjs`. Lo que saldría de la web no se finge.
  **Habla con una voz natural grabada** (`habla.ts`, `public/v19/voz`), nunca con la del equipo: un texto de `voz` u `otras` que cambie hay que grabarlo otra vez. La voz en vivo (encendida por n8n el 29-dic: `tools/v19/voz/viva.mjs`)
  dice los datos de la persona y la oye igual en todos los navegadores (`api/voz.js`, `oidovivo.ts`); si falla, sigue con las grabaciones y el oído del navegador. El micrófono dice por qué no abre (`micro.ts`); `/?voz` muestra qué hace. Todo en la séptima parte de `docs/v19/NOTAS.md`; se prueba con
  `qa/gadget-voz.cjs` y `qa/gadget-viva.cjs`. Cada teléfono oye y entrega archivos a su manera
  (`equipo.ts`; quinta parte de `docs/v19/NOTAS.md`): lo que cambie ahí se prueba con `qa/gadget-telefono.cjs` y `qa/gadget-safari.py`; que la pantalla llegue en cualquier tamaño y con la red colgada, con `qa/gadget-llega.cjs`. La película en
  `tools/v19/gadget` (Blender; escribe `public/v17/gadget` y `src/v19/gadget/datos.ts`, que no se editan a mano). Es un prototipo: siempre se dice.
- **Páginas por tipo de negocio** en `content/paginas/sectores.mjs`; su palabra de WhatsApp (AGENDA, LOCAL, SEGUIMIENTO, PROCESO) en `TEMA` de
  `tools/v18/pagina.mjs`; sus pantallas de ejemplo en `tools/v19/sectores`. Son la oferta del 2027: si cambia allá, cambia aquí.
- **`/empresas` y `/como-trabajamos`** (con su versión en inglés) en `content/paginas/empresas.mjs`: lo que dicen de contrato, cuentas, claves, datos y pagos es un
  compromiso de OCEAN con el cliente. Si deja de ser cierto, se cambia ahí primero.
- **Una cifra o una norma de afuera lleva fuente y fecha de revisión** (`content/paginas/comun.mjs`). Sin precios, plazos ni
  resultados prometidos.
- **Las fechas de las páginas** salen de `content/paginas/fechas.json`: `npm run paginas` lo actualiza solo cuando cambia un texto; se
  sube con el cambio.
- **No edites ni subas lo generado** (`en.html`, `zh.html`, las páginas internas, `privacidad.html`, `404.html`, `sitemap.xml`,
  `llms*.txt`…): `npm run paginas` lo arma y corre solo antes de `dev` y `build`.
- **Contacto**: `/api/lead` → `LEAD_WEBHOOK_URL` → CRM. No se rompe el contrato (comentario inicial de `api/lead.js`) y nunca se le dice
  «recibido» a la persona sin entrega confirmada. No se hacen envíos reales de prueba.
- **Antes de subir**: `npm run build` (corre todas las pruebas y revisa lo que se va a publicar). Con el preview arriba:
  `qa/formularios.cjs`, `qa/bloques.cjs`, `qa/desborde.cjs`, `qa/dock-choques.cjs`, `qa/cabeceras.cjs`, `qa/clips.cjs`, `qa/gadget-vivo.cjs`, `qa/gadget-voz.cjs`, `qa/gadget-viva.cjs`, `qa/gadget-telefono.cjs`, `qa/peliculas.cjs`, `qa/ano.cjs`. Si cambia un titular,
  `NODE_PATH=$(npm root -g) npm run og` rehace las imágenes para compartir.
- **Saludo de año nuevo** (1 al 17 de enero de 2027, hora de Colombia; se apaga solo): `src/v21/ano.ts` y `ano.css`, el marcado al comienzo de `index.html` y las fechas en su script de arranque
  (si cambia, el build da la huella nueva para `vercel.json`). En la primera visita reemplaza a la película. `/?2027` lo muestra siempre; se prueba con `qa/ano.cjs`. Cómo está hecho y cómo quitarlo: `docs/v21/ANO-NUEVO.md`.
- **Quieto no gasta**: una animación que se repite se detiene fuera de la vista (`src/v19/lejos.ts`) y nada pide cuadros si no se mueve.
- La CSP solo permite lo que la web usa. Wompi, los reels y el chat de versiones viejas ya no están: si vuelven, hay que abrirla.

---

# Historia: v5 a v17 (desde la v6 · La nave)

Web oficial de OCEAN (nombre legal: Ocean Industries; oceanindustries.com.co). Comunicación con Juan: **español**.
Contenido: **ES por defecto, EN y PT** (cada elemento lleva `data-es` / `data-en` / `data-pt`, y `data-*-aria` /
`data-*-ph` para nombres accesibles y placeholders).

**v6 · La nave (rama `v6-nave`, 21-nov-2026, pedido y visto bueno de Juan Diego)**: la misma web de una sola película
que avanza con el scroll (motor de la v5 en `src/v4/`), ahora con protagonista: una nave espacial y submarina que baja
**del espacio al fondo del mar**. En la roca del fondo la luz de la nave graba la marca oficial (`.roca-capa`, proyectada
por `film.ts` con `ROCA` de `script.ts`; estilos `v6-roca.css`). La web **termina en el fondo del mar** y el epílogo es
oscuro (`.epi--fondo`, `v6.css`): ya no hay cumbre, nieve ni barra clara. Lema: «De lo más alto a lo más profundo».
Película en `public/v6/` (`tools/v6-film.py` desde los originales de la rama `assets/v6-nave`), cortes en
`src/v4/film.json`. Guion y elegidas en `docs/v6/GUION.md`; lo que falta (tomas 1→5 en video, vertical 9:16, sonido,
cuadros sueltos en vez de MP4) en `docs/v6/FASE2.md`. Créditos y generaciones en `docs/elevenlabs.tsv`.
**v6 final (28-nov-2026, publicada con autorización de Juan Diego)**: nave ala blanca minimalista (A1), siete tomas
Veo reales (órbita → reentrada → atardecer → amerizaje → abismo → losa), máster 16:9 (`film-hd/sd.mp4`) y máster
vertical 9:16 propio para el teléfono (`film-v-hd/sd.mp4`, `html.film-vert`: foco al centro, sin etiquetas,
`ROCA_V`/`WATERLINE_V`). Se arma con `tools/v6-final-film.py <carpeta> [--vertical]` desde `media/v6final/` de
`assets/v6-nave`; `tools/v6-final-retime.py` mueve los `data-t`. Sonido v6 en `src/v6/sound.ts` (tema original, no
copia de ninguna canción; ambiente del abismo y efectos por cruce). Plan en `docs/v6/PLAN-FINAL.md`.
**v7 · Deep (rama `v7-deep`, 28-nov-2026, pedido de Juan Diego: «diseño inmersivo, robusto», música nueva, 3D con la
marca hecha de rocas; publicada con su autorización)**: película de 8 tomas Veo coherentes (nave canónica, un solo arco de
atardecer, cámara tres cuartos alta; t34 nueva entre reentrada y amerizaje), `tools/v7-film.py <carpeta>` y
`tools/v7-retime.py` (u ≤ 2 igual; 2–3 → 2–4; > 3 → u + 1). Agua en u ≈ 4,44 (`WATER` en `script.ts`, `sound.ts`,
`src/v7/deep.ts`). Tema reggaetón oscuro original (C2B, bucle de 64 tiempos). `src/v7/deep.ts`: visor de cabina
(medio, presión, casco, luz, estado), sonar, nieve marina; `src/v7/forja.ts`: «La forja», Three.js perezoso donde ~2.000
rocas arman el símbolo y el logotipo oficiales (geometría de `marca/v3/`, no redibujada). **Teléfono** (v9, 28-nov): máster vertical propio de 8 tomas 9:16 (`media/v7/vertical/` de
`assets/v6-nave`, partes de 7 MB), `film-v-hd/sd.mp4`, mismos cortes que el 16:9; `ROCA_V.q` y `WATERLINE_V` medidos.
**v8 · Pulido (rama `v8-pulido`, 28-nov-2026, pedido de Juan Diego: «ultra premium, muy pulida»; publicada con su
autorización)**: `src/v8/pulido.ts` + `src/styles/v8-pulido.css`: barra con velo abisal tras la película, que se esconde
al bajar y vuelve al subir, indicador de luz bajo los enlaces y línea de avance del epílogo; anillo de luz que recorre el
borde de los botones y flecha que sale y vuelve; casos con inclinación, reflejo, paralaje dentro del marco, esquinas de
visor y cursor «Visitar»; punto vivo en cada estado; sectores que se decodifican; píldora COP/USD que se desliza; marco
de cabina sobre Cal.com (ahora oscuro); linterna que sigue al puntero en el epílogo; logo del pie que se inclina. Sin
emojis en ningún texto (chat, Valeria, mensajes de WhatsApp, agente). **La roca**: el grabado se calca en perspectiva
sobre la losa (homografía con las 4 esquinas `ROCA.q` de `script.ts`) y `.roca-capa` se funde en `hard-light` con el
video: la hendidura conserva la textura de la piedra y el filo toma la luz del faro.
**v9 · La red (28-nov, pedido de Juan Diego: «elementos 3D interactivos de alta calidad»; publicada con su
autorización)**: sección `.red9` (Sector 02) con un globo de puntos en Three.js (`src/v9/globo.ts`, montado perezoso por
`src/v9/red.ts`; estilos `v9-red.css`): ~7.500 puntos de tierra precalculados (`node tools/globo/puntos.mjs` →
`public/v9/globo.bin`, world-atlas 110m), núcleo oscuro, borde de luz, retícula de 30°, ciudades que laten (Cali base,
Bogotá, Miami, Washington D. C.) y arcos con luz que viaja. Arrastrar gira con inercia; la lista trae cada ciudad al frente;
nombres en HTML proyectado. Sin WebGL queda la lista; con movimiento reducido, un cuadro quieto. Los sectores siguientes
pasan a 03–05.
**v10 · Cristal (28-nov, pedido de Juan Diego: quitar la forja, intro «como la de Qora» con cristal 3D, que el cliente
vea ejemplos de trabajo en el recorrido; publicada con su autorización)**: (1) **sin «La forja»** (`forja.ts` borrado);
(2) **intro de cristal**: `src/v10/cristal.ts` extruye las dos mitades del símbolo oficial (`simbolo-simetrico.svg`, no
se redibuja) en `MeshPhysicalMaterial` con transmisión, IOR 1,55, barniz y dispersión mínima, sobre un estudio oscuro
propio (cajas de luz) que gira; detrás, un disco y líneas OPACOS (Three.js no refracta lo transparente: con lienzo
transparente rellena con gris y el cristal parece plástico) con `renderOrder` explícito. `preload.ts` lo monta en el
preloader (`.pre__crystal`, porcentaje `.pre__num`), las mitades llegan girando y se cierran; la firma baja; al abrir, el
cristal se recoge. Sin WebGL, con ahorro de datos, movimiento reducido o visita rápida: el SVG de siempre. Código
propio de OCEAN (Qora está separada desde el 25-nov: no se copia su código). (3) **ejemplos reales en el recorrido**:
`.proof` dentro de #senal (@oceanind.co → #reels), #trabajo (Súper Machi), #agentes (Outstanding) y #maquina (Naidikó),
miniaturas en `public/v10/proof/`, entran con su tramo y están en `READ`. (4) **la firma de cristal** junto a servicios
(`.svcx__crystal`, modo `free`: sigue al puntero y se arrastra; `src/v10/firma.ts`). (5) `html.epi-in` apaga telemetría,
línea de tiempo y sello cuando entra el epílogo; el epílogo abre con un respiro de mar (padding-top ≈ 48vh). Sectores
00–04 (00 Ingeniería, 01 Red, 02 Bitácora, 03 Preguntas, 04 Contacto).
**v11 · Aire (29-nov, Juan: «que no se vea sobresaturada en texto, más espacio»; publicada)**: `src/styles/v11.css`.
Una idea por tramo: en la película no va la frase-problema (`.svc__problem`), la descripción solo con ≥ 900 px de alto,
La máquina deja dos cifras (48 h y 24/7), las cuatro lecturas del visor solo con ≥ 900 px de alto, la telemetría se
retira mientras está el chat de Valeria y el chat va al borde; La máquina deja 160 px a la profundidad. `.proof` usa
`overflow: clip` (con `hidden` el grid la aplastaba y `fit()` no veía el desborde: salía cortada en pantallas bajas).
Revisar siempre en 1210 × 653 (portátil con barra de marcadores), además de 1440 × 900 y 390 × 844.
**v12 · La telemetría cede el paso (29-nov, Juan: «la profundidad de la derecha a veces tapa texto»; publicada)**:
`src/v12/hud.ts` mide en cada cuadro con scroll (y cada 400 ms) la caja de `.alti` contra los textos del tramo activo y,
si se tocan (18 px de aire), pone `html.hud-yield` (el panel se retira); vuelve cuando el texto se va. Prueba nueva:
`node qa/hud-choques.cjs http://localhost:4175/` recorre la película cada 0,5 s en 1210×653, 1440×900, 1920×1080,
1024×768 y 390×844 → «la telemetría no toca texto» (antes: 110 choques, sobre todo con las frases gigantes).
`src/styles/v12.css`: kerning y ligaduras, `text-wrap` balance/pretty, cifras tabulares, selección en la paleta y aire
entre líneas de la portada para que las tildes («MÁS») no toquen la línea de arriba.
**v13 · Final (29-nov, Juan: «pulida y optimización final para dejarla como la final»; publicada)**: `src/styles/v13.css`:
los casos sin la fila «Contexto» (queda Sistema y Estado), sin la etiqueta «Agenda» repetida, más aire entre bloques del
epílogo; el pie dice «La película y las imágenes de esta web se crearon con IA». Auditoría: Lighthouse accesibilidad,
buenas prácticas y SEO 100; Three.js (≈140 KB comprimido) solo se pide cuando hace falta. `qa/flujos-v5.cjs` espera a que
el ancla llegue (antes fallaba a veces por tiempo fijo).
**v14 · Cliente (29-nov, Juan: «navégala como cliente», neuromarketing: que quien se convence nos contacte lo más
pronto y fácil posible; «el bot de la derecha se ve horrible»; publicada)**: `src/styles/v14.css` + `src/v14/dock.ts`.
(1) **Valeria como producto** (`.va`): símbolo oficial de avatar con filo de luz que gira, «Agente de IA · en línea»,
burbujas de la gramática (persona nieve, IA línea), «escribiendo» antes de cada respuesta y la cita agendada como
resultado blanco que se enciende (`film.ts`: `typing`, `ok`, `items`); alto fijo, empieza arriba y cuando se llena
(`is-full`) lo nuevo empuja lo viejo; debajo, `.va__bar` abre WhatsApp (`data-wa="agents"`). (2) **El dock** (`.dockbar`:
`a[data-dock]` + `.fab`): en el epílogo WhatsApp a un toque con «Respuesta media: 11 s» y el mensaje según lo que se ve
(`#work` → `casos`, `#reels` → `ugc`, `#preguntas` → `dudas`); se retira en `[data-fab-hide]` (ahora solo `#book`, `#pay` y
el pie), con el menú o el chat abiertos. Analítica: `contact_interaction` con `location: dock:<contexto>`. (3) **Orden del
epílogo por persuasión**: casos → servicios → red → preguntas → agenda → pago (Sectores 00–04 renumerados).
Prueba nueva: `node qa/cliente.cjs http://localhost:4175/` recorre la home a 1440×900, 1210×653 y 390×844 y lista las
paradas sin ninguna forma de contacto a la vista (antes 69; ahora 0 en los tres tamaños). Cuenta solo lo que recibe el
clic (`elementFromPoint`): así encontró que el `.fab` escondido quedaba invisible encima del dock y se robaba el toque
(`.dockbar .fab.is-hidden` lleva `pointer-events: none`). Mientras está Valeria (≥ 901 px) el `.fab` se retira: su barra
ya es el contacto y en pantallas bajas se pisaban.
**v15 · El archipiélago (rama `trabajo-archipielago`, 7-dic-2026, pedido de Juan: el trabajo en una sección propia, todo el
software real en producción en un recorrido súper inmersivo; en vista previa, espera su visto bueno)**: página `/trabajo`
(`trabajo.html` sale de `tools/trabajo/contenido.mjs` con `node tools/trabajo/build.mjs`; no se edita a mano). Vuelo 3D
sobre un mar de noche dibujado como carta náutica (`src/trabajo/scene.ts`: terreno con curvas de nivel, sonar, ruta, dos
pantallas por isla con las capturas reales de `public/trabajo/`), paradas en `src/trabajo/isles.ts` (`STOPS`), arranque,
visor y carta en `src/trabajo.ts`, estilos `src/styles/trabajo.css`. Islas aprobadas por Juan: Súper Machi, Sancho,
Outstanding, Naidikó, Álvaro Arroyo, METIQ y Pleamar (Humberto Garcés y Qora salen de la web). `html.arch-3d` lo decide su
propio script de arranque (hash en `vercel.json`); sin WebGL2, con movimiento reducido, ahorro de datos o `?plano`: las
islas una tras otra con sus capturas. La home cambia los casos por la puerta al archipiélago (`.portal`, `v15.css`).
Prueba: `node qa/trabajo.cjs http://localhost:4175/` → «el archipiélago, en verde». Cómo agregar una isla: brain,
`proyectos/ocean-industries-web.md` → «El archipiélago (/trabajo)».
**v16 · El archipiélago de luces (rama `trabajo-america`, 7-dic-2026, pedido de Juan: mapa 3D de América con los proyectos
en su lugar real, de la vista aérea a cada uno; publicada con su visto bueno)**: `/trabajo` ya no usa `src/trabajo/scene.ts` (v15,
islas inventadas; queda sin importarse) sino `src/trabajo/america.ts`: Three.js `WebGPURenderer` + TSL (WebGPU donde existe,
WebGL2 donde no), globo con luces nocturnas y relieve de la NASA y costas de Natural Earth (`public/america/`, generados por
`node tools/america/datos.mjs`, que también escribe `src/trabajo/geo.ts`), nubes, columnas de luz, pantallas con las capturas,
hilo y arco del cruce, «Tu luz» por zona horaria (`src/trabajo/you.ts`). Cada lugar lleva `geo` y `heading` en `isles.ts`.
Cargar todas las texturas antes de armar los materiales TSL (si no, se funden en un enlace); `LineLoop` no existe en WebGPU;
suavizados por `dt`. QA: `node qa/trabajo.cjs` (el mapa tiene 2 focos). Detalle y fase 2 en el brain.
La v5 (paisajes hasta la cumbre) queda en el despliegue anterior de Vercel para volver con «Promote».
**v17 · Blanco (ramas `v17-fase2` → `v17-fase3`, dic-2026; en vista previa, espera el visto bueno de Juan)**: la web sobre
papel #F4F2EC con Syne + Fraunces (`src/pilotos/c/`), intro del espacio al fondo del mar que se vuelve la hoja, la llamada
de prueba de **Faro** (antes «AI FrontDesk»; la recepción con IA que guía cada llamada), el archipiélago blanco
(`content/v17/obras.json`, solo las piezas elegidas llegan al HTML), OCEAN LAB, Ocean Gadget, equipo y el formulario que
registra en `/api/lead` (`LEAD_WEBHOOK_URL` → n8n → CRM; sin la variable responde 202 y deja el registro en el log).
Español, inglés y chino (`/`, `/en/`, `/zh/` tras el lanzamiento; generados por `tools/v17/idiomas.mjs`). Lanzamiento y
vuelta atrás: `docs/v17/LANZAMIENTO.md`.

### Reglas propias de la v5
- **Legibilidad sobre la película**: el texto nunca lleva caja; el shader recoge la luz detrás de las cajas medidas
  del texto visible (`READ` en `film.ts`, fuerza por rótulo con `data-scrim`; 0 = sin recoger). Texto oscuro sobre
  cielo claro («Arriba») no entra en `READ`.
- **Cada rótulo cabe**: `fit()` en `film.ts` recoge aire (`.is-snug`), luego lo secundario entero (`.is-tight`) y por
  último baja la tipografía grande (`--fit`, bisección). Nunca se corta texto a media palabra. Prueba:
  `node qa/ajuste-rotulos.cjs http://localhost:4175/ [--lang=en]`.
- **Rótulos anclados**: se esconden si la etiqueta, la línea o el punto cruzan texto o telemetría.
- **La marca en la película**: apertura (estrella → dos mitades del isotipo → el logotipo se escribe y vuela a la
  barra), sello en la luz de la cumbre (`.beat--seal`, `data-fade`) y firma del pie en metal claro con franja de luz
  (`brand.ts`). Todo sale de `marca/v3/` por marcadores del build: `<!--SIMBOLO_APERTURA:…-->`,
  `<!--SIMBOLO_PARTES:…-->`, `<!--LOGO_R_METAL:…-->`, `<!--SIMBOLO_METAL:…-->` (`vite.config.ts`).
- **Logotipo robusto** (20-nov): `tools/marca/robusta.py` desde `robusta.json`; el maestro del 18-nov en
  `marca/v3/anterior/`.

### SEO e IA SEO (rama `v5-seo`, 20-nov-2026)
- **Posicionamiento**: OCEAN es primero una **empresa de software e ingeniería con IA** (software a la medida, agentes de
  IA, automatización); webs, contenido y pauta completan el sistema. Así en el título, la portada, la barra, los datos
  estructurados y `llms.txt`. Qora aparece como caso, descrito solo como «firma de tecnología e ingeniería en Washington, D. C.»: sin «aliada» ni ningún vínculo con OCEAN (Juan, 29-nov; Qora se separó el 25-nov) y sin el asistente de voz que su web ya no tiene.
- **Páginas segmentadas**: `/servicios`, `/servicios/<servicio>` (5) y `/en` (nearshore para EE. UU.). Salen de
  `tools/paginas-seo/contenido.mjs` con `node tools/paginas-seo/build.mjs`, que también escribe `public/sitemap.xml`,
  `public/robots.txt` (bots de IA permitidos), `public/llms.txt` y `public/llms-full.txt`. No se editan a mano: se
  cambia el contenido y se vuelve a generar. Usan `src/lite.ts` (con GA4) y los estilos `.sp-*` de `lite.css`.
- **Indexación** (21-nov): Search Console con la propiedad de dominio `sc-domain:oceanindustries.com.co`
  (juan@oceanindustries.com.co, verificada por el TXT de Workspace), sitemap enviado e indexación pedida para las 8
  páginas. IndexNow: llave pública `public/<32 hex>.txt`; tras cada publicación, `node tools/indexnow.mjs`.
- **Home**: bloque `#servicios` y `#preguntas` (FAQ visible, con `FAQPage` en el JSON-LD) en el epílogo, trilingües.
- Prueba de las páginas: título ≤ 60, descripción ≤ 165, un H1, JSON-LD válido, sin desborde de 320 a 1440 px.
- Lighthouse móvil 20-nov (preview, SwiftShader): páginas de servicios 100/100/100/100; home accesibilidad, buenas
  prácticas y SEO 100 (el rendimiento de la home sin GPU no es representativo: la película va por WebGL).

## Antes de tocar nada
1. Lee `DESIGN.md` (el sistema v3), `docs/v3/CONCEPTO.md`, `docs/v3/ARQUITECTURA.md`, `docs/plan-v3.md` («Decisiones
   de Juan») y el brain (`brain/proyectos/ocean-industries-web.md`).
2. `npm install && npm run typecheck && npm run build` debe pasar limpio.
3. Producción manda: `curl -sI https://www.oceanindustries.com.co/` antes de afirmar qué está publicado.

## Reglas
- **Producción solo con visto bueno de Juan**: `main` es lo publicado. La v3 vive en `v3`; cada paquete en su rama
  `v3-<paquete>` (página: `v3-pagina`; mundo: `v3-maqueta`; intro: `v3-intro`), con commit y push al avanzar.
- **La marca sale de `marca/v3/` y no se redibuja** (Juan, 18-nov): `logo-sin-r.svg` en la barra, `logo.svg` (OCEAN®,
  registrada) en el pie, `simbolo-simetrico.svg` el símbolo. El build los pone en línea con `<!--LOGO:clase-->`,
  `<!--LOGO_R:clase-->` y `<!--SIMBOLO:clase-->` (`vite.config.ts`). Favicon, íconos y `og.jpg` salen de
  `tools/medios_pagina.py` (el símbolo simétrico en el lienzo de `simbolo-cuadrado.svg`; el og sobre M1a).
- **Nombre**: OCEAN en títulos, barra, textos, agente y redes; «Ocean Industries» solo como nombre legal (pie,
  `/privacidad`, JSON-LD `legalName`).
- **Monocromo tipo Tesla**: tokens `--space #03060C`, `--abyss #06141D`, `--slate #2B404F`, `--haze #6E8193`,
  `--mist #B2C0CC`, `--snow #E0E7ED`, `--white #FFFFFF`. Sin verde ni azul. La acción principal es el único blanco puro
  (botón blanco con texto abisal; sobre la nieve se invierte a abisal con texto blanco); la secundaria, contorno fino.
  `--haze` nunca sobre `--slate` ni sobre `--snow`. Pares medidos en `DESIGN.md`.
- **Gramática de las escenas por tono y forma**: persona = nieve sólida; IA = línea fina `--mist` de 1 px sin relleno;
  resultado = blanco pleno que se enciende (`.chip--ok`, destello `lit`). Los datos de las escenas son de ejemplo y lo dicen.
- **Geist** variable servida propia (`src/styles/fonts.css`, solo latin + latin-ext; el latín se precarga). Titulares
  600 a −0,035 em; etiquetas en mayúsculas a 0,24 em; texto 400 a 17–18 px, interlineado 1,6. Una sola familia.
- **Grano de película** sobre todo: `.grain` con `public/v3/grano.png` (la tesela de la intro, `tools/grano.mjs`),
  `soft-light` al 0,06. Sin `backdrop-filter`.
- **Una sola gramática de entrada** (`src/v3/reveal.ts`): titulares `[data-reveal]` por líneas (`.ln > span`) que suben
  desde su máscara mientras la interletra se asienta; lo secundario `[data-rv]` 120 ms después con un barrido de luz
  (`.rv-sweep`); cifras `[data-count]` que cuentan. Web Animations + IntersectionObserver. Nada de fade-up genérico.
  El estado oculto solo existe con `html.js` y movimiento; si el JS no llega, `rv-safety` lo muestra a los 3,6 s.
  Botones: reflejo al pasar el puntero (solo dentro de `@media (hover: hover)`) y hundimiento de 1 px al presionar.
- **El mundo y la intro se consumen solo por API** (`src/v3/bridge.ts`, con `import.meta.glob` + stubs en
  `src/v3/stubs.ts`): `mountWorld({ canvas, sections })` → `{ dispose }` y `shouldRunIntro()` / `runIntro({ dock })`.
  La página no toca `src/world/` ni `src/intro-v3/`. Mientras `src/world/plates.ts` no exista, el stub deja la versión
  quieta; al integrarlo entra solo, sin tocar la página. El mundo se pide en `whenCalm()` (después del primer pintado),
  nunca con movimiento reducido, ahorro de datos o 2G, ni precargado.
- **Placas de respaldo**: cada `[data-tramo]` trae su `<!--PLACA:nombre-->` (vertical en pantallas altas, 16:9 en las
  demás; AVIF + WebP en `public/v3/pagina/`). Con el mundo montado se esconden (`html.has-world`). La de la portada va
  con prioridad; la del satélite no invade la primera pantalla (si no, es el LCP y perezosa).
- **La intro de marca**: abre a petición desde el pie (`?intro=1`; QA con `?qa=intro`). El recorrido normal abre con la
  portada a sangre. Si toca, `html.intro-due` muestra el velo. `[data-intro-dock]` es el logotipo de la barra.
- **La E son tres horizontes**: `.horizon` (las barras de la E de `logo.svg`) quieta al borde izquierdo en el computador;
  el tramo en el centro de la pantalla enciende su barra (`data-horizon` 1–3; la cumbre, 4 = las tres).
- **Capa premium v6** (`src/v6/premium.ts` + `src/styles/v6-premium.css`, 21-nov): botones magnéticos (propiedad CSS `translate`, ±6 px), luz que sigue al puntero (`--mx/--my`), texto que rueda (`.btn__lbl`, sobrevive al cambio de idioma), onda al presionar, reflejo lento en las tres acciones principales, foco de luz en filas, casos y preguntas (`--sx/--sy`), entradas del epílogo por `data-p` (title, sweep, row, case, rise; solo con `html.p-ready`), preguntas que abren con altura animada y anillo de cursor (solo puntero fino). Con movimiento reducido solo queda el envoltorio de las etiquetas.
- **v6: todo es oscuro.** El epílogo va sobre el fondo del mar (`.epi--fondo`); `[data-light]`/`html.nav-light` quedan en
  el sistema pero la home ya no los usa. Al terminar la película la telemetría se apaga (`html.film-past`).
- **Pausar el movimiento** (WCAG 2.2.2): controles en la barra y el pie con el mundo real; suelta el mundo, deja las placas y se
  recuerda (`ocean-motion-paused`).
- **CSP**: el script de arranque va por hash en `vercel.json`; si cambia, el build falla y da el hash nuevo. Wompi
  necesita `https://checkout.wompi.co` en `script-src`.
- **Pagos**: la tarjeta nunca toca a OCEAN (widget de Wompi); la firma sale de `/api/pago-wompi`; el regreso de Wompi no
  confirma nada (lo confirma el webhook). No se hacen pagos reales en pruebas.
- **El agente de la web** (`/api/agente`, n8n) no se prueba con mensajes reales: en `vite`/`vite preview` responde un
  simulado.
- **Analítica**: GA4 solo mide en `oceanindustries.com.co` (ni vistas previas, ni local, ni `?qa`).
- **Agenda**: Cal.com en oscuro (v8, todo es oscuro) con marco de cabina; en el teléfono (≤ 760 px) se abre en su página; en el computador va incrustado.
- **Barra**: enlaces desde 1081 px; el menú desde 1080 px hacia abajo. «Habla con OCEAN» solo en el computador.
- **Sonido v3** (`src/v3/SONIDO.md`): cero audio hasta el primer clic o toque (nunca una tecla, formulario, idioma o «Saltar intro») o el botón de la barra; motor `sound.ts` por import dinámico, ambientes por tramo con paso bajo bajo el agua, efectos en los cruces; se calla con el chat o un reel con sonido; ahorro de datos = apagado. Audio en `public/v3/audio/` (`node tools/audio.mjs`); `node qa/sonido.cjs`.
- Honestidad: nada de cifras, clientes, logos ni testimonios que no estén aprobados (48 h, 24/7, 11 s y los casos:
  Súper Machi, Sancho, Outstanding, Naidikó, Álvaro Arroyo, y los productos METIQ y Pleamar). **Desde la v17 (Juan,
  10-dic-2026) la web de Qora y la de Humberto Garcés son desarrollos de OCEAN y entran como trabajos** (reemplaza la regla
  de la v15 «Humberto Garcés y Qora salen de la web»); Qora se describe solo como «firma de tecnología e ingeniería en
  Washington, D. C.», sin alianza ni vínculo societario. METIQ es de OCEAN. Lo que se muestra en la v17 sale de
  `content/v17/obras.json` (`aprobado: si`, con su `nota`). Súper Machi y Sancho, lanzadas y aprobadas
  por el restaurante (20-nov), llevan enlace; las capturas de los casos van en `public/v3/casos/` (1440×756, WebP).
  Los paisajes son ilustraciones con IA y el pie lo dice.
- Sin secretos en el repo. Commits con identidad `oceanagencycol-stack <oceanagencycol@gmail.com>`.

## Dónde está cada cosa
`index.html` (la página, siete tramos) · `privacidad.html` · `404.html` · `src/main.ts` (arranque) · `src/v3/`
(`bridge.ts` mundo e intro por API, `stubs.ts`, `reveal.ts` la entrada, `chrome.ts` la barra y la E) ·
`src/intro-v3/` (la intro, paquete propio) · `src/ui/` (idioma, WhatsApp, menú, escenas, Valeria, el chat, pagos, reels,
agenda, analítica) · `src/styles/` (`fonts.css`, `v3.css` el sistema, `demos.css` las escenas, `lite.css` 404 y
privacidad) · `api/` (agente, firma de Wompi, reels) · `public/v3/` (placas, grano) · `tools/medios_pagina.py` (placas,
íconos, og) · `qa/`. La v2 (`src/three/`, `src/intro/`, `dev-stage.html`) queda en el repo sin importarse.

## QA (con `npm run build && npx vite preview --port 4175`)
- `node qa/shoot.cjs http://localhost:4175/ <carpeta> both [--lang=en|pt] [--world] [--full]`: cada tramo en escritorio
  1440×900 y teléfono 390×844, consola, red, desborde y que todo haya entrado. Termina en «sin problemas».
- `node qa/flujos-v5.cjs http://localhost:4175/`: los recorridos de la v5: idioma y WhatsApp, rótulos de la película
  en su tramo, chat simulado, servicios y preguntas, los siete casos con enlace y captura, Valeria (de ejemplo), reels,
  Cal.com, barra clara, pagos sin pagar, pie, índice del teléfono, movimiento reducido, sin JS, 404, privacidad y una
  página de servicio. Termina en «todo en verde». (`qa/flows.cjs` es el de la v3: busca placas que la v5 no tiene.)
- `node qa/paginas-seo.cjs http://localhost:4175/`: servicios, `/en` y los bloques de la home (un H1, título y
  descripción, JSON-LD, desborde de 320 a 1440 px, consola, preguntas que abren, enlaces internos vivos). Termina en
  «páginas sin problemas».
- `node qa/overflow.cjs http://localhost:4175/`: nada se sale de 320 a 1440 px en ES/EN/PT («nada se sale de la pantalla»).
- `node qa/intro-pagina.cjs http://localhost:4175/ <carpeta>`: intro a petición, capturas en el tiempo.
- `node qa/intro-v3.cjs` (del paquete de la intro).
- Lighthouse móvil contra el preview (`CHROME_PATH` al Chromium de Playwright, `/opt/pw-browsers/.../chrome`):
  19-nov-2026, primera visita con intro, 7 corridas: rendimiento 93–99 (mediana 98); accesibilidad, buenas prácticas y
  SEO 100; LCP 2,0–2,4 s, TBT 30–250 ms, CLS 0. La tarea larga mayor es el análisis del HTML (≈ 150 ms, CSS en línea).
