# OCEAN web v17 · «Demo, no promesas» — plan de dirección

Rama `v17-demo` (sobre `main` 8ab7dfd). Producción solo con el visto bueno de Juan. Este documento es público (el repo
es público): no lleva estado comercial, precios internos, nombres del equipo ni credenciales.

Lámina de estilo para aprobar antes de construir: `docs/v17/lamina.html` y sus capturas `lamina-1440*.jpg`,
`lamina-390*.jpg`. Texto final ES/EN: `content/v17/*.mjs`. Medios: `docs/v17/MEDIOS.md`. Agentes en vivo:
`agente/v17/`. Paquetes: `docs/v17/paquetes/`.

---

## 1. Concepto

**Idea rectora: la web es la demostración.** OCEAN ya no describe servicios: muestra una tarea de negocio completa,
hecha por su tecnología, de principio a fin, en la primera pantalla. Cada sección responde con evidencia (una llamada
que suena, una escena que corre, la pantalla real de un prototipo) o con el estado honesto de lo que aún no está listo.

**La firma (una sola): la señal.** Una llamada de prueba entra a un negocio ficticio. Su onda cruza la página como un
horizonte: el tramo de la persona en blanco, el de la IA en cian. Debajo, la transcripción y lo que el sistema dejó
registrado: clasificación, registro en el CRM, cita y seguimiento. Cada fila se enciende cuando el sistema actúa.

- Sin sonido, la señal corre muda en bucle al entrar en vista, como vista previa.
- Al tocar «Escuchar» suena la llamada.
- Con «Hablar en vivo» (paquete P6) el visitante es quien llama. Un agente de voz atiende y la misma página se enciende
  con sus herramientas.

Todo lo demás está quieto o apenas acompaña. El fondo es el abismo del kit web de Ocean, en OCEAN Azul. Responde a la
envolvente de la voz y queda al servicio de la firma.

**La gramática de la señal (vale en toda la web):**

| Quién | Voz tipográfica | Color | Ejemplo |
|---|---|---|---|
| La persona | Instrument Serif itálica | blanco | «Mi vuelo llega tarde.» |
| La IA, OCEAN | Geist (900 en titulares, 500 en la llamada) | cian en la onda y en lo que se enciende | «Le agendo el traslado.» |
| El registro, el dato | Geist Mono | blanco sobre noche; cobalto sobre papel | `reserva 4471 · 9:40 p. m.` |
| Lo resuelto | estado | verde `#2F8F46`, solo como punto de «listo» | ● Listo |

La itálica del acento de cada titular es la voz humana de la frase, y nunca hay más de un acento por titular.

**Por qué gana a la v16 para las metas del GTM:**

| | v16 | v17 |
|---|---|---|
| Peso de la home en el teléfono | ≈ 48 MB | ≤ 1,0 MB antes de cualquier clic (máximo 1,5) |
| Altura de la home | ≈ 52 pantallas | ≈ 9 |
| H1 | vacío para quien lee el texto | real |
| Qué vende | servicios de agencia | dos productos, AI FrontDesk y Business OS, con su estado |
| Demo | no había | la llamada suena en la portada; la demo de 15 min es la llamada a la acción |
| Casos | de clientes que salen de la web por decisión de Juan (9-dic) | evidencia propia y estados honestos |
| Juan Cuero | no aparecía | abre la conversación |
| OCEAN LAB | no había | página propia y formulario |
| Captura de solicitudes | no llegaban al CRM | llegan al CRM (`/api/lead`) |
| Captación | en una sola URL | páginas de captación por idioma para los correos (Miami) y los anuncios (Cartagena) |

## 2. Decisiones y su porqué

1. **Content-first según el kit web de Ocean** (`brain/proyectos/web-inmersiva`, rama `assets/web-lab` @ `feedd50`).
   DOM semántico completo y un solo lienzo fijo detrás, con presets por sección, tiers 0–3 y reduced motion en CSS y en
   JS. El tier 0 es CSS. El kit se **copia** a `src/lab/` con su README de origen (es código propio de Ocean); nada de
   Qora.
   - Por qué: hay contenido, SEO y venta, y más de seis secciones (tabla del kit).
   - La v16 era canvas-first: 52 pantallas sin texto.
2. **El lienzo es acompañamiento, no héroe.** El abismo (2 draws) solo se ve a través de las secciones de noche; el papel
   y el cobalto son opacos. El bucle duerme si no hay una sección de noche en vista.
   - three.js entra después de pintar y con el hilo libre, nunca en el primer JS.
   - Solo en tier ≥ 1: nunca con ahorro de datos, 2G/3G, memoria < 4 GB ni GPU de software.
   - Por qué: el tráfico de Meta llega por teléfono, y la v2 bajó de Lighthouse 99 a 87 al precargar three.js.
