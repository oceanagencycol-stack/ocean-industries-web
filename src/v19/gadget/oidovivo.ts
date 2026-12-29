/**
 * Oír con el servicio de voz en vivo: el micrófono se abre de frente, el sonido va directo de este navegador al servicio y las
 * palabras vuelven mientras la persona habla. Funciona igual en todos los navegadores, y si el micrófono no abre se sabe por qué.
 *
 * El micrófono y el permiso del servicio se piden al tiempo, y lo que se diga mientras el servicio contesta se guarda y se manda
 * apenas abre: no se pierde el comienzo de la frase. Cuándo termina la persona lo decide `turno.ts`.
 *
 * Protocolo: elevenlabs.io/docs → Speech to Text → Realtime (revisado el 28-dic-2026).
 */
import { iphone } from './equipo.ts'
import { abrirMicro, captura, SinMicro, type Captura } from './micro.ts'
import { nube, pideFicha } from './nube.ts'
import type { Idioma } from './numeros.ts'
import { a16, Remuestra } from './remuestra.ts'
import { usoDelAudio } from './sonido.ts'
import { turno } from './turno.ts'
import type { Escucha, Fallo } from './voz.ts'

const SERVICIO = 'wss://api.elevenlabs.io/v1/speech-to-text/realtime'
const HZ = 16_000
/** cada cuánto se manda sonido: menos es más rápido y gasta más */
const TROZO = HZ / 10
/** al dictar, cuánto silencio se espera antes de cerrar */
const DICTADO = 18_000
/** después de terminar, lo que se espera la versión final; si no llega, vale lo último que se oyó */
const FINAL = 1400

const soloLetras = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
const enTexto = (y: Int16Array): string => {
  const b = new Uint8Array(y.buffer, y.byteOffset, y.byteLength)
  let s = ''
  for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096))
  return btoa(s)
}

export class OidoVivo {
  activo = false
  microfono = ''
  private lang: Idioma
  private apunta: (que: string) => void
  private vez = 0
  private cap: Captura | null = null
  private ws: WebSocket | null = null
  private reloj = 0
  private cierra: (() => void) | null = null

  constructor(lang: Idioma, apunta: (que: string) => void) {
    this.lang = lang
    this.apunta = apunta
  }

