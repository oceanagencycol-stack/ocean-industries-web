# El saludo de año nuevo 2027

Pedido en el chat el 31-dic-2026, 22:05: «una animación premium» en las primeras semanas de enero que diga feliz año 2027 y gracias por elegirnos.

**Qué se ve.** La marea sube y cubre un 2026 en tinta; debajo del agua el 6 se vuelve 7; la marea baja y deja el 2027 a medio sumergir,
con «Feliz año» encima y «Gracias por elegirnos.» en el agua. Después el mar se retira y aparece la portada. Dura unos 7,5 s.
En el teléfono los números van en dos filas. Español, inglés y chino.

**Cuándo.** Del 1 de enero a las 0:00 al 17 de enero a las 23:59, hora de Colombia, para todo el mundo a la vez. Se enciende y se apaga solo.
Las dos fechas están en el script de arranque de `index.html` (`Date.UTC(2027,0,1,5)` y `Date.UTC(2027,0,18,5)`).

**A quién.** Una vez por persona (`localStorage: oc-2027`), en la portada. En esa visita no sale la película de entrada. No sale si la persona
llega a una sección (`#…`), pidió movimiento reducido o ahorro de datos. Toda la temporada queda en la portada una línea, «2027 · Feliz
año. Gracias por elegirnos.», que lo repite al tocarla.

**Nunca retiene a nadie.** La rueda, un toque, Escape o «Saltar» lo terminan; a los 11 s se cierra pase lo que pase; si su archivo no llega
o no hay WebGL, la portada abre igual o se ve el 2027 quieto.

**Cómo está hecho.** El mar es el del pie (`src/v19/mar-agua.ts`) a pantalla completa, con cuatro escenas (seca y hundida, con 6 y con 7).
Los números son trazos de Unbounded 700 puestos en el HTML, así que se ven antes de que llegue la letra. WebGL puro: 8 KB que solo se piden si toca.

**Probar.** `/?2027` lo muestra siempre. `node qa/ano.cjs http://localhost:4175/ [carpeta]` revisa fechas, tamaños, salidas y casos difíciles.

**Quitarlo** (no urge: después del 17 de enero no hace nada): borrar `src/v21/ano.*`, `qa/ano.cjs`, el bloque `.ano` y el botón
`.hero__ano` de `index.html`, su parte en `main.ts` y en el arranque (huella nueva en `vercel.json`) y sus cinco textos en `pagina.json`.
Para el 2028: cambiar los números (`a6`, `a7`), los textos y las dos fechas.
