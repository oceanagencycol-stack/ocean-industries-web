# P4 · Captación

**Modelo:** opus · **Rama:** `v17-captacion` · **Depende de:** P0 fusionado · **Lee:** `00-COMUN.md`; `PLAN.md` §§ 2.5,
5 y 8; `content/v17/{form,privacidad,sitio}.mjs`; `api/agente.js` (el patrón de función de Vercel del repo); las docs
de Cal.com sobre prellenado y eventos del embed:
- https://cal.com/help/bookings/prefill-fields
- https://cal.com/help/embedding/prefill-booking-form-embed
- https://cal.com/help/embedding/embed-events

## Objetivo
El formulario del plan (empresa, cargo, problema y horizonte) lleva **de inmediato** a la agenda, con WhatsApp y la línea
de EE. UU. como alternativas. Cada solicitud llega al CRM por `/api/lead`, sin datos personales en GA4. Funciona sin JS.

## Archivos que son tuyos
- `tools/v17/form.mjs`: `formulario(ctx, {producto: 'general'|'frontdesk'|'businessos'|'lab'})`.
- `content/v17/form.mjs`, `content/v17/privacidad.mjs`.
- `src/v17/lead/*`, `src/styles/v17-form.css`.
- `api/lead.js`.
- `qa/v17/captacion.cjs`, `qa/v17/api-lead.mjs`.

## Lo que construyes

### HTML (build)
- Es un `<form data-lead data-producto method="get" action="{AGENDA.url}">`.
- Los nombres de los campos son los identificadores de `AGENDA.campos`. Así, **sin JS**, el envío abre Cal.com con las
  respuestas precargadas (si Juan creó esas preguntas).
- Campos:
  - **empresa y cargo:** `text` con `autocomplete` adecuado; el cargo con `<datalist>` de sugerencias;
  - **problema:** `textarea` de 2 filas, con placeholder por producto;
  - **horizonte:** 4 radios en un `fieldset` con `legend`, como cuadrícula de 2×2 con borde fino. No son píldoras:
    esquina recta y el seleccionado con fondo azul y texto blanco.
- Etiquetas visibles, ayuda y errores enlazados con `aria-describedby`.
- Un honeypot `sitio`, oculto y fuera del orden de tabulación.
- La nota de privacidad con enlace a `/privacidad`.
- El título según el producto y «Paso 1 de 2».
- Debajo, el contenedor del paso 2 (vacío y oculto), con el texto de `sinJs` visible solo sin JS.
- Estilo sobre noche (el cierre):
  - bordes de los campos `--haze` (≥ 3:1) y foco cian;
  - errores en blanco con el ícono de línea, nunca solo en color;
  - botón principal azul a lo ancho en el teléfono.

### Cliente (`src/v17/lead/`)
**1. Validación al enviar** (no al teclear):
- requeridos;
- `problema` de 10 a 600 caracteres;
- un horizonte elegido.

Muestra el resumen de errores arriba, enfoca el primero y dispara `lead_form_start` al primer foco.

**2. Al enviar con éxito:**
- `lead_id = 'W-' + 6 caracteres base32` (aleatorio).
- `fetch('/api/lead', {method:'POST', keepalive:true, …})` **sin esperar** la respuesta. Lleva las cuatro respuestas,
  el producto, el idioma, la página y los `utm_*` de la URL (guárdalos en `sessionStorage` al llegar), con `try/catch`.
- `track('generate_lead', {product, market: idioma === 'en' ? 'miami' : 'cartagena', horizon, lead_source: 'web_form'})`.
  Nada más en los parámetros.
- Muestra el paso 2: «Paso 2 de 2», el título y el texto. El foco va al título del paso 2.

**3. Agenda en línea:**
- Carga una vez `AGENDA.embedJs` con el snippet oficial: `Cal("init","demo",{origin: AGENDA.origen})`.
- Monta `Cal.ns.demo("inline", {elementOrSelector, calLink: AGENDA.enlace, config})`. El `config` lleva:
  - `notes`: la plantilla `notasCal` llena;
  - los identificadores de `AGENDA.campos` con las respuestas (horizonte con su texto);
  - `metadata[lead_id]`, `metadata[producto]`, `metadata[idioma]`, `metadata[pagina]` y `metadata[utm_*]`;
  - `layout: 'month_view'`, `theme: 'dark'`.
