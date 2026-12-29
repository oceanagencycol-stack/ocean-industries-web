/**
 * Pruebas de /api/lead (sin red): node qa/lead.mjs (también corren en cada build)
 * Valida campos, campo trampa, tamaño, origen, límite por IP, el contacto (WhatsApp, correo o WeChat), los campos
 * opcionales, la campaña, el reenvío al webhook (falso) con su segundo intento, y que sin variable o con el webhook caído
 * la respuesta sigue siendo 202. Termina en «lead en verde».
 */
import handler, { handleLead } from '../api/lead.js'
import { aE164, leerContacto } from '../src/v18/contacto-valida.js'
import assert from 'node:assert/strict'
// estas pruebas corren también en Vercel, donde la variable de verdad está puesta: sin esto, cada publicación mandaba un cliente
// inventado a n8n (pasó el 29-dic-2026)
delete process.env.LEAD_WEBHOOK_URL
globalThis.fetch = () => Promise.reject(new Error('las pruebas no salen a internet'))
// las respuestas de error dejan el registro en el log a propósito: aquí no ensucian la salida
console.log = ((f) => (...a) => (String(a[0]).startsWith('[lead]') ? undefined : f(...a)))(console.log)
console.error = console.info = () => {}

const ok = { empresa: 'Hotel Ejemplo', cargo: 'Gerente', problema: 'de noche nadie contesta las reservas', horizonte: 'Este mes', lang: 'es', pagina: '/' }
const H = { host: 'www.oceanindustries.com.co', origin: 'https://www.oceanindustries.com.co', 'content-type': 'application/json', 'x-vercel-ip-country': 'CO' }
let ip = 0
const req = (body, extra = {}) => ({ method: 'POST', headers: { ...H, ...(extra.headers || {}) }, body, ip: extra.ip || `10.0.0.${++ip}`, size: extra.size ?? JSON.stringify(body).length })

let sent = null
const fakeFetch = async (url, init) => ((sent = { url, body: JSON.parse(init.body) }), { ok: true, status: 200 })
const downFetch = async () => ({ ok: false, status: 500 })

let r = await handleLead(req(ok), {})
assert.equal(r.status, 202); assert.equal(r.json.queued, false)
r = await handleLead(req(ok), { LEAD_WEBHOOK_URL: 'https://hook.invalid/x' }, fakeFetch)
assert.equal(r.status, 202); assert.equal(r.json.queued, true)
assert.equal(sent.body.empresa, 'Hotel Ejemplo'); assert.equal(sent.body.pais, 'CO'); assert.equal(sent.body.origen, 'web-v17')
r = await handleLead(req(ok), { LEAD_WEBHOOK_URL: 'https://hook.invalid/x' }, downFetch)
assert.equal(r.status, 202); assert.equal(r.json.queued, false)
sent = null
r = await handleLead(req({ ...ok, sitio: 'http://spam' }), { LEAD_WEBHOOK_URL: 'https://hook.invalid/x' }, fakeFetch)
assert.equal(r.status, 202); assert.equal(sent, null, 'el campo trampa no se reenvía')
r = await handleLead(req({ ...ok, problema: 'corto' }), {})
assert.equal(r.status, 422); assert.deepEqual(r.json.fields, ['problema'])
r = await handleLead(req({ ...ok, empresa: 'x'.repeat(121) }), {})
assert.equal(r.status, 422)
r = await handleLead(req(ok, { size: 9000 }), {})
assert.equal(r.status, 413)
r = await handleLead(req(ok, { headers: { origin: 'https://otro.example' } }), {})
assert.equal(r.status, 403)
r = await handleLead(req(ok, { headers: { 'content-type': 'text/plain' } }), {})
assert.equal(r.status, 415)
r = await handleLead({ ...req(ok), method: 'GET' }, {})
assert.equal(r.status, 405)
r = await handleLead(req('{no es json'), {})
assert.equal(r.status, 400)
r = await handleLead(req({ ...ok, lang: 'zh' }), {})
assert.equal(r.status, 422); assert.deepEqual(r.json.fields, ['contacto'])
r = await handleLead(req({ ...ok, lang: 'zh', contacto: 'wx_ocean88' }), {})
assert.equal(r.status, 202); assert.match(r.json.mensaje, /oceanagencycol@gmail\.com/)
r = await handleLead(req({ ...ok, contacto: 'no-es@correo' }), {})
assert.equal(r.status, 422)
r = await handleLead(req({ ...ok, lang: 'en' }), {})
assert.match(r.json.mensaje, /\+1 202 828 5095/)
const codes = []
for (let i = 0; i < 12; i++) codes.push((await handleLead(req(ok, { ip: '9.9.9.9' }), {})).status)
assert.deepEqual(codes, [...Array(10).fill(202), 429, 429])
// el adaptador de Vercel (req/res de Node)
const res = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v }, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
await handler({ method: 'POST', headers: { ...H, 'content-length': '200', 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }, body: ok }, res)
assert.equal(res.code, 202); assert.equal(res.headers['Cache-Control'], 'no-store')

