/**
 * HUD de rendimiento (`?debug`): fps, p95 del tiempo de cuadro, tier (y si está fijado), DPR, draw calls, triángulos,
 * texturas, geometrías y programas del cuadro, más lo que la demo quiera agregar (segmento, capítulos montados…).
 *
 * Mide en cada cuadro (orden `hud`, después del render: `renderer.info` tiene el total de todas las pasadas porque
 * Stage reinicia los contadores una vez por cuadro) y escribe el texto 4 veces por segundo para no ensuciar la medida.
 */
import type { WebGLRenderer } from 'three'
import { loop, ORDER } from '../core/loop'
import type { Quality } from '../core/quality'

export interface PerfHudOptions {
  quality: Quality
  renderer?: WebGLRenderer | null
  /** Filas extra (clave → valor) que se leen al refrescar. */
  extra?: () => Record<string, string | number>
  root?: HTMLElement
}

export interface PerfHud {
  destroy(): void
}

const WINDOW = 120

export function createPerfHud(opts: PerfHudOptions): PerfHud {
  const el = document.createElement('pre')
  el.className = 'wl-perf'
  el.setAttribute('aria-hidden', 'true')
  ;(opts.root ?? document.body).append(el)
  const times = new Float32Array(WINDOW)
  let n = 0
  let head = 0
  let last = performance.now()
  let acc = 0

  const tick = (dt: number) => {
    const now = performance.now()
    times[head] = now - last
    last = now
    head = (head + 1) % WINDOW
    n = Math.min(WINDOW, n + 1)
    acc += dt
    if (acc < 0.25) return
    acc = 0
    const arr = Array.from(times.subarray(0, n)).sort((a, b) => a - b)
    const avg = arr.reduce((s, x) => s + x, 0) / Math.max(1, n)
    const p95 = arr[Math.min(n - 1, Math.floor(n * 0.95))] ?? 0
    const q = opts.quality
    const rows: Array<[string, string | number]> = [
      ['fps', avg ? (1000 / avg).toFixed(1) : '—'],
      ['p95', `${p95.toFixed(1)} ms`],
      ['tier', `${q.tier}${q.forced ? ' (fijo)' : ''}`],
    ]
    const r = opts.renderer
    if (r) {
      const i = r.info
      rows.push(
        ['dpr', r.getPixelRatio().toFixed(2)],
        ['draws', i.render.calls],
        ['tris', i.render.triangles],
        ['texturas', i.memory.textures],
        ['geometrías', i.memory.geometries],
        ['programas', i.programs?.length ?? 0],
      )
    }
    if (opts.extra) for (const [k, v] of Object.entries(opts.extra())) rows.push([k, v])
    el.textContent = rows.map(([k, v]) => `${k.padEnd(10)} ${v}`).join('\n')
  }
  const off = loop.add(tick, ORDER.hud + 10)
  return {
    destroy() {
      off()
      el.remove()
    },
  }
}
