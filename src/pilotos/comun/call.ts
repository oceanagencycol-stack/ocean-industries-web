/**
 * La llamada de prueba como escena (compartida por los dos pilotos).
 *
 * El scroll es la línea de tiempo: la sección es alta y su escenario queda fijo (sticky); bajar avanza la llamada y
 * subir la rebobina, palabra por palabra. «Escuchar» la hace sonar desde donde está, y entonces es la voz la que mueve
 * la página (cualquier gesto del visitante la pausa). Sin JS o con movimiento reducido, la llamada es una
 * transcripción completa en HTML que se puede escuchar con el mismo botón.
 */
import cartagena from '../../../content/v17/tiempos/cartagena-hotel.json'
import miami from '../../../content/v17/tiempos/miami-hvac-en.json'

const LANG = document.documentElement.lang.toLowerCase()
const data = LANG.startsWith('en') ? miami : cartagena
const L10N = LANG.startsWith('zh') ? { listen: '收听通话', pause: '暂停通话' } : LANG.startsWith('en') ? { listen: 'Play the call', pause: 'Pause the call' } : { listen: 'Escuchar la llamada', pause: 'Pausar la llamada' }
const CJK = LANG.startsWith('zh')
import { clamp, onScroll, onTick, reduced, scrollToY, scrollY, stickyProgress } from './scroll'

export type Who = 'ai' | 'caller' | null
export type Phase = 'intro' | 'ring' | 'call' | 'end'
export interface CallState {
  p: number
  t: number
  env: number
  who: Who
  phase: Phase
  playing: boolean
}

export const CALL = data as unknown as {
  duration: number
  audio: string
  ring: [number, number]
  lines: { id: string; who: 'ai' | 'caller'; start: number; end: number; text: string }[]
  cues: { id: string; t: number }[]
  envelope: { fps: number; data: number[] }
}

const ENV = CALL.envelope.data
/** envolvente de voz 0..1 en el segundo t (interpolada a 30 fps) */
export function envAt(t: number): number {
  const f = t * CALL.envelope.fps
  const i = Math.floor(f)
  if (i < 0 || i >= ENV.length - 1) return 0
  return (ENV[i] + (ENV[i + 1] - ENV[i]) * (f - i)) / 100
}
export function whoAt(t: number): Who {
  for (const l of CALL.lines) if (t >= l.start - 0.05 && t <= l.end + 0.2) return l.who
  return null
}

/** tramos de la sección: intro antes de la llamada y cierre después */
const A = 0.07
const B = 0.1

