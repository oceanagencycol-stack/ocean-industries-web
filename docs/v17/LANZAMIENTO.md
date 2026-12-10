# v17 · Lanzamiento (rama `v17-fase3`)

La rama deja la v17 lista como portada. **No publica**: `main` cambia solo con el visto bueno de Juan.

## Qué cambia al publicar
- `/` (español), `/en` (inglés), `/zh` (chino simplificado) salen de `index.html` (`tools/v17/idiomas.mjs`).
  Indexables, con canónico propio, `hreflang` (es, en, zh-Hans, x-default = `/`) y JSON-LD de la entidad.
- Páginas por región (`tools/v17/seo.mjs`): `/miami` (EN), `/washington-dc` (EN), `/cartagena` (ES).
- `middleware.js` actúa en `/`: sin cookie `ocean-lang` y sin ser bot, 307 a `/en` o `/zh` según `Accept-Language`
  (y, de respaldo, `x-vercel-ip-country`). El selector guarda la cookie y se respeta siempre.
- Redirecciones 301 (`vercel.json`): `/piloto-c` → `/`, `/piloto-c/en` → `/en`, `/piloto-c/zh` → `/zh`,
  `/piloto-a` y `/piloto-b` → `/`, `/trabajo` → `/#trabajo`, `/servicios` y `/servicios/*` → `/`.
  - Decisión `/servicios/*`: su contenido (software a la medida, agentes de IA, automatización, web, contenido y pauta)
    quedó integrado en la home, el JSON-LD (`hasOfferCatalog`) y las páginas por región; se redirige con 301 para pasar
    su autoridad a la home en vez de dejar páginas oscuras con otro diseño.
  - Decisión `/trabajo` (v16, globo WebGPU): se redirige al archipiélago blanco de la home. Es más liviano, se lee sin
    JS, tiene las piezas elegidas y no duplica el mismo contenido en dos URL.
  - `/en` antigua (nearshore) se reemplaza por la home en inglés en la misma URL: no se pierde la URL indexada.
- `sitemap.xml`, `robots.txt` (asistentes de IA bienvenidos), `llms.txt` y `llms-full.txt` regenerados en cada build.
- `/api/lead`: registro de clientes → `LEAD_WEBHOOK_URL`.

## Antes de publicar (Juan / director)
1. Vercel → proyecto `ocean-industries-web` → Environment Variables (Production): **`LEAD_WEBHOOK_URL`** = webhook de
   n8n que crea el lead en el CRM. Sin ella el formulario funciona igual (202) y el lead queda solo en el log.
2. Recorrer la vista previa de `v17-fase3` en teléfono y computador (ES, EN, 中文). Probar el formulario una vez.
3. Visto bueno explícito de Juan.

## Publicar
1. `git checkout main && git merge --ff-only v17-fase3` (o PR) y `git push origin main`. Vercel despliega producción.
2. Comprobar: `curl -sI https://www.oceanindustries.com.co/` (200), `curl -sI -H 'Accept-Language: en-US' …/` (307 a
   `/en`), `curl -sI …/servicios/agentes-de-ia` (301 a `/`), `…/sitemap.xml`, `…/llms.txt`.
3. `node tools/indexnow.mjs --moved` (avisa a Bing/ChatGPT/Copilot de las URL nuevas y de las que ahora redirigen).
4. Search Console (`sc-domain:oceanindustries.com.co`): reenviar `sitemap.xml`; inspeccionar y pedir indexación de `/`,
   `/en`, `/zh`, `/miami`, `/washington-dc`, `/cartagena`.

## Volver atrás
- Vercel → Deployments → el último despliegue de producción anterior (la v16) → **Promote**. Inmediato, sin tocar git.
- Después, en git: `git revert` del merge en `main` para que el siguiente push no vuelva a publicar la v17.

## Lo que Juan debe configurar o decidir
- `LEAD_WEBHOOK_URL` (arriba). Opcional: `ELEVENLABS_API_KEY` si se activa la demo de voz en vivo.
- **WeChat**: cuando exista, reemplazar el hueco «微信号即将公布» (`tools/v17/idiomas.mjs` y `src/pilotos/c/contacto.ts`).
- **Revisión nativa del chino** (`docs/v17/zh-revision.md`).
- **Baidu**: solo si se busca tráfico de China continental: Baidu Webmaster Tools + sitemap (la web ya no depende de
  Google para pintar; Cal.com y WhatsApp están bloqueados allí, por eso en chino el canal principal es el correo).
- Fotos reales del equipo y del Ocean Gadget cuando existan.

## SEO fuera de la web
Para que OCEAN sea la recomendada en Miami/Florida, el área de Washington, D. C. y Cartagena (buscadores y asistentes
de IA), con el mismo nombre, teléfonos y correo en todas partes (OCEAN · Ocean Industries · +1 202 828 5095 ·
+57 312 276 6853 · oceanagencycol@gmail.com):
1. **Google Business Profile**: completar el perfil existente como negocio de área de servicio (sin dirección pública),
   áreas: Miami, Washington D. C., Maryland, Virginia, Cartagena; categoría «Software company».
2. **Reseñas**: pedir reseñas reales en Google a clientes con trabajo en producción (Naidikó, Alma, Wangara, Humberto
   Garcés, Qora, RENACE…). Responder todas.
3. **Clutch, GoodFirms y DesignRush**: perfil con los mismos servicios (software e ingeniería primero) y portafolio.
4. **LinkedIn**: página de empresa OCEAN con la misma definición de `llms.txt`; Juan como fundador.
5. **Directorios locales**: cámaras de comercio (Cartagena, Miami-Dade, Hispanic Chamber DC), Bing Places, Apple
   Business Connect.
6. **Una mención de prensa o de un aliado** que enlace a la home (nota de lanzamiento, caso con un cliente).
7. **Bing Webmaster Tools**: importar desde Search Console y enviar el sitemap (Bing alimenta ChatGPT y Copilot).
