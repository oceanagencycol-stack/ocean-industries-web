# Reglas comunes a todos los paquetes de la v17

Lee esto completo antes de tu brief. Tu brief manda sobre esta hoja si se contradicen.

## Contexto en una línea
OCEAN (oceanindustries.com.co) es una empresa de ingeniería de software e IA. La v17 es la web «Demo, no promesas»:
vende dos productos (AI FrontDesk y Business OS) y los muestra funcionando. Lee `docs/v17/PLAN.md` entero: concepto,
decisiones, mapa, sistema visual, motion, presupuestos, contratos y verificación.

## Lee antes de tocar nada
1. `docs/v17/PLAN.md`, en especial los §§ que nombra tu brief.
2. `docs/v17/lamina.html`: ábrelo en el navegador. Es la referencia visual. Sus valores de CSS (tokens, tamaños,
   espaciados) son los de la web.
3. `CLAUDE.md` del repo (reglas e historia técnica) y `content/v17/sitio.mjs` (constantes y formato del contenido).
4. El código que vas a reutilizar, **leyéndolo antes de importarlo**.

## Reglas duras
- **El repo es PÚBLICO:**
  - No escribas estado comercial, precios internos, nombres del equipo, clientes, presupuestos, credenciales ni URLs
    firmadas.
  - Clientes que salieron: solo se dice «salen de la web por decisión de Juan (9-dic)».
  - Qora no aparece.
- **Honestidad:**
  - Nada de cifras sin fuente y fecha visibles, clientes, logos ni testimonios.
  - Nada de precios.
  - El Gadget «no está a la venta» y Growth Studio «en desarrollo».
  - Lo de ejemplo lo dice.
  - Nunca se genera la cara ni la voz de Juan.
- **El texto vive en `content/v17/*.mjs`.** No escribas texto visible en HTML, TS ni CSS. Si falta una cadena o no cabe,
  agrégala en el archivo de contenido **de tu paquete** o repórtalo; no reescribas el de otro.
- **Marca:**
  - Sale de `marca/v3/` por los marcadores del build (`<!--LOGO:clase-->`, `<!--LOGO_R:clase-->`, `<!--SIMBOLO:clase-->`)
    y no se redibuja.
  - En los textos se escribe «OCEAN»; «Ocean Industries» es solo el nombre legal.
- **Diseño** (skill `ocean-diseno-moderno` v4):
  - Una firma (la señal); el resto quieto.
  - Sin tarjetas redondeadas, píldoras, sombras, brillos, `backdrop-filter`, números fantasma, íconos de stock ni emojis.
  - Esquinas rectas; botones con radio de 2 px.
  - Máximo tres recursos por sección y un héroe por sección.
- **Accesibilidad:**
  - Un solo `h1` por página.
  - Foco visible.
  - Contraste AA con los pares medidos del PLAN §6.
  - `prefers-reduced-motion` en CSS **y** en JS.
  - Todo se lee sin JS.
  - Nada de letras separadas por espacios reales.
- **Rendimiento:** los presupuestos del PLAN §8. Nada pesado antes de `load`; lo de terceros, después de un clic.
- **Archivos:**
  - Toca **solo** los archivos que tu brief dice que son tuyos.
  - Si necesitas un cambio en un archivo ajeno (`vite.config.ts`, `vercel.json`, `package.json`, el contenido de otro),
    para y descríbelo en tu reporte, con el cambio exacto.
  - No agregues dependencias. P0 es el único que toca `package.json`.
- **HTML generado:** las páginas salen de `tools/v17/build.mjs` y están en `.gitignore`. No commitees HTML generado.

## Cómo trabajar
- Rama y worktree propios, desde `v17-demo` actualizado (después de la fusión de P0):
  ```bash
  git -C /home/claude/ocean-industries-web fetch origin
  git -C /home/claude/ocean-industries-web worktree add /home/claude/ow17-<paquete> -b v17-<paquete> origin/v17-demo
  cd /home/claude/ow17-<paquete> && npm ci
  ```
- Prueba local:
  ```bash
  npm run typecheck && npm run build
  node qa/v17/servir.mjs 4175   # en segundo plano: sirve dist/ como Vercel
  ```
  Las pruebas de tu paquete van contra `http://localhost:4175`.
- **Playwright:** `NODE_PATH=$(npm root -g) node script.cjs`, con `chromium.launch()` sin opciones. Capturas a 1440×900,
  1210×653 y 390×844; míralas tú con Read antes de dar algo por listo.
- **Skills útiles,** si tienes la herramienta Skill:
  - `anthropic-skills:impeccable` y `frontend-design` (oficio de interfaz);
  - `anthropic-skills:ocean-neuro` / `ocean-persuasion` (copy que convierte sin presión);
  - `anthropic-skills:ocean-seo` (SEO, GEO, schema);
  - `anthropic-skills:ocean-motion-premium` (motion);
  - `anthropic-skills:playwright-cli` (verificación).
  - La skill de diseño de Ocean manda sobre todas.
- **Commits:**
  - Con la identidad de Ocean, armando el correo en el shell:
    ```bash
    E=oceanagencycol; E="$E@gmail.com"
    git -c user.name=oceanagencycol-stack -c user.email="$E" commit -m "v17 <paquete>: …"
    ```
  - Al final del mensaje, los dos renglones que te pase el despacho (Co-Authored-By y Claude-Session).
  - Push en cada avance: `git push -u origin v17-<paquete>`.
  - No toques `main`. No despliegues a producción.
- No gastes créditos de medios ni hagas llamadas pagadas, salvo que tu brief lo permita.

## Formato de vuelta (corto)
1. Rama y último commit.
2. Qué quedó hecho, punto por punto contra los criterios de aceptación de tu brief.
3. Evidencia: comandos con su salida final y rutas de las capturas.
4. Lo no verificado y por qué.
5. Cambios que necesitas en archivos ajenos, con el diff exacto.
6. Cadenas de texto que agregaste o que no caben.
