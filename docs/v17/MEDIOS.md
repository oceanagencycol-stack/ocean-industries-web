# Medios de la v17

Los genera el **despacho** (ElevenLabs, Higgsfield); los constructores no gastan créditos. Este documento es público:
los ID de voz y de agente son identificadores, no secretos; las URL firmadas de descarga **nunca** van aquí, ni en
commits ni en mensajes.

**Reglas:**
- Cada medio se gana su lugar: nada decorativo.
- Nunca se repite una generación para reintentar: una variante nueva es otra generación y se anota.
- Cada gasto va en `docs/elevenlabs.tsv` (y en `docs/higgsfield.tsv`).
- Ninguna persona generada se presenta como real; nada de caras identificables.
- Nunca se genera la cara ni la voz de Juan.
- El Gadget no se inventa.

**Estado al 9-dic:** las llamadas (§2) están hechas. Lo demás está por generar.

## 1. Lista y orden

| # | Pieza | Bloquea a | Prioridad | Estado |
|---|---|---|---|---|
| V1–V3 | Tres llamadas de prueba | P1 (audio final) | 10-dic | **hecho** (2.053 créditos de ElevenLabs) |
| A1–A2 | Agentes de la demo en vivo | P6 (prueba real) | 10-dic, detrás de la bandera | por crear |
| F1–F3 | Tres fotos ilustrativas | P3 (franjas de producto) | 10-dic, deseable | por generar |
| L1–L2 | Dos bucles de video | P3 (franjas, opcional) | después del 10-dic | opcional |
| G1 | Pantalla real del OG-001 | P2 | — | **hecho** (recorte real) |
| R1–R2 | Fotos reales: Juan y el prototipo | P2 | cuando Juan las mande | pendiente de Juan |
| O1–O2 | Imágenes para compartir (OG) | P3 | 10-dic | por código (P3), sin créditos |

## 2. Llamadas de prueba (V1–V3) — hechas

| | V1 `cartagena-hotel` | V2 `miami-hvac-en` | V3 `miami-hvac-es` |
|---|---|---|---|
| Herramienta y modelo | ElevenLabs TTS `eleven_v4`, una toma por línea | igual | igual |
| Guion | `content/v17/escenarios.mjs` (congelado) | igual | igual |
| Voz de la IA | «Kate 1» `EYBbN7OENxAX5QX56IiW` (la de los agentes de OCEAN) | «Kate – Warm» `Gr7yzR5veVdzPGl3jUYI` (en-american) | «Kate 1» `EYBbN7OENxAX5QX56IiW` |
| Voz de quien llama | Laura: «Jimena» `pvTUiWW4gCKcJFKW5cEd` (acento colombiano) | Mike: «Chris» `iP95p4xoKVk53GoZ742B` | Rafael: «Lee» `u77VsNIzh8JFOgLAgED4` (acento cubano) |
| Montaje | `tools/v17/llamada.py`: timbre CO 425 Hz (0,3–1,5 s), primera línea a 1,9 s, pausas del guion, filtro telefónico 300–3400 Hz solo en quien llama, −16 LUFS, AAC mono 48 kb/s, faststart | timbre EE. UU. 440 + 480 Hz | timbre EE. UU. |
| Duración | 45,4 s | 44,3 s | 48,1 s |
| Peso (máx. 300 KB) | 265 KB | 256 KB | 282 KB |
| Destino | `public/v17/demo/cartagena-hotel.m4a` + `content/v17/tiempos/cartagena-hotel.json` | `…/miami-hvac-en.*` | `…/miami-hvac-es.*` |
| Rótulo en la web | «Llamada simulada con voces sintéticas. El negocio, las personas y los datos son ficticios.» | «Simulated call with synthetic voices…» | igual que V1 |

- Verificación: faster-whisper sobre las 27 líneas; dicen exactamente el guion.
- Formato de tiempos que consume P1:
  - `{name, lang, duration, audio, ring:[ini,fin]}`;
  - `lines[] {id, who:'ai'|'caller', start, end, text}`;
  - `cues[] {id, t}`, con el paso que se enciende al terminar la línea `tras` + 0,15 s;
  - `envelope {fps:30, data:[0–100]}`.

## 3. Agentes de la demo en vivo (A1–A2)

