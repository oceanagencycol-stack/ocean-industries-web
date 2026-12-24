/**
 * Los formularios y la medición de punta a punta, sin tocar nada real: /api/lead se simula, cal.com no se abre y Google
 * recibe un gtag de mentira sobre el dominio oficial interceptado. Recorre la cotización, la demostración con agenda, el
 * CRM caído, inglés, chino, una página interna, los eventos de la medición y la lectura sin JS.
 *   npm run build && npx vite preview --port 4175     (en otra terminal)
 *   NODE_PATH=$(npm root -g) node qa/formularios.cjs  → «todo en verde»
 */
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path')
const DIST = path.resolve(__dirname, '../dist'), O = 'https://www.oceanindustries.com.co'
const LOCAL = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', ico: 'image/x-icon', mp4: 'video/mp4', m4a: 'audio/mp4' }
const REF = '0f8fad5b-d9cb-469f-a165-70867728950e'
let fallas = 0
const ok = (c, t) => { console.log((c ? '  ok   ' : '  MAL  ') + t); if (!c) fallas++ }

async function abrir(b, url, { lead = 'ok', gpc = false, opts = {} } = {}) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-CO', ...opts })
  const p = await c.newPage()
  const x = { p, c, leads: [], pedidos: [], errores: [] }
  await p.addInitScript((gpc) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    if (gpc) Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true })
    window.__open = []
    window.open = (u) => (window.__open.push(u), null)
  }, gpc)
  await c.route('**/*', async (r) => {
    const u = new URL(r.request().url())
    if (u.host === 'www.googletagmanager.com') { x.pedidos.push(u.href); return r.fulfill({ contentType: 'text/javascript', body: '/* gtag */' }) }
    if (u.origin !== O) return r.abort()
    if (u.pathname === '/api/lead') {
      x.leads.push(JSON.parse(r.request().postData()))
      await new Promise((s) => setTimeout(s, 200))
      if (lead === 'red') return r.abort()
      return r.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify(lead === 'ok' ? { ok: true, queued: true, referencia: REF } : { ok: true, queued: false }) })
    }
    let f = u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)
    if (!path.extname(f)) f += '.html'
    if (!fs.existsSync(DIST + f)) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ contentType: MIME[path.extname(f).slice(1)] || 'application/octet-stream', body: fs.readFileSync(DIST + f) })
  })
  p.on('pageerror', (e) => x.errores.push(e.message))
  await p.goto(O + url, { waitUntil: 'load' })
  await p.waitForTimeout(900)
  x.capa = () => p.evaluate(() => (window.dataLayer || []).map((a) => [...a]))
  x.agendas = () => p.evaluate(() => window.__open)
  x.llenar = async (o, raiz = '[data-lead]') => { for (const [k, v] of Object.entries(o)) await p.fill(`${raiz} [name="${k}"]`, v) }
  return x
}

