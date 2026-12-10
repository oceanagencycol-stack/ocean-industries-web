# P6 · Demo en vivo (agente de voz con herramientas de cliente)

**Modelo:** opus · **Rama:** `v17-vivo` · **Depende de:** P0 fusionado (contrato `Senal`; P1 implementa las señales) ·
**Lee:** `00-COMUN.md`; `PLAN.md` §§ 2.3, 5 (cumplimiento) y 9; `agente/v17/*`; `content/v17/{vivo,sitio}.mjs`; la
documentación de `@elevenlabs/client` 1.27.0 en `node_modules/@elevenlabs/client`.

## Objetivo
Dentro de la señal, «Hablar en vivo» deja que el visitante llame al asistente de un negocio ficticio (hotel en Cartagena
o HVAC en Miami). Mientras habla, la página se enciende con las herramientas de cliente del agente:
- la transcripción en las tres voces;
- la clasificación;
- el registro en el CRM;
- la cita;
- el seguimiento.

Es la prueba más fuerte de «Demo, no promesas». Solo existe si el build trae `OCEAN_DEMO_VIVO=1` y el escenario tiene
agente (`DEMO_EN_VIVO.navegador.agentes`). Si no, no aparece nada.

## Archivos que son tuyos
- `src/v17/vivo/*`: `index.ts` liviano y la sesión en un trozo aparte.
- `src/styles/v17-vivo.css`, `content/v17/vivo.mjs`.
- `api/voz-token.js`.
- `agente/v17/**`: el despacho crea los agentes desde ahí; tú los mantienes.
- `qa/v17/vivo.cjs`.

## Lo que construyes
**1. Botón y aviso.** `index.ts` llena cada `[data-vivo-slot]` que renderiza P1:
- El botón «Hablar en vivo»: borde cian, punto y la etiqueta del contenido.
- Al tocarlo, en el mismo módulo (no un modal flotante), el aviso de `consentimiento` con `{max}`. Lleva el enlace a
  `/privacidad` y los botones «Empezar con el micrófono» y «Mejor escucho la grabada».
- `track('live_demo_open')`.
- El rótulo «Demo en vivo · negocio y datos ficticios» se ve durante toda la sesión.

**2. Sesión** (trozo dinámico, que se baja al tocar «Empezar»):
- `import('@elevenlabs/client')` con los worklets servidos propios:
  ```ts
  import raw from '@elevenlabs/client/worklets/rawAudioProcessor.js?url'
  import concat from '@elevenlabs/client/worklets/audioConcatProcessor.js?url'
  ```
  más el remuestreador `libsamplerate.worklet.js?url` si la versión lo usa. Pásalos en `workletPaths`: nada de `blob:`
  ni CDN.
- `connectionType: 'websocket'` (probado con la CSP de P0). Si eliges WebRTC, mide qué hosts pide y repórtalos.
- **Token:** `GET /api/voz-token?escenario=<id>` → `{token}`, y luego `Conversation.startSession({ conversationToken, … })`.
  Con `auth: 'publico'` (solo para pruebas) usa `agentId`.
- `overrides.agent.language: 'es'` cuando el escenario es `miami-hvac-es`.
- **Herramientas de cliente** (`agente/v17/herramientas.json`):

  | Herramienta | Qué hace en la página |
  |---|---|
  | `classify_request` | `senal.paso('clasificacion', …)` |
  | `log_crm_record` | `senal.paso('registro', …)` |
  | `book_appointment` | `senal.paso('agenda', …)` |
  | `send_summary` | `senal.paso('seguimiento', …)` |
  | `highlight_booking` | resalta el botón de agenda más cercano (clase de 2 s, sin mover el scroll) |

  - Cada una arma el valor en el formato de la grabada (p. ej. `«Traslado · mañana 9:40 p. m.»`) y devuelve
    `herramientaOk`.
  - **No se confía en lo que traen:** cortas a 120 caracteres y escapas.
  - Nada se envía a `/api/lead` ni a otro lado.
