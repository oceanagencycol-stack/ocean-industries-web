/**
 * Los cuadros de la película del gadget: un solo archivo que se lee mientras baja (tools/v19/gadget/empacar.py). Vienen en
 * orden de urgencia (primero uno de cada ocho), así la escena responde al scroll mucho antes de tenerlos todos. En memoria
 * solo quedan abiertos los que están cerca del que se ve.
 */
type Foto = ImageBitmap | HTMLImageElement
let directo = true
/** abre un cuadro. Hay navegadores que entienden el formato en una <img> y no en createImageBitmap: ahí se va por la <img> */
async function abrirFoto(b: Blob): Promise<Foto> {
  if (directo) {
    try {
      return await createImageBitmap(b)
    } catch {
      directo = false
    }
  }
  const i = new Image()
  const u = URL.createObjectURL(b)
  try {
    i.src = u
    await i.decode()
    return await createImageBitmap(i).catch(() => i)
  } finally {
    URL.revokeObjectURL(u)
  }
}
const cierra = (f?: Foto) => f && 'close' in f && f.close()

export class Cuadros {
  w = 1280
  h = 800
  /** cuántos cuadros se pueden pintar ya */
  hay = 0
  private crudo = new Map<number, Blob>()
  private abiertos = new Map<number, Foto>()
  private abriendo = new Set<number>()
  private yendo = -1
  constructor(
    private url: string,
    private alLlegar: () => void,
    private tope = 18,
  ) {}

  async cargar(signal?: AbortSignal): Promise<void> {
    const r = await fetch(this.url, { signal })
    if (!r.ok || !r.body) throw new Error(`gadget: ${r.status}`)
    const lector = r.body.getReader()
    let buf = new Uint8Array(1 << 20)
    let n = 0
    let cab: { w: number; h: number; m?: string; i: number[]; t: number[] } | null = null
    let base = 0
    let k = 0
    let fin = 0
    for (;;) {
      const { done, value } = await lector.read()
      if (value) {
        if (n + value.length > buf.length) {
          const mas = new Uint8Array(Math.max(buf.length * 2, n + value.length))
          mas.set(buf.subarray(0, n))
          buf = mas
        }
        buf.set(value, n)
        n += value.length
      }
      if (!cab && n >= 4) {
        const largo = new DataView(buf.buffer).getUint32(0, true)
        if (n >= 4 + largo) {
          cab = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + largo)))
          this.w = cab!.w
          this.h = cab!.h
          base = fin = 4 + largo
        }
      }
      while (cab && k < cab.t.length && n >= fin + cab.t[k]) {
        const blob = new Blob([buf.slice(fin, fin + cab.t[k])], { type: cab.m || 'image/avif' })
        // el primero se abre aquí: si el navegador no entiende el formato, se sabe de una vez
        if (!k) this.abiertos.set(cab.i[0], await abrirFoto(blob))
        this.crudo.set(cab.i[k], blob)
        fin += cab.t[k++]
        this.hay = k
        this.alLlegar()
      }
      if (done) break
    }
    if (!cab || k < cab.t.length || fin <= base) throw new Error('gadget: archivo incompleto')
  }

  private cerca(i: number, donde: Map<number, unknown>): number {
    if (donde.has(i)) return i
    for (let d = 1; d < 130; d++) {
      if (donde.has(i - d)) return i - d
      if (donde.has(i + d)) return i + d
    }
    return -1
  }

  /** el cuadro abierto más parecido al que se pide; de paso abre ese y sus vecinos en la dirección del movimiento */
  dame(i: number): { n: number; img: Foto } | null {
    const paso = this.yendo < 0 || i >= this.yendo ? 1 : -1
    this.yendo = i
    this.abrir(this.cerca(i, this.crudo))
    for (let d = 1; d <= 5; d++) this.abrir(i + d * paso)
    this.abrir(i - paso)
    const n = this.cerca(i, this.abiertos)
    return n < 0 ? null : { n, img: this.abiertos.get(n)! }
  }

  private abrir(i: number) {
    const b = this.crudo.get(i)
    if (!b || this.abiertos.has(i) || this.abriendo.has(i) || this.abriendo.size > 5) return
    this.abriendo.add(i)
    abrirFoto(b)
      .then((x) => {
        this.abiertos.set(i, x)
        if (this.abiertos.size > this.tope) {
          const lejos = [...this.abiertos.keys()].sort((a, c) => Math.abs(c - this.yendo) - Math.abs(a - this.yendo))[0]
          cierra(this.abiertos.get(lejos))
          this.abiertos.delete(lejos)
        }
        this.alLlegar()
      })
      .catch(() => this.crudo.delete(i))
      .finally(() => this.abriendo.delete(i))
  }

  soltar() {
    for (const f of this.abiertos.values()) cierra(f)
    this.abiertos.clear()
  }
}
