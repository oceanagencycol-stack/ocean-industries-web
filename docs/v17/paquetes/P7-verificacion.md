# P7 · Verificación independiente

**Modelo:** opus · **Rama:** `v17-verificacion` (solo agrega el informe) · **Depende de:** P0–P6 fusionados en
`v17-demo` · **Lee:** `00-COMUN.md` y `PLAN.md` entero; cada brief `P0`–`P6` (sus criterios de aceptación); la skill
`ocean-diseno-moderno` v4 (si la tienes; si no, sus tres pruebas están en el §4 del PLAN y en `00-COMUN.md`).

## Objetivo
Decir, con evidencia, si `v17-demo` está lista para mostrársela a Juan. **No arreglas nada:** reportas cada hallazgo con
su severidad, su dueño (P0–P6) y cómo reproducirlo. No construiste nada de esto; tu juicio es independiente.

## Archivos que son tuyos
`docs/v17/VERIFICACION.md` y `qa/v17/verificacion/**` (capturas y salidas).

## Qué revisas
1. **Construcción:** `npm ci && npm run typecheck && npm run build` limpio. Con `node qa/v17/servir.mjs 4175`, todas las
   pruebas del PLAN §11; copia la última línea de cada una.
2. **Presupuestos** (PLAN §8), con `peso.cjs` y `auditoria.mjs`:
   - Lighthouse móvil ×3 por página en `/`, `/en`, `/recepcionista-ia`, `/en/ai-receptionist`, `/software-a-la-medida`
     y `/lab`; da la mediana.
   - En el sandbox, el rendimiento sin GPU puede salir bajo: compáralo con `?tier=0` y dilo.
3. **Diseño:** arma la hoja de contactos de cada página a 1440 y a 390 y aplica las tres pruebas:
   - **Word:** dos secciones seguidas sin color, imagen ni cifra héroe.
   - **IA:** tarjetas redondeadas, píldoras, la misma fórmula repetida, brillos, números fantasma, íconos de stock.
   - **Saturación:** más de tres recursos por sección, o un adorno que no informa.

   Compara además la portada con `lamina.html`.
4. **Honestidad:**
   - `honestidad.mjs`;
   - lee **todo** el texto visible de las 12 páginas y del `llms.txt` contra `content/v17/`;
   - sin cifras sin fuente, clientes, precios, Qora ni portugués;
   - la llamada, la escena, la demo en vivo y las fotos llevan su rótulo;
   - el Gadget dice «no está a la venta» y Growth Studio «en desarrollo»;
   - el dato de Invoca tiene fuente y fecha visibles.
5. **Accesibilidad:**
   - recorrido completo con teclado (salto, barra, menú del teléfono, señal, pestañas, preguntas, formulario y paso 2);
   - foco visible y nombres accesibles;
   - un `h1`;
   - contraste de los pares usados;
   - reduced motion emulado, sin JS y `?tier=0`: el contenido se lee completo.
6. **Comportamiento:**
   - la señal: sin audio antes del clic, sincronía, vista previa con pausa, escenarios, `?demo=miami`;
   - el formulario: sin JS va a Cal.com prellenado; con JS hace `POST /api/lead` y el paso 2;
   - el abismo duerme en el papel;
   - la demo en vivo apagada sin la bandera y, con la bandera, con el falso;
   - las redirecciones;
   - la CSP en la consola;
   - pagos sin pagar.
7. **SEO:** títulos y descripciones, `hreflang` recíproco, JSON-LD válido, sitemap, robots y `llms*.txt`.
8. **Lo que no se puede verificar aquí:** fps en un Android real, Safari en iOS (audio y micrófono), la demo en vivo real
   si no hay llave. Lístalo como pendiente, no como aprobado.

## Formato de `docs/v17/VERIFICACION.md`
- **Veredicto:** «mostrar a Juan» / «mostrar con reservas» / «no mostrar», con una línea de por qué.
- **Tabla de hallazgos:** #, severidad (bloqueante / importante / menor), dueño, qué pasa, cómo reproducirlo, evidencia
  (ruta de captura o salida).
- **Tabla de criterios de aceptación** de P0–P6: cumple / no cumple / no verificable.
- **Presupuestos medidos** frente al PLAN §8.
- **Hojas de contactos:** rutas.

## Criterios de aceptación
1. El informe cubre los ocho puntos.
2. Cada bloqueante es reproducible con un comando o una ruta.
3. Commit y push de la rama.
