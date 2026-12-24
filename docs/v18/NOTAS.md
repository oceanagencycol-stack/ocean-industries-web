# v18 · Pulido (24-dic-2026)

Rama `mejora/dic24` (trae también `mejora/dic14`). La v17 «Blanco» sigue siendo la web: misma marca, mismos textos aprobados
y mismas demostraciones. Esta versión corrige lo que se veía o funcionaba mal, lleva el diseño actual a todas las páginas y
deja una puerta que revisa cada publicación.

## Por qué
- La web **no medía nada** desde el lanzamiento de la v17: GA4 solo estaba en el 404 y en la privacidad vieja.
- El formulario pedía ocho campos y, en «demostración», **no exigía un contacto y no aceptaba teléfono**: podía llegar un
  registro sin forma de responderle.
- Las 15 páginas internas seguían con Syne y Fraunces en cursiva, la misma ola dibujada en cada «demo», y el WhatsApp de todas
  decía «vi su página de Cartagena». La privacidad hablaba de un chat y de pagos que ya no existen.
- Las vistas previas mostraban texto blanco sobre papel desde el Gadget hasta el pie (producción no): las páginas de
  desarrollo cambiaban el reparto del CSS.

Los datos de uso y las decisiones de negocio pendientes están en el brain (`proyectos/ocean-industries-web.md`): este repo es público.

## Qué cambió
| Tema | Antes | Ahora |
|---|---|---|
| Formulario | 8 campos; contacto opcional, solo correo | 3 obligatorios (necesidad, empresa, WhatsApp o correo); solución por fichas; cargo y plazo opcionales; cotización o agenda con un botón cada una |
| Si el CRM falla | «No pudimos enviar» y un correo | segundo intento automático; si no, WhatsApp con lo ya escrito. Nunca dice «recibido» sin serlo |
| Páginas internas | texto y olas dibujadas | portada con imagen real, capturas del LAB, trabajos aprobados, formulario corto, contacto flotante, menú en el teléfono |
| Privacidad | oscura, desactualizada, tres idiomas en una | `/privacidad` y `/privacy` con lo que la web hace hoy |
| Al compartir | la imagen espacial de otra versión | una imagen por página e idioma (`public/og/`) |
| Teléfono | sin ningún movimiento | el símbolo se arma, los titulares y las piezas entran; la carta del fundador se abre con un toque |
| Al cargar | la portada saltaba (CLS 0,05–0,07) y se veía un destello de la intro | CLS ≈ 0 y la primera pantalla se decide antes de pintar |
| Dependencias | 1 vulnerabilidad crítica y 1 alta (Vite, sharp) | 0 |

Lighthouse móvil local (mediana de 3): portada 98/100/100/100, páginas internas 100 en las cuatro.

## Cómo está armada
- **Portada**: `index.html` (español, la fuente) → `tools/v17/idiomas.mjs` + `content/v17/i18n/pagina.json` → `en.html`, `zh.html`.
  La última capa de estilo es `src/v18/pulido.css`.
- **Páginas internas**: contenido en `tools/v17/seo.mjs` y `content/v17/soluciones.mjs`; plantilla en `tools/v18/pagina.mjs`;
  barra, pie y cabeza en `tools/v18/cascara.mjs`; privacidad, 404 y `security.txt` en `tools/v18/legales.mjs`. Estilo y código:
  `src/v18/interna.css` y `src/v18/interna.ts`.
- **Lo generado no está en git** (ver `.gitignore`): `npm run paginas` lo arma y corre solo antes de `dev` y `build`.
- **Primera pantalla**: `<script data-ocean-boot>` en `index.html` pone `intro-on` o `no-intro`, `lite` (teléfono), `calm` (movimiento
  reducido o ahorro de datos) y `rm`. Va por hash en la CSP; si cambia, el build falla y da el hash nuevo.
- **Contacto**: `src/v18/contacto-valida.js` es el único criterio de «WhatsApp o correo» (navegador y `/api/lead`).
  `src/v18/enviar.ts` envía. El contrato con el CRM está al comienzo de `api/lead.js`: los campos de la v17 siguen iguales y se
  agregan `correo`, `telefono` (E.164 cuando se deduce), `tipo_contacto`, `utm_*` y `referente`.
- **Medición**: `src/v18/medir.ts`. Eventos: `section_view`, `cta_click`, `contact_interaction`, `booking_interaction`, `project_visit`,
  `language_change`, `form_start`, `form_error` y `generate_lead` (la conversión: conviene marcarla como evento clave en GA4).
- **El botón flotante** cede el paso al texto: `src/v18/dock-cede.ts`, compartido por la portada y las internas.

## Pruebas
- `npm run build` corre todo: contenido, idiomas, contacto y, al final, `qa/dist.test.mjs` sobre lo que se va a publicar (enlaces y
  anclas, archivos, hreflang, datos estructurados, CSP, letra, peso, trabajos aprobados). Si algo falla, Vercel no publica.
- Con `npx vite preview --port 4175` y `NODE_PATH=$(npm root -g)`: `qa/formularios.cjs`, `qa/desborde.cjs`, `qa/dock-choques.cjs`, `qa/cabeceras.cjs`.
- Al cambiar una demostración del LAB: `tools/v18/capturas-lab.cjs`. Al cambiar un titular de página: `tools/v18/og.cjs`.

## Pendiente
1. Una prueba real del formulario tras publicar, para confirmar que llega al CRM.
2. Los datos legales de la empresa para la privacidad (`RESPONSABLE` en `tools/v18/legales.mjs`); mientras falten, no se muestran.
3. La revisión del chino por un hablante nativo (`docs/v17/zh-revision.md`); la v18 agregó unas 25 frases.

## Volver atrás
Producción anterior: `dpl_E64bnQMXJnBwUwdqzMykXZYabcLn` (commit `a97f42d`). En Vercel → Deployments → «Promote».