- Llama `Cal.ns.demo("ui", {theme:'dark', cssVarsPerTheme:{dark:{'cal-brand':'#1951FC'}}})`.
- Escucha:
  - `bookingSuccessfulV2` → `track('booking_complete', {product})` y el estado «Listo, quedó agendado.»;
  - `linkFailed` o 10 s sin `linkReady` → respaldo.
- `track('booking_open', {product})`.
- **Respaldo** (también si el script no carga o la CSP lo bloquea): enlace a `AGENDA.url` con las respuestas en la URL
  (`notes` + identificadores, de [prefill-fields](https://cal.com/help/bookings/prefill-fields)) y
  `track('booking_fallback', {product, reason})`.

**4. Otros canales** (siempre visibles en el paso 2):
- WhatsApp a `CONTACTO.whatsapp` con la plantilla `whatsapp` llena (con la referencia);
- `tel:` a la línea de EE. UU.;
- «Cambiar mis respuestas» vuelve al paso 1 con lo escrito.

**5. Nada de Cal.com ni de terceros antes del envío.** CLS ≤ 0,02: el paso 2 reserva un alto mínimo.

### `api/lead.js` (función de Vercel; base: `api/agente.js`)
- Solo `POST` (y `OPTIONS`). Exige `Origin` del dominio (`https://www.oceanindustries.com.co`,
  `https://oceanindustries.com.co`) o de una vista previa de Vercel del mismo proyecto (`*.vercel.app` con el nombre
  del proyecto).
- **Validación estricta:**

  | Campo | Regla |
  |---|---|
  | `lead_id` | `^W-[A-Z2-7]{6}$` |
  | `empresa` | ≤ 120 |
  | `cargo` | ≤ 80 |
  | `problema` | 10–600 |
  | `horizonte` | enum |
  | `producto` | enum |
  | `idioma` | `es`/`en` |
  | `pagina` | ≤ 120 |
  | `utm_*` | ≤ 80 |

  Honeypot vacío. Si algo falla, `400` sin eco.
- Límite simple por IP (en memoria de la instancia): 10/min → `429`.
- Si existe `LEAD_WEBHOOK_URL`, hace `POST` con `x-ocean-secret: LEAD_WEBHOOK_SECRET` y un tope de 8 s, y responde
  `202 {ok:true, guardado:true|false}`. Sin la variable responde `202 {ok:true, guardado:false}`.
- Nunca registra en logs el contenido; solo el `lead_id` y el resultado.

### Privacidad
El texto ya está en `content/v17/privacidad.mjs` (página de P0). Si tu implementación recibe o envía algo que el texto
no dice, corrige el texto.

## Criterios de aceptación
1. `node qa/v17/api-lead.mjs` (prueba unitaria con `fetch` simulado):
   - método y origen equivocados → 405/403;
   - validación → 400;
   - honeypot → 400 (sin decir por qué);
   - sin variable → 202 `guardado:false`;
   - con variable → reenvía con la cabecera y 202 `guardado:true`;
   - webhook lento → 202 `guardado:false` antes de 9 s;
   - límite → 429.
2. `node qa/v17/captacion.cjs http://localhost:4175`, en `/`, `/en`, `/recepcionista-ia` y `/lab`:
   - **sin JS**, enviar navega a `cal.com/...?...` con las cuatro respuestas;
   - con JS, envío inválido → errores accesibles y foco en el primero;
   - envío válido → un `POST /api/lead` con el cuerpo esperado, `generate_lead` sin datos personales y el paso 2
     visible;
   - con `embed.js` interceptado por una versión de prueba, que llama a `Cal(...)` con `calLink` y `config` esperados;
   - con `embed.js` bloqueado, aparece el respaldo con la URL prellenada;
   - el enlace de WhatsApp lleva las respuestas y la referencia;
   - cero peticiones a `cal.com` antes del envío.
3. `recorrido.cjs` y `honestidad.mjs` en verde. Capturas del paso 1 (con errores) y del paso 2, a 1440 y 390.
4. El trozo JS del formulario ≤ 8 KB gzip, sin contar `embed.js`.