| | A1 · Hotel Casa Marea (ES) | A2 · Bayline Air (EN, con preset ES) |
|---|---|---|
| Herramienta | ElevenLabs Conversational AI (agentes con herramientas de cliente) | igual |
| Definición | `agente/v17/prompt-hotel-es.md` | `agente/v17/prompt-hvac-en.md` |
| Herramientas | `agente/v17/herramientas.json` (5 herramientas de cliente) | igual |
| Voz | «Kate 1» `EYBbN7OENxAX5QX56IiW` (la misma de V1 y V3) | «Kate – Warm» `Gr7yzR5veVdzPGl3jUYI`; preset `es`: «Kate 1» |
| Modelo | rápido, razonamiento bajo, temperatura 0; se elige con `pruebas.json` ×2 | igual |
| Duración | máx. 150 s por conversación | igual |
| Pruebas | `agente/v17/pruebas.json` (T01–T10) en verde antes de encender | igual |
| Autenticación | privado + token desde `GET /api/voz-token` (`ELEVENLABS_API_KEY` en Vercel) | igual |
| Rótulo en la web | «Demo en vivo · negocio y datos ficticios», con aviso previo (`content/v17/vivo.mjs`) | igual |
| Destino | los `agent_id` en `DEMO_EN_VIVO.navegador.agentes` de `content/v17/sitio.mjs` | `miami-hvac-en` y `miami-hvac-es` |

Costo: se cobra por minuto. Verificar la tarifa antes de encender Production. Con un tope diario de 40 conversaciones
de ≤ 150 s, el gasto máximo por día queda acotado; el número lo aprueba Juan.

## 4. Fotografía ilustrativa (F1–F3)

**Comunes:**
- **Herramienta:** Higgsfield `generate_image`, modelo GPT Image 2.6 (o `auto`), `quality: high`, `resolution: 2k`,
  proporción 3:2, dos variantes por pieza (≈ 2 créditos c/u).
- **Si la variante se ve renderizada:** una sola generación nueva con Nano Banana Pro (ElevenLabs `creative_generate_image`)
  con el mismo prompt.
- **Prompt base:** sujeto + acción + lugar + luz + «35mm documentary photograph, editorial magazine, natural film grain,
  no text, no logos, no signage, no readable plates, no identifiable faces».
- **Gradación OCEAN Azul** (la aplica `tools/v17/fotos.mjs` de P3, igual para las tres):
  - sombras hacia pizarra `#0E1A24` y luces prácticas cian;
  - saturación 0,9 y contraste 1,05;
  - degradado a noche horneado en el 35 % inferior, donde va la frase.
- **Encuadre:** el sujeto en el tercio medio, centrado o a la derecha, y aire oscuro arriba a la izquierda. La foto
  aguanta dos recortes: franja de escritorio 21:9 (1920 × 820) y teléfono 4:5 (1080 × 1350).
- **Revisión antes de usarla:** manos, caras (no deben ser identificables), texto inventado, logos y bordes.
- **Pie:** «Imagen ilustrativa» / «Illustrative image».
- **Salidas de P3:** `public/v17/img/<id>-{640,1280,1920}.avif` y `.webp`.
- **Peso máximo:** AVIF 640 ≤ 60 KB · 1280 ≤ 140 KB · 1920 ≤ 220 KB.

| | F1 `hotel-cartagena` | F2 `van-miami` | F3 `bodega` |
|---|---|---|---|
| Uso | franja de `/recepcionista-ia` | franja de `/en/ai-receptionist` | franja de `/software-a-la-medida` y `/en/custom-software` |
| Prompt | Night interior of a small boutique hotel reception in the walled city of Cartagena, Colombia: colonial stone arch, warm lamp on a dark wooden counter, a desk phone with its line light glowing, a guest's suitcase by the counter, the receptionist seen from behind attending a guest at the counter, deep blue night through the open doorway with a cyan street light, calm and quiet + base | A white service van parked on a quiet residential street in Miami at dusk, side door open showing neatly organized tools and copper lines, palm trees and a two-story stucco house, warm porch light, cyan-blue dusk sky, a technician seen from behind walking toward the front door with a toolbox + base | Interior of a building-materials warehouse at dawn: pallets of plain unbranded cement bags, tall metal racks, a parked forklift, a supervisor seen from behind checking an order on a tablet, shafts of cool light through high windows, a few warm practical lights + base |
| Encuadre | el mostrador en el tercio inferior derecho; arco y pared oscura arriba a la izquierda | la van a la derecha, en tres cuartos; cielo arriba a la izquierda | el pasillo de estanterías en fuga al centro; techo oscuro arriba |
| Frase encima (`producto.mjs`) | «Mientras tu equipo atiende a quien tiene enfrente, *el asistente contesta el teléfono.*» | «While your techs are out on jobs, *the assistant answers the phone.*» | «El inventario deja de vivir en tres hojas de cálculo…» / EN igual |
| Destino del original | `media/v17/fotos/hotel-cartagena.png` | `media/v17/fotos/van-miami.png` | `media/v17/fotos/bodega.png` |

