/**
 * Runner local equivalente al Routing Middleware de Vercel: delante de `vite preview` (4175) corre middleware.js en
 * las rutas de su `config.matcher` y, si no responde, pasa la petición tal cual. Con encabezados reales (curl):
 *   node qa/middleware-runner.mjs &   # escucha en 4176
 *   curl -sI -H 'Accept-Language: en-US' http://localhost:4176/
 */
import http from 'node:http'
import mw, { config } from '../middleware.js'
const UP = process.env.UP || 'http://localhost:4175'
const PORT = +(process.env.PORT || 4176)
const match = (p) => config.matcher.some((m) => m === p)
http
  .createServer(async (q, s) => {
    const url = new URL(q.url, `http://${q.headers.host}`)
    if (match(url.pathname)) {
      const r = mw(new Request(url, { headers: q.headers }))
      if (r) {
        s.writeHead(r.status, Object.fromEntries(r.headers))
        return s.end()
      }
    }
    const up = await fetch(UP + q.url, { headers: q.headers, redirect: 'manual' })
    s.writeHead(up.status, { 'content-type': up.headers.get('content-type') || 'text/html', 'x-runner': 'pass' })
    s.end(Buffer.from(await up.arrayBuffer()))
  })
  .listen(PORT, () => console.log(`[runner] middleware delante de ${UP} en http://localhost:${PORT}`))