3. **La llamada grabada es la base y la demo en vivo es la cima.**
   - La grabada funciona sin micrófono, sin JS (la transcripción completa es HTML), en el teléfono y para buscadores.
   - La de vivo va detrás de `OCEAN_DEMO_VIVO=1`. En Preview se enciende ya; en Production, cuando Juan lo apruebe,
     porque gasta créditos por minuto.
4. **URLs propias por idioma, sin nombres de producto.**
   - Rutas: `/recepcionista-ia`, `/en/ai-receptionist`, `/software-a-la-medida`, `/en/custom-software`.
   - Por qué: el nombre del producto puede cambiar (§12), y las URL con el término de búsqueda posicionan
     mejor.
   - El portugués sale: no está en el plan y duplicaba el DOM (`data-pt`).
5. **Captación: los cuatro campos del plan → agenda inmediata.**
   - Campos: empresa, cargo, problema y horizonte.
   - El dato llega al CRM por `/api/lead`, una función de Vercel que reenvía a `LEAD_WEBHOOK_URL`. Sin esa variable,
     la web funciona igual.
   - Justificación: la regla del GTM pide que toda solicitud quede en el CRM, y quien llena el formulario pero no
     agenda se perdería.
   - Sin JS, el formulario es un `GET` a Cal.com con las respuestas en la URL.
6. **WhatsApp es el canal conversacional** (Valeria vive ahí, con el CRM). El chat flotante de la web (`/api/agente`)
   sale de la interfaz; la función queda intacta (decisión reversible).
7. **`/trabajo` sale con redirección temporal (302) a la home.** Sin los clientes que salen de la web por decisión de
   Juan (9-dic), el mapa se queda con tres proyectos en Colombia y el cruce a Miami pierde sentido. El código queda
   (`src/trabajo/`). Puede volver como mapa de demos cuando haya pilotos de OCEAN LAB autorizados.
8. **`/servicios/*` redirigen (301)** a la solución más cercana o a la home. Los pagos pasan a `/pagos` y `/en/payments`.
9. **El Gadget no se inventa.** Se muestra su interfaz real, el firmware v0.0.3 capturado de su simulador de
   escritorio, que corre el mismo código de la pantalla (`public/v17/lab/og001-agente.webp`), con «Prototipo · no está
   a la venta».
   - `og001-ui-layout.svg` no se usa: es un estudio de diseño que dice «NOT TO SCALE · DEMO · LOGO PENDING» y tiene
     otra paleta.
   - No se genera una foto del taller.
10. **Cifras: solo con fuente y fecha a la vista.** La única que entra es la de Invoca (julio de 2026: el 52 % de las
    llamadas a servicios del hogar las atendió una persona), en las páginas de AI FrontDesk. Su dato de HVAC (34 %) solo
    está en un gráfico: no se usa hasta verificarlo.

## 3. Mapa de páginas y redirecciones

| Página | ES | EN | Contenido | Señal (escenarios) |
|---|---|---|---|---|
| Home | `/` | `/en` | 8 secciones (§4) | ES: `cartagena-hotel`, `miami-hvac-es` · EN: `miami-hvac-en` |
| AI FrontDesk | `/recepcionista-ia` | `/en/ai-receptionist` | portada + señal, qué hace, dato con fuente (Invoca), foto, qué no hace, se conecta, para quién, proceso, preguntas, formulario | igual que la home |
| Business OS | `/software-a-la-medida` | `/en/custom-software` | portada + escena, qué construimos, foto, cómo se vende, para quién, proceso, preguntas, formulario | `bos-cartagena` · `bos-miami` |
| OCEAN LAB | `/lab` | `/en/lab` | 10 → 2, cómo funciona, quién, qué no es, preguntas, formulario (`producto=lab`) | — |
| Pagos | `/pagos` | `/en/payments` | Wompi (`src/ui/pay.ts`) | — |
| Privacidad | `/privacidad` | (sección EN en la misma página) | `content/v17/privacidad.mjs` | — |
| 404 | (cualquier ruta) | bilingüe | `comun.e404` | — |

- Atajo para correos y anuncios: `?demo=miami` o `?demo=cartagena` elige el escenario.
- `#escuchar` lleva el foco al botón de la señal.

**Redirecciones** (`vercel.json`, desde `REDIRECCIONES` de `content/v17/sitio.mjs`):