// ---- v18: WhatsApp o correo en el mismo campo ----
const env = { LEAD_WEBHOOK_URL: 'https://hook.invalid/x' }
const contacto = async (c, extra = {}, headers = {}) => handleLead(req({ ...ok, intencion: 'quote', contacto: c, ...extra }, { headers }), env, fakeFetch)
r = await contacto('300 123 4567')
assert.equal(r.status, 202); assert.equal(sent.body.telefono, '+573001234567'); assert.equal(sent.body.tipo_contacto, 'telefono'); assert.equal(sent.body.contacto, '300 123 4567')
r = await contacto('+1 (305) 555-0142', { lang: 'en' }, { 'x-vercel-ip-country': 'US' })
assert.equal(sent.body.telefono, '+13055550142')
r = await contacto('305 555 0142', { lang: 'en' }, { 'x-vercel-ip-country': 'US' })
assert.equal(sent.body.telefono, '+13055550142')
r = await contacto('Ana@Empresa.com')
assert.equal(sent.body.correo, 'ana@empresa.com'); assert.equal(sent.body.telefono, null); assert.equal(sent.body.contacto, 'Ana@Empresa.com')
for (const malo of ['ana@empresa', 'hola', '12345', 'a@b@c.com', '+57 300']) assert.equal((await contacto(malo)).status, 422, malo)
r = await contacto('')
assert.equal(r.status, 422); assert.deepEqual(r.json.fields, ['contacto'])
assert.equal(aE164('60 2 555 1234'), '+576025551234'); assert.equal(aE164('0057 300 123 4567'), '+573001234567'); assert.equal(aE164('57 300 123 4567'), '+573001234567')
assert.equal(aE164('555 0142'), null, 'sin país claro no se inventa un indicativo')
assert.equal(leerContacto('wx_ocean88', 'es').ok, false); assert.equal(leerContacto('wx_ocean88', 'zh').tipo, 'wechat')
// cargo y plazo opcionales: nunca llegan vacíos al CRM
r = await handleLead(req({ empresa: 'Hotel Ejemplo', problema: 'de noche nadie contesta', contacto: '3001234567', intencion: 'quote', servicio: 'ai', lang: 'es' }), env, fakeFetch)
assert.equal(r.status, 202); assert.equal(sent.body.cargo, 'Sin indicar'); assert.equal(sent.body.horizonte, 'Sin indicar'); assert.equal(sent.body.tamano, 'Sin indicar')
r = await handleLead(req({ ...ok, tamano: '51 a 200 personas', entrada: '/empresas' }), env, fakeFetch)
assert.equal(sent.body.tamano, '51 a 200 personas'); assert.equal(sent.body.entrada, '/empresas')
r = await handleLead(req({ ...ok, cargo: 'x'.repeat(121) }), env, fakeFetch)
assert.equal(r.status, 422); assert.deepEqual(r.json.fields, ['cargo'])
// la campaña llega limpia y corta; lo que no se conoce no pasa
r = await handleLead(req({ ...ok, utm_source: ' google ', referente: 'x'.repeat(200), otra: 'cosa' }), env, fakeFetch)
assert.equal(sent.body.utm_source, 'google'); assert.equal(sent.body.referente.length, 80); assert.equal('otra' in sent.body, false); assert.equal('utm_medium' in sent.body, false)
// de qué producto viene (clínicas, hoteles, inmobiliarias): tres campos nuevos, y `origen` sigue diciendo lo de siempre
r = await handleLead(req({ ...ok, pagina: '/hoteles', sector: 'hoteleria', producto: 'hospitality', palabra: 'HOTEL', origen: 'HOTEL' }), env, fakeFetch)
assert.equal(r.json.queued, true); assert.deepEqual([sent.body.sector, sent.body.producto, sent.body.palabra, sent.body.lang, sent.body.origen], ['hoteleria', 'hospitality', 'HOTEL', 'es', 'web-v17'])
r = await handleLead(req(ok), env, fakeFetch)
for (const k of ['sector', 'producto', 'palabra']) assert.equal(k in sent.body, false, `${k}: las demás páginas no lo mandan`)
// un tropiezo del webhook se reintenta una vez con la misma referencia; un 4xx no se repite
let veces = []
const cojo = async (_u, init) => { veces.push(JSON.parse(init.body).referencia); return veces.length === 1 ? { ok: false, status: 502 } : { ok: true, status: 200 } }
r = await handleLead(req(ok), env, cojo)
assert.equal(r.json.queued, true); assert.equal(veces.length, 2); assert.equal(veces[0], veces[1]); assert.equal(r.json.referencia, veces[0])
veces = []
r = await handleLead(req(ok), env, async () => { veces.push(1); return { ok: false, status: 404 } })
assert.equal(r.json.queued, false); assert.equal(veces.length, 1)
console.log('lead en verde')
