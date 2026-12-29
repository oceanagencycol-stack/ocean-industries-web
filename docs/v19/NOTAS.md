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
2. **Páginas nuevas**: `/soluciones` y `/solutions` (del problema a la solución), `/proyectos` y `/projects` (los trabajos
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

## Segunda parte: trabajos y piezas nuevas (24-dic, tarde)
Pedido (14:44): mostrar Sasha Perea, Arango Films y Rumbra como ejemplos de trabajo en algunos puntos y tomar «cositas» de una propuesta
de rediseño que vio ese día para mejorar esta web, sin cambiarle el diseño. Rama `mejora/trabajos-dic24`. La propuesta completa quedó
archivada en `v20-azul` (no es la web y no se publica).

1. **Tres trabajos más** (`content/v17/obras.json`, con su traducción y su caso en `content/paginas/proyectos.mjs`). Sasha y Arango abren la
   galería de la portada en grande; Rumbra va en la fila siguiente y siempre dice que es un piloto con datos ficticios. También salen en
   Desarrollo web (Sasha y Arango), Software (Rumbra) y Cali (Arango). Cada afirmación se comprobó en el propio sitio.
2. **La galería completa sus filas sola**: `anchas()` en `src/pilotos/c/build/obras.ts` decide qué piezas ocupan media fila según cuántas
   haya. Antes lo hacía el JS al cargar.
3. **Los tres se ven en movimiento** (`src/v19/clips.ts`): el propio sitio filmado cuadro por cuadro (`tools/v19/clips`), menos de cinco
   segundos, sin sonido. Corre una vez al llegar, de a uno, y otra al pasar el puntero. No se pide con movimiento reducido, ahorro de datos o red
   lenta. Para sumar otro: una entrada en `filmar.cjs`, `codificar.sh` y `clip` en `obras.json`.
4. **El teléfono de Faro y el portátil de Business OS en 3D** reemplazan dos fotos cuyas pantallas no se leían, en la portada, Agentes,
   Software, Cali y Cartagena. La pantalla va en el idioma de la página. Escenas en `tools/v19/3d` (Blender), pantallas en
   `tools/v19/pantallas` (HTML) y `armar.py`, que las une y exporta a `public/v17/fotos`.
5. **Todas las páginas terminan en el logotipo a media agua** (`tools/v19/mar.mjs`, `src/v19/mar*.ts`): el papel llega hasta la línea del agua y
   lo legal queda en lo hondo. El dibujo quieto viene en el HTML; el agua en tiempo real (WebGL, 2,5 KB) se pide solo al acercarse, se
   mueve cuando alguien llega o la toca y se calma en menos de cinco segundos.
6. **Las imágenes para compartir** muestran los sitios de los clientes completos: recortadas, una cara quedaba a la mitad.
7. En el archipiélago, el rótulo de la isla que queda atrás se apaga: se cruzaba con el título de la siguiente.

Prueba nueva: `node qa/clips.cjs http://localhost:4175/` (los clips y el agua del pie).

## Tercera parte: el Ocean Gadget en 3D y las páginas por tipo de negocio (25-dic)
Pedidos del 25-dic: publicar y seguir puliendo (10:23), rehacer la sección del Ocean Gadget «más realista, más moderna, más
impresionante» (10:27) y dejar la web «más que lista y segmentada para el 2027» (10:33). Rama `mejora/gadget-2027`.

### Ocean Gadget (`#innovacion`)
- **El aparato es el disco del concepto aprobado** (aluminio perforado, cristal negro, anillo de luz blanca), modelado en 3D y calculado con
  Blender: `tools/v19/gadget/` (el orden completo está al comienzo de `pelicula.py`). Antes la web mostraba otro objeto, parecido a un reloj.
- **En computador** la escena se queda fija y la cámara avanza con el scroll: de cerca se enciende el anillo, aparece entero, se abre en seis capas
  con sus nombres y termina de frente. Son 124 cuadros en un solo archivo (`cine.bin`, AVIF) que baja al acercarse, primero uno de cada
  ocho. **En teléfono** corre una vez un video corto (`disco.webm` / `.mp4`) y no se retiene el scroll. Con movimiento reducido, ahorro de datos o
  sin JS queda la foto; todo el contenido está igual.
- **La pantalla está viva** (`src/v19/gadget/pantalla.ts`): un lienzo que se deforma a las cuatro esquinas del vidrio (`proyectar.ts`), se toca, y
  se hace lo mismo con botones de verdad al lado. El anillo cambia de color: gira mientras trabaja, late si espera una aprobación y queda verde
  al terminar. Se arrastra para girarlo. Desde la tarde del 25-dic hace de verdad lo que le piden: ver la cuarta parte.
- **Tres escenas de uso** con IA (cocina, obra, mesa), rotuladas como conceptuales, y la bitácora de ingeniería que ya estaba.
- `/api/gadget-demo` quedó sin enlaces en la página (los PDF ahora se arman en el navegador). El formulario de correo y llamada reales salió de la
  página: nunca se activó.
- Medidas que usa el código (`src/v19/gadget/datos.ts`): las escribe `empacar.py`; si cambia la película, se vuelve a correr completo.
- Safari puede no abrir AVIF con `createImageBitmap`: `cuadros.ts` prueba entonces con una `<img>`, y si tampoco, queda la versión quieta.

### Una página por tipo de negocio (`content/paginas/sectores.mjs`)
| Página | Para quién | Palabra en WhatsApp |
|---|---|---|
| `/clinicas-esteticas` · `/aesthetic-clinics` | Clínicas estéticas, spas y centros de belleza | AGENDA |
| `/contratistas` · `/contractors` | Contratistas y servicios del hogar en Florida | LOCAL |
| `/seguimiento-cotizaciones` · `/sales-automation` | Empresas que venden por cotización | SEGUIMIENTO |
| `/software-empresarial` (ya existía) | Empresas que operan en Excel y WhatsApp | PROCESO |
- La palabra es la misma de la oferta del 2027: el mensaje que llega ya dice de qué se trata. El formulario también manda la página.
- Cada una lleva sus normas con fuente oficial y fecha (`REVISADO_SECTORES` en `comun.mjs`), sus preguntas y pantallas de ejemplo propias
  (`tools/v19/sectores/pantallas.cjs`). Se llega desde la portada, `/soluciones` y el pie de todas las páginas.
- En los datos estructurados llevan su público (`audience`), el servicio que se presta (`servicio`) y la fecha de revisión.

### Lo demás
- El año del pie lo pone el navegador (`src/v19/anio.ts`): el 1 de enero no queda viejo.
- Las fotos 3D del teléfono y el portátil tienen un tamaño para celular (680 px), que pidió PageSpeed.
- PageSpeed de Google sobre lo publicado el 25-dic: portada en móvil 98 / 100 / 100 / 100 (rendimiento, accesibilidad, prácticas recomendadas y SEO;
  antes del gadget nuevo, 100 en todo), en computador 100 en todo; `/contractors` en móvil 100 en todo. 3 de 3 en navegación para agentes de IA y
  sin saltos de diseño. No hay todavía datos de usuarios reales.
- En el pie, el canal y su número salían pegados («WhatsApp+57…»): el enlace es flexible y se come el espacio. Hay una prueba que lo cuida.
- Safari: `libwebkit2gtk` con WebDriver sirve para probar el motor sin un Mac (el guion está en el brain, aprendizajes).

## Cuarta parte: el Ocean Gadget funciona de verdad (25-dic, tarde)
Pedido del 25-dic (14:02): «que de verdad funcione la interacción con el gadget», optimizada, premium y sin tropiezos. Rama `mejora/gadget-vivo`.
La prueba dejó de ser un recorrido con textos fijos: ahora entiende lo que la persona pide y lo hace con sus datos.

### Qué hace
| Se le pide | Hace |
|---|---|
| «Cotiza 20 camisetas a 18.500 y 5 gorras a 12.000 para Ana» | Suma, espera la aprobación y entrega el **PDF** |
| «Mejor 30», «las gorras a 10 mil», «súmale el IVA», «quita el envío» | Cambia esa cotización; nombra el renglón y lo encuentra |
| «Cita con Laura el martes a las 3», «una hora más tarde», «muévela al jueves» | Agenda, avisa si se cruza y entrega el archivo de **calendario** (.ics) |
| «Recuérdame llamar a Ana a las 5», «ya la llamé» | Guarda tareas, avisa a la hora y las marca |
| «Cuenta 5 minutos», «pausa», «súmale 2» | Temporizador con anillo y alarma, aunque la persona esté en otra parte de la página |
| «Llegué», «¿a qué hora llegué?» | Registra llegada y salida, sin repetir |
| «Toma nota de la reunión…» | Escucha el dictado, saca tareas y fechas y entrega el **acta** en PDF |
| Una cuenta, la hora, la fecha, qué es OCEAN, precio, contacto | Contesta |

Lo que saldría de la web (llamar, escribir, buscar en internet) **no se finge**: lo dice y ofrece dejarlo como tarea. Siempre se ve «Prototipo en
desarrollo · carcasa conceptual».

### Cómo está hecho (`src/v19/gadget/`)
- Se le habla, se le escribe o se toca la pantalla, y las tres maneras pasan por lo mismo: `entiende.ts` convierte la frase en una orden,
  `sistema.ts` la ejecuta y dice qué contestar y qué mostrar (`cara`), `pantalla.ts` lo dibuja y `vivo.ts` lo une con la consola, el anillo, la voz y
  los archivos. `gadget.ts` quedó solo con la escena (película, cámara, giro).
- `entiende.ts`, `numeros.ts` y `fechas.ts` son reglas propias en español, inglés y chino. Corren en el navegador: contestan al instante, no
  cuestan por uso y no dependen de ningún servicio. **No adivinan**: si no entienden, dicen qué sí saben hacer.
- La conversación tiene memoria: después de preguntar la hora, «mejor 40» sigue hablando de la cotización.
- El reloj late en un trabajador (`reloj.worker.ts`): con la pestaña atrás la alarma suena a tiempo y el nombre de la pestaña lo dice.
- `documentos.ts` arma el PDF y el .ics sin librerías; solo se descarga cuando alguien pide un archivo.
- **Oye** con el reconocimiento del navegador (`voz.ts`): Chrome, Edge, Safari y, desde la 160, Firefox de computador (ver la quinta parte), o con la voz
  en vivo si está encendida (séptima parte). El micrófono se abre con un toque, se cierra solo y se apaga al salir de la sección. Para eso `vercel.json`
  permite `microphone=(self)`.
- **Contesta con una voz natural grabada.** Nunca usa la del equipo de la persona (séptima parte).
- Lo que la persona pide vive en `sessionStorage` y se borra al cerrar la pestaña. A la medición solo va qué se usó (`gadget_uso`,
  `gadget_archivo`, `gadget_micro`), nunca lo que se dijo. La política de privacidad lo explica.
- Si el programa no carga o no hay JavaScript, la prueba no se muestra. Si la película no llega, la sección se encoge sin mover a la persona de sitio.

### Si una frase falla
Se agrega primero a las pruebas (`qa/gadget-entiende.test.mjs` para una frase suelta; `CHARLAS` en `qa/gadget-sistema.test.mjs` para una conversación) y
después se arregla la regla. Hoy hay unas 800 frases en tres idiomas. Los textos que dice están todos en `textos.ts`.

Prueba en el navegador: `node qa/gadget-vivo.cjs http://localhost:4175/` (escribirle, hablarle, tocarlo con el dedo, archivos, alarma, memoria, permiso
negado y sin reconocimiento de voz). El texto en español de los botones ± y las cifras en voz alta también se prueban en cada build.

## Quinta parte: el gadget en teléfonos difíciles, y una portada que no gasta de más (25-dic, noche)
Rama `mejora/gadget-telefono`, después de publicar el gadget que funciona (`48c7d67`).

### La voz, según el equipo (`equipo.ts` dice con cuál entró; `voz.ts` y `vivo.ts` lo manejan)
| Equipo | Qué pasa | Qué hace el gadget |
|---|---|---|
| iPhone con iOS 27 | Solo la primera escucha de la pestaña recibe sonido; las demás abren y no oyen (WebKit 321436 y 326069, arreglado en su código el 14-dic-2026, sin salir todavía) | No corta la escucha, dice «Dime, te escucho» justo antes de abrir la siguiente y, si no llega nada, «No te oí bien. ¿Me lo repites?». Si aun así no oye, el micrófono abre el teclado para dictar ahí |
| iPhone, después de oír la llamada de Faro o la música de la entrada | El micrófono puede quedar sin sonido, también en versiones anteriores | Lo mismo: habla antes de abrir (`data-sono` en `<html>`) |
| Android | Lo que va a medias puede llegar como «terminado», con confianza cero y repitiendo lo anterior | No corta con eso y junta sin repetir (`junta`) |
| Firefox de computador | Oye en el propio equipo con un paquete que él mismo ofrece bajar, y mientras tanto no avisa nada | Lo explica, no deja un micrófono pendiente de abrirse solo y avisa cuando ya puede oír |
| Dentro de Instagram, Facebook, TikTok… | No hay reconocimiento de voz | El micrófono abre el teclado del teléfono, que trae el suyo |

Cuando WebKit publique el arreglo, `iphoneSordo` (en `equipo.ts`) deja de aplicar solo: mira la versión de Safari.

### Lo que entrega, según el equipo
- **iPhone:** el PDF y el acta salen por el menú de compartir (guardar, imprimir, WhatsApp). La cita se abre como evento del calendario: un
  `blob:` de tipo `text/calendar` **sin** `download` (un enlace `data:` lo bloquea el iPhone sin avisar, y descargada queda como un archivo suelto).
- **Android:** el PDF se descarga y también se comparte. La cita se abre escrita en la aplicación del calendario.
- **Computador:** descarga, y además «Google Calendar» y «Por WhatsApp».
- **Dentro de otra aplicación, en Android:** no hay descargas ni menú de compartir; queda WhatsApp con el texto completo.
- «Mándala por WhatsApp», «envíala por correo», «compártela»: deja el mensaje escrito y **la persona escoge a quién y lo envía**. Si no está
  aprobada, primero lo pregunta. Si lo pidió por voz, el navegador exige un toque: el botón se ilumina.

### No gastar de más
- `src/v19/lejos.ts`: toda animación CSS que se repite se detiene mientras su elemento no se ve. Antes, puntos y anillos a diez pantallas de distancia
  obligaban a rehacer el cuadro 60 veces por segundo todo el tiempo. No hay que anotar nada: las encuentra solo.
- El gadget en reposo redibuja solo la orbe, a 26 cuadros por segundo; si nadie toca la página en 40 segundos, descansa y despierta con cualquier gesto.
- `src/v18/dock-cede.ts` (el botón de contacto que no tapa texto) mira menos puntos, con menos afán si se baja rápido y cada vez más espaciado en reposo.
- Medido en Chromium con el procesador a la cuarta parte: la portada en reposo pasó de 67 % de ocupación a 10 %; bajarla entera, de 65 % a 15 %; y con el
  procesador a la sexta parte, el gadget pasó de 15 a unos 50 cuadros por segundo.

Pruebas: `node qa/gadget-telefono.cjs http://localhost:4175/` imita cada equipo con lo que está documentado de él, y `qa/gadget-safari.py` repite lo del
iPhone en el motor real de Safari (cómo correrla está en el archivo). **No reemplazan probar con un iPhone y un Android de verdad.** Firefox 162 real sí se probó (portada y gadget; sin la descarga de voz).

### Películas más livianas (25-dic, 23:00)
La de entrada y la del fondo del mar están en AV1 (Chrome, Edge, Firefox), HEVC (Safari) y el H.264 de antes como respaldo. `src/v19/peli.ts` escoge;
`tools/v19/peliculas.sh` las hace desde los originales de la rama `assets/v17-blanco`. En Chrome a 1280: de 5,0 a 2,5 MB entre las dos; en pantalla grande,
de 7,3 a 3,3 MB. Cada versión se parece al original igual o más que la anterior (SSIM cuadro contra cuadro). Prueba: `qa/peliculas.cjs`.

## Sexta parte: el gadget entiende y espera, y una puerta para empresas grandes (26 al 28-dic)
Rama `mejora/pulido-dic26`.

### El gadget: qué fallaba y qué cambió
- **Cortaba a la gente.** Chrome de computador cierra la escucha a los 0,5 s de silencio. Ahora escucha de corrido y es el gadget el que decide cuándo
  terminó la frase: espera más si quedó a medias («cotiza 20…»), menos si ya se entiende (`S.pausa`).
- **Se rendía en silencio.** El reloj arranca cuando la persona da el permiso, no cuando toca; si el micrófono no abre, lo intenta otra vez solo. Y si no se
  puede, dice qué pasó: no abrió, no llega sonido de tal micrófono, oyó pero no entendió las palabras, falló la red.
- **Entendía poco.** «Son 3 palos», «mejor el jueves», «quítale el último», «¿cuánto es eso con IVA?», «divídelo en tres», saludos y preguntas sobre él mismo.
  Lo que se sale de lo que hace vive en `charla.ts`; lo que se agregó se prueba en `qa/gadget-vida.test.mjs`.
- **Solo entendía de tú.** Aquí casi todo el mundo habla de usted o de vos: «cotíceme», «agéndelo», «córralo media hora», «me regala una cotización», «hágame
  acuerdo», «pa’ Laura», «tipo 5», «hágale pues». `trato.ts` pasa esas formas a una sola antes de leer la frase, y así cada regla se escribe una vez. A la
  persona se le sigue mostrando lo que dijo.
- **A quién va, y dicho como se habla.** «Cotízale a María 10 camisas», «hazle una cotización al señor Ruiz por 2 mesas», «send Laura a quote for 3 chairs».
  En el documento va «Señora Gloria»; en la frase, «para la señora Gloria», «con el contador», «con don Carlos». Al anotar dice para cuándo quedó («el
  martes, 5 de enero»), para que se note si entendió otro día.
- **Las cuentas de un negocio:** con IVA y sin él, con descuento, repartidas entre varios o en cuotas, y seguir desde el último resultado («la mitad de eso»).
- **Las listas se parten:** «comprar leche, pan y huevos» son tres tareas, y «ya compré la leche» tacha solo la leche.
- **Si la red fallaba, quedaba vacío.** Ahora vuelve a pedir su código y su película; si no llegan, lo dice y deja un botón para cargar de nuevo. El PDF, el acta
  y la cita viajan con él (antes se pedían al tocar «Descargar»).
- **La pantalla no llegaba nunca** en celulares acostados de 360 a 380 px de alto (el video esperaba a que se viera más de la mitad del aparato, y no cabía),
  ni cuando la descarga de la película se quedaba colgada o fallaba la foto. Ahora, con el celular acostado, el aparato queda fijo a un lado y la prueba pasa
  al otro; si en 9 s no llega nada, se sigue sin película; y al girar el teléfono no se pierde el sitio. El archivo de cuadros trae primero el recorrido
  completo y el de frente, y al final los de girar (`empacar.py --orden` los reordena sin volver a comprimir). Prueba: `qa/gadget-llega.cjs`.
- **El botón de contacto** ya no tapa la pantalla del gadget: `dock-cede.ts` la cuenta como si fuera texto.
- **La orbe** tiene luz propia y sin borde duro, y los textos de la película ya no se pisan al bajar.
- Para mirar un micrófono que no responde: `/?voz#innovacion` muestra en pantalla lo que va pasando, sin mandar nada a ninguna parte.
- Prueba nueva: `qa/gadget-voz.cjs` imita a Chrome de computador.

### Empresas medianas y grandes, y «Cómo trabajamos» (`content/paginas/empresas.mjs`)
- `/empresas` y `/mid-size-companies`: software a la medida por etapas. `/como-trabajamos` y `/how-we-work`: contrato, cuentas, datos, accesos, pagos y salida; lo
  que revisan gerencia, finanzas, sistemas y legal antes de firmar.
- **Lo que dicen es un compromiso, no un adorno.** Si cambia la forma de contratar, de alojar o de manejar las claves, se cambia ahí el mismo día.
- Las cifras de afuera llevan fuente y fecha (`REVISADO_EMPRESAS` en `comun.mjs`).
- El formulario de la portada pregunta, si la persona quiere, cuántas personas trabajan en la empresa (`tamano`), y la solicitud lleva la primera página de la
  visita (`entrada`) y la campaña aunque se haya navegado después. Los dos son campos nuevos y opcionales del contrato de `/api/lead`.
- En inglés, la línea de Estados Unidos va antes que WhatsApp también en las páginas internas.

### Tamaños que no se habían mirado
768, 844 × 390 (celular acostado), 320, 1920 y 2560: filas de soluciones en la tableta, el teléfono de Faro que se salía de su carcasa en pantallas bajas, los
canales y el chat a 320, y las cifras del fundador, que se montaban en monitores grandes.

`qa/dist.test.mjs` ahora también revisa que cada imagen lleve el sello (`?v=`) de su contenido.

## Séptima parte: una voz natural, y un micrófono que dice qué le pasa (28-dic)
Rama `mejora/pulido-dic26`. Pedido de Juan Diego: la voz sonaba falsa y el micrófono no se conectaba.

### La voz (`habla.ts`)
La de antes era la que trae el equipo de cada persona, y en muchos suena a robot. Ahora hay una sola por idioma, y es natural: Kate en español (la misma del
aparato), Olivia en inglés y Yating Lin en chino.

| Qué dice | De dónde sale | ¿Gasta créditos? |
|---|---|---|
| Lo que no lleva datos, y lo que contesta a los ejemplos de la página | 446 grabaciones: `public/v19/voz/<idioma>/<huella>.mp3` | No |
| Lo que lleva datos: «Son trescientos setenta mil pesos para Laura» | La voz en vivo: `/api/voz` la pide a ElevenLabs | Sí |
| Lo mismo, si el servicio está apagado o se demora más de 2,6 s | La frase general grabada («Lista. Revisa el total en la pantalla»). Los datos se leen en la pantalla | No |

- `leer.ts` convierte lo escrito en lo que se dice: «$ 370.000», «3:00 p. m.» o un teléfono van en palabras. Sin eso, la voz leía pesos como dólares.
- **El nombre de cada grabación sale de su frase.** Si cambias un texto de `voz` u `otras` en `textos.ts`, hay que grabarlo otra vez: las pruebas fallan y dicen
  cuál falta (`node tools/v19/voz/frases.mjs --faltan`). `voces.ts` no se edita a mano.

**Para grabar frases:**
1. `node tools/v19/voz/frases.mjs > tools/v19/voz/frases.json` y se sube en una rama de paso. Ese archivo no va en la rama de trabajo.
2. El flujo de n8n «OCEAN · Voz del gadget (grabar frases, a mano)» lee la lista de esa rama, graba de a dos y devuelve cada una junto con lo que se le entiende
   al oírla. Va despacio a propósito: el cupo de ElevenLabs es uno solo para toda la cuenta, y de ahí también hablan los agentes de los clientes.
3. `python3 tools/v19/voz/monta.py <carpeta>` les quita el silencio de los bordes, las empareja en volumen, borra las que sobran y escribe `voces.ts`.
4. **Se compara lo entendido con la frase, una por una.** Así se vio que «Done, I deleted…» salía como un nombre propio.

### La voz en vivo (encendida el 29-dic por n8n)
Llega a ElevenLabs de una de dos maneras. Si están las dos, se usa la primera:
1. **Con clave propia:** `ELEVENLABS_API_KEY` en Vercel. Es la más rápida, porque la voz suena mientras se genera. La clave solo necesita *Text to Speech* y *Speech to Text*, y
   conviene ponerle un tope mensual en ElevenLabs. **La variable existe desde el 10-dic, pero está vacía**, así que hoy no se usa.
2. **Por n8n, la que está en uso:** el flujo «OCEAN · Voz del gadget (web)», con la credencial de ElevenLabs que ya tiene y `PUENTE = true` en `tools/v19/voz/viva.mjs`. La función se presenta
   con un token calculado a partir de `BAJA_WEBHOOK_URL`, y el flujo solo guarda su huella (patrón «puente con huella» del brain). **Si esa variable cambia, la voz en vivo
   se cae** y el gadget sigue con sus grabaciones: `{ que: 'huella', lang: 'es' }` a `/api/voz` en la vista previa da la huella nueva para el flujo.

Medido en la vista previa: la ficha para oír llega en 0,3 s, y una frase con datos empieza a sonar entre 1 y 1,5 s después de pedirla.

Cómo funciona:
- El gadget también **oye** con ElevenLabs (`oidovivo.ts`): abre el micrófono de frente, funciona igual en todos los navegadores y, si el servicio no
  contesta, sigue con el del navegador sin que la persona haga nada.
- El sitio lo sabe al armarse (`tools/v19/voz/viva.mjs`), y con eso cambian solas la nota de debajo del gadget y la política de privacidad (su fecha, en
  `tools/v18/legales.mjs`). En `localhost` está apagada: `?viva` la enciende para que la prueba imite el servicio.
- `VOZ_APAGADA=1` y volver a publicar la apaga. Topes (`api/voz.js`): por persona, 70 frases y 50 escuchas cada 10 minutos; por día, 120.000 letras y 1.500 escuchas
  por cada copia de la función. Por n8n hay además un tope diario para todos juntos, en el nodo «¿Cabe hoy?». Al llegar al tope el gadget sigue con sus grabaciones.
  En el registro no queda nunca lo que se dijo, y el flujo de n8n no guarda sus ejecuciones.
- La clave no sale del servidor: el navegador recibe una ficha de un solo uso. La CSP permite `wss://api.elevenlabs.io` y nada más nuevo.

### El micrófono (`micro.ts`)
El reconocimiento del navegador solo dice «no se pudo». Abriéndolo de frente se sabe la causa, y cada una se arregla distinto:

| Qué pasa | Qué le dice a la persona |
|---|---|
| Una extensión, o un asistente que controla la pestaña, lo retiene: el navegador se queda esperando sin avisar | Que abra la página en otra ventana (a los 4 s, no se queda «abriendo») |
| El navegador tiene permiso y el computador no se lo da | Dónde se activa en su equipo |
| Otra aplicación lo está usando | Que la cierre |
| La persona no ha contestado el aviso, lo cerró o dijo que no | Dónde está el aviso y cómo se cambia |
| Está conectado y no manda sonido | Cómo se llama ese micrófono, con botones para probar los otros que tenga (se recuerda el que sirva) |
| El micrófono está bien y el que no contesta es el servicio de voz del navegador | Que siga por escrito |

**En una pestaña que controla Claude in Chrome el micrófono no abre nunca**, aunque haya permiso: la extensión cambia esa función. Para probarlo hay que abrir la
página en una ventana normal.

### Lo que se entiende al dictar
El servicio escribe con mayúscula, punto final, «$18.500» y «3:00 p. m.». El punto final ya no cambia nada. «El martes 5 de enero» y «el martes 5» van a ese día, y si la
fecha cae en otro año lo dice («20 de diciembre de 2027»).

El 29-dic se dijeron en voz alta 80 frases (las 38 de ejemplo de la página y 42 más, como se habla en un negocio) y se leyó lo que el servicio escribe de verdad.
Están en `qa/gadget-sistema.test.mjs`. De ahí salió esto (`precio.ts`):

| Lo que se dice | Lo que escribe el servicio | Lo que se entiende |
|---|---|---|
| «twenty shirts at eighteen fifty» | `Quote 20 shirts at 1850.` | US$ 18.50. Solo con cinco unidades o más: «3 laptops at 1250» se queda como está |
| «five caps at twelve» | `Add five caps at 12:00.` | US$ 12, no el mediodía |
| «trescientos mil en total» | `por 300 000 en total.` | El precio de todo junto: se reparte entre las unidades. Antes se multiplicaba |
| «十八块五» | `18块5` | 18.50 |

- «Déjala en 450 mil en total» lleva la cotización a ese valor, con su descuento y su IVA. Varias cosas por un solo precio van en un renglón.
- «Toma nota: llamar al contador y enviar la factura» es una nota con dos tareas. Antes, por decir «factura», pedía un precio.
- La comilla curva de los teléfonos («What’s the total?») vale igual que la recta.

### Pruebas
- `qa/gadget-voz.test.mjs`: topes, privacidad, sonido y final de frase. Corre en cada build.
- `qa/gadget-voz.cjs`: el micrófono en Chrome de computador, con cada causa de la tabla. `qa/voces.cjs` anota qué grabación suena.
- `qa/gadget-viva.cjs`: la voz en vivo, con el servicio imitado (`?viva`, solo en `localhost`).
- **Falta hablarle con un micrófono de verdad**, y probarla en un iPhone y un Android.
- Las pruebas no salen a internet: `qa/lead.mjs` quita `LEAD_WEBHOOK_URL` y cierra la red. Mientras no lo hacía, cada publicación en Vercel mandaba una solicitud falsa
  («Hotel Ejemplo») al flujo de verdad.

## Pendiente en el código (sin apuro)
- `public/` guarda 123 MB de medios de la v3 a la v16 que ninguna página pide (`v3/`, `v6/`, `assets/hero`, `v17/pilotos`, `trabajo/`, `america/`…).
  No le pesan a quien visita, pero alargan cada publicación. Antes de sacarlos: `public/email/` sí se usa, en las firmas de correo.

## Pendiente (no depende del código)
- Search Console: enviar el mapa del sitio, pedir indexación de las páginas nuevas y revisar que el sitio esté incluido en las
  funciones de IA. Hace falta entrar con la cuenta de Juan.
- Bing Webmaster Tools: sumar el sitio (se importa desde Search Console) para ver las citas de Copilot.
- Directorios y perfiles: textos listos en el brain, `brain/documentos/directorios/KIT.md`.
- Decisiones de Juan: publicar rangos de precio, nombre de Faro, datos legales de la política de privacidad.