| De | A | Tipo |
|---|---|---|
| `/servicios` | `/` | 301 |
| `/servicios/agentes-de-ia` | `/recepcionista-ia` | 301 |
| `/servicios/desarrollo-de-software-a-la-medida` | `/software-a-la-medida` | 301 |
| `/servicios/automatizacion-de-procesos` | `/software-a-la-medida` | 301 |
| `/servicios/desarrollo-web` | `/` | 301 |
| `/servicios/contenido-y-pauta` | `/` | 301 |
| `/trabajo` | `/` | 302 |

- `/#pay` y `/#book`, que eran anclas viejas: un script mínimo de la home los manda a `/pagos` y `#agenda`.
- Salen del build: `index.html` (v16), `en.html`, `servicios.html`, `servicios/`, `trabajo.html` y las páginas `dev-*`.
  Siguen en la historia de git y en `main`.
- Salen de `public/` las capturas de clientes que ya no están en la web y de marcas separadas:
  - `public/trabajo/{supermachi,supermachimenu,sancho,outstanding,pleamar}-*`
  - `public/v10/proof/{supermachi,outstanding}.webp`
  - `public/v3/casos/{supermachi,sancho,outstanding,qora,humberto}.webp`

## 4. La home (y los tipos de bloque)

Tipos de bloque de la skill `ocean-diseno-moderno` v4, adaptados a la web. Nunca hay dos iguales seguidos, y cada
sección tiene un solo héroe. Las secciones de papel no van seguidas.

| # | id | Sección | Tipo | Superficie | Héroe | Recursos (≤ 3) |
|---|---|---|---|---|---|---|
| 1 | `inicio` | Portada + la señal | A* portada-demo | noche + abismo | la llamada (onda, transcripción, registro) | titular, señal, botón |
| 2 | `soluciones` | Hoy vendemos dos cosas | H mitad y mitad ×2 | papel | la cita en serif de la llamada (AI FrontDesk) y la escena en un bloque negro (Business OS) | cita, ficha, escena |
| 3 | `proceso` | Primero lo ves funcionar | I plan | noche + abismo | la línea de 5 pasos que se llena con el scroll | línea, pasos, nota |
| 4 | `oceanlab` | 10 empresas, 10 diagnósticos | F campo de color | cobalto | el «10» y los puntos 10 → 2 | cifra, gráfica, botón |
| 5 | `juan` | Hola, soy Juan | J carta | papel | el saludo en serif | carta, firma, (foto real cuando exista) |
| 6 | `laboratorio` | Lo que estamos construyendo | C lectura | pizarra + abismo hondo | la pantalla real del OG-001 | imagen, dos filas de estado |
| 7 | `preguntas` | Preguntas | C lectura | papel | el titular y la lista (`<details>` nativo) | lista |
| 8 | `agenda` | Mira el sistema funcionar | K cierre | noche + abismo | el titular gigante | titular, formulario, canales |
| — | — | Pie | contraportada | negro | OCEAN® a lo ancho | logo, enlaces |

- Color fuerte o imagen: 6 de 8 secciones. Papel: 3, nunca seguidas.
- Palabras de la home: ≈ 760 en ES y ≈ 750 en EN, más la transcripción.
- La home no lleva fotos generadas: la evidencia es la señal y la pantalla real. Las fotos ilustrativas van en las
  páginas de producto (tipo G, franja a sangre).
- Contacto visible en cada pantalla: la barra fija con «Agenda una demostración» (en el teléfono, «Agenda»).
  `qa/v17/recorrido.cjs` lo mide por parada, con `elementFromPoint`.

## 5. Copy

Final en `content/v17/*.mjs`, ES y EN con las mismas claves (validado). Formato: cabecera de `content/v17/sitio.mjs`.

- `*texto*` es el acento en serif.
- `{frontdesk}` y similares son los nombres de producto de `PRODUCTO`.
- Las claves `…Min` solo se usan cuando la agenda tenga minutos.

Reglas:
- **Nadie reescribe el texto en el HTML.** Si un texto no cabe, el constructor lo reporta; no lo cambia por su cuenta.
- **El inglés es adaptado, no traducido.** H1 EN: «Watch the system work. *Then decide.*»; H1 ES (tesis del GTM):
  «Software e IA que se demuestran, *no se prometen.*».
- **Sin precios, clientes ni testimonios.**
- **Lo de ejemplo lo dice:**
  - La llamada: «Llamada simulada con voces sintéticas. El negocio, las personas y los datos son ficticios.»
  - La escena: «Escena de ejemplo…».
  - La demo en vivo: «Demo en vivo · negocio y datos ficticios», con aviso previo.
  - Las fotos: «Imagen ilustrativa».
