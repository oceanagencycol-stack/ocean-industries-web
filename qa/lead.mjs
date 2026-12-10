/**
 * Pruebas de /api/lead (sin red): node qa/lead.mjs
 * Valida campos, campo trampa, tamaño, origen, límite por IP, reenvío al webhook (falso) y que sin variable o con el
 * webhook caído la respuesta sigue siendo 202. Termina en «lead en verde».
 */
import handler, { handleLead } from '../api/lead.js'
import assert from 'node:assert/strict'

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
r = await handleLead(req(ok, { size: 5000 }), {})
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
console.log('lead en verde (18 casos)')
