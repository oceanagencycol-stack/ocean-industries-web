# v19 · Que la encuentren y la citen (24-dic-2026)

Pedido: «pule de manera robusta, revisa también el tema de SEO, AEO y GEO». Rama `mejora/seo-dic24`, sobre la v18 publicada el
mismo día. Producción solo con el visto bueno de Juan.

## Punto de partida (24-dic, antes de esta ronda)
- El sitio aparece por su nombre («Ocean Industries Cali software», puestos 1, 2, 3 y 5 en un buscador con índice de Bing) y casi no
  por lo que hace: «agente de IA para hoteles Cartagena», puesto 6; fuera de la primera página en «software a la medida Cali»,
  «empresa de inteligencia artificial Cali» y «bilingual AI receptionist HVAC Miami».
- Los que sí salen tienen una página por ciudad, y los directorios (Clutch, GoodFirms, Sortlist…) ocupan buena parte del resultado.
- Las 16 páginas internas eran correctas en lo técnico y cortas en contenido (430–640 palabras), con titulares genéricos.
- No había página de Cali, ni índice de soluciones, ni proyectos en detalle; `/servicios` terminaba en un ancla de la portada.
- Todas las páginas decían la misma fecha de cambio, y `ocean-industries-web.vercel.app` servía una copia pública del sitio.

## Qué dicen las guías oficiales (revisadas el 24-dic)
- **Google** (guía para sus funciones de IA, actualizada el 2-dic-2026): es SEO de siempre. No usa `llms.txt` ni marcado especial;
  pesa el contenido propio que no se consigue en otra parte. Los resultados enriquecidos de preguntas frecuentes terminaron en mayo de
  2026: el `FAQPage` se conserva porque dice lo que se ve y otros lo leen.
- **Bing** informa en Webmaster Tools cuántas veces cita Copilot un sitio, y se entera de los cambios por IndexNow.
- **ChatGPT** busca con `OAI-SearchBot`; `robots.txt` lo permite.

## Qué cambió
1. **Contenido en un solo lugar**: `content/paginas/` (un archivo por tema, español e inglés). `index.mjs` reúne las 22 páginas y
   revisa las reglas en cada build: títulos ≤ 60, descripciones ≤ 165, sin precios ni plazos prometidos, enlaces internos vivos y
   toda cifra de afuera con su fuente y su fecha de revisión (`comun.mjs`).
2. **Páginas nuevas**: `/soluciones` y `/solutions` (del problema a la solución), `/proyectos` y `/projects` (los cuatro trabajos
   aprobados: qué había que resolver, qué se construyó y cómo comprobarlo), `/cali`, y la guía `/guia-probar-agente-ia` y
   `/ai-agent-checklist` (24 pruebas para un agente de IA; se puede marcar y copiar lo que falta).
3. **Las que ya estaban, ampliadas**: datos de un vistazo, la llamada de ejemplo con su transcripción, una comparación honesta,
   qué cambia el precio, lo que conviene saber (normas y cifras con fuente) y preguntas como la gente las hace.
4. **Datos estructurados por página** (`tools/v17/ld.mjs`): ruta, servicio, audio con transcripción, lista de proyectos, artículo,
   fundador, fechas y fuentes. `qa/schema.test.mjs` los revisa contra schema.org 30 (`qa/schema-org.json`, recortado con
   `tools/v17/vocabulario.mjs`) y comprueba que digan lo mismo que se ve.
5. **Fechas reales** (`content/paginas/fechas.json`, `tools/v17/fechas.mjs`): la fecha de una página solo cambia si cambia su texto.
   Es la del pie, la de los datos y la del mapa del sitio.
6. **Direcciones**: `/servicios` → `/soluciones`, `/trabajo` y `/portafolio` → `/proyectos`, y el dominio técnico de Vercel → el oficial.
7. **IndexNow automático**: al final de cada build de producción avisa lo nuevo, lo cambiado y lo retirado (`tools/indexnow.mjs`).
   Nunca detiene la publicación.
8. **La portada**: título y descripción dicen qué es la empresa y desde dónde («Software a la medida y agentes de IA», Cali), con
   enlaces a las páginas nuevas. En chino, los enlaces internos llevan a las versiones en inglés (antes iban a las de español).

## Cómo se hace cada cosa
- **Cambiar un texto**: el archivo del tema en `content/paginas/` → `npm run paginas` (actualiza la fecha) → `npm run build`.
- **Sumar una página**: una entrada nueva en su archivo; el build la arma, la mete al mapa del sitio, a `llms.txt` y al índice de
  pruebas. Falta su imagen para compartir: `NODE_PATH=$(npm root -g) npm run og`.
- **Sumar un trabajo**: `aprobado: si` en `content/v17/obras.json` y su caso en `content/paginas/proyectos.mjs` (la prueba lo exige).
- **Revisar las normas y cifras**: `content/paginas/comun.mjs` y cambiar `REVISADO` y `NOTA`.

## Qué se mide de nuevo (GA4)
`demo_play` (alguien escuchó la llamada en una página interna), `guide_progress` y `guide_copy` (uso de la guía), `source_visit` (abrió
una fuente citada) y `profile_visit` (Instagram, TikTok o Google). Antes, una fuente o un perfil se habría contado como visita a un
trabajo. Nada de lo que se marca en la guía sale del navegador: solo el número de pruebas.

## Pruebas
`npm run build` corre todo lo que no necesita navegador. Con `npx vite preview --port 4175`: `qa/desborde.cjs` (28 páginas × 13
anchos), `qa/bloques.cjs` (la llamada y la guía, también sin JS), `qa/formularios.cjs`, `qa/cabeceras.cjs`, `qa/dock-choques.cjs`.
Resultado del 24-dic: todo en verde; axe sin hallazgos en 20 páginas (computador y teléfono); Lighthouse móvil 100/100/100/100 en las
páginas internas medidas.

## Pendiente (no depende del código)
- Search Console: enviar el mapa del sitio, pedir indexación de las páginas nuevas y revisar que el sitio esté incluido en las
  funciones de IA. Hace falta entrar con la cuenta de Juan.
- Bing Webmaster Tools: sumar el sitio (se importa desde Search Console) para ver las citas de Copilot.
- Directorios y perfiles: textos listos en el brain, `brain/documentos/directorios/KIT.md`.
- Decisiones de Juan: publicar rangos de precio, nombre de Faro, datos legales de la política de privacidad.