- **No se promete «15 minutos»** hasta que exista ese evento en Cal.com (`AGENDA.minutos`).
- **Cumplimiento:**
  - El asistente se presenta como asistente virtual en su primera línea.
  - Antes del micrófono va un aviso: IA, datos ficticios, no compartir datos, procesado por ElevenLabs, enlace a
    privacidad.
  - Florida (Fla. Stat. 934.03, consentimiento de todas las partes para grabar) se trata en las preguntas de
    AI FrontDesk, sin dar asesoría legal.
- Persuasión sin presión (skills `ocean-neuro` / `ocean-persuasion`): el «Luego decides» y la invitación de Juan son
  BYAF; no hay urgencia falsa (el LAB dice «diez», sin contador).

## 6. Sistema visual

**Tokens** (valores medidos con WCAG el 9-dic; la lámina los usa tal cual):

| Token | Hex | Uso | Contraste medido |
|---|---|---|---|
| `--black` | `#05080B` | noche, base, tinta sobre papel | blanco 20,1 · papel 18,2 |
| `--slate` | `#0E1A24` | pizarra, profundidad | blanco 17,6 |
| `--cobalt` | `#0B2CB1` | campo de color, enlaces sobre papel | blanco 10,5 · en papel 9,5 |
| `--azul` | `#1951FC` | **solo fondo** de la acción principal | blanco sobre azul 5,8 · azul sobre noche 3,5 (borde ≥ 3, nunca texto) |
| `--cyan` | `#00B4F0` | la IA, la señal, lo que se enciende, foco sobre noche | en noche 8,4 · pizarra 7,4 · en cobalto 4,4 (solo grande o no textual) · **nunca sobre papel** (2,2) |
| `--white` | `#FFFFFF` | texto en noche y cobalto, la persona | — |
| `--paper` | `#F1F4F7` | lectura | — |
| `--glass-5` | `#CBE9FD` | acento y texto 2.º sobre cobalto | 8,3 en cobalto |
| `--mist` | `#A3B1BF` | texto 2.º sobre noche, pizarra y cobalto | 9,2 · 8,1 · 4,8 |
| `--haze` | `#7F8E9D` | rótulos y tiempos sobre noche y pizarra | 6,0 · 5,3 (nunca en cobalto: 3,1) |
| `--ink-2` / `--ink-3` | `#4A5866` / `#5E6B78` | texto 2.º / rótulos sobre papel | 6,6 / 4,9 |
| `--ok` | `#2F8F46` | punto de «listo», nunca texto chico | 4,9 en noche |
| líneas | `rgba(255,255,255,.13)` / `rgba(5,8,11,.16)` | filetes en noche / papel | decorativas |

- Foco: 2 px; cian en noche, cobalto en papel, blanco en cobalto; `outline-offset` de 3 px.
- Bordes de campos de formulario: ≥ 3:1 (`--haze` en noche, `--ink-3` en papel).

**Tipografía** (máximo tres familias, servidas propias):
- Geist variable, latín 29 KB, precargada.
- Instrument Serif itálica, latín 22 KB, precargada porque está en el H1. Paquete `@fontsource/instrument-serif` 5.3.1.
- Geist Mono variable, latín 23 KB. Paquete `@fontsource-variable/geist-mono` 5.3.1.

| Rol | Tamaño | Detalle |
|---|---|---|
| H1 | `clamp(44px, 6.6vw, 104px)` / 0,92 | Geist 900, −0,035 em, `text-wrap: balance` |
| H2 | `clamp(34px, 4.4vw, 68px)` / 0,98 | — |
| H3 | `clamp(30px, 3.3vw, 48px)` | — |
| Cifra héroe | `clamp(64px, 7.8vw, 124px)` | — |
| Cita serif | `clamp(30px, 3.8vw, 56px)` / 1,06 | — |
| Acento `.ac` | 1,06 em | Instrument Serif itálica 400 |
| Entradilla | `clamp(17px, 1.4vw, 21px)` / 1,45 | — |
| Texto | 17 px (18 desde 1024) / 1,6 | ≤ 64 caracteres |
| Mono | 13 px | `tabular-nums`, en minúscula de oración |

- Mono = dato: horas, referencias y estados. No se usa para rotular secciones; las secciones no llevan antetítulo.

**Retícula:** 12 columnas, máximo 1440, margen `clamp(20px, 3.9vw, 56px)`, medianil 24 px. Secciones con
`padding-block: clamp(72px, 9vw, 140px)`.