  /** `sinServicio`: no se pudo usar, y todavía no se había oído nada: que lo intente el navegador */
  escuchar(o: Escucha, { dictado = false } = {}, sinServicio: () => void): void {
    this.abortar()
    const vez = this.vez
    const vive = () => vez === this.vez
    this.activo = true
    let abrio = 0, texto = '', antes = '', palabras = 0, primera = 0, seguro: number | undefined
    let hecho = false, cerrando = false
    let remuestra: Remuestra | null = null
    let cola: Int16Array[] = [], hay = 0

    const suelta = () => {
      clearInterval(this.reloj)
      this.cierra = null
      this.activo = false
      this.cap?.cierra()
      this.cap = null
      const w = this.ws
      this.ws = null
      if (w) {
        w.onmessage = w.onclose = w.onerror = null
        if (w.readyState <= 1) w.close(1000)
      }
      usoDelAudio('hablar')
    }
    const acaba = (f?: Fallo) => {
      if (hecho || !vive()) return
      hecho = true
      const todo = `${antes} ${texto}`.trim()
      suelta()
      if (todo) {
        this.apunta(`frase «${todo}»`)
        o.final([todo])
      } else {
        this.apunta(`fallo ${f ?? 'nada'}`)
        o.fallo(f ?? 'nada')
      }
    }
    const rinde = (porque: string) => {
      if (hecho || !vive()) return
      if (`${antes}${texto}`.trim()) return acaba()
      hecho = true
      this.apunta(porque)
      suelta()
      sinServicio()
    }
    const manda = (fin = false) => {
      if (this.ws?.readyState !== 1) return
      while (hay >= TROZO || (fin && hay)) {
        const y = new Int16Array(Math.min(hay, HZ))
        let n = 0
        while (n < y.length) {
          const p = cola[0], cabe = Math.min(p.length, y.length - n)
          y.set(p.subarray(0, cabe), n)
          n += cabe
          if (cabe === p.length) cola.shift()
          else cola[0] = p.subarray(cabe)
        }
        hay -= y.length
        this.ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: enTexto(y), commit: false, sample_rate: HZ }))
      }
      if (fin) this.ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: '', commit: true, sample_rate: HZ }))
    }
    /** ya terminó: se pide la versión definitiva de lo que va */
    const para = () => {
      if (cerrando || hecho || !vive()) return
      cerrando = true
      clearInterval(this.reloj)
      if (this.ws?.readyState !== 1 || (dictado && !texto)) return acaba()
      manda(true)
      this.reloj = window.setTimeout(() => acaba(), FINAL)
    }
    this.cierra = para

    const llega = (x: Float32Array, hz: number) => {
      if (!vive() || cerrando) return
      remuestra ??= new Remuestra(hz, HZ)
      const y = a16(remuestra.pasa(x))
      cola.push(y)
      hay += y.length
      // sin red no se guarda sin fin: lo de los últimos quince segundos
      while (hay > HZ * 15 && cola.length > 1) hay -= cola.shift()!.length
      manda()
    }
    const mira = () => {
      const n = this.cap?.nivel, t = performance.now()
      if (!n || !vive()) return
      if (dictado) {
        if (t - Math.max(abrio, palabras, n.ultima) > DICTADO || (n.mudo && t - abrio > 4000)) antes || texto ? para() : acaba(n.mudo ? 'callado' : 'nada')
        return
      }
      // conectado pero sin mandar nada: esperar los siete segundos no lo va a arreglar
      if (n.mudo && t - abrio > 2200) return acaba('callado')
      const paso = turno({ t, abrio, texto, palabras, primera, voz: n.ultima, sono: n.sono, pausa: texto ? (o.pausa?.(texto) ?? 1100) : 0, seguro })
      if (paso === 'fin') para()
      else if (paso === 'nada') acaba(n.sono > 700 ? 'confuso' : 'nada')
    }
    const oyo = (t: string) => {
      const s = t.trim()
      if (!soloLetras(s) || s === texto) return
      // un punto o un espacio que cambia de lugar no son palabras nuevas: no alargan la espera
      if (soloLetras(s) !== soloLetras(texto)) palabras = performance.now()
      texto = s
      primera ||= palabras
      this.apunta(`va oyendo «${s}»`)
      o.parcial(`${antes} ${s}`.trim())
    }
    const recibe = (e: MessageEvent) => {
      if (!vive() || hecho) return
      let m: { message_type?: string; text?: string; turn_probability?: number; error?: string }
      try {
        m = JSON.parse(String(e.data))
      } catch {
        return
      }
      switch (m.message_type) {
        case 'session_started':
          this.apunta('el servicio ya oye')
          nube.bien()
          return
        case 'partial_transcript':
          seguro = m.turn_probability
          return oyo(m.text ?? '')
        case 'committed_transcript':
          if (m.text?.trim()) oyo(m.text)
          if (cerrando) return acaba()
          // al dictar, cada pausa cierra un pedazo y la persona sigue
          if (texto) antes = `${antes} ${texto}`.trim()
          texto = ''
          return
        default:
          if (!m.error && !/error|exceeded|limited|exhausted|unaccepted|invalid/.test(m.message_type ?? '')) return
          this.apunta(`servicio: ${m.message_type}`)
          nube.mal(/quota|unaccepted|auth|rate|exhausted/.test(m.message_type ?? '') ? 429 : 0)
          return rinde('sigue con el navegador')
      }
    }

    void (async () => {
      usoDelAudio('oir')
      this.apunta('pide el micrófono')
      const ficha = pideFicha(this.lang, dictado)
      let cap: Captura
      try {
        cap = await captura(await abrirMicro({ vive }), llega)
      } catch (e) {
        if (!vive()) return
        const c = e instanceof SinMicro ? e.causa : 'ocupado'
        this.apunta(`no abrió: ${c}${e instanceof Error && e.message !== c ? ` · ${e.message}` : ''}`)
        return acaba(c)
      }
      if (!vive()) return cap.cierra()
      this.cap = cap
      this.microfono = cap.nombre
      this.apunta(`micrófono «${cap.nombre}»`)
      cap.flujo.getAudioTracks()[0]?.addEventListener('ended', () => vive() && (texto || antes ? para() : acaba('microfono')))
      const f = await ficha
      if (!vive()) return
      if (!f) return rinde('sin permiso del servicio: sigue con el navegador')
      // aunque el servicio apenas esté abriendo, ya se guarda lo que se diga
      abrio = performance.now()
      o.abierto()
      const q = new URLSearchParams({ model_id: f.modelo, token: f.ficha, audio_format: `pcm_${HZ}`, language_code: this.lang, commit_strategy: dictado ? 'vad' : 'manual', ...(dictado ? { vad_silence_threshold_secs: '1.2' } : {}) })
      const w = (this.ws = new WebSocket(`${SERVICIO}?${q}`))
      const tarde = setTimeout(() => w.readyState === 0 && (nube.mal(), rinde('el servicio no abrió')), 5000)
      w.onopen = () => (clearTimeout(tarde), manda())
      w.onmessage = recibe
      w.onclose = w.onerror = () => {
        clearTimeout(tarde)
        if (hecho || !vive() || this.ws !== w) return
        if (cerrando) return acaba()
        nube.mal()
        rinde('el servicio se cerró')
      }
      this.reloj = window.setInterval(mira, 80)
    })()
  }

  /** la persona tocó para terminar: se usa lo que haya */
  parar(): void {
    this.cierra?.()
  }
  abortar(): void {
    this.vez++
    clearInterval(this.reloj)
    this.activo = false
    this.cierra = null
    this.cap?.cierra()
    this.cap = null
    const w = this.ws
    this.ws = null
    if (w) {
      w.onmessage = w.onclose = w.onerror = null
      if (w.readyState <= 1) w.close(1000)
    }
    if (iphone) usoDelAudio('hablar')
  }
  nivel(): number {
    return this.activo && this.cap ? Math.min(1, this.cap.nivel.ahora * 7) : 0
  }
}