- **Eventos del SDK:**
  - `onMessage` → `senal.linea(quien, texto, final)`;
  - `onModeChange` → estado «Te escucho / Hablando»;
  - `onStatusChange`;
  - `onError` → mensaje `error`.
- **Niveles:** en cada cuadro (con un solo rAF), `getOutputByteFrequencyData` / `getInputByteFrequencyData` →
  `senal.nivel(...)` y `senal:envolvente` en el bus (lo usa el abismo).
- **Límites:**
  - contador de `maxSegundos` visible (`restante`) que corta la sesión al llegar a 0;
  - `porNavegadorPorDia` en `localStorage` (con `try/catch`): si se pasa, el mensaje `limite`;
  - micrófono negado → `sinMicrofono`, con la llamada grabada a un toque.
- **Alternativa escrita:** un campo de texto que usa `sendUserMessage` para quien no puede o no quiere usar el
  micrófono (modo texto del SDK).
- **Fin:** `senal.modo('vivo')` al empezar y estado final con `fin.*`: «Agenda una demostración» y «Hablar de nuevo».
- **GA4:** `live_demo_start {scenario}`, `live_demo_tool {tool}`, `live_demo_end {scenario, reason, seconds}` y
  `live_demo_error {code}`.
- **Gancho de QA:** con `?qa=vivo-mock`, el SDK se reemplaza por un falso que emite una conversación guionada (mensajes,
  modos y las cinco herramientas). Sin `?qa` es inerte.

**3. `api/voz-token.js`** (función de Vercel):
- Solo `GET`, con el mismo control de origen que `api/lead.js` (P4).
- `escenario` validado contra las claves con agente de `content/v17/sitio.mjs` (impórtalo).
- Límite por IP de 5 por hora (en memoria) y tope diario `VOZ_TOPE_DIARIO` (por defecto 60, en memoria por instancia;
  documenta que el tope real es el del agente en ElevenLabs).
- Pide `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=<id>` con `xi-api-key: ELEVENLABS_API_KEY` y
  responde `{token}`.
- Sin la llave → `503 {error:'sin-llave'}`. La llave nunca sale de la función ni va a logs.

## Criterios de aceptación
1. Build **sin** `OCEAN_DEMO_VIVO` → no hay botón, ni trozo, ni petición a ElevenLabs (verificado en `/` y
   `/recepcionista-ia`).
2. Build **con** `OCEAN_DEMO_VIVO=1` y un `agent_id` de prueba en las constantes, más `node qa/v17/vivo.cjs` con
   `?qa=vivo-mock`:
   - el aviso aparece antes de pedir el micrófono (con micrófono falso de Chromium);
   - la conversación guionada llena la transcripción y los cuatro pasos;
   - `highlight_booking` resalta el botón;
   - el contador corta la sesión;
   - el límite diario muestra su mensaje;
   - el modo texto funciona;
   - ninguna petición sale a `/api/lead`;
   - se emiten los eventos de GA4;
   - CSP sin violaciones; el trozo del SDK no se pide antes de «Empezar».
3. Prueba unitaria de `api/voz-token.js` (`fetch` simulado): origen, escenario inválido, sin llave (503), límite (429) y
   respuesta con token.
4. **Prueba real, pagada y corta:** solo si el despacho ya creó los agentes y puso `ELEVENLABS_API_KEY` en la vista
   previa.
   - Una conversación en modo texto de ≤ 60 s contra la vista previa de Vercel.
   - Verifica que la página se enciende con las herramientas reales.
   - Anota el costo en `docs/elevenlabs.tsv`.
   - Si no se puede, márcala «no verificada» y di qué falta.
5. Capturas a 1440 y 390 del aviso, a mitad de la sesión (con el falso) y del fin.
6. `index.ts` ≤ 4 KB gzip. El SDK, solo al empezar.
