/**
 * Las tres personas de la v17 (fase 3), de punta a punta, en 1440×900 y 390×844:
 *   ES dueña de hotel en Cartagena · EN contratista en Miami · ZH inversionista en Shanghái (sin WhatsApp/Cal/Google).
 *   node qa/personas.cjs [base=http://localhost:4175] [raiz=/piloto-c] [carpeta=/tmp/personas]
 * Revisa: intro y portada, errores del formulario, envío a /api/lead y paso 2, canales del dock por idioma (principal y
 * orden), el pie (razón social, privacidad, idioma), cambio de idioma a mitad de camino (misma sección, cookie), segunda
 * visita sin intro y la 404. Termina en «personas en verde» o lista los problemas (código 1).
 */
const { chromium } = require('/opt/npm-tools/node_modules/playwright')
const fs = require('fs')
const BASE = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
const ROOT = process.argv[3] ?? '/piloto-c'
const out = process.argv[4] || '/tmp/personas'
const bad = []
const MAIN = { es: 'wa', en: 'cal', zh: 'mail' }; fs.mkdirSync(out, { recursive: true })
const P = [['es', '', 'Hotel Casa Mar', 'Gerente general', 'de noche nadie contesta las reservas'], ['en', '/en', 'Cool Breeze HVAC', 'Owner', 'nobody answers when techs are on jobs'], ['zh', '/zh', '上海远景投资', '合伙人', '想了解在拉美投资软件项目的机会']]
;(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] })
  for (const [lang, path, emp, cargo, prob] of P) for (const [W, H] of [[1440, 900], [390, 844]]) {
    const tag = `${lang}-${W}`
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: W < 700, hasTouch: W < 700, locale: { es: 'es-CO', en: 'en-US', zh: 'zh-CN' }[lang] })
    await ctx.route(/cal\.com|wa\.me|api\/lead/, (r) => r.request().url().includes('/api/lead') ? r.fulfill({ status: 202, contentType: 'application/json', body: '{"ok":true}' }) : r.fulfill({ status: 200, body: 'external' }))
    await ctx.route(/__never__/, (r) => r.fulfill({ status: 200, body: 'external' }))
    const p = await ctx.newPage(); const errs = []
    p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/external/.test(m.text()) && errs.push(m.text()))
    const leads = []; p.on('request', (r) => r.url().includes('/api/lead') && leads.push(r.postData()))
    // first visit: intro plays; skip it
    await p.goto(`${BASE}${ROOT}${path}`, { waitUntil: 'load' })
    await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${tag}-0intro.png` })
    await p.click('[data-intro-skip]').catch(() => {}); await p.waitForTimeout(4200)
    await p.screenshot({ path: `${out}/${tag}-1hero.png` })
    const dock = await p.evaluate(() => ({ main: document.querySelector('.dock__cal')?.dataset.ch, html: document.documentElement.innerHTML }))
    if (dock.main !== MAIN[lang]) bad.push(`${tag}: canal principal ${dock.main}, se esperaba ${MAIN[lang]}`)
    if (/3138721665/.test(dock.html)) bad.push(`${tag}: queda el número viejo de WhatsApp`)
    for (const need of ['573122766853', '+12028285095', 'oceanagencycol@gmail.com', '/privacidad', 'Ocean Industries']) if (!dock.html.includes(need)) bad.push(`${tag}: falta ${need}`)
    // form: empty submit → errors
    await p.evaluate(() => document.querySelector('#contacto').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500)
    await p.click('.lead button[type=submit]'); await p.waitForTimeout(500)
    await p.screenshot({ path: `${out}/${tag}-2err.png` })
    const errTxt = await p.textContent('[data-lead-err]')
    await p.fill('[name=empresa]', emp); await p.fill('[name=cargo]', cargo); await p.fill('[name=problema]', prob)
    await p.check('[name=horizonte] >> nth=1', { force: true })
    if (lang === 'zh') { await p.fill('[name=contacto]', 'bad@'); await p.click('.lead button[type=submit]'); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${tag}-2err-contact.png` }); await p.fill('[name=contacto]', 'li.wei@example.cn') }
    const [popup] = await Promise.all([p.waitForEvent('popup', { timeout: 3000 }).catch(() => null), p.click('.lead button[type=submit]')])
    await p.waitForTimeout(1500)
    await p.evaluate(() => document.querySelector('[data-step="2"]')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(600)
    await p.screenshot({ path: `${out}/${tag}-3done.png` })
    const step2 = await p.evaluate(() => ({ visible: !document.querySelector('[data-step="2"]').hidden, h: document.querySelector('.lead__doneh').textContent, primary: document.querySelector('[data-lead-cal]').getAttribute('href').slice(0, 70) }))
    // footer
    await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(1500)
    await p.screenshot({ path: `${out}/${tag}-4foot.png` })
    // switch language mid-way at #trabajo
    await p.evaluate(() => document.querySelector('#trabajo').scrollIntoView()); await p.waitForTimeout(1500)
    const target = lang === 'es' ? 'en' : 'es'
    await p.click(`.nav [data-lang="${target}"]`).catch(async () => { await p.evaluate((t) => document.querySelector(`.foot [data-lang="${t}"]`).click(), target) })
    await p.waitForLoadState('load'); await p.waitForTimeout(2500)
    const after = await p.evaluate(() => ({ url: location.pathname + location.hash, introOn: document.documentElement.classList.contains('intro-on'), y: Math.round(scrollY), cookie: document.cookie }))
    await p.screenshot({ path: `${out}/${tag}-5switched.png` })
    // second visit: same session → intro skipped
    await p.goto(`${BASE}${ROOT}${path}`, { waitUntil: 'load' }); await p.waitForTimeout(800)
    const second = await p.evaluate(() => !!document.querySelector('[data-intro]'))
    if (!errTxt) bad.push(`${tag}: el formulario vacío no avisa`)
    if (!step2.visible) bad.push(`${tag}: no aparece el paso 2`)
    if (leads.length !== 1) bad.push(`${tag}: ${leads.length} envíos a /api/lead`)
    if (lang !== 'zh' && !popup) bad.push(`${tag}: no se abrió la agenda`)
    if (lang === 'zh' && popup) bad.push(`${tag}: en chino no debe abrir Cal.com`)
    if (!after.url.endsWith('#trabajo') || after.introOn) bad.push(`${tag}: el cambio de idioma no conserva la sección`)
    if (second) bad.push(`${tag}: la intro vuelve en la segunda visita`)
    if (errs.length) bad.push(`${tag}: ${errs.join(' | ')}`)
    console.log(tag, JSON.stringify({ errTxt, popup: !!popup, leads: leads.length, lead: leads[0]?.slice(0, 160), step2, after, introOnSecondVisit: second, errs }))
    await ctx.close()
  }
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const r404 = await p.goto(`${BASE}/no-existe-${Date.now()}`, { waitUntil: 'load' }); await p.screenshot({ path: `${out}/404-390.png` })
  const t404 = await p.title(); console.log('404', r404.status(), t404)
  if (!/F4F2EC|paper/i.test(await p.content())) bad.push('404: no es la de la v17')
  await b.close()
  if (bad.length) { console.log('\n' + bad.join('\n')); process.exit(1) }
  console.log('\npersonas en verde')
})()
