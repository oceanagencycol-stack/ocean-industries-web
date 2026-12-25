# OCEAN · oceanindustries.com.co

El sitio de OCEAN (Ocean Industries), empresa de software e inteligencia artificial fundada en Cali, Colombia: software a la medida,
agentes de IA para llamadas y WhatsApp, CRM, automatización, sitios web y marketing. En español, inglés y chino.

- **Portada** (`index.html`, `src/pilotos/c/`): soluciones, una llamada de ejemplo con IA, demostraciones que se usan ahí mismo, trabajos en
  línea, el Ocean Gadget en 3D y el formulario de contacto. El inglés y el chino se generan de la misma página.
- **Páginas internas** (`content/paginas/`): soluciones, ciudades, tipos de negocio, proyectos, una guía para probar agentes de IA y la empresa.
  Un archivo por tema; el HTML, el mapa del sitio, `llms.txt` y los datos estructurados se arman en cada build.
- **Servidor** (`api/`): el registro del formulario y dos PDF de ejemplo, en Vercel Functions.

```bash
npm install
npm run dev                          # http://localhost:5175
npm run build                        # arma las páginas, corre las pruebas y compila
npx vite preview --port 4175         # y luego las pruebas de navegador de qa/
```

| Para | Leer |
|---|---|
| Cambiar algo (personas y agentes) | `CLAUDE.md` |
| Contenido, SEO, trabajos, 3D, Ocean Gadget | `docs/v19/NOTAS.md` |
| Diseño, contacto y medición | `docs/v18/NOTAS.md` |
| Vercel y variables | `DEPLOY.md` |

Producción es `main`. El trabajo va en una rama y Vercel arma la vista previa.
