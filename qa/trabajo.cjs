// El archipiélago de luces (/trabajo, v16): node qa/trabajo.cjs http://localhost:4175/
// Con el mundo 3D (SwiftShader) y sin él (?plano), en 1440×900, 1210×653 y 390×844: las siete islas con su texto, su
// estado y su enlace, ES/EN/PT, el visor y la carta, que cada panel quepa en la pantalla en su parada, que ninguna
// etiqueta del mundo pise texto, nada se salga de 320 a 1440 px, sin JavaScript todo se lee y la consola limpia.
const { chromium } = require('playwright')
;(async () => {
  const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/$/, '')
  const url = base + '/trabajo'
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const bad = []
  const ok = (c, msg) => {
    console.log((c ? '  ok  ' : '  MAL ') + msg)
    if (!c) bad.push(msg)
  }
  const anchors = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-stop]')].map((s, k) =>
        k === 0 ? 0 : Math.min(document.documentElement.scrollHeight - innerHeight, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) / 2),
      ),
    )

  // ---------- con el mundo ----------
  for (const [w, h] of [[1440, 900], [1210, 653], [390, 844]]) {
    const mob = w < 800
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob })
    const p = await ctx.newPage()
    const errs = []
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
    p.on('pageerror', (e) => errs.push(e.message))
    await p.goto(url, { waitUntil: 'load' })
    await p.waitForFunction(() => document.documentElement.classList.contains('arch-live'), null, { timeout: 15000 }).catch(() => {})
    console.log(`\n${w}×${h} con el mundo`)
    ok(await p.evaluate(() => document.documentElement.classList.contains('arch-live')), `el archipiélago arranca (${await p.evaluate(() => (document.documentElement.classList.contains('arch-webgpu') ? 'WebGPU' : 'WebGL2'))})`)
    const ys = await anchors(p)
    ok(ys.length === 10, `diez paradas (${ys.length})`)
    for (let k = 1; k < ys.length - 1; k++) {
      await p.evaluate((y) => window.scrollTo(0, y), ys[k])
      await p.waitForTimeout(1600)
      const r = await p.evaluate(() => {
        const on = document.querySelector('[data-stop].is-on')
        const panel = on && on.querySelector('.isle__panel, .arch-cross__in')
        const pr = panel && panel.getBoundingClientRect()
        const tags = [...document.querySelectorAll('.arch-tag')]
          .filter((t) => Number(getComputedStyle(t).opacity) > 0.1)
          .map((t) => t.getBoundingClientRect())
        const hit = pr && tags.some((t) => t.right > pr.left && t.left < pr.right && t.bottom > pr.top && t.top < pr.bottom)
        return {
          id: on && (on.id || on.className),
          fits: !!pr && pr.top >= 56 && pr.bottom <= innerHeight + 1,
          top: pr && Math.round(pr.top),
          bottom: pr && Math.round(pr.bottom),
          hit,
          read: document.querySelector('[data-read-t]').textContent,
        }
      })
      ok(!!r.id && r.fits && !r.hit, `parada ${k} (${r.id}): panel en pantalla ${r.top}–${r.bottom}, sin etiquetas encima, visor «${r.read}»`)
    }
    if (!mob && h >= 760) {
      await p.evaluate((y) => window.scrollTo(0, y), ys[1])
      await p.waitForTimeout(800)
      ok((await p.$$('.carta .carta__isle')).length === 2, 'el mapa tiene los dos focos (Pacífico colombiano y Miami)')
      await p.click('.carta__isle[href="#pleamar"]', { force: true })
      await p.waitForTimeout(3200)
      ok(await p.evaluate(() => document.querySelector('#pleamar').classList.contains('is-on')), 'el mapa lleva al foco que se toca (Miami → Pleamar)')
    }
    ok(errs.length === 0, `consola limpia${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`)
    await ctx.close()
  }

  // ---------- el texto: siete islas, enlaces, idiomas ----------
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } })
    const p = await ctx.newPage()
    await p.goto(url + '?plano', { waitUntil: 'load' })
    console.log('\ntexto y enlaces (?plano: sin el mundo)')
    ok(!(await p.evaluate(() => document.documentElement.classList.contains('arch-3d'))), '?plano deja la página sin el mundo')
    const isles = await p.$$eval('.isle', (ss) =>
      ss.map((s) => ({
        id: s.id,
        name: s.querySelector('.isle__name').textContent,
        link: s.querySelector('.isle__go').href,
        parts: s.querySelectorAll('.isle__parts li').length,
        state: s.querySelector('.isle__state span').textContent,
      })),
    )
    ok(isles.length === 7, `siete islas: ${isles.map((i) => i.name).join(', ')}`)
    ok(isles.every((i) => /^https:\/\//.test(i.link) && i.parts === 4 && i.state.length > 4), 'cada isla con enlace, cuatro piezas y su estado')
    await p.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')))
    await p.waitForFunction(() => [...document.querySelectorAll('.isle img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {})
    ok(await p.$$eval('.isle img', (is) => is.length === 14 && is.every((i) => i.complete && i.naturalWidth > 0)), 'las catorce capturas cargan')
    await p.click('[data-lang="en"]')
    await p.waitForTimeout(300)
    ok((await p.title()).startsWith('Work'), `EN cambia el título (${await p.title()})`)
    ok((await p.textContent('.arch-intro__title')).includes('archipelago'), 'EN cambia el titular')
    ok((await p.$eval('#metiq .isle__desk', (i) => i.alt)).startsWith('METIQ in'), 'EN cambia el texto alternativo')
    const wa = decodeURIComponent((await p.getAttribute('.tb-bar a[data-wa]', 'href')) || '')
    ok(wa.includes('wa.me/573122766853') && wa.includes('Hi OCEAN'), 'el WhatsApp sigue el idioma')
    await p.click('[data-lang="pt"]')
    await p.waitForTimeout(300)
    ok((await p.title()).startsWith('Trabalho'), 'PT cambia el título')
    const ld = await p.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent))
    ok(ld['@graph'][0].mainEntity.itemListElement.length === 7, 'JSON-LD con las siete islas')
    ok((await p.$$('h1')).length === 1, 'un solo H1')
    await ctx.close()
  }

  // ---------- nada se sale ----------
  console.log('\ndesborde 320–1440 px')
  for (const mode of ['', '?plano']) {
    for (const w of [320, 390, 768, 1024, 1440]) {
      for (const lang of ['es', 'en', 'pt']) {
        const m = w < 800
        const ctx = await b.newContext({ viewport: { width: w, height: m ? 800 : 900 }, isMobile: m, hasTouch: m })
        await ctx.addInitScript((l) => localStorage.setItem('ocean-lang', l), lang)
        const p = await ctx.newPage()
        await p.goto(url + mode, { waitUntil: 'load' })
        await p.waitForTimeout(400)
        const out = await p.evaluate(() => {
          const W = document.documentElement.clientWidth
          const res = []
          document.querySelectorAll('main *, .tb-bar *, .tb-foot *').forEach((el) => {
            if (el.closest('svg')) return
            const r = el.getBoundingClientRect()
            if (r.width && (r.right > W + 1 || r.left < -1)) res.push((el.className || el.tagName).toString().slice(0, 40))
          })
          return res.slice(0, 4)
        })
        if (out.length) bad.push(`desborde ${w}px ${lang} ${mode || '3d'}: ${out.join(', ')}`)
        await ctx.close()
      }
    }
  }
  ok(!bad.some((x) => x.startsWith('desborde')), 'nada se sale de la pantalla (ES/EN/PT, con y sin el mundo)')

  // ---------- sin JavaScript ----------
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false })
    const p = await ctx.newPage()
    await p.goto(url, { waitUntil: 'load' })
    console.log('\nsin JavaScript')
    const vis = await p.evaluate(() =>
      ['.arch-intro__title', '#metiq .isle__name', '#outstanding .isle__go', '.arch-end__title'].map((s) => {
        const el = document.querySelector(s)
        let o = 1
        for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity)
        return o > 0.5 && el.getBoundingClientRect().height > 0
      }),
    )
    ok(vis.every(Boolean), 'sin JavaScript todo se lee')
    await ctx.close()
  }

  await b.close()
  console.log(bad.length ? `\n${bad.length} problema(s):\n- ${bad.join('\n- ')}` : '\nel archipiélago, en verde')
  process.exit(bad.length ? 1 : 0)
})()
