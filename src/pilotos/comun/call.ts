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
const UI = CJK
  ? {start:'开始演示',resume:'继续播放',pause:'暂停演示',replay:'重新播放',loading:'正在加载…',error:'无法播放音频，请重试。',language:'西班牙语音频 · 中文字幕'}
  : LANG.startsWith('en')
  ? {start:'Start demo',resume:'Resume demo',pause:'Pause demo',replay:'Play again',loading:'Loading…',error:'Audio could not play. Please try again.',language:'English audio'}
  : {start:'Iniciar demo',resume:'Continuar demo',pause:'Pausar demo',replay:'Repetir demo',loading:'Cargando…',error:'No se pudo reproducir el audio. Inténtalo de nuevo.',language:'Audio en español'}
import { clamp, loop, onScroll, onTick, reduced, scrollToY, scrollY, stickyProgress } from './scroll'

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
  const toggles = [...section.querySelectorAll<HTMLButtonElement>('[data-call-toggle]')]
  const introControls = [...section.querySelectorAll<HTMLButtonElement>('[data-call-start]')]
  const compact = section.querySelector<HTMLButtonElement>('.call__compactplay')
  const feedback = section.querySelector<HTMLElement>('[data-call-feedback]')
  const duration = section.querySelector<HTMLElement>('[data-call-duration]')
  const language = section.querySelector<HTMLElement>('[data-call-language]')
  const mobile = section.querySelector<HTMLElement>('[data-call-mobile]')
  const mobileWho = mobile?.querySelector<HTMLElement>('[data-mobile-who]')
  const mobileText = mobile?.querySelector<HTMLElement>('[data-mobile-text]')
  const mobileProgress = mobile?.querySelector<HTMLProgressElement>('[data-mobile-progress]')
  const mobileTime = mobile?.querySelector<HTMLElement>('[data-mobile-time]')
  const mobileFeedback = mobile?.querySelector<HTMLElement>('[data-mobile-feedback]')
  const transcript = section.querySelector<HTMLButtonElement>('[data-call-transcript]')
  const compactMode = reduced && !!mobile
  const gate = section.hasAttribute('data-call-gate')
  let entered = !gate
  const entryFeedback = section.querySelector<HTMLElement>('[data-call-entry-feedback]')
  const overlay = section.querySelector<HTMLElement>('[data-faro-overlay]')
  const gatePlay = overlay?.querySelector<HTMLButtonElement>('[data-gate-play]')
  const gateLabel = overlay?.querySelector<HTMLElement>('[data-gate-label]')
  const gateFeedback = overlay?.querySelector<HTMLElement>('[data-gate-feedback]')
  const gateDuration = overlay?.querySelector<HTMLElement>('[data-gate-duration]')
  const gateLanguage = overlay?.querySelector<HTMLElement>('[data-gate-language]')
  const covered = [...stage.children].filter((el):el is HTMLElement=>el instanceof HTMLElement && el!==overlay)
  const gateStart = CJK ? '轻触这里开始' : LANG.startsWith('en') ? 'Tap here to start' : 'Pulsa aquí para iniciar'
  const setEntered = (value:boolean) => {
    const wasFocused = !!overlay?.contains(document.activeElement)
    entered=value
    section.dataset.callChoice=value?'entered':'choose'
    if(overlay){
      overlay.hidden=value
      for(const el of covered)el.inert=!value
      // The choice is local to this section, never a page-wide modal or scroll trap.
      if(value&&wasFocused)(compactMode?section.querySelector<HTMLButtonElement>('.call__primary'):compact)?.focus({preventScroll:true})
    }
    section.dispatchEvent(new Event('faro:layout'))
  }
  const skips = [...section.querySelectorAll<HTMLAnchorElement>('[data-call-skip]')]
  const skipCopy = CJK ? ['跳过此部分','继续了解解决方案','隐藏通话记录'] : LANG.startsWith('en') ? ['Skip this section','Continue to solutions','Hide transcript'] : ['Saltar esta sección','Continuar a soluciones','Ocultar transcripción']
  const transcriptLabel = transcript?.textContent || ''
  transcript?.addEventListener('click',()=>{
    const open = section.classList.toggle('show-transcript')
    transcript.setAttribute('aria-expanded',String(open))
    transcript.textContent = open ? skipCopy[2] : transcriptLabel
  })

  // las palabras de cada línea, para encenderlas al ritmo de la voz
  const words = reduced ? [] : lines.map((li) => {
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
  const audioSource = `/v17/demo/${CALL.audio}`
  if(!gate)audio.src=audioSource
  let playing = false
  let pending = false
  let played = false
  let finished = false
  let playRequest = 0
  let t = 0
  let p = 0
  let lastKey = ''
  let loadTimer = 0
  let lastPaint = -1
  const message = (s:string) => { if(feedback)feedback.textContent=s; if(mobileFeedback)mobileFeedback.textContent=s; if(entryFeedback)entryFeedback.textContent=s; if(gateFeedback)gateFeedback.textContent=s }

  const yFor = (tt: number) => {
    const top = section.getBoundingClientRect().top + scrollY()
    const span = section.offsetHeight - innerHeight
    return top + (A + (tt / D) * (1 - A - B)) * span
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  if (duration) duration.textContent = fmt(D)
  if (language) language.textContent = UI.language
  if (gateDuration) gateDuration.textContent=fmt(D)
  if (gateLanguage) gateLanguage.textContent=UI.language
  function syncControls() {
    const state = pending ? 'loading' : playing ? 'playing' : finished ? 'ended' : played ? 'paused' : 'ready'
    if (stage.dataset.playback !== state) stage.dataset.playback = state
    const label = pending ? UI.loading : playing ? UI.pause : finished ? UI.replay : played ? UI.resume : UI.start
    for (const control of toggles) {
      const text = control.querySelector('[data-call-label]')
      if (text && text.textContent !== label) text.textContent = label
      if (control.classList.contains('call__phonehit')) control.setAttribute('aria-label', label)
    }
    if(gateLabel)gateLabel.textContent=pending?UI.loading:gateStart
    if(gatePlay){gatePlay.disabled=pending;gatePlay.setAttribute('aria-busy',String(pending))}
    btn?.setAttribute('aria-pressed', String(playing))
    btn?.setAttribute('aria-label', playing ? L10N.pause : L10N.listen)
    section.classList.toggle('is-playing', playing)
    section.classList.toggle('has-played', played)
    loop.hold('faro-audio', playing && !compactMode)
    for(const a of skips){const label=a.querySelector('[data-skip-label]');if(label)label.textContent=skipCopy[played?1:0]}
    for(const control of toggles){const path=control.querySelector('svg path');if(path)path.setAttribute('d',playing?'M7 5H10V19H7Z M14 5H17V19H14Z':'M9 5.5 19 12 9 18.5Z')}
  }

  function render() {
    const phase: Phase = gate && !entered ? 'intro' : reduced ? 'call' : p < A ? 'intro' : p > 1 - B + 0.02 ? 'end' : t < CALL.lines[0].start - 0.15 ? 'ring' : 'call'
    let active = -1
    for (let i = 0; i < CALL.lines.length; i++) if (t >= CALL.lines[i].start - 0.12) active = i
    const env = envAt(t)
    const who = whoAt(t)
    const key = `${phase}|${active}`
    if (key !== lastKey) {
      lastKey = key
      stage.dataset.phase = phase
      for (const control of introControls) {
        const hide = !reduced && phase !== 'intro'
        if (hide && document.activeElement === control) compact?.focus({preventScroll:true})
        control.tabIndex = hide ? -1 : 0
      }
      if (btn) btn.tabIndex = !reduced && phase === 'intro' ? -1 : 0
      if (mobileWho) mobileWho.textContent = active>=0 ? lines[active]?.querySelector('.line__who')?.textContent || '' : ''
      if (mobileText) mobileText.textContent = active>=0 ? lines[active]?.querySelector('.line__txt')?.textContent || '' : ''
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
    const timeLabel = `${fmt(t)} / ${fmt(D)}`
    if (timeEl && timeEl.textContent!==timeLabel) timeEl.textContent=timeLabel
    if(mobileTime && mobileTime.textContent!==timeLabel)mobileTime.textContent=timeLabel
    if(mobileProgress)mobileProgress.value=clamp(t/D)
    if (bar) bar.style.transform = `scaleX(${(t / D).toFixed(4)})`
    onState?.({ p, t, env, who, phase, playing })
  }

  function fromScroll() {
    if (playing || pending || compactMode || !entered) return
    p = reduced ? 0 : stickyProgress(section)
    t = clamp((p - A) / (1 - A - B)) * D
    render()
  }

  // One audio element and one state machine for every entry point.
  const stopOnInput = (event: Event) => {
    if (event.target instanceof Element && event.target.closest('[data-call-toggle],[data-call-play],[data-play],[data-call-skip]')) return
    if (!compactMode && (playing || pending)) pause()
  }
  function pause() {
    playRequest++
    clearTimeout(loadTimer)
    if(playing)t=audio.currentTime
    pending = false
    playing = false
    audio.pause()
    syncControls()
    render()
  }
  async function play(at = t, navigate = false) {
    if (pending || playing) return
    const request = ++playRequest
    if (finished || at >= D - 0.3) at = 0
    finished = false
    pending = true
    message('')
    syncControls()
    loadTimer=window.setTimeout(()=>{if(request===playRequest&&pending){pause();message(UI.error)}},10000)
    try {
      if(!audio.getAttribute('src')||audio.error){audio.src=audioSource}
      audio.currentTime = at
      // Start inside the actual click/tap gesture. No muted unlock or delayed second play.
      await audio.play()
      // en iPhone, después de un audio el micrófono del Ocean Gadget puede quedar sin sonido: allá se tiene en cuenta
      document.documentElement.dataset.sono = ''
    } catch {
      if (request !== playRequest) return
      clearTimeout(loadTimer)
      pending = false
      syncControls()
      message(UI.error)
      return
    }
    if (request !== playRequest) return
    clearTimeout(loadTimer)
    pending = false
    playing = true
    played = true
    if(gate&&!entered)setEntered(true)
    t = at
    p = A + (t / D) * (1 - A - B)
    syncControls()
    if (!reduced) scrollToY(yFor(t), true)
    else if (navigate) section.scrollIntoView({block:'start'})
    render()
  }
  function toggle() {
    if (playing || pending) pause()
    else void play()
  }
  audio.addEventListener('ended', () => {
    finished = true
    pause()
    t = D
    p = 1
    if (!reduced) scrollToY(yFor(D) + (section.offsetHeight - innerHeight) * (B * 0.6))
    render()
  })
  audio.addEventListener('error', () => {
    if (!playing && !pending) return
    pause()
    message(UI.error)
  })
  btn?.addEventListener('click', toggle)
  for (const control of toggles) control.addEventListener('click', toggle)
  for(const skip of skips) skip.addEventListener('click', (e) => {
    e.preventDefault(); pause()
    if(gate){played=false;finished=false;t=0;p=0;lastKey='';message('');section.classList.remove('show-transcript');transcript?.setAttribute('aria-expanded','false');if(transcript)transcript.textContent=transcriptLabel;setEntered(false);syncControls();render()}
    const target = document.getElementById('canales')
    if (target) { history.pushState(history.state,'','#canales'); scrollToY(target.getBoundingClientRect().top + scrollY(), true); const heading=target.querySelector<HTMLElement>('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})} }
  })
  overlay?.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();overlay.querySelector<HTMLAnchorElement>('[data-call-skip]')?.click()}})
  for (const ev of ['wheel', 'touchstart'] as const) addEventListener(ev, stopOnInput, {passive:true})
  addEventListener('keydown', (e) => {
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key) && e.target === document.body) stopOnInput(e)
  })
  const stopPlayback = () => { if(playing || pending) pause() }
  document.addEventListener('visibilitychange', () => { if(document.hidden)stopPlayback() })
  addEventListener('pagehide',stopPlayback)
  addEventListener('popstate',stopPlayback)
  // A navigation link must not fight the cinematic auto-scroll or leave mobile audio playing elsewhere.
  document.addEventListener('click',e=>{
    if(!(e.target instanceof Element))return
    const link=e.target.closest('a[href]')
    if(link&&!section.contains(link)&&!link.hasAttribute('data-play'))stopPlayback()
  },true)
  if(compactMode&&'IntersectionObserver' in window){
    const viewport=new IntersectionObserver(([entry])=>{
      if(entry&&!entry.isIntersecting)stopPlayback()
    })
    viewport.observe(section)
  }
  addEventListener('click', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest('[data-play]') || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (playing || pending) pause()
    if(location.hash!=='#llamada')history.pushState(history.state,'','#llamada')
    if(gate&&!entered){scrollToY(section.getBoundingClientRect().top+scrollY(),true);(gatePlay??section.querySelector<HTMLButtonElement>('.call__primary'))?.focus({preventScroll:true});return}
    if(compactMode)section.scrollIntoView({block:'start',behavior:'instant'})
    void play(played&&!finished?audio.currentTime:0, true)
  }, true)

  const updateAudio=()=>{if(!playing)return;t=audio.currentTime;p=A+(t/D)*(1-A-B);if(!reduced){const y=yFor(t);if(Math.abs(y-scrollY())>2)scrollToY(y,true)}render()}
  if(compactMode)audio.addEventListener('timeupdate',updateAudio)
  else onTick(()=>{if(!playing||performance.now()-lastPaint<33)return;lastPaint=performance.now();updateAudio()})
  onScroll(fromScroll)
  section.dataset.callReady = ''
  if(gate)setEntered(false)
  syncControls()
  if(compactMode||gate)render();else fromScroll()
  return { get state() { return { p, t, env: envAt(t), who: whoAt(t), playing } } }
}
