/**
 * El micrófono: abrirlo, saber por qué no abrió, y qué tan fuerte suena.
 *
 * El reconocimiento de voz del navegador solo dice «no se pudo». Abriendo el micrófono de frente se sabe la causa, y cada una se
 * arregla distinto: la persona dijo que no; el navegador sí tiene permiso pero el computador se lo niega; otra aplicación lo tiene;
 * no hay ninguno conectado; está conectado y no manda sonido; o una extensión (o un asistente que controla la pestaña) lo retiene y
 * la página se queda esperando sin que nadie le avise.
 */

/** permiso: dijo que no · cerrado: cerró el aviso sin contestar · sistema: se lo niega el computador, no el navegador · microfono: no hay ·
 *  ocupado: lo tiene otra aplicación · retenido: nunca contestó · sin: aquí no se puede */
export type Causa = 'permiso' | 'cerrado' | 'sistema' | 'microfono' | 'ocupado' | 'retenido' | 'sin'
export class SinMicro extends Error {
  causa: Causa
  constructor(causa: Causa, detalle = '') {
    super(detalle || causa)
    this.causa = causa
  }
}

/** qué dijo la persona sobre el micrófono: ya lo permitió, lo negó, o el navegador le está preguntando */
export const permisoMicro = async (): Promise<PermissionState | ''> => {
  try {
    return (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state
  } catch {
    return ''
  }
}
/** ¿la página y el navegador dejan abrir el micrófono? */
export function hayMicro(): boolean {
  const d = document as Document & { featurePolicy?: { allowsFeature(f: string): boolean }; permissionsPolicy?: { allowsFeature(f: string): boolean } }
  const p = d.permissionsPolicy ?? d.featurePolicy
  return isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia) && (!p || p.allowsFeature('microphone'))
}

export function causaDe(e: unknown): Causa {
  const { name = '', message = '' } = (e ?? {}) as { name?: string; message?: string }
  if (/NotAllowed|PermissionDenied/.test(name)) return /system/i.test(message) ? 'sistema' : /dismiss/i.test(message) ? 'cerrado' : 'permiso'
  if (/NotFound|DevicesNotFound/.test(name)) return 'microfono'
  if (/NotReadable|TrackStart|Abort/.test(name)) return 'ocupado'
  return 'sin'
}

const GUARDADO = 'og-micro'
/** el micrófono que la persona escogió aquí, si el de siempre no le sonaba */
export const elegido = (): string => {
  try {
    return localStorage.getItem(GUARDADO) ?? ''
  } catch {
    return ''
  }
}
export function elige(id: string) {
  try {
    if (id) localStorage.setItem(GUARDADO, id)
    else localStorage.removeItem(GUARDADO)
  } catch {
    // sin almacenamiento vale solo para esta vez
  }
}
export const nombreLimpio = (s: string) =>
  s
    .replace(/^(?:default|predeterminad[oa]|communications|comunicaciones|默认|通讯)\s*-\s*/i, '')
    .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)|\s*\((?:built-in|integrado|virtual)\)/gi, '')
    .trim()
/** los micrófonos conectados. Sus nombres solo se ven cuando ya hay permiso */
export async function microfonos(): Promise<{ id: string; nombre: string }[]> {
  try {
    const xs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId && d.label && !/^(?:default|communications)$/.test(d.deviceId))
    return xs.map((d) => ({ id: d.deviceId, nombre: nombreLimpio(d.label) })).filter((d, i, t) => d.nombre && t.findIndex((x) => x.nombre === d.nombre) === i)
  } catch {
    return []
  }
}

/** ¿alguien cambió la función con la que se abre el micrófono? Las extensiones que lo controlan hacen eso */
export function tocado(): boolean {
  try {
    return !/getUserMedia/.test(Function.prototype.toString.call(navigator.mediaDevices.getUserMedia))
  } catch {
    return false
  }
}

/** con el permiso ya dado, lo más que se demora en abrir un micrófono sano (uno por Bluetooth tarda unos dos segundos) */
const DADO = 6000
/** si además una extensión cambió la función, no hay que darle tanto */
const CAMBIADO = 3200
/** sin contestar el aviso del navegador */
const SIN_CONTESTAR = 45_000

/**
 * Abre el micrófono. Si no se puede, falla con un `SinMicro` que dice la causa. `vive`: si la persona ya se fue a otra cosa, lo que
 * llegue tarde se apaga solo. `crudo`: el sonido como llega, sin filtros (para medirlo; para entenderlo conviene con filtros).
 */
