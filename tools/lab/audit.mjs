#!/usr/bin/env node
// Auditoría de las demos del kit contra tools/budgets.json.
//
//   npm run build && npm run audit                     → levanta `vite preview`, audita ambas demos y lo apaga
//   node tools/audit.mjs --demo canvas-first --tier 2  → una demo, otro tier
//   node tools/audit.mjs --base http://localhost:4176  → contra un servidor ya levantado
//
// Por demo: errores de consola y de red, peso por tipo (texto en gzip, binarios tal cual) en la primera etapa y en la
// experiencia completa, LCP/CLS, DPR del lienzo, draw calls y pasadas por cuadro (tools/frame-probe.js inyectado en
// cada posición) y capturas JPEG en qa/<demo>/. Además comprueba el modo estático con ?tier=0 y con
// prefers-reduced-motion emulado. Sale con código ≠ 0 si un presupuesto falla.
// Con SwiftShader (sin GPU) los fps no son representativos: se reportan pero no fallan la auditoría.
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const PW = process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright'
let chromium
try {
  ;({ chromium } = require(PW))
} catch {
  ;({ chromium } = require('playwright'))
}

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'])
    return acc
  }, []),
)
const DEMOS = args.demo && args.demo !== 'all' ? [args.demo] : ['canvas-first', 'content-first']
const TIER = args.tier ?? '3'
const OUT = join(ROOT, args.out ?? 'qa')
const PROBE_FRAMES = Number(args.frames ?? 20)
const BUDGETS = JSON.parse(readFileSync(join(ROOT, 'tools/budgets.json'), 'utf8'))
const PROBE = readFileSync(join(ROOT, 'tools/frame-probe.js'), 'utf8').replace('(FRAMES = 90)', `(FRAMES = ${PROBE_FRAMES})`)
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const VIEW = { width: 1440, height: 900 }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const kb = (b) => Math.round((b / 1024) * 10) / 10

/* ------------------------------------------------------------------ */
/*  Servidor                                                           */
/* ------------------------------------------------------------------ */
async function startPreview() {
  if (args.base) return { base: args.base.replace(/\/$/, ''), stop: () => {} }
  const port = Number(args.port ?? 4176)
  const proc = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'pipe' })
  let log = ''
  proc.stdout.on('data', (d) => (log += d))
  proc.stderr.on('data', (d) => (log += d))
  const base = `http://localhost:${port}`
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(base + '/')
      if (r.ok) return { base, stop: () => proc.kill('SIGTERM') }
    } catch {}
    await sleep(150)
  }
  proc.kill('SIGTERM')
  throw new Error(`vite preview no respondió en ${base}. ¿Corriste npm run build?\n${log}`)
}

/* ------------------------------------------------------------------ */
/*  Utilidades de página                                               */
/* ------------------------------------------------------------------ */
const TEXT = /\.(m?js|css|html?|json|svg|wasm|txt)(\?|$)/i
function kindOf(url, type) {
  const u = url.split('?')[0]
  if (/\.m?js$/.test(u) || type === 'script') return 'js'
  if (/\.css$/.test(u) || type === 'stylesheet') return 'css'
  if (/\.woff2?$|\.ttf$|\.otf$/.test(u) || type === 'font') return 'font'
  if (/\.(png|jpe?g|webp|avif|gif|svg)$/.test(u) || type === 'image') return 'img'
  if (/\.wasm$/.test(u)) return 'wasm'
  if (/\.(glb|gltf|bin|ktx2|drc)$/.test(u)) return '3d'
  if (/\.(mp4|webm|mp3|ogg|wav|m4a)$/.test(u) || type === 'media') return 'media'
  if (type === 'document' || /\.html?$/.test(u)) return 'html'
  return 'other'
}