export function mountCall(section: HTMLElement, onState?: (s: CallState) => void) {
  const stage = section.querySelector<HTMLElement>('[data-stage]')!
  const lines = [...section.querySelectorAll<HTMLElement>('.line')]
  const cues = [...section.querySelectorAll<HTMLElement>('[data-cue]')]
  const btn = section.querySelector<HTMLButtonElement>('[data-call-play]')
  const timeEl = section.querySelector<HTMLElement>('[data-time]')
  const bar = section.querySelector<HTMLElement>('[data-bar]')
  const D = CALL.duration

  // las palabras de cada línea, para encenderlas al ritmo de la voz
  const words = lines.map((li) => {
    const p = li.querySelector<HTMLElement>('.line__txt')!
    // en chino se enciende carácter por carácter (sin espacios entre palabras); los espacios del latín se conservan
    const src = p.textContent!.trim()
    const parts = CJK ? Array.from(src) : src.split(/\s+/)
    p.textContent = ''
    const out: HTMLSpanElement[] = []
    parts.forEach((w, i) => {
      if (CJK && /\s/.test(w)) {
        p.append(' ')
        return
      }
      const s = document.createElement('span')
      s.className = 'w'
      s.textContent = w
      p.append(s)
      out.push(s)
      if (i < parts.length - 1 && !CJK) p.append(' ')
    })
    return out
  })
  const wordOp = words.map((ws) => ws.map(() => -1))

  const audio = new Audio()
  audio.preload = 'none'
  audio.src = `/v17/demo/${CALL.audio}`
  let playing = false
  let playRequest = 0
  let t = 0
  let p = 0
  let lastKey = ''

  const yFor = (tt: number) => {
    const top = section.getBoundingClientRect().top + scrollY()
    const span = section.offsetHeight - innerHeight
    return top + (A + (tt / D) * (1 - A - B)) * span
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  function render() {
    const phase: Phase = reduced ? 'call' : p < A ? 'intro' : p > 1 - B + 0.02 ? 'end' : t < CALL.lines[0].start - 0.15 ? 'ring' : 'call'
    let active = -1
    for (let i = 0; i < CALL.lines.length; i++) if (t >= CALL.lines[i].start - 0.12) active = i
    const env = envAt(t)
    const who = whoAt(t)
    const key = `${phase}|${active}`
    if (key !== lastKey) {
      lastKey = key
      stage.dataset.phase = phase
      lines.forEach((li, i) => {
        li.classList.toggle('is-on', i === active && phase === 'call')
        li.classList.toggle('is-past', i < active || (phase === 'end' && i === active))
      })
    }
    if (!reduced) {
      words.forEach((ws, li) => {
        const L = CALL.lines[li]
        const k = ((t - L.start) / Math.max(0.3, L.end - L.start)) * ws.length * 1.08
        ws.forEach((w, i) => {
          const o = li < active ? 1 : li > active ? 0.16 : Math.round(clamp(0.16 + (k - i) * 0.84, 0.16, 1) * 50) / 50
          if (o !== wordOp[li][i]) {
            wordOp[li][i] = o
            w.style.opacity = String(o)
          }
        })
      })
    }
    let cue = -1
    CALL.cues.forEach((c, i) => t >= c.t && (cue = i))
    cues.forEach((c, i) => {
      c.classList.toggle('is-on', i === cue)
      c.classList.toggle('is-done', i <= cue)
    })
    if (timeEl) timeEl.textContent = `${fmt(t)} / ${fmt(D)}`
    if (bar) bar.style.transform = `scaleX(${(t / D).toFixed(4)})`
    onState?.({ p, t, env, who, phase, playing })
  }

  function fromScroll() {
    if (playing) return
    p = reduced ? 0 : stickyProgress(section)
    t = clamp((p - A) / (1 - A - B)) * D
    render()
  }

  // ---- sonar ----
  const stopOnInput = () => playing && pause()
  function pause() {
    playRequest++
    playing = false
    audio.pause()
    btn?.setAttribute('aria-pressed', 'false')
    btn?.setAttribute('aria-label', L10N.listen)
    section.classList.remove('is-playing')
  }
  async function play(at = t) {
    const request = ++playRequest
    if (at >= D - 0.3) at = 0
    audio.currentTime = at
    t = at
    try {
      await audio.play()
    } catch {
      return
    }
    if (request !== playRequest) { audio.pause(); return }
    playing = true
    btn?.setAttribute('aria-pressed', 'true')
    btn?.setAttribute('aria-label', L10N.pause)
    section.classList.add('is-playing')
  }
  audio.addEventListener('ended', () => {
    pause()
    t = D
    if (!reduced) scrollToY(yFor(D) + (section.offsetHeight - innerHeight) * (B * 0.6))
    render()
  })
  btn?.addEventListener('click', () => (playing ? pause() : play()))
  section.querySelector('[data-call-skip]')?.addEventListener('click', (e) => { e.preventDefault(); pause(); const target=document.getElementById('canales'); if(target)scrollToY(target.getBoundingClientRect().top+scrollY(),true) })
  for (const ev of ['wheel', 'touchstart'] as const) addEventListener(ev, stopOnInput, { passive: true })
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && e.target === document.body) stopOnInput()
  })

  // los botones «Escuchar» de fuera de la escena: viajan a la llamada y la hacen sonar al llegar
  addEventListener(
    'click',
    (e) => {
      if (!(e.target as HTMLElement).closest('[data-play]')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      // desbloqueo dentro del gesto (iOS): suena y se calla en el mismo toque
      audio.muted = true
      audio.play().then(() => {
        audio.pause()
        audio.muted = false
      }).catch(() => {})
      if (reduced) {
        section.scrollIntoView()
        play(0)
        return
      }
      const request = ++playRequest
      const y = yFor(0)
      scrollToY(y)
      const t0 = performance.now()
      const wait = () => {
        if (request !== playRequest) return
        if (Math.abs(scrollY() - y) < 3 || performance.now() - t0 > 2600) play(0)
        else requestAnimationFrame(wait)
      }
      requestAnimationFrame(wait)
    },
    true,
  )

  onTick(() => {
    if (!playing) return
    t = audio.currentTime
    p = A + (t / D) * (1 - A - B)
    if (!reduced) scrollToY(yFor(t), true)
    render()
  })
  onScroll(fromScroll)
  fromScroll()
  return { get state() { return { p, t, env: envAt(t), who: whoAt(t), playing } } }
}