**Forma:**
- Bloques a sangre de esquina recta.
- Botones de 52 px (40 en la barra), radio 2 px.
- Sin tarjetas redondeadas, píldoras, sombras, brillos, `backdrop-filter`, números fantasma ni íconos de stock.
- Las pestañas de escenario se subrayan; no son píldoras.

**Materia:**
- Grano fino (`public/v3/grano.png`, `soft-light` al 0,07) solo en las secciones de noche.
- El abismo, en los tiers ≥ 1.
- Fotografía documental solo en las páginas de producto: gradación OCEAN Azul y degradado horneado.

**Íconos:** solo los dibujados en línea en el sprite propio (flecha, play/pausa, micrófono, WhatsApp oficial). Nada de
emojis.

## 7. Motion

Regla del kit: una firma, el resto quieto. Todo lo que se mueve informa un cambio de estado o una secuencia.

| Qué | Por qué informa | Cómo | Reduced motion / tier 0 |
|---|---|---|---|
| La señal: onda, transcripción y registro | es la demo | onda: capa cian/blanca recortada por el tiempo del audio o del reloj de la vista previa. Línea nueva: 8 px + opacidad, 240 ms. Fila: el valor se escribe a 18 ms por carácter (máx. 600 ms) con un filete cian y pasa a «listo» | sin vista previa automática; estado final quieto; el audio igual se puede escuchar |
| Vista previa muda | mostrar sin pedir nada | al entrar en vista (IO 0,4); 3 vueltas máx. y queda en el final; se pausa fuera de vista y con la pestaña oculta; botón de pausa (WCAG 2.2.2) | no corre |
| Titulares H1/H2 | entrada de lectura | revelado del bloque con máscara (`clip-path` + 12 px), 700 ms `cubic-bezier(.19,1,.22,1)`, una vez | visibles desde el primer cuadro |
| Proceso | avance | filete cian ligado al scroll (`animation-timeline: view()`, respaldo con IO); el paso alcanzado pasa de `--mist` a blanco | línea completa |
| OCEAN LAB | 10 → 2 | los diez anillos y, a 300 ms, los dos puntos se llenan | estado final |
| Abismo | profundidad por sección y eco de la voz | presets por sección (tinte, haces, bruma); transición de 1,2 s; uniforme `uVoz` con la envolvente (techo +30 %) | tier 0: degradado CSS (el de la lámina) |
| Entre páginas | continuidad | `@view-transition { navigation: auto }` (180 ms); el logotipo con `view-transition-name` | apagado |
| Botones | respuesta | hover: el azul se aclara y la flecha avanza 3 px; `active`: 1 px abajo | — |

- Sin Lenis ni scroll suavizado: el scroll nativo es mejor para leer y para la accesibilidad.
- Sin GSAP en el primer JS.
- Pausa global: «Pausar el movimiento» en el pie (`ocean-motion-paused` en `localStorage`) detiene la vista previa y el
  abismo.
- Sonido:
  - Cero audio antes de un gesto. El botón de la señal es el control, con silencio aparte.
  - El diseño sonoro es el timbre del país, las dos voces y el filtro de línea en quien llama.
  - No hay tics, música ambiente ni efectos de interfaz: la firma es la voz.

## 8. Rendimiento (presupuestos v17, más estrictos que los del kit content-first)

| | Home y producto, teléfono (Moto G Power, 4G lento) | Escritorio |
|---|---|---|
| JS antes de `load` (gzip) | ≤ 60 KB | ≤ 60 KB |
| Trozo del lienzo (three + abismo, gzip; después de `load` + reposo, tier ≥ 1) | ≤ 220 KB | ≤ 220 KB |
| HTML + CSS en línea (gzip) | ≤ 45 KB | ≤ 45 KB |
| Fuentes | ≤ 80 KB | ≤ 80 KB |
| Primera etapa sin clic (todo lo que baja hasta el fondo) | objetivo ≤ 1,0 MB · tope 1,5 MB | ≤ 1,5 MB |
| Producto: foto ilustrativa | ≤ 60 KB (640) | ≤ 140 KB (1280) |
| Producto: bucle de video (solo en vista, 4G, sin ahorro de datos) | fuera de la primera etapa · ≤ 700 KB | igual |
| Audio de la llamada (solo al tocar «Escuchar») | ≤ 300 KB | — |
| Draws / pasadas por cuadro | ≤ 6 / ≤ 4 | igual |
| LCP / CLS / TBT (Lighthouse móvil) | ≤ 2,0 s / ≤ 0,02 / ≤ 150 ms | — |
| Lighthouse | rendimiento ≥ 90; accesibilidad, buenas prácticas y SEO 100 | — |
| Consola | 0 errores, 0 violaciones de CSP | — |