function budgetFor(demo, tier) {
  const b = BUDGETS[demo]
  return { ...b, ...(b.tiers?.[tier] ?? {}), tiers: undefined }
}

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, reducedMotion: opts.reducedMotion ?? 'no-preference' })
  await ctx.addInitScript(() => {
    // LCP y CLS desde el primer byte; contador de pedidos de cuadro (¿un solo bucle?).
    window.__audit = { lcp: 0, cls: 0, raf: 0 }
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__audit.lcp = Math.max(window.__audit.lcp, e.renderTime || e.loadTime || e.startTime)
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.__audit.cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    } catch {}
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => {
      window.__audit.raf++
      return raf(cb)
    }
  })
  const page = await ctx.newPage()
  const log = { errors: [], warnings: [], failed: [], responses: [] }
  let phase = 'initial'
  page.on('console', (m) => {
    const t = m.text()
    // Los errores de GL llegan como avisos de consola, pero son fallos reales del render.
    if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(t)) log.errors.push(t.slice(0, 300))
    else if (m.type() === 'warning' && !/GPU stall|swiftshader|Automatic fallback to software WebGL/i.test(t)) log.warnings.push(t.slice(0, 300))
  })
  page.on('pageerror', (e) => log.errors.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) => log.failed.push(`${r.url()} ${r.failure()?.errorText ?? ''}`))
  page.on('response', async (res) => {
    const url = res.url()
    if (url.startsWith('data:')) return
    const entry = { url: url.replace(/^https?:\/\/[^/]+/, ''), status: res.status(), kind: kindOf(url, res.request().resourceType()), phase, raw: 0, gz: 0 }
    log.responses.push(entry)
    if (res.status() >= 400) log.errors.push(`HTTP ${res.status()} ${entry.url}`)
    try {
      const body = await res.body()
      entry.raw = body.length
      entry.gz = TEXT.test(url) || entry.kind === 'html' ? gzipSync(body, { level: 9 }).length : body.length
    } catch {}
  })
  return { ctx, page, log, setPhase: (p) => (phase = p) }
}

async function waitReady(page, timeout = 45000) {
  await page.waitForFunction(() => document.documentElement.dataset.stage === 'ready', null, { timeout })
}

async function probe(page) {
  const before = await page.evaluate(() => window.__audit.raf)
  const r = await page.evaluate(PROBE)
  const after = await page.evaluate(() => window.__audit.raf)
  // Pedidos de cuadro por cuadro, sin contar los de la propia sonda (uno por cuadro).
  r.rafPerFrame = +((after - before) / r.frames - 1).toFixed(2)
  r.canvasDpr = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    return c && c.clientWidth ? +(c.width / c.clientWidth).toFixed(3) : 0
  })
  return r
}

async function shot(page, dir, name, shots) {
  const file = `${String(shots.length + 1).padStart(2, '0')}-${name}.jpg`
  await page.screenshot({ path: join(dir, file), type: 'jpeg', quality: 74 })
  return file
}

/* ------------------------------------------------------------------ */
/*  Escenarios                                                         */
/* ------------------------------------------------------------------ */

/** Lleva el scroll virtual a `vh` (en altos de ventana) con eventos de rueda reales. */
async function wheelTo(page, vh) {
  const cur = await page.evaluate(() => window.__webLab.scroll.target)
  const target = vh * VIEW.height
  let left = target - cur
  await page.mouse.move(VIEW.width * 0.5, VIEW.height * 0.62)
  while (Math.abs(left) > 1) {
    const step = Math.sign(left) * Math.min(Math.abs(left), 360)
    await page.mouse.wheel(0, step)
    left -= step
    await sleep(16)
  }
}

async function settle(page, ms = 1400) {
  await sleep(ms)
}

/** Espera una condición en la página (con SwiftShader todo va lento: se espera el estado, no un tiempo fijo). */
async function until(page, fn, arg, timeout = 40000) {
  try {
    await page.waitForFunction(fn, arg, { timeout, polling: 100 })
    return true
  } catch {
    return false
  }
}