;(async () => {
  const b = await chromium.launch()
  console.log('Portada: cotización por WhatsApp')
  {
    const x = await abrir(b, '/?lang=es&nointro=1&utm_source=google'), p = x.p
    await p.click('[data-lead-quote]')
    ok((await p.locator('[aria-invalid]').count()) === 3 && !x.leads.length, 'vacío: marca necesidad, empresa y contacto, y no envía')
    ok((await p.evaluate(() => document.activeElement.name)) === 'problema', 'lleva al primer campo')
    await p.click('.lead__chips label:has(input[value="web"])')
    await x.llenar({ problema: 'Quiero vender en línea', empresa: 'Tienda Ejemplo', contacto: 'hola' })
    await p.click('[data-lead-quote]')
    ok(/WhatsApp o un correo/.test(await p.textContent('[data-lead-err]')), 'contacto inválido: dice qué falta')
    await x.llenar({ contacto: '300 123 4567' })
    ok(!(await p.textContent('[data-lead-err]')).trim(), 'al corregirlo, el aviso se va')
    await p.click('[data-lead-quote]')
    await p.waitForTimeout(800)
    const l = x.leads[0] || {}
    ok(l.intencion === 'quote' && l.servicio === 'web' && l.contacto === '300 123 4567' && l.utm_source === 'google' && l.pagina === '/', 'registro completo')
    ok((await p.textContent('[data-lead-receipt]')).includes(REF) && !(await x.agendas()).length, 'confirma con la referencia, sin abrir la agenda')
    const capa = await x.capa()
    ok(capa.some((a) => a[1] === 'generate_lead') && !/Tienda Ejemplo|300 123|vender en/.test(JSON.stringify(capa)), 'mide la conversión sin datos de la persona')
    ok(!x.errores.length, 'sin errores ' + x.errores.join(' | '))
    await x.c.close()
  }
  console.log('Portada: demostración con agenda')
  {
    const x = await abrir(b, '/?lang=es&nointro=1#contacto'), p = x.p
    await x.llenar({ problema: 'De noche nadie contesta', empresa: 'Hotel Ejemplo', contacto: 'ana@hotel.com' })
    await p.click('.lead__more summary')
    await x.llenar({ cargo: 'Gerente' })
    await p.click('.lead__act button[value=demo]')
    await p.waitForTimeout(800)
    const u = new URL((await x.agendas())[0] || 'https://nada')
    ok(u.host === 'cal.com' && /Hotel Ejemplo/.test(u.searchParams.get('notes')) && !/ana@hotel/.test(u.href), 'abre Cal.com con las notas y sin el correo en la dirección')
    ok(x.leads[0]?.cargo === 'Gerente' && x.leads[0]?.intencion === 'demo', 'registra la demostración')
    await p.click('[data-lead-edit]')
    ok((await p.inputValue('[name=empresa]')) === 'Hotel Ejemplo', 'volver conserva lo escrito')
    await x.c.close()
  }
  console.log('El CRM no responde')
  for (const lead of ['log', 'red']) {
    const x = await abrir(b, '/?lang=es&nointro=1#contacto', { lead }), p = x.p
    await x.llenar({ problema: 'De noche nadie contesta', empresa: 'Hotel Ejemplo', contacto: 'ana@hotel.com' })
    await p.click('[data-lead-quote]')
    await p.waitForTimeout(800)
    ok(!(await p.isVisible('.lead__doneh')) && /wa\.me/.test(await p.getAttribute('[data-lead-err] a', 'href')) && (await p.inputValue('[name=problema]')) !== '', `${lead}: no dice «recibido», ofrece WhatsApp y conserva lo escrito`)
    await x.c.close()
  }
  console.log('Inglés y chino')
  {
    let x = await abrir(b, '/en?nointro=1#contacto', { opts: { locale: 'en-US' } })
    await x.llenar({ problema: 'We miss calls at night', empresa: 'Example HVAC', contacto: '(305) 555-0100' })
    await x.p.click('.lead__act button[value=demo]')
    await x.p.waitForTimeout(700)
    ok(x.leads[0]?.lang === 'en' && (await x.agendas()).length === 1, 'inglés: registra y abre la agenda')
    await x.c.close()
    x = await abrir(b, '/zh?nointro=1#contacto', { opts: { locale: 'zh-CN' } })
    await x.llenar({ problema: '我们晚上没有人接听预订电话，想用智能体', empresa: '示例公司', contacto: 'wx_ocean88' })
    await x.p.click('.lead__act button[value=demo]')
    await x.p.waitForTimeout(700)
    ok(x.leads[0]?.lang === 'zh' && !(await x.agendas()).length && (await x.p.isVisible('.lead__doneh')), 'chino: acepta WeChat y se queda en la página')
    await x.c.close()
  }
  console.log('Página interna')
  {
    const x = await abrir(b, '/agentes-ia'), p = x.p
    ok(!x.pedidos.length, 'al cargar no pide la etiqueta de Google')
    const capa = await x.capa()
    ok(capa.some((a) => a[0] === 'consent' && a[2].region) && capa.some((a) => a[0] === 'config' && a[2].content_group === 'solucion'), 'consentimiento por región y grupo de contenido')
    await p.click('.ln-form [type=submit]')
    ok((await p.locator('.ln-form [aria-invalid]').count()) === 3, 'marca los tres campos')
    ok(x.pedidos.some((u) => /id=G-X204J5B0PQ/.test(u)), 'la etiqueta entra con la primera acción')
    await x.llenar({ problema: 'De noche nadie contesta', empresa: 'Hotel Ejemplo', contacto: '300 123 4567' })
    await p.click('.ln-form [type=submit]')
    await p.waitForTimeout(800)
    ok(x.leads[0]?.servicio === 'ai' && x.leads[0]?.pagina === '/agentes-ia' && (await p.textContent('[data-lead-ref]')).includes(REF), 'registra la solución y la página, y confirma')
    ok(!x.errores.length, 'sin errores ' + x.errores.join(' | '))
    await x.c.close()
    const y = await abrir(b, '/agentes-ia', { gpc: true })
    ok(await y.p.evaluate(() => !window.dataLayer), 'con Control Global de Privacidad no mide nada')
    await y.c.close()
  }
  console.log('Sin JS')
  {
    const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    const p = await c.newPage()
    for (const u of ['/?lang=es', '/agentes-ia']) {
      await p.goto(LOCAL + u)
      ok((await p.locator('h1').first().isVisible()) && !(await p.locator('.intro').isVisible().catch(() => false)), `${u} se lee`)
    }
    await c.close()
  }
  await b.close()
  console.log(fallas ? `${fallas} fallas` : 'todo en verde')
  process.exit(fallas ? 1 : 0)
})()