Lo pesado entra después de un clic: la agenda de Cal.com (`embed.js`), el SDK de ElevenLabs y el widget de Wompi.
`qa/v17/auditoria.mjs` (adaptado de `tools/audit.mjs` del kit) y `qa/v17/peso.cjs` los miden y fallan con código ≠ 0.

## 9. La señal y la demo en vivo

- **Guiones:** `content/v17/escenarios.mjs`.
  - Tres llamadas de 43–45 s: `cartagena-hotel` (ES), `miami-hvac-en` (EN) y `miami-hvac-es` (ES de Miami).
  - Dos escenas de Business OS de 20 s, sin audio: `bos-cartagena` y `bos-miami`.
  - Los negocios son ficticios y se buscaron el 9-dic; las escenas no nombran empresa.
  - El asistente nunca diagnostica ni da precios; prioriza, agenda y avisa.
- **Audio:** ya está generado (9-dic; MEDIOS §2) y los guiones quedan **congelados**: cambiar una línea obliga a
  regenerarla.
  - Voces `eleven_v4`, una toma por línea, verificadas con faster-whisper contra el guion.
  - El montaje es `tools/v17/llamada.py`, del despacho:
    - timbre del país sintetizado (CO 425 Hz; EE. UU. 440 + 480 Hz) de 0,3 a 1,5 s, y la primera línea a los 1,9 s;
    - las pausas del guion;
    - filtro de línea telefónica (300–3400 Hz) solo en quien llama;
    - −16 LUFS y AAC mono a 48 kb/s.
  - Archivos: `public/v17/demo/<id>.m4a` (45,4 s / 265 KB, 44,3 s / 256 KB, 48,1 s / 282 KB) y
    `content/v17/tiempos/<id>.json` con:
    - `lines[] {id, who: 'ai'|'caller', start, end, text}`;
    - `cues[] {id, t}`, que encienden cada paso;
    - `ring`;
    - `envelope {fps: 30, data: 0–100}`, que dibuja la onda y alimenta la vista previa muda sin decodificar el audio.
  - El build lee esos JSON; si falta uno, estima los tiempos.
- **HTML:** la señal se renderiza en el build con la transcripción completa y el registro en su estado final, de modo
  que sin JS se lee todo. Con JS, el motor oculta lo futuro solo visualmente: lo dicho sigue en el árbol de
  accesibilidad y no hay `aria-live` encima del audio.
- **Contrato entre paquetes** (`src/v17/contratos.ts`, lo crea P0):
  - Instancias `Senal` con: `modo('grabada'|'vivo'|'reposo')`, `limpiar()`, `linea(quien, texto, final)`,
    `paso(id, valor)` y `nivel(quien, v)`.
  - Un bus de eventos `senal:montada`, `senal:envolvente {nivel, quien}`, `senal:estado`, `vivo:estado`,
    `lead:enviado`.
  - La señal grabada emite la envolvente con un `AnalyserNode` sobre el `<audio>` (mismo origen).
  - La de vivo la emite con `getOutputByteFrequencyData` y `getInputByteFrequencyData` del SDK.
  - El abismo la escucha.
- **Demo en vivo (P6):**
  - Agentes en `agente/v17/`, que crea el despacho: hotel ES, y HVAC en EN con ES por preset de idioma.
  - Cuatro herramientas de cliente (`classify_request`, `log_crm_record`, `book_appointment`, `send_summary`) y una
    quinta (`highlight_booking`). Solo cambian la pantalla: no se confía en ellas y nada de lo que digan llega al CRM.
  - SDK `@elevenlabs/client` 1.27.0, importado dinámico al pulsar.
  - Worklets servidos propios (`?url`), sin `blob:`.
  - Conexión `websocket`, la probada. Si se elige WebRTC, P6 mide qué hosts de LiveKit hacen falta y lo reporta.
  - Autenticación por token de conversación desde `GET /api/voz-token` (`ELEVENLABS_API_KEY` en Vercel, límite por IP,
    tope diario).
  - Tope de 150 s por conversación y 3 por navegador al día. Texto alterno sin micrófono (`sendUserMessage`).

## 10. Paquetes, dueños y orden

Cada paquete trabaja en su rama `v17-<paquete>` y su worktree, y se fusiona a `v17-demo`.

- Dos paquetes nunca comparten archivo. P0 crea vacíos los archivos de los demás para que el build pase; desde la fusión
  de P0, cada uno es de su dueño.
