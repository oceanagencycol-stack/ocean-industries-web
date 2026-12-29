/**
 * Pasa un sonido de una velocidad de muestreo a otra mientras va llegando: el micrófono suena a 44.100 o 48.000 muestras por segundo
 * y el servicio que lo pasa a texto lo quiere a 16.000; la voz llega a 24.000 y el parlante va a 48.000. Al bajar, primero quita lo
 * agudo que ya no cabe: sin eso, las eses se vuelven ruido y se entiende peor. Entre un pedazo y el siguiente no queda corte.
 */
/** en cuántas posiciones entre dos muestras se calcula el filtro de antemano: hacerlo cada vez gastaría de más en un teléfono */
const FASES = 256
export class Remuestra {
  private paso: number
  private medio: number
  /** el filtro, ya calculado para cada posición */
  private filtro: Float32Array[]
  private guarda: Float32Array
  /** dónde cae la próxima muestra que sale, contada desde el comienzo de lo guardado */
  private pos: number

  constructor(desde: number, hasta: number) {
    this.paso = desde / hasta
    // un poco por debajo de la mitad de la velocidad más baja, para que el filtro alcance a caer
    const corte = Math.min(1, hasta / desde) * 0.92
    const medio = (this.medio = Math.ceil(16 / corte))
    this.filtro = Array.from({ length: FASES + 1 }, (_, f) => {
      const g = Float32Array.from({ length: 2 * medio }, (_, i) => {
        const a = Math.PI * (f / FASES + medio - 1 - i)
        return (a === 0 ? corte : Math.sin(a * corte) / a) * (0.5 + 0.5 * Math.cos(a / (medio + 1)))
      })
      const suma = g.reduce((s, v) => s + v, 0)
      return g.map((v) => v / suma)
    })
    this.guarda = new Float32Array(this.medio)
    this.pos = this.medio
  }

  pasa(x: Float32Array): Float32Array {
    if (this.paso === 1) return x
    const todo = new Float32Array(this.guarda.length + x.length)
    todo.set(this.guarda)
    todo.set(x, this.guarda.length)
    const n = Math.max(0, Math.ceil((todo.length - this.medio - this.pos) / this.paso))
    const sale = new Float32Array(n)
    const { medio } = this
    for (let i = 0; i < n; i++) {
      const p = this.pos + i * this.paso, base = Math.floor(p), g = this.filtro[Math.round((p - base) * FASES)]
      let s = 0
      for (let k = 0, j = base - medio + 1; k < g.length; k++, j++) s += (todo[j] ?? 0) * g[k]
      sale[i] = s
    }
    // lo que todavía hace falta para las que siguen
    const sigue = this.pos + n * this.paso, quita = Math.max(0, Math.floor(sigue) - medio)
    this.guarda = todo.slice(quita)
    this.pos = sigue - quita
    return sale
  }
}

/** de números entre −1 y 1 a enteros de 16 bits, como viaja el audio */
export function a16(x: Float32Array): Int16Array<ArrayBuffer> {
  const y = new Int16Array(x.length)
  for (let i = 0; i < x.length; i++) y[i] = Math.max(-1, Math.min(1, x[i])) * 32767
  return y
}
export function de16(y: Int16Array): Float32Array {
  const x = new Float32Array(y.length)
  for (let i = 0; i < y.length; i++) x[i] = y[i] / 32768
  return x
}
