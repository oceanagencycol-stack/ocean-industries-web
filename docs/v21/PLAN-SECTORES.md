# Páginas por sector de enero 2027 — estética, hoteles e inmobiliarias

Rama `mejora/sectores-2027`, que sale de `mejora/pulido-dic26` (`ac760ba`, lo que ya iba en la próxima publicación).
`main` es producción: **no se toca** sin el visto bueno de Juan. Vercel arma la vista previa al subir la rama.
Guía que manda: `/home/claude/ocean-productos/docs/guia/GUIA-JORDAN-2027.txt`, página 8 («Tres páginas y una ruta a Valeria») y página 7 (calidad).

## Decisiones
1. **Estética no estrena página.** `/clinicas-esteticas` ya existe, está indexada y vende lo mismo. Se mejora esa y `/estetica` queda como enlace
   corto que redirige (308). Así no compiten dos páginas por la misma búsqueda.
2. **Nuevas:** `/hoteles` (y `/hotels` en inglés) y `/inmobiliarias` (y `/real-estate`). El inglés sirve para Miami y suena nativo.
3. **Palabras de origen:** AGENDA, HOTEL y PROYECTO. El mensaje de WhatsApp empieza por la palabra, como en las demás.
4. **Dos visitantes distintos.** Quien prueba una demo hace de paciente, huésped o comprador; quien cotiza tecnología es el dueño del negocio. Los
   botones, los textos y la medición no los mezclan: una reserva ficticia completada nunca cuenta como solicitud comercial.

## Contenido de cada página (secciones comunes de la guía)
Problema del negocio, recorrido en tres pasos, demo, entregables, límites, preguntas frecuentes y contacto con OCEAN. Sin testimonios, sin cifras de
resultados y sin precios de OCEAN.

| Página | Idea | Se muestra | Botón principal | Origen |
|---|---|---|---|---|
| `/clinicas-esteticas` | «¿Qué pasa cuando una paciente pide el precio?» | chat, agenda y confirmación humana | Ver demo de agenda | AGENDA |
| `/hoteles` | «Del primer mensaje a la solicitud de reserva» | habitación, disponibilidad y traslado | Probar la reserva | HOTEL |
| `/inmobiliarias` | «De la unidad disponible a la visita comercial» | filtros, ficha y oportunidad | Explorar el proyecto | PROYECTO |

- En `/clinicas-esteticas` se conserva el H1 (ya posiciona); la pregunta abre la sección del problema. En las otras dos la idea es el H1 y el título y
  la descripción llevan las palabras con que se busca (software de reservas para hoteles, CRM para inmobiliarias y constructoras), sin forzarlas.
- **Lo que existe en las demos** (no prometer más): hotel ficticio Casa Brisa del Mar en Cartagena, reserva en español e inglés, fechas, huéspedes,
  habitación, extras como el traslado, referencia única, panel de recepción donde una persona confirma, y qué pasa cuando no hay cupo o la fuente falla.
  Proyecto conceptual Bahía del Norte en Cartagena: maqueta de la torre, filtros por precio, área y habitaciones, ficha con plano, simulador de cuota
  inicial sin intereses, visita ligada a la unidad y al asesor, y estado de la unidad que se actualiza en el catálogo.
- **Límites que hay que decir:** los datos de las demos son ficticios; la conexión con el sistema hotelero, el inventario real, los pagos y WhatsApp se
  cotiza según lo que use cada negocio; una persona confirma. En inmobiliarias: no es oferta de inversión ni promete rentabilidad.
- Preguntas frecuentes que un dueño haría de verdad y que se puedan verificar. Una norma o cifra de afuera lleva fuente y fecha (`comun.mjs`).

## Piezas técnicas
- `content/paginas/demos.mjs`: una sola lista `{ clinicas, hoteles, inmobiliarias }` con la URL pública de cada demo o `null`. Con `null`, el botón
  principal abre WhatsApp con la palabra de origen y dice «Pedir la demostración»; con URL, abre la demo en otra pestaña con
  `?origen=<ORIGEN>&idioma=<es|en>`. Se deja en `null` hasta que Juan apruebe.
- «Hablar con OCEAN» y el formulario transmiten **sector, producto, idioma y origen**: en el texto de WhatsApp y en el contrato de `/api/lead` sin
  romperlo (leer el comentario inicial de `api/lead.js` y `lib/`).
- **Medición de principio a fin**, cinco eventos distintos con sector, producto, origen, idioma y resultado, sin datos personales: visita, apertura de
  demo, acción completada (la manda la demo cuando se conecte: dejar el nombre definido), solicitud comercial, reunión confirmada. Usar lo que ya hay en
  la analítica del sitio y no duplicar. Documentar en `docs/v21/MEDICION.md` cómo lo valida Juan Andrés, una prueba por canal.
- **Imágenes:** en la portada de cada página van capturas reales de su demo (computador y teléfono). Dejar `tools/v21/capturas.cjs`, que recibe la URL de
  cada demo y escribe los WebP que usa la página, y mientras tanto pantallas de ejemplo hechas con el sistema de `tools/v19/sectores`. Tamaño reservado:
  CLS ≤ 0,1.
- Enlaces internos: «Por negocio» en la portada y el pie, `/soluciones`, `/cartagena`, y entre los tres sectores. Traducciones completas.
- Mapa del sitio, `llms.txt`, JSON-LD y og como en las demás páginas. Las demos quedan fuera del índice.

## Aceptación
- `npm run build` limpio (corre todas las pruebas). `qa/paginas-seo.cjs`, `qa/bloques.cjs`, `qa/desborde.cjs`, `qa/formularios.cjs` en verde contra el preview.
- Capturas a 1440 y 390 de las tres páginas en ES y de las dos en EN, miradas y corregidas.
- Lighthouse móvil, mediana de tres: LCP ≤ 2,5 s, CLS ≤ 0,1, accesibilidad y SEO 100. Decir las condiciones.
- Pruebas nuevas en `qa/` para: palabra de origen en cada botón, redirección `/estetica`, demos en `null` y con URL, sector y origen en el formulario.
- `docs/v21/NOTAS.md`: qué se hizo, cómo poner la URL de las demos, cómo publicar y cómo volver atrás.