/** Scroll virtual quieto, cámara llegada y tarjetas sin transición en curso. */
const SETTLED = () => {
  const { scroll, world } = window.__webLab
  const cardsDone = !world.cards || world.cards.blend.t >= 1
  return Math.abs(scroll.current - scroll.target) < 1 && world.camera.position.distanceTo(world.state.cam) < 0.06 && cardsDone
}

const SCENARIOS = {
  async 'canvas-first'({ page, dir, positions, shots, notes }) {
    // Captura primero (el estado exacto) y después la sonda de cuadros.
    const at = async (name, extra = {}) => {
      const file = await shot(page, dir, name, shots)
      shots.push(file)
      const p = await probe(page)
      positions.push({ name, file, ...extra, ...p })
    }
    await settle(page, 900)
    await at('umbral-puerta')
    // Una línea recta debe rechazarse (la puerta sigue y aparece una pista).
    await page.mouse.move(500, 450)
    await page.mouse.down()
    for (let x = 500; x <= 940; x += 20) await page.mouse.move(x, 450 + (x - 500) * 0.05)
    await page.mouse.up()
    await sleep(300)
    const rejected = await page.evaluate(() => !document.getElementById('gate').hidden && document.getElementById('gate-hint').textContent.length > 0)
    notes.push(`puerta circular rechaza una línea: ${rejected ? 'sí' : 'NO'}`)
    if (!rejected) notes.push('FALLA: la línea pasó la puerta')
    // Un círculo debe aceptarse y sembrar la escarcha.
    const cx = 760
    const cy = 430
    const r = 150
    await page.mouse.move(cx + r, cy)
    await page.mouse.down()
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2.05
      await page.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.96)
    }
    await page.mouse.up()
    const accepted = await until(page, () => window.__webLab.world.frost.phase !== 'idle', null, 5000)
    notes.push(`puerta circular acepta un círculo: ${accepted ? 'sí' : 'NO'}`)
    if (!accepted) notes.push('FALLA: el círculo no abrió la puerta')
    await until(page, () => window.__webLab.world.frost.time > 0.75)
    await at('umbral-escarcha')
    await until(page, () => window.__webLab.world.frost.phase === 'done' && window.__webLab.world.state.title > 0.95, null, 60000)
    await at('umbral-titulo')
    const tl = await page.evaluate(() => {
      const t = window.__webLab.timeline
      return Object.fromEntries(t.segments.map((s) => [s.id, { start: t.startVh(s.id), len: s.scrollVh }]))
    })
    const seg = (id, p) => tl[id].start + tl[id].len * p
    for (const [name, v] of [
      ['campo-anillo', seg('campo', 0.16)],
      ['campo-rejilla', seg('campo', 0.5)],
      ['campo-profundidad', seg('campo', 0.86)],
    ]) {
      await wheelTo(page, v)
      await until(page, SETTLED, null, 60000)
      await at(name)
    }
    // Puerta de mantener: la barrera frena en 0,6 del tramo.
    await wheelTo(page, seg('quemado', 0.9))
    const holdShown = await until(page, () => !document.getElementById('hold').hidden, null, 60000)
    notes.push(`puerta de mantener visible en la barrera: ${holdShown ? 'sí' : 'NO'}`)
    if (!holdShown) notes.push('FALLA: la puerta de mantener no apareció')
    await until(page, SETTLED, null, 30000)
    await at('quemado-puerta')
    // Mantener Espacio hasta completar (1,4 s reales). Captura a media carga: el anticipo del fuego en el origen.
    await page.keyboard.down(' ')
    await until(page, () => window.__webLab.world.state.burn > 0.13, null, 8000)
    // Solo captura (la sonda tarda varios segundos con SwiftShader y la puerta se completaría durante la medición).
    shots.push(await shot(page, dir, 'quemado-carga', shots))
    const held = await until(page, () => document.getElementById('hold').hidden, null, 8000)
    await page.keyboard.up(' ')
    notes.push(`mantener Espacio completa la puerta: ${held ? 'sí' : 'NO'}`)
    if (!held) notes.push('FALLA: mantener no completó la puerta')
    await until(page, () => window.__webLab.world.state.burn >= 0.2, null, 10000)
    await at('quemado-consumido')
    const reached = await until(page, () => window.__webLab.timeline.active.id === 'cierre', null, 90000)
    await until(page, SETTLED, null, 30000)
    notes.push(`tras el quemado avanza solo a la superficie: ${reached ? 'sí' : 'NO'}`)
    await at('cierre')
  },

  async 'content-first'({ page, dir, positions, shots }) {
    const at = async (name, extra = {}) => {
      const file = await shot(page, dir, name, shots)
      shots.push(file)
      const p = await probe(page)
      positions.push({ name, file, ...extra, ...p })
    }
    const go = async (id, frac) => {
      await page.evaluate(
        ([id, frac]) => {
          const el = document.getElementById(id)
          const y = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight * frac - innerHeight * 0.35
          const s = window.__webLab?.smooth
          if (s) s.scrollTo(Math.max(0, y), { immediate: true })
          else window.scrollTo(0, Math.max(0, y))
        },
        [id, frac],
      )
      // Escena del capítulo montada y cámara llegada a su preset.
      await until(
        page,
        (id) => {
          const st = window.__webLab.stage
          const c = st.chapters.find((c) => c.preset.id === id)
          const cam = c.preset.camera
          return !!c.scene && st.chapters[st.active] === c && Math.hypot(st.camera.position.x - cam.position[0], st.camera.position.y - cam.position[1], st.camera.position.z - cam.position[2]) < 0.08
        },
        id,
        60000,
      )
    }
    await settle(page, 1500)
    await at('superficie', { mounted: await page.evaluate(() => window.__webLab?.stage?.mounted ?? []) })
    for (const [id, frac, name] of [
      ['corriente', 0.35, 'corriente'],
      ['brasa', 0.25, 'brasa-inicio'],
      ['brasa', 0.62, 'brasa-quemado'],
      ['horizonte', 0.4, 'horizonte'],
    ]) {
      await go(id, frac)
      await at(name, { mounted: await page.evaluate(() => window.__webLab?.stage?.mounted ?? []) })
    }
  },
}