- El HTML de las páginas **se genera** en el build (`tools/v17/build.mjs`, dentro de Vite) y está en `.gitignore`: así
  ningún paquete lo commitea y no hay choques.

| Paquete | Modelo | Depende de | Dueño de |
|---|---|---|---|
| **P0 · Fundación** (primero) | opus | — | `vite.config.ts`, `vercel.json`, `package.json`/lock, `.gitignore`, `tsconfig.json`, `CLAUDE.md`, `DESIGN.md`, `tools/v17/{build,html,layout}.mjs`, `tools/v17/paginas/legales.mjs`, `content/v17/{sitio,comun}.mjs`, `src/v17/{main,contratos}.ts`, `src/v17/base/*`, `src/styles/{v17-base,v17-fuentes}.css`, `src/lab/**` y `tools/lab/**` (kit), `qa/v17/{servir.mjs,recorrido.cjs,peso.cjs,redirecciones.mjs,honestidad.mjs,auditoria.mjs,presupuestos.json}`, borrados del §3 |
| **P1 · La señal** | opus | P0 | `tools/v17/senal.mjs`, `tools/v17/llamada.py` (del despacho), `content/v17/{demo,escenarios}.mjs`, `content/v17/tiempos/*`, `src/v17/senal/*`, `src/styles/v17-senal.css`, `public/v17/demo/*`, `qa/v17/senal.cjs` |
| **P2 · Home y LAB** | opus | P0 (contratos de P1 y P4) | `tools/v17/paginas/{home,lab}.mjs`, `tools/v17/secciones/*`, `content/v17/{home,lab}.mjs`, `src/v17/secciones/*`, `src/styles/v17-secciones.css`, `public/v17/lab/*`, `qa/v17/secciones.cjs` |
| **P3 · Producto, pagos, SEO y fotos** | sonnet | P0 (contratos de P1, P2 y P4) | `tools/v17/paginas/{producto,pagos}.mjs`, `tools/v17/{seo,fotos,og}.mjs`, `content/v17/{producto,pagos,seo}.mjs`, `src/v17/{pagos,foto}.ts`, `src/styles/v17-producto.css`, `public/v17/{img,loop,og}/*`, `media/v17/fotos/**`, `qa/v17/paginas.cjs` |
| **P4 · Captación** | opus | P0 | `tools/v17/form.mjs`, `content/v17/{form,privacidad}.mjs`, `src/v17/lead/*`, `src/styles/v17-form.css`, `api/lead.js`, `qa/v17/{captacion.cjs,api-lead.mjs}` |
| **P5 · El abismo** | opus | P0 (contrato de envolvente) | `src/v17/abismo/*`, `src/styles/v17-abismo.css`, `qa/v17/abismo.cjs` |
| **P6 · En vivo** | opus | P0 (contrato `Senal`) | `src/v17/vivo/*`, `src/styles/v17-vivo.css`, `content/v17/vivo.mjs`, `api/voz-token.js`, `agente/v17/**`, `qa/v17/vivo.cjs` |
| **P7 · Verificación independiente** (al final) | opus | todos | `docs/v17/VERIFICACION.md`, `qa/v17/verificacion/**` |

**Orden:**
1. P0 se fusiona primero.
2. P1–P6 corren en paralelo y se fusionan en cualquier orden (no comparten archivos).
3. P7 verifica `v17-demo` integrada.
4. Los arreglos vuelven a su dueño.
5. Juan aprueba.

Ruta crítica del 10-dic: P0 → P1, P2, P3, P4. P5 y P6 no la bloquean: sin el abismo queda el degradado CSS (tier 0),
y sin la demo en vivo queda la grabada.

Los medios (MEDIOS.md) los genera el despacho mientras corre P0. Las llamadas ya están hechas (el despacho las copia a
`public/v17/demo/` y `content/v17/tiempos/` al fusionar P0). Las fotos bloquean solo las franjas de P3, que tienen versión
sin foto.

## 11. Verificación

Con `npm run build && node qa/v17/servir.mjs 4175` (sirve `dist/` como Vercel: URLs limpias, redirecciones,
cabeceras y CSP):

