// node --test qa/unsubscribe.test.mjs — la baja de los correos en el dominio de OCEAN (api/unsubscribe.js)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handleUnsubscribe } from '../api/unsubscribe.js'

const TOKEN = '3f2a1b4c-5d6e-4f70-8192-a3b4c5d6e7f8'
const HOOK = 'https://ejemplo.invalid/webhook/baja-prueba'
const env = { BAJA_WEBHOOK_URL: HOOK }
const html = 'text/html,application/xhtml+xml'
let ipN = 0
const ip = () => `10.0.0.${++ipN}`

test('GET con token muestra el botón y no da de baja', async () => {
  let called = false
  const out = await handleUnsubscribe({ method: 'GET', query: { token: TOKEN }, accept: html, ip: ip() }, env, async () => {
    called = true
    return { ok: true }
  })
  assert.equal(out.status, 200)
  assert.equal(called, false)
  assert.match(out.body, /<form method="post" action="\/api\/unsubscribe\?token=3f2a1b4c-5d6e-4f70-8192-a3b4c5d6e7f8">/)
  assert.doesNotMatch(out.body, /easypanel|webhook/i)
})

test('GET sin token o con token raro: página de enlace inválido', async () => {
  for (const token of [undefined, 'x', '<script>', TOKEN + 'x']) {
    const out = await handleUnsubscribe({ method: 'GET', query: { token }, accept: html, ip: ip() }, env)
    assert.equal(out.status, 400)
    assert.match(out.body, /not valid/)
    assert.doesNotMatch(out.body, /<script>/)
  }
})

test('POST del botón reenvía al webhook con el token y confirma', async () => {
  const calls = []
  const out = await handleUnsubscribe({ method: 'POST', query: { token: TOKEN }, accept: html, ip: ip() }, env, async (url, init) => {
    calls.push({ url, init })
    return { ok: true, status: 200 }
  })
  assert.equal(out.status, 200)
  assert.match(out.body, /You are unsubscribed/)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, `${HOOK}?token=${TOKEN}`)
  assert.equal(calls[0].init.method, 'POST')
})

test('POST de un clic (Gmail) responde texto plano', async () => {
  const out = await handleUnsubscribe({ method: 'POST', query: { token: TOKEN }, accept: '*/*', ip: ip() }, env, async () => ({ ok: true, status: 200 }))
  assert.deepEqual([out.status, out.type, out.body], [200, 'text', 'Unsubscribed'])
})

test('si el webhook falla o falta la variable, no se rompe y no expone la URL', async () => {
  const caida = await handleUnsubscribe({ method: 'POST', query: { token: TOKEN }, accept: html, ip: ip() }, env, async () => ({ ok: false, status: 500 }))
  assert.equal(caida.status, 200)
  assert.match(caida.body, /Request received/)
  const sinVar = await handleUnsubscribe({ method: 'POST', query: { token: TOKEN }, accept: html, ip: ip() }, {}, async () => {
    throw new Error('no debía llamar')
  })
  assert.equal(sinVar.status, 200)
  for (const o of [caida, sinVar]) assert.doesNotMatch(o.body, /ejemplo\.invalid|webhook/)
})

test('otros métodos: 405', async () => {
  const out = await handleUnsubscribe({ method: 'PUT', query: { token: TOKEN }, accept: html, ip: ip() }, env)
  assert.equal(out.status, 405)
})