/* ------------------------------------------------------------------ */
/*  Auditoría de una demo                                              */
/* ------------------------------------------------------------------ */
async function auditDemo(browser, base, demo) {
  const dir = join(OUT, demo)
  mkdirSync(dir, { recursive: true })
  for (const f of readdirSync(dir)) if (/\.(jpe?g|png)$/.test(f)) rmSync(join(dir, f))
  const url = `${base}/demos/${demo}/?tier=${TIER}`
  const { ctx, page, log, setPhase } = await newPage(browser)
  const t0 = Date.now()
  await page.goto(url, { waitUntil: 'load' })
  await waitReady(page)
  const readyMs = Date.now() - t0
  await sleep(400) // respuestas en vuelo de la primera etapa
  setPhase('later')
  const positions = []
  const shots = []
  const notes = []
  await SCENARIOS[demo]({ page, dir, positions, shots, notes })
  const vitals = await page.evaluate(() => ({ lcp: Math.round(window.__audit.lcp), cls: +window.__audit.cls.toFixed(4) }))
  const mode = await page.evaluate(() => document.documentElement.dataset.mode)
  await sleep(300)
  await ctx.close()

  // Peso por tipo.
  const byKind = {}
  let jsInitial = 0
  let firstStage = 0
  let experience = 0
  for (const r of log.responses) {
    const k = (byKind[r.kind] ||= { n: 0, rawKB: 0, gzKB: 0 })
    k.n++
    k.rawKB += r.raw / 1024
    k.gzKB += r.gz / 1024
    experience += r.gz
    if (r.phase === 'initial') {
      firstStage += r.gz
      if (r.kind === 'js') jsInitial += r.gz
    }
  }
  for (const k of Object.values(byKind)) {
    k.rawKB = Math.round(k.rawKB * 10) / 10
    k.gzKB = Math.round(k.gzKB * 10) / 10
  }

  // Modo estático: ?tier=0 y reduced motion.
  const statics = []
  for (const [label, q, rm] of [
    ['tier0', '?tier=0', 'no-preference'],
    ['reduced-motion', '', 'reduce'],
  ]) {
    const s = await newPage(browser, { reducedMotion: rm })
    await s.page.goto(`${base}/demos/${demo}/${q}`, { waitUntil: 'load' })
    await waitReady(s.page)
    await sleep(600)
    const check = await s.page.evaluate(() => {
      const h1 = [...document.querySelectorAll('h1')].find((h) => h.getBoundingClientRect().height > 0 && getComputedStyle(h).visibility !== 'hidden')
      const canvas = document.querySelector('canvas')
      const canvasShown = !!canvas && canvas.getBoundingClientRect().height > 0 && getComputedStyle(canvas).display !== 'none'
      const text = document.body.innerText.replace(/\s+/g, ' ').trim()
      return { isStatic: document.documentElement.classList.contains('is-static'), h1: h1?.textContent?.trim() ?? null, canvasShown, words: text.split(' ').length, scrollable: document.documentElement.scrollHeight > innerHeight }
    })
    const threeLoaded = s.log.responses.some((r) => /\/three-[\w-]+\.js$/.test(r.url))
    const file = `static-${label}.jpg`
    await s.page.screenshot({ path: join(dir, file), type: 'jpeg', quality: 74 })
    const jsGz = s.log.responses.filter((r) => r.kind === 'js').reduce((a, r) => a + r.gz, 0)
    const total = s.log.responses.reduce((a, r) => a + r.gz, 0)
    statics.push({ label, file, ...check, threeLoaded, jsGzipKB: kb(jsGz), totalKB: kb(total), errors: s.log.errors })
    await s.ctx.close()
  }

  // P1: HUD de rendimiento (?debug) y cursor con etiqueta sobre un [data-cursor].
  {
    const d = await newPage(browser)
    const q = demo === 'canvas-first' ? `?tier=${TIER}&debug&seg=campo` : `?tier=${TIER}&debug`
    await d.page.goto(`${base}/demos/${demo}/${q}`, { waitUntil: 'load' })
    await waitReady(d.page)
    await sleep(1500)
    const target = demo === 'canvas-first' ? '.mark' : '.cf__link'
    const box = await d.page.locator(target).boundingBox()
    if (box) {
      await d.page.mouse.move(box.x - 60, box.y + 80)
      await d.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 })
    }
    await until(d.page, () => (document.querySelector('.wl-perf')?.textContent ?? '').includes('draws'), null, 15000)
    await sleep(900)
    const hud = await d.page.evaluate(() => ({
      perf: document.querySelector('.wl-perf')?.textContent ?? null,
      cursorLabel: document.querySelector('.wl-cursor.has-label .wl-cursor__label')?.textContent ?? null,
    }))
    await d.page.screenshot({ path: join(dir, 'debug-hud.jpg'), type: 'jpeg', quality: 74 })
    notes.push(`?debug muestra el HUD de rendimiento: ${hud.perf ? 'sí' : 'NO'}; cursor con etiqueta: ${hud.cursorLabel ?? 'no'}`)
    if (!hud.perf) notes.push('FALLA: el HUD de rendimiento no apareció con ?debug')
    log.errors.push(...d.log.errors)
    await d.ctx.close()
  }

  // Presupuestos.
  const b = budgetFor(demo, TIER)
  const maxDraws = Math.max(0, ...positions.map((p) => p.perFrame.draws))
  const maxPasses = Math.max(0, ...positions.map((p) => p.perFrame.fbBinds))
  const errors = log.errors.length + statics.reduce((a, s) => a + s.errors.length, 0)
  const checks = [
    ['JS inicial (gzip, KB)', kb(jsInitial), b.jsInitialGzipKB],
    ['Primera etapa (KB)', kb(firstStage), b.firstStageKB],
    ['Experiencia completa (KB)', kb(experience), b.experienceKB],
    ['Draw calls por cuadro (máx.)', maxDraws, b.drawsPerFrame],
    ['Pasadas por cuadro (bindFramebuffer, máx.)', maxPasses, b.passesPerFrame],
    ['LCP (ms)', vitals.lcp, b.lcpMs],
    ['CLS', vitals.cls, b.cls],
    ['Errores de consola y de red', errors, b.consoleErrors],
  ].map(([name, value, max]) => ({ name, value, max, ok: value <= max }))
  for (const s of statics) {
    const ok = s.isStatic && !!s.h1 && !s.canvasShown && !s.threeLoaded && s.words > 60
    checks.push({ name: `Estático legible sin WebGL (${s.label})`, value: ok ? 'sí' : 'no', max: 'sí', ok })
  }
  for (const n of notes) if (/FALLA/.test(n)) checks.push({ name: n, value: 'no', max: 'sí', ok: false })

  const report = {
    demo,
    url,
    tier: Number(TIER),
    mode,
    date: new Date().toISOString(),
    environment: 'Chrome headless + SwiftShader (sin GPU): fps no representativos; draws, pasadas, pesos y capturas sí.',
    readyMs,
    vitals,
    weight: { jsInitialGzipKB: kb(jsInitial), firstStageKB: kb(firstStage), experienceKB: kb(experience), byKind },
    positions: positions.map((p) => ({
      name: p.name,
      file: p.file,
      draws: p.perFrame.draws,
      passes: p.perFrame.fbBinds,
      programs: p.perFrame.programs,
      instances: p.perFrame.instances ?? p.perFrame.instancesPerFrame,
      texUploads: p.perFrame.texUploads,
      fps: p.fps,
      p95ms: p.p95ms,
      rafPerFrame: p.rafPerFrame,
      canvasDpr: p.canvasDpr,
      ...(p.mounted ? { mounted: p.mounted } : {}),
    })),
    notes,
    statics,
    console: { errors: log.errors, warnings: log.warnings, failed: log.failed },
    checks,
    ok: checks.every((c) => c.ok),
  }
  writeFileSync(join(dir, 'audit.json'), JSON.stringify(report, null, 2) + '\n')
  return report
}