export async function abrirMicro({ crudo = false, vive = () => true }: { crudo?: boolean; vive?: () => boolean } = {}): Promise<MediaStream> {
  if (!hayMicro()) throw new SinMicro('sin')
  const id = elegido()
  const filtros = { echoCancellation: !crudo, noiseSuppression: !crudo, autoGainControl: !crudo, channelCount: 1 }
  const pide = (audio: MediaTrackConstraints | boolean) => {
    let ya = false
    const p = navigator.mediaDevices.getUserMedia({ audio })
    // si contesta cuando ya nadie lo espera, no se queda prendido
    p.then((f) => ya && f.getTracks().forEach((t) => t.stop()), () => {})
    return new Promise<MediaStream>((ok, mal) => {
      const t0 = performance.now()
      let dado = 0
      const suelta = (f: () => void) => {
        clearInterval(reloj)
        f()
      }
      const falla = (c: Causa) => suelta(() => ((ya = true), mal(new SinMicro(c))))
      const reloj = setInterval(async () => {
        if (!vive()) return falla('cerrado')
        const e = await permisoMicro(), t = performance.now()
        if (e === 'granted') dado ||= t
        else dado = 0
        const otra = tocado()
        if (dado && t - dado > (otra ? CAMBIADO : DADO)) falla('retenido')
        // con la función cambiada por una extensión el aviso puede no salir nunca: no se hace esperar a la persona
        else if (t - t0 > (otra ? DADO * 2 : SIN_CONTESTAR)) falla(otra ? 'retenido' : 'cerrado')
      }, 400)
      p.then((f) => suelta(() => ok(f)), (e) => suelta(() => mal(e)))
    })
  }
  let flujo: MediaStream
  try {
    flujo = await pide({ ...filtros, ...(id ? { deviceId: { exact: id } } : {}) })
  } catch (e) {
    if (e instanceof SinMicro) throw e
    const c = causaDe(e)
    // el que había escogido ya no está, o no acepta esos filtros: con el de siempre, como venga
    if ((c === 'sin' && /Overconstrained|TypeError/.test((e as Error).name)) || (id && (c === 'microfono' || c === 'ocupado'))) {
      if (id) elige('')
      try {
        flujo = await pide(true)
      } catch (e2) {
        throw e2 instanceof SinMicro ? e2 : new SinMicro(causaDe(e2), String((e2 as Error)?.message ?? ''))
      }
    } else throw new SinMicro(c, String((e as Error)?.message ?? ''))
  }
  if (!vive()) {
    flujo.getTracks().forEach((t) => t.stop())
    throw new SinMicro('cerrado')
  }
  return flujo
}

/** Lo que se va sabiendo del sonido: qué tan fuerte, el ruido del cuarto, si hay alguien hablando y si el micrófono está mudo */
export class Nivel {
  ahora = 0
  pico = 0
  piso = 1
  /** cuánto ha sonado una voz, en milisegundos, y cuándo fue la última vez */
  sono = 0
  ultima = 0
  desde = 0
  suma(x: Float32Array, t: number): number {
    this.desde ||= t
    let s = 0, pico = 0
    for (const v of x) (s += v * v), (pico = Math.max(pico, Math.abs(v)))
    const n = Math.sqrt(s / Math.max(1, x.length))
    this.pico = Math.max(this.pico, pico)
    // el piso baja enseguida y sube despacio: así se acomoda si el cuarto se pone más ruidoso
    if (n > 0) this.piso = n < this.piso ? n : Math.min(1, this.piso * 1.004)
    // voz: bastante por encima del ruido del cuarto
    if (n > 0.01 && n > this.piso * 2.8) {
      if (this.ultima) this.sono += Math.min(120, t - this.ultima)
      this.ultima = t
    }
    this.ahora = n
    return n
  }
  /** abierto y sin mandar nada: apagado, silenciado o desconectado por dentro */
  get mudo() {
    return this.desde > 0 && this.pico < 1e-5
  }
}

export interface Captura {
  flujo: MediaStream
  nombre: string
  nivel: Nivel
  cierra(): void
}
/**
 * Pone a sonar el micrófono hacia adentro: entrega el sonido de a pedazos (`alLlegar`, a la velocidad del equipo) y lleva su nivel.
 * Usa un trabajador de audio; donde no se puede, la manera vieja, que hace lo mismo desde la página.
 */
export async function captura(flujo: MediaStream, alLlegar?: (x: Float32Array, hz: number) => void): Promise<Captura> {
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new A({ latencyHint: 'interactive' })
  const nivel = new Nivel()
  const pista = flujo.getAudioTracks()[0]
  const cierra = () => {
    flujo.getTracks().forEach((t) => t.stop())
    if (ctx.state !== 'closed') void ctx.close().catch(() => {})
  }
  try {
    const fuente = ctx.createMediaStreamSource(flujo)
    const llega = (x: Float32Array) => {
      nivel.suma(x, performance.now())
      alLlegar?.(x, ctx.sampleRate)
    }
    // sin salida el navegador no lo mueve; va en silencio, para que la persona no se oiga a sí misma
    const callado = ctx.createGain()
    callado.gain.value = 0
    callado.connect(ctx.destination)
    try {
      await ctx.audioWorklet.addModule('/v19/oido.js')
      const n = new AudioWorkletNode(ctx, 'og-oido', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 })
      n.port.onmessage = (e: MessageEvent<Float32Array>) => llega(e.data)
      fuente.connect(n).connect(callado)
    } catch {
      const n = ctx.createScriptProcessor(2048, 1, 1)
      n.onaudioprocess = (e) => llega(new Float32Array(e.inputBuffer.getChannelData(0)))
      fuente.connect(n).connect(callado)
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch (e) {
    cierra()
    throw e
  }
  return { flujo, nombre: nombreLimpio(pista?.label ?? ''), nivel, cierra }
}
