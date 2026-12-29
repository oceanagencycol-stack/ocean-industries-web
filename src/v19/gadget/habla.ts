/**
 * Hablar. El gadget tiene una sola voz, y es natural: nunca se usa la del equipo de la persona, que en muchos suena a robot.
 *
 *   1. Si la frase está grabada, suena la grabación: al instante, igual siempre y sin costo.
 *   2. Si lleva datos («Son trescientos setenta mil pesos para Laura») y la voz en vivo está encendida, se dice completa.
 *   3. Si no, se dice la frase general grabada («Lista. Revisa el total en la pantalla») y los datos se leen en la pantalla.
 *   4. Si ni eso llega (sin red), se queda callado: la respuesta siempre está escrita.
 *
 * Las grabaciones y la voz en vivo son de la misma persona (`VOCES` en api/voz.js, `tools/v19/voz`), así que no se nota el cambio.
 */
import { huella, paraLeer, recorta } from './leer.ts'
import { nube, pideVoz } from './nube.ts'
import type { Idioma } from './numeros.ts'
import { usoDelAudio, type Sonido } from './sonido.ts'
import { TEXTOS, type Voz } from './textos.ts'
import { GRABADAS, TANDA } from './voces.ts'

/** lo más largo que se dice de una vez; el resto queda en la pantalla (el mismo tope de api/voz.js) */
const LARGO = 420
/** una respuesta que no suena en este tiempo ya no se siente respuesta */
const PACIENCIA = 2600
/** las que más se usan se bajan apenas la persona empieza, para que suenen sin espera */
const PRIMERO: Voz[] = ['cotizaLista', 'cotizaAprobada', 'citaLista', 'citaAgendada', 'tareaLista', 'tiempoVa', 'nose', 'repite', 'saludo', 'aqui']

export class Habla {
  hablando = false
  private lang: Idioma
  private sonido: Sonido
  private hay: Set<string>
  private turno = 0
  /** qué manera de decirla toca, para no repetir siempre la misma */
  private vuelta: Partial<Record<Voz, number>> = {}
  private corta: AbortController | null = null

  constructor(lang: Idioma, sonido: Sonido) {
    this.lang = lang
    this.sonido = sonido
    this.hay = new Set(GRABADAS[lang].split(' '))
  }
  /** la dirección de la grabación de una frase, si está grabada */
  private grabada(dicho: string): string | null {
    const h = huella(dicho)
    return this.hay.has(h) ? `/v19/voz/${this.lang}/${h}.mp3?v=${TANDA}` : null
  }
  private general(voz: Voz): string | null {
    const T = TEXTOS[this.lang]
    const xs = [T.voz[voz], ...(T.otras[voz] ?? [])].map((t) => this.grabada(paraLeer(t, this.lang))).filter((x): x is string => Boolean(x))
    const n = this.vuelta[voz] ?? 0
    this.vuelta[voz] = n + 1
    return xs.length ? xs[n % xs.length] : null
  }

  /** dentro del toque de la persona: sin eso el navegador no deja sonar */
  despierta() {
    this.sonido.despierta()
  }
  /** baja las más usadas. Se llama cuando ya se sabe que la persona lo está usando con sonido */
  prepara() {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
    for (const v of PRIMERO) {
      const u = this.grabada(paraLeer(TEXTOS[this.lang].voz[v], this.lang))
      if (u) void this.sonido.pide(u)
    }
  }

  /** dice la frase y termina cuando acaba (o cuando la callan) */
  async decir(voz: Voz, texto: string): Promise<void> {
    this.callar()
    const turno = this.turno
    const vive = () => turno === this.turno
    const dicho = recorta(paraLeer(texto, this.lang), LARGO)
    if (!dicho) return
    this.hablando = true
    usoDelAudio('hablar')
    const exacta = this.grabada(dicho)
    if (!(exacta && (await this.sonido.clip(exacta, vive, PACIENCIA))) && vive() && !(nube.si && (await this.enVivo(dicho, vive))) && vive()) {
      const g = this.general(voz)
      if (g && g !== exacta) await this.sonido.clip(g, vive, PACIENCIA)
    }
    if (vive()) this.hablando = false
  }
  private async enVivo(dicho: string, vive: () => boolean): Promise<boolean> {
    const corta = (this.corta = new AbortController())
    let empezo = false
    const reloj = setTimeout(() => !empezo && corta.abort('tarde'), PACIENCIA)
    try {
      const r = await pideVoz(dicho, this.lang, corta.signal)
      if (!r?.body || !vive()) return !vive()
      return await this.sonido.chorro(r.body, 24_000, vive, () => (empezo = true))
    } finally {
      clearTimeout(reloj)
      if (this.corta === corta) this.corta = null
    }
  }
  callar() {
    this.turno++
    this.hablando = false
    this.corta?.abort('otra cosa')
    this.corta = null
    this.sonido.calla()
  }
  nivel(): number {
    return this.hablando ? this.sonido.nivel() : 0
  }
}