/* ------------------------------------------------------------------ */
const server = await startPreview()
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
})
let ok = true
try {
  for (const demo of DEMOS) {
    const r = await auditDemo(browser, server.base, demo)
    ok &&= r.ok
    console.log(`\n■ ${demo} (tier ${r.tier}, modo ${r.mode}, lista en ${r.readyMs} ms) → ${r.ok ? 'VERDE' : 'ROJO'}`)
    for (const c of r.checks) console.log(`  ${c.ok ? '✓' : '✗'} ${c.name}: ${c.value} (máx. ${c.max})`)
    for (const p of r.positions) console.log(`    · ${p.name.padEnd(20)} draws ${String(p.draws).padStart(5)}  pasadas ${String(p.passes).padStart(5)}  programas ${String(p.programs).padStart(4)}  inst ${String(p.instances).padStart(4)}  DPR ${p.canvasDpr}  rAF/cuadro ${p.rafPerFrame}  fps ${p.fps}`)
    for (const n of r.notes) console.log(`    · ${n}`)
    if (r.console.errors.length) console.log('  errores:', r.console.errors)
    if (r.console.warnings.length) console.log('  avisos:', r.console.warnings)
  }
} finally {
  await browser.close()
  server.stop()
}
process.exit(ok ? 0 : 1)