Cuando una foto esté lista, P3 (o quien integre) la procesa con `node tools/v17/fotos.mjs` y pone su ruta en
`MEDIOS.fotos` de `content/v17/sitio.mjs`. Mientras sea `null`, la página usa la franja sin foto (frase sobre noche).

## 5. Bucles de video (L1–L2) — opcionales, después del 10-dic

Solo en las páginas de producto y encima de la foto. La reglas de carga:
- Entran perezosos: solo en vista, con red 4G y sin ahorro de datos.
- Nunca en la carga inicial ni con movimiento reducido; ahí queda la foto quieta.
- El póster es la foto F1 o F3.

| | L1 `hotel-cartagena` | L2 `bodega` |
|---|---|---|
| Herramienta y modelo | Higgsfield `generate_video` imagen→video desde la F1 **aprobada** (Kling o Seedance; cotizar con `estimate_video_cost`), o Veo 3.1 Fast 720p en ElevenLabs | igual, desde la F3 |
| Prompt | Locked-off static camera. The desk phone's line light blinks slowly, a curtain moves slightly in the night breeze, the lamp light flickers very subtly. No camera movement, no people walking, nothing new enters the frame. | Locked-off static camera. Dust drifts slowly through the light shafts, the forklift in the background moves a few meters and stops. No camera movement, nothing new enters the frame. |
| Duración | se generan 5 s; se dejan 4 s en bucle sin costura (fundido de 0,5 s con `ffmpeg`) | igual |
| Encuadre | idéntico a la F1 (primer cuadro = foto) | idéntico a la F3 |
| Pie | «Imagen ilustrativa» | igual |
| Destino | `public/v17/loop/hotel-cartagena-720.mp4` (H.264, crf ≈ 28, `faststart`, sin audio) | `public/v17/loop/bodega-720.mp4` |
| Peso máximo | 700 KB | 700 KB |

## 6. Activos reales

| | Qué | Estado | Destino |
|---|---|---|---|
| G1 | Pantalla del prototipo OG-001: firmware v0.0.3, capturada de su simulador de escritorio, que corre el mismo `ui.cpp` de la placa. Recorte 640 × 480 de la pantalla «Ocean · Puedo buscar clientes en el CRM…» (sin precios ni datos de red) | **hecho** | `public/v17/lab/og001-agente.webp` (34 KB) |
| R1 | Retrato real de Juan (opcional) | pide Juan | `public/v17/juan/juan-cuero-{640,1280}.avif`; luego `FUNDADOR.foto` |
| R2 | Foto real del OG-001 en la mano o en la mesa (opcional; reemplaza o acompaña a G1) | pide Juan | `public/v17/lab/og001-foto-{640,1280}.avif` |

`og001-ui-layout.svg` **no** se usa en la web: es un estudio de diseño («NOT TO SCALE · DEMO · LOGO PENDING») con otra
paleta. Si Juan prefiere un render nuevo de la pantalla (p. ej. la tarjeta «¿Lo hago?» sin precio), se saca del mismo
simulador; no se dibuja ni se genera.

## 7. Imágenes para compartir (O1–O2) — por código

`tools/v17/og.mjs` (P3) toma con Playwright una plantilla HTML con los tokens de la v17: el titular, la onda de la
señal y el logotipo de `marca/v3/`. Salen `public/v17/og/og-es.jpg` y `og-en.jpg` (1200 × 630, ≤ 150 KB), y también
una por página de producto. Sin créditos.

## 8. Lo que no se genera (y por qué)

| No se genera | Por qué |
|---|---|
| Música, ambientes ni efectos de interfaz | la firma es la voz; el sonido es el timbre, las voces y el filtro de línea, y solo tras un gesto |
| Foto del «taller del laboratorio» | parecería el Gadget; la sección tiene su héroe real (G1) |
| Cualquier imagen o 3D del Gadget | el Gadget no se inventa |
| Fotos en la home | la evidencia de la home es la señal y la pantalla real; las fotos ilustrativas van solo en producto |
| Personas «reales» generadas, caras, la voz o la cara de Juan | regla de honestidad |

## 9. Cómo llegan los archivos al repo

- El proxy de la sesión bloquea `elevenlabsusercontent.com`. Se usa el método conocido (Chrome → subida web de GitHub
  a la rama, en partes de menos de 7 MB), o Juan descarga y adjunta.
- Los originales grandes van a `media/v17/`; lo que sirve la web, a `public/v17/`.
- Cada archivo nuevo se anota con su generación y su costo en `docs/elevenlabs.tsv` o `docs/higgsfield.tsv`.