```bash
npm run typecheck && npm run build
node qa/v17/recorrido.cjs http://localhost:4175   # rutas ES/EN · 1440×900, 1210×653, 390×844 · consola y CSP · un H1 · desborde 320–1440 · contacto visible por parada · sin JS · reduced motion · ?tier=0
node qa/v17/peso.cjs http://localhost:4175         # §8, por página, en teléfono
node qa/v17/auditoria.mjs http://localhost:4175    # draws, pasadas, LCP, CLS por sección (kit adaptado)
node qa/v17/redirecciones.mjs http://localhost:4175
node qa/v17/honestidad.mjs dist                    # sin clientes que salieron, sin Qora, sin precios ni PT; rótulos de simulación, ejemplo e ilustrativa presentes
node qa/v17/senal.cjs http://localhost:4175        # P1
node qa/v17/secciones.cjs http://localhost:4175    # P2
node qa/v17/paginas.cjs http://localhost:4175      # P3: SEO, hreflang recíproco, JSON-LD, sitemap, llms.txt, OG
node qa/v17/captacion.cjs http://localhost:4175 && node qa/v17/api-lead.mjs   # P4
node qa/v17/abismo.cjs http://localhost:4175       # P5
node qa/v17/vivo.cjs http://localhost:4175         # P6 (SDK simulado; la prueba pagada corta va aparte)
npx lighthouse http://localhost:4175/ --form-factor=mobile --chrome-path="$CHROME_PATH"
```

- P7 revisa además la hoja de contactos de cada página con las tres pruebas de la skill v4 (Word, IA, saturación).
- En el sandbox, SwiftShader da fps no representativos: los fps se miden en un Android real antes de producción
  (estándar del kit).

## 12. Riesgos

| Riesgo | Mitigación |
|---|---|
| El nombre «AI FrontDesk» puede tener un problema de marca en EE. UU. (Juan lo revisa) | el nombre vive en una constante; las URL y los títulos no lo llevan; Juan decide antes de invertir en Miami |
| 10-dic apretado: medios, evento de Cal.com, variables de Vercel | cada pieza tiene una versión sin ella (tiempos estimados, página sin foto, agenda vigente de 45 min, demo en vivo apagada) |
| La descarga de ElevenLabs está bloqueada por el proxy de la sesión | el despacho usa el método conocido (Chrome → subida de GitHub) o Juan descarga; las URL firmadas no van a ningún documento |
| La demo en vivo gasta créditos y puede abusarse | token por función, límite por IP, tope diario del agente, 150 s, 3 por navegador; apagada en Production hasta el visto bueno |
| Juan puede extrañar lo «inmersivo» de la v5–v16 | la inmersión la ponen la señal (suena, se puede hablar), el abismo y la tipografía; la película queda en `main` y en la historia |
| Fotos generadas con «look IA» | tres como máximo, revisión de manos, caras y letreros, gradación común, pie «Imagen ilustrativa»; si no pasan, la franja va sin foto |
| Caída de SEO por las redirecciones | 301 a la página equivalente; sitemap nuevo e IndexNow tras publicar |
| `import()` roto tras un deploy (gotcha 19 del kit) | los trozos perezosos (lienzo, SDK, agenda) recargan una vez si el build cambió (`meta ocean-build`) |

## 13. Lo que necesita Juan

1. **Nombre del producto principal en EE. UU.**: seguir con «AI FrontDesk» o cambiarlo; hoy es una línea de
   `PRODUCTO`.
2. **Evento de Cal.com «Demostración · 15 min»**:
   - Con preguntas de identificadores `empresa`, `cargo`, `problema` y `horizonte`.
   - Después de crearlo, poner su enlace en `AGENDA` y `minutos: 15`.
3. **Variables de Vercel**:
   - `LEAD_WEBHOOK_URL` y `LEAD_WEBHOOK_SECRET` (webhook de n8n hacia el CRM).
   - `ELEVENLABS_API_KEY` (Preview y Production).
   - `OCEAN_DEMO_VIVO=1`: en Preview ya; en Production cuando apruebe el gasto.
4. **Aprobar textos**:
   - La carta de Juan.
   - Si los diagnósticos del LAB tienen costo o no.
   - Si METIQ aparece en «En el laboratorio».
5. **Fotos reales** (nunca generadas):
   - Un retrato suyo para la carta.
   - Una foto del prototipo OG-001.
6. **Confirmar decisiones**:
   - `/trabajo` fuera, con redirección temporal.
   - El chat de la web fuera; WhatsApp como canal.
   - El portugués fuera.
7. **Datos legales de `/privacidad`**: razón social, NIT, dirección y correo, si los quiere publicar.
8. **Meta**: si la prueba lleva a un formulario instantáneo de Meta o a la web. Si es la web, decidir el píxel y el
   consentimiento.
9. **GA4**: marcar como eventos clave `generate_lead`, `booking_complete` y `live_demo_start`.
10. **Confirmar que la demostración de 15 minutos muestra el flujo en vivo** (llamada → CRM → agenda).
11. **Visto bueno para producción.** Después, correr `node tools/indexnow.mjs`.
