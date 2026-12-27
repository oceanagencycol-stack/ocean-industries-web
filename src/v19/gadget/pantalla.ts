/**
 * La pantalla redonda del Ocean Gadget, dibujada en un lienzo.
 *
 * Tiene dos partes separadas: `componer` decide dónde va cada cosa (sin dibujar, y por eso se puede probar) y `Pantalla` la
 * dibuja con sus transiciones. Las zonas que se tocan salen de la misma composición: lo que se ve es lo que responde.
 *
 * El fondo es negro puro porque se suma (mix-blend-mode: screen) sobre el vidrio del render: lo negro deja ver sus reflejos.
 * No usa `shadowBlur`: en un teléfono es lo más caro del lienzo. Los brillos son degradados.
 */
import type { Boton, Cara, Mision } from './sistema.ts'

export const LADO = 932
const C = LADO / 2
export const MISIONES: Mision[] = ['home', 'quote', 'voice', 'nfc', 'memory']
type Color = [number, number, number]
/** los iconos van en un arco, de izquierda a derecha, por encima de la orbe */
const RADIO = 372
const PASO = 33
export const ICONOS = MISIONES.map((m, i) => {
  const a = ((-90 + (i - 2) * PASO) * Math.PI) / 180
  return { m, a, x: C + RADIO * Math.cos(a), y: C + RADIO * Math.sin(a) }
})
export const TINTA: Record<Mision, Color> = {
  home: [86, 214, 236],
  quote: [178, 146, 255],
  voice: [92, 134, 255],
  nfc: [96, 226, 176],
  memory: [255, 158, 118],
}
export const VERDE: Color = [96, 226, 176]
export const AMBAR: Color = [255, 190, 104]
export const ROJO: Color = [255, 128, 112]
const TRAZOS = {
  home: 'M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z',
  quote: 'M6.5 3.5h7.5l4 4v13H6.5zM14 3.5v4h4M9.5 12h5.5M9.5 16h5.5',
  voice: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.4V21',
  nfc: 'M6 8.2a6.6 6.6 0 0 1 0 7.6M10.2 5.6a11 11 0 0 1 0 12.8M14.4 3.2a15.6 15.6 0 0 1 0 17.6',
  memory: 'M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V8M15.5 3.5V8',
}
const pistas = new Map<string, Path2D>()
const trazo = (m: keyof typeof TRAZOS) => pistas.get(m) ?? (pistas.set(m, new Path2D(TRAZOS[m])), pistas.get(m)!)
const rgba = (c: readonly number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

// -------------------------------------------------------------------------------------------------------- composición
export interface Letra {
  sans: string
  display: string
}
/** mide un texto: (texto, cuerpo, peso, con la letra de los títulos) → ancho */
export type Medir = (s: string, px: number, peso: number, titular?: boolean) => number
type Tono = 'claro' | 'suave' | 'tinta'
export type Pieza = { n: number } & (
  | { k: 'texto'; s: string; x: number; y: number; px: number; peso: number; tono: Tono; al: CanvasTextAlign; cae?: boolean; pasa?: boolean }
  | { k: 'cifra'; y: number; px: number; s?: string }
  | { k: 'raya'; x: number; y: number; w: number }
  | { k: 'fondo'; x: number; y: number; w: number; h: number; id: string }
  | { k: 'casilla'; x: number; y: number; r: number; hecha: boolean }
  | { k: 'signo'; x: number; y: number; r: number; mas: boolean; id: string }
  | { k: 'boton'; x: number; y: number; w: number; h: number; px: number; b: Boton }
  | { k: 'ondas'; y: number; h: number }
)
export interface Zona {
  id: string
  x: number
  y: number
  w: number
  h: number
  /** redonda: x, y es el centro y w el radio */
  redonda?: boolean
}
export interface Composicion {
  piezas: Pieza[]
  zonas: Zona[]
}

/** medio ancho del círculo útil a esa altura */
export const cuerda = (y: number, margen = 22) => Math.sqrt(Math.max(0, (455 - margen) ** 2 - (y - C) ** 2))
const cabe = (mide: Medir, s: string, px: number, peso: number, ancho: number, titular = false) => {
  const w = mide(s, px, peso, titular)
  return w > ancho ? Math.floor((px * ancho) / w) : px
}
/** parte un texto en renglones que caben; en chino se parte entre caracteres */
export function renglones(mide: Medir, s: string, px: number, peso: number, ancho: number, zh: boolean): string[] {
  if (s.includes('\n')) return s.split('\n').flatMap((x) => renglones(mide, x, px, peso, ancho, zh))
  const out: string[] = []
  let l = ''
  for (const w of zh ? s.split(/(?=[\p{Script=Han}])|(?<=[，。？！：、])/u) : s.split(' ')) {
    const n = zh ? l + w : (l + ' ' + w).trim()
    if (l && mide(n, px, peso) > ancho) {
      out.push(l)
      l = w.trim()
    } else l = n
  }
  if (l) out.push(l)
  // un punto de separación no cierra el renglón
  for (let i = 0; i < out.length - 1; i++) out[i] = out[i].replace(/\s·$/, '')
  // una palabra sola en el último renglón se ve huérfana
  if (!zh && out.length > 1 && !out.at(-1)!.includes(' ') && out.at(-1)!.length < 9) {
    const a = out.at(-2)!.split(' ')
    if (a.length > 2) {
      const p = a.pop()!
      const n = `${p} ${out.at(-1)}`
      if (mide(n, px, peso) <= ancho) out.splice(-2, 2, a.join(' '), n)
    }
  }
  return out
}
const recorta = (mide: Medir, s: string, px: number, peso: number, ancho: number) => {
  if (mide(s, px, peso) <= ancho) return s
  let n = s.length
  while (n > 1 && mide(s.slice(0, n).trimEnd() + '…', px, peso) > ancho) n--
  return s.slice(0, n).trimEnd() + '…'
}
/** «$ 370.000» y «3:00 p. m.»: el signo y el «p. m.» van más chicos que la cifra */
export function partes(s: string): { s: string; k: number }[] {
  const m = s.match(/^(US\$|COP|\$)?\s*([\d.,:]+)\s*(.*)$/)
  if (!m) return [{ s, k: 1 }]
  return [m[1] ? { s: `${m[1]} `, k: 0.6 } : null, { s: m[2], k: 1 }, m[3] ? { s: ` ${m[3]}`, k: 0.42 } : null].filter((x): x is { s: string; k: number } => Boolean(x))
}
export const anchoCifra = (mide: Medir, s: string, px: number) => partes(s).reduce((w, p) => w + mide(p.s, px * p.k, 600, true), 0)

/**
 * Dónde va cada cosa. `chica` es la pantalla de un teléfono: menos cosas y más grandes, para que se lean y se toquen bien.
 */
export function componer(cara: Cara, chica: boolean, mide: Medir, zh = false): Composicion {
  const piezas: Pieza[] = []
  const zonas: Zona[] = []
  const T = chica ? { rotulo: 38, cifra: 104, texto: 41, solo: 48, fila: 39, der: 34, alto: 82, paso: 134, r: 60, signo: 172, valor: 58, boton: 41, bh: 114, by: 676, estado: 32, ey: 852 } : { rotulo: 30, cifra: 92, texto: 32, solo: 40, fila: 31, der: 27, alto: 64, paso: 112, r: 43, signo: 152, valor: 48, boton: 31, bh: 84, by: 704, estado: 26, ey: 840 }
  let n = 0
  const inicio = cara.modo === 'inicio'
  // ---- botones: tan anchos como su texto, sin salirse del círculo ----
  const bs = cara.botones.filter((b) => !b.lado).slice(0, 2)
  if (bs.length) {
    const hueco = 16, lados = chica ? 66 : 78, min = chica ? 190 : 176
    const tope = cuerda(T.by + T.bh, 18) * 2
    let px = T.boton
    const anchos = () => bs.map((b) => Math.max(min, mide(b.texto, px, 600) + lados + (b.icono ? px * 1.25 : 0)))
    let ws = anchos()
    while (ws.reduce((a, b) => a + b, hueco * (bs.length - 1)) > tope && px > 18) {
      px--
      ws = anchos()
      if (px < 26) ws = bs.map((b) => mide(b.texto, px, 600) + lados * 0.7 + (b.icono ? px * 1.25 : 0))
    }
    if (bs.length === 1) ws[0] = Math.max(ws[0], chica ? 330 : 300)
    let x = C - (ws.reduce((a, b) => a + b, 0) + hueco * (bs.length - 1)) / 2
    bs.forEach((b, i) => {
      piezas.push({ k: 'boton', x, y: T.by, w: ws[i], h: T.bh, px, b, n: 6 + i })
      zonas.push({ id: b.id, x: x - 7, y: T.by - 12, w: ws[i] + 14, h: T.bh + 24 })
      x += ws[i] + hueco
    })
  }
  if (cara.estado) {
    const ancho = cuerda(T.ey, 30) * 2
    const px = cabe(mide, cara.estado, T.estado, 500, ancho)
    piezas.push({ k: 'texto', s: px < 19 ? recorta(mide, cara.estado, 19, 500, ancho) : cara.estado, x: C, y: T.ey, px: Math.max(19, px), peso: 500, tono: 'tinta', al: 'center', n: 7 })
  }
  const abajo = bs.length ? T.by - 20 : 780
  if (inicio) {
    // debajo de la orbe: la hora y la fecha
    const y = chica ? 566 : 556
    if (cara.grande) piezas.push({ k: 'cifra', y, px: Math.min(chica ? 92 : 78, (600 / anchoCifra(mide, cara.grande, 100)) * 100), n: 1 })
    if (cara.texto) piezas.push({ k: 'texto', s: cara.texto, x: C, y: y + (chica ? 62 : 54), px: cabe(mide, cara.texto, chica ? 38 : 30, 400, 640), peso: 400, tono: 'suave', al: 'center', n: 2 })
    return { piezas, zonas }
  }

  // ---- tarjeta: una columna centrada entre la orbe y los botones ----
  const arriba = chica ? 164 : 186
  const alto = abajo - arriba
  type Bloque = { h: number; antes: number; pon: (y: number) => void; tipo: string }
  const arma = (filasMax: number, conPaso: boolean, pxTexto: number): Bloque[] => {
    const B: Bloque[] = []
    const mete = (tipo: string, h: number, antes: number, pon: (y: number) => void) => B.push({ tipo, h, antes: B.length ? antes : 0, pon })
    if (cara.rotulo) {
      const ancho = 500
      const px = cabe(mide, cara.rotulo, T.rotulo, 500, ancho)
      const s = px < T.rotulo * 0.78 ? recorta(mide, cara.rotulo, T.rotulo * 0.78, 500, ancho) : cara.rotulo
      mete('rotulo', T.rotulo * 1.2, 0, (y) => piezas.push({ k: 'texto', s, x: C, y: y + T.rotulo * 0.92, px: Math.max(T.rotulo * 0.78, px), peso: 500, tono: 'suave', al: 'center', n: n++ }))
    }
    if (cara.dibujo === 'ondas') mete('ondas', chica ? 150 : 170, 20, (y) => piezas.push({ k: 'ondas', y, h: chica ? 150 : 170, n: n++ }))
    if (cara.grande) {
      const px = Math.min(T.cifra * (cara.filas || cara.paso ? 1 : 1.3), ((chica ? 620 : 640) / anchoCifra(mide, cara.grande, 100)) * 100)
      mete('cifra', px * 0.98, cara.rotulo ? 10 : 0, (y) => piezas.push({ k: 'cifra', y: y + px * 0.82, px, n: n++ }))
    }
    if (cara.texto) {
      const solo = !cara.grande && !cara.filas && !cara.dibujo
      const px = solo ? pxTexto * (T.solo / T.texto) : pxTexto
      const ls = renglones(mide, cara.texto, px, solo ? 450 : 400, solo ? 610 : 620, zh)
      const lh = px * 1.32
      mete('texto', ls.length * lh, cara.grande || cara.rotulo ? 14 : 0, (y) => {
        const orden = n++
        ls.forEach((l, i) => piezas.push({ k: 'texto', s: l, x: C, y: y + px * 0.98 + i * lh, px, peso: solo ? 450 : 400, tono: solo ? 'claro' : 'suave', al: 'center', cae: solo, n: orden }))
      })
    }
    if (cara.filas && filasMax) {
      const F = cara.filas
      const activa = F.findIndex((f) => f.activa)
      // si no caben todas, se ven las de alrededor de la activa y cuántas faltan
      const ver = F.length > filasMax ? Math.max(1, filasMax - (filasMax > 2 ? 1 : 0)) : F.length
      const de = Math.min(Math.max(0, activa - ver + 1), F.length - ver)
      const lista = F.slice(de, de + ver)
      const faltan = F.length - ver
      const alto_ = lista.length * T.alto + (faltan ? T.alto * 0.7 : 0)
      mete('filas', alto_, 14, (y) => {
        // a la altura de los iconos de los lados la lista va más angosta, y toda igual
        const w = !chica && y < 362 ? 572 : 636
        lista.forEach((f, i) => {
          const yy = y + i * T.alto, orden = n++
          const a = C - w / 2, b = C + w / 2
          const toca = /^(?:fila|renglon):/.test(f.id)
          if (toca) {
            piezas.push({ k: 'fondo', x: a, y: yy + 3, w, h: T.alto - 6, id: f.id, n: orden })
            zonas.push({ id: f.id, x: a, y: yy, w, h: T.alto })
          }
          if (i) piezas.push({ k: 'raya', x: a + 16, y: yy, w: w - 32, n: orden })
          let ix = a + 22
          if (f.hecha !== undefined) {
            piezas.push({ k: 'casilla', x: ix + 16, y: yy + T.alto / 2, r: chica ? 19 : 15, hecha: f.hecha, n: orden })
            ix += chica ? 54 : 46
          }
          const der = f.der ? recorta(mide, f.der, T.der, 400, w * 0.52) : ''
          const wd = der ? mide(der, T.der, 400) + 22 : 0
          const base = yy + T.alto / 2 + T.fila * 0.35
          piezas.push({ k: 'texto', s: recorta(mide, f.izq, T.fila, f.activa ? 600 : 500, b - 22 - wd - ix), x: ix, y: base, px: T.fila, peso: f.activa ? 600 : 500, tono: f.hecha ? 'suave' : 'claro', al: 'left', pasa: f.hecha, n: orden })
          if (der) piezas.push({ k: 'texto', s: der, x: b - 22, y: base, px: T.der, peso: 400, tono: f.activa ? 'claro' : 'suave', al: 'right', n: orden })
        })
        if (faltan) piezas.push({ k: 'texto', s: `+${faltan}`, x: C, y: y + lista.length * T.alto + T.alto * 0.46, px: T.der, peso: 500, tono: 'suave', al: 'center', n: n++ })
      })
    }
    if (cara.paso && conPaso) {
      const p = cara.paso
      mete('paso', T.paso, 14, (y) => {
        const cy = y + T.paso / 2, orden = n++
        // si lo que cambia es la cifra grande (la hora, los minutos), va entre los dos signos
        const lado = p.cifra ? (chica ? 268 : 262) : T.signo
        if (p.cifra) {
          const px = Math.min(chica ? 84 : 80, ((lado * 2 - T.r * 2 - 30) / anchoCifra(mide, p.valor, 100)) * 100)
          piezas.push({ k: 'cifra', y: cy + px * 0.36, px, s: p.valor, n: orden })
        }
        const px = p.cifra ? 0 : cabe(mide, p.valor, T.valor, 600, T.signo * 2 - T.r * 2 - 24)
        for (const [mas, id] of [[false, p.menos], [true, p.mas]] as const) {
          const x = C + (mas ? 1 : -1) * lado
          piezas.push({ k: 'signo', x, y: cy, r: T.r, mas, id, n: orden })
          zonas.push({ id, x, y: cy, w: T.r + 16, h: 0, redonda: true })
        }
        if (px) piezas.push({ k: 'texto', s: p.valor, x: C, y: cy + px * 0.35, px, peso: 600, tono: 'claro', al: 'center', n: orden })
      })
    }
    return B
  }
  const suma = (B: Bloque[]) => B.reduce((h, b) => h + b.antes + b.h, 0)
  // de lo más generoso a lo más apretado, hasta que quepa
  let bloques: Bloque[] = []
  const nFilas = cara.filas?.length ?? 0
  prueba: for (const conPaso of cara.paso && nFilas && chica ? [true, false] : [true])
    for (const px of [T.texto, T.texto * 0.9, T.texto * 0.8, T.texto * 0.7])
      for (let f = Math.min(nFilas, 5); f >= Math.min(nFilas, conPaso && nFilas ? 2 : 1); f--) {
        bloques = arma(f, conPaso, px)
        if (suma(bloques) <= alto) break prueba
        if (!nFilas) break
      }
  let y = arriba + Math.max(0, (alto - suma(bloques)) / 2)
  for (const b of bloques) {
    y += b.antes
    b.pon(y)
    y += b.h
  }
  return { piezas, zonas }
}

/** qué hay bajo el dedo: primero lo de la tarjeta, después los iconos y la orbe */
export function toque(x: number, y: number, comp: Composicion, modo: Cara['modo'], iconos = true): string | null {
  if (Math.hypot(x - C, y - C) > C) return null
  if (modo === 'voz') return 'parar'
  const dentro = (z: Zona) => (z.redonda ? Math.hypot(x - z.x, y - z.y) <= z.w : x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h)
  const z = comp.zonas.find(dentro)
  if (z) return z.id
  const o = ORBE[modo]
  if (Math.hypot(x - C, y - o.y) < (modo === 'inicio' ? 150 : 74)) return 'orbe'
  if (!iconos) return null
  const ic = ICONOS.find((k) => k.m !== 'voice' && Math.hypot(x - k.x, y - k.y) < 82) ?? (modo === 'inicio' ? ICONOS.find((k) => Math.hypot(x - k.x, y - k.y) < 82) : undefined)
  return ic ? `ir:${ic.m}` : null
}

// ------------------------------------------------------------------------------------------------------------ dibujo
/** dónde vive la orbe en cada modo */
export const ORBE: Record<Cara['modo'], { y: number; r: number }> = { inicio: { y: 356, r: 92 }, tarjeta: { y: 98, r: 38 }, voz: { y: 536, r: 102 } }

const BLANCO = [255, 255, 255], AZUL = [25, 81, 252], VIOLETA = [150, 96, 255]
function orbe(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, col: readonly number[], pulso: number) {
  c.save()
  c.translate(x, y)
  c.globalCompositeOperation = 'lighter'
  const late = 1 + Math.sin(t * 1.6) * 0.018 + pulso * 0.05 + pulso * Math.sin(t * 9) * 0.02
  const R = r * late
  /** una luz redonda que se apaga hacia afuera: ninguna termina en un borde */
  const luz = (dx: number, dy: number, rr: number, ...ps: [en: number, k: readonly number[], a: number][]) => {
    const g = c.createRadialGradient(dx, dy, 0, dx, dy, rr)
    for (const [en, k, a] of ps) g.addColorStop(en, rgba(k, a))
    c.fillStyle = g
    c.beginPath()
    c.arc(dx, dy, rr, 0, 7)
    c.fill()
  }
  const claro = col.map((v) => v + (255 - v) * 0.5)
  // el halo
  luz(0, 0, r * 2.15, [0, col, 0.26 + pulso * 0.16], [0.42, col, 0.2 + pulso * 0.14], [0.64, col, 0.06 + pulso * 0.05], [1, col, 0])
  // el cuerpo: del color de lo que está pasando al azul de la marca, y de ahí a nada
  luz(0, 0, R * 1.08, [0, claro, 0.5], [0.5, col, 0.46], [0.76, AZUL, 0.62], [0.9, AZUL, 0.34], [1, AZUL, 0])
  // corrientes de luz por dentro, que giran despacio y no se salen
  for (const [k, a, v, f] of [[VIOLETA, 0.62, 0.5, 2.3], [claro, 0.5, -0.38, 0.4], [col, 0.6, 0.62, 4.4]] as const) {
    const q = t * v + f
    luz(Math.cos(q) * R * 0.42, Math.sin(q * 1.13) * R * 0.36, R * 0.62, [0, k, a], [0.45, k, a * 0.42], [1, k, 0])
  }
  // el centro encendido, corrido hacia arriba como en una esfera
  luz(-R * 0.09, -R * 0.13, R * (0.74 + pulso * 0.1), [0, BLANCO, 1], [0.34, BLANCO, 0.78], [0.66, BLANCO, 0.2], [1, BLANCO, 0])
  // la voz: tres ondas alrededor, tan altas como el sonido
  if (pulso > 0.02) {
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = rgba(k === 1 ? BLANCO : col, Math.min(1, (0.62 - k * 0.15) * (0.4 + pulso)))
      c.lineWidth = Math.max(1.4, (3.2 - k * 0.7) * (r / 92))
      c.beginPath()
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2
        const on = Math.sin(a * 5 + t * 5.2 + k) * Math.sin(a * 3 - t * 3.1 + k * 2)
        const rr = r * (1.26 + k * 0.13 + pulso * 0.08) + on * r * 0.2 * pulso
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr)
      }
      c.stroke()
    }
  }
  c.restore()
}
/** el borde y los iconos; `ver` baja cuando hay algo más importante en la pantalla */
function arco(c: CanvasRenderingContext2D, foco: number, tinta: readonly number[], ver: number, centro: number) {
  c.lineWidth = 2
  c.strokeStyle = 'rgba(255,255,255,.13)'
  c.beginPath()
  c.arc(C, C, 455, 0, 7)
  c.stroke()
  if (ver < 0.01) return
  c.strokeStyle = `rgba(255,255,255,${0.3 * ver})`
  c.lineWidth = 3
  for (let i = 0; i < 4; i++) {
    const a = ((-90 + (i - 1.5) * PASO) * Math.PI) / 180
    c.beginPath()
    c.moveTo(C + 364 * Math.cos(a), C + 364 * Math.sin(a))
    c.lineTo(C + 382 * Math.cos(a), C + 382 * Math.sin(a))
    c.stroke()
  }
  // el foco que corre bajo los iconos
  const a = ((-90 + (foco - 2) * PASO) * Math.PI) / 180
  const x = C + RADIO * Math.cos(a), y = C + RADIO * Math.sin(a)
  const g = c.createRadialGradient(x, y, 0, x, y, 74)
  g.addColorStop(0, rgba(tinta, 0.42 * ver))
  g.addColorStop(0.55, rgba(tinta, 0.13 * ver))
  g.addColorStop(1, rgba(tinta, 0))
  c.fillStyle = g
  c.beginPath()
  c.arc(x, y, 74, 0, 7)
  c.fill()
  ICONOS.forEach(({ m, x, y }, i) => {
    const cerca = Math.max(0, 1 - Math.abs(foco - i))
    const v = (m === 'voice' ? centro : ver) * (0.62 + cerca * 0.38)
    if (v < 0.01) return
    c.save()
    c.translate(x, y)
    const k = 2.15 + cerca * 0.35
    c.scale(k, k)
    c.translate(-12, -12)
    c.lineWidth = 1.55
    c.strokeStyle = `rgba(255,255,255,${v})`
    c.stroke(trazo(m))
    c.restore()
  })
}
const limpia = (c: CanvasRenderingContext2D) => {
  c.setTransform(c.canvas.width / LADO, 0, 0, c.canvas.height / LADO, 0, 0)
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#000'
  c.fillRect(0, 0, LADO, LADO)
  c.lineCap = c.lineJoin = 'round'
}
/** la pantalla encendida y sin nada que decir: es la que lleva puesta el disco en la película (tools/v19/gadget/pantalla.cjs) */
export function reposo(c: CanvasRenderingContext2D, t: number) {
  limpia(c)
  arco(c, 0, TINTA.home, 1, 1)
  orbe(c, C, ORBE.inicio.y, ORBE.inicio.r, t, TINTA.home, 0)
}

const sale = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

export type Habla = 'nada' | 'abre' | 'oye' | 'piensa' | 'habla'
export interface Oido {
  modo: Habla
  /** lo que se va entendiendo */
  parcial: string
  /** 0 a 1 */
  nivel: number
  titulo: string
  pie: string
  /** escucha sin tapar la tarjeta: la pregunta sigue a la vista mientras la persona contesta */
  encima?: boolean
}

export class Pantalla {
  /** la de un teléfono: menos cosas y más grandes */
  chica = false
  oido: Oido = { modo: 'nada', parcial: '', nivel: 0, titulo: '', pie: '' }
  /** lo que está hundido bajo el dedo, y lo que tiene el ratón encima */
  pulsado: string | undefined
  sobre: string | undefined
  private c: CanvasRenderingContext2D
  private letra: Letra
  private zh: boolean
  private quieta: boolean
  private cara: Cara | null = null
  private comp: Composicion = { piezas: [], zonas: [] }
  private vieja: { comp: Composicion; cara: Cara; valor: number; en: number } | null = null
  private desde = -9
  /** la cifra que sigue igual al cambiar de vista no se apaga: viaja de un sitio al otro */
  private viaja: { y: number; px: number } | null = null
  private reloj = 0
  private valor = 0
  private tinta: Color = [...TINTA.home]
  private luz: Color = [...TINTA.home]
  private foco = 0
  private oy = ORBE.inicio.y
  private or = ORBE.inicio.r
  private iconos = 1
  private centro = 1
  private pulso = 0
  private verde = 0
  private voz = 0
  private hundido = new Map<string, number>()
  private ondas: { x: number; y: number; t: number }[] = []
  private medidas = new Map<string, number>()
  private dt = 1 / 60
  private f = ''

  constructor(c: CanvasRenderingContext2D, letra: Letra, zh: boolean, quieta: boolean) {
    this.c = c
    this.letra = letra
    this.zh = zh
    this.quieta = quieta
  }

  /** los textos se miden una sola vez: medir en cada cuadro cuesta más que dibujar */
  medir: Medir = (s, px, peso, titular = false) => {
    const k = `${peso}${titular ? 't' : 's'}${s}`
    let w = this.medidas.get(k)
    if (w === undefined) {
      if (this.medidas.size > 600) this.medidas.clear()
      this.fuente(100, peso, titular)
      w = this.c.measureText(s).width
      this.medidas.set(k, w)
    }
    return (w * px) / 100
  }
  private fuente(px: number, peso: number, titular = false) {
    const f = `${peso} ${px.toFixed(1)}px ${titular ? this.letra.display : this.letra.sans}`
    if (f !== this.f) this.c.font = this.f = f
  }
  /** llegaron las letras de la página: lo medido con otra ya no sirve */
  remide() {
    this.medidas.clear()
    this.f = ''
    if (this.cara) this.comp = componer(this.cara, this.chica, this.medir, this.zh)
  }

  /** en un teléfono, con una tarjeta puesta, los iconos se quitan para que quepa todo más grande */
  private get conIconos() {
    return !(this.chica && this.modo === 'tarjeta')
  }
  private get atiende() {
    return this.oido.modo === 'abre' || this.oido.modo === 'oye' || this.oido.modo === 'piensa'
  }
  get modo(): Cara['modo'] {
    return this.atiende && !this.oido.encima ? 'voz' : (this.cara?.modo ?? 'inicio')
  }
  /** lo que hay que mostrar ahora. Si cambia la vista, entra con su transición; si solo cambian los datos, se acomodan. Dice si algo cambió */
  poner(cara: Cara, chica = this.chica): boolean {
    const otra = !this.cara || cara.clave !== this.cara.clave
    if (!otra && chica === this.chica && JSON.stringify({ ...cara, formato: 0 }) === JSON.stringify({ ...this.cara, formato: 0 })) return false
    if (otra && this.cara && !this.quieta) this.vieja = { comp: this.comp, cara: this.cara, valor: this.valor, en: this.reloj }
    const cifra = (c: Composicion) => c.piezas.find((p): p is Extract<Pieza, { k: 'cifra' }> => p.k === 'cifra')
    const antes = this.cara, de = cifra(this.comp)
    this.chica = chica
    this.cara = cara
    this.comp = componer(cara, chica, this.medir, this.zh)
    if (otra) {
      this.desde = this.reloj
      const a = cifra(this.comp)
      const misma = a && de && (de.s ?? antes?.grande) === (a.s ?? cara.grande)
      this.viaja = misma && !this.quieta ? { y: de.y, px: de.px } : null
      if (!misma) this.valor = cara.valor ?? 0
    }
    return true
  }
  toque(x: number, y: number): string | null {
    return toque(x, y, this.comp, this.modo, this.conIconos)
  }
  zonas(): Zona[] {
    return this.comp.zonas
  }
  /** la gota de luz donde cayó el dedo */
  gota(x: number, y: number) {
    if (!this.quieta) this.ondas.push({ x, y, t: this.reloj })
  }

  /** en reposo solo cambia la orbe: se redibuja su pedazo (del 3 al 18 % del lienzo) y lo demás ni se toca */
  respirar(dt: number) {
    const { c } = this, r = this.or * 2.2
    c.save()
    c.beginPath()
    c.rect(C - r, this.oy - r, r * 2, r * 2)
    c.clip()
    this.dibujar(dt)
    c.restore()
    // al restaurar, el lienzo vuelve a la letra de antes
    this.f = ''
  }
  /** dibuja y dice si todavía hay algo moviéndose (para saber a cuántos cuadros por segundo hace falta ir) */
  dibujar(dt: number): boolean {
    const { c, cara, oido } = this
    if (!cara) return false
    this.reloj += dt
    this.dt = dt
    const t = this.reloj, k = this.quieta ? 99 : dt
    limpia(c)
    this.f = ''
    const modo = this.modo, o = ORBE[modo]
    const enVoz = modo === 'voz'
    const mision = enVoz ? 'voice' : cara.mision
    const listo = !enVoz && cara.aro === 'listo'
    const tinta = enVoz ? TINTA.voice : cara.aro === 'listo' ? VERDE : cara.aro === 'pregunta' ? AMBAR : cara.aro === 'error' ? ROJO : TINTA[mision]
    this.tinta = this.tinta.map((v, i) => damp(v, tinta[i], 8, k)) as Color
    const luz = this.atiende ? TINTA.voice : tinta
    this.luz = this.luz.map((v, i) => damp(v, luz[i], 9, k)) as Color
    const foco = MISIONES.indexOf(mision), iconos = modo === 'inicio' ? 1 : enVoz || !this.conIconos ? 0 : 0.5, centro = modo === 'inicio' ? 1 : 0, verde = listo && cara.dibujo === 'visto' && !this.atiende ? 1 : 0
    this.foco = damp(this.foco, foco, 11, k)
    this.oy = damp(this.oy, o.y, 11, k)
    this.or = damp(this.or, o.r, 11, k)
    this.iconos = damp(this.iconos, iconos, 10, k)
    this.centro = damp(this.centro, centro, 14, k)
    this.voz = damp(this.voz, enVoz ? 1 : 0, 12, k)
    this.verde = damp(this.verde, verde, 9, k)
    this.pulso = damp(this.pulso, oido.modo === 'oye' || oido.modo === 'habla' ? 0.18 + oido.nivel * 0.82 : oido.modo === 'piensa' ? 0.4 : oido.modo === 'abre' ? 0.12 : 0, oido.nivel > this.pulso ? 26 : 9, k)
    if (cara.valor !== undefined) {
      this.valor = damp(this.valor, cara.valor, 13, k)
      if (Math.abs(this.valor - cara.valor) < Math.max(0.004, Math.abs(cara.valor) * 0.0004)) this.valor = cara.valor
    }

    arco(c, this.foco, this.tinta, this.iconos, this.centro)
    // lo que se va, rápido; lo que llega, en orden
    if (this.vieja) {
      const q = 1 - (t - this.vieja.en) / 0.13
      if (q <= 0) this.vieja = null
      else this.piezas(this.vieja.comp, this.vieja.cara, this.vieja.valor, () => q * (1 - this.voz), 9)
    }
    if (this.voz < 0.99) {
      // si la cifra viene de viaje, lo demás espera a que pase
      const pasado = t - this.desde - (this.viaja ? 0.13 : this.vieja ? 0.08 : 0)
      this.piezas(this.comp, cara, this.valor, (n) => (this.quieta ? 1 : sale((pasado - n * 0.04) / 0.36)) * (1 - this.voz) ** 2, pasado)
    }
    // a quien pidió quietud, la orbe no le respira: solo crece con la voz
    orbe(c, C, this.oy, this.or * (oido.encima && this.atiende ? 1.16 : 1), this.quieta ? 0 : t, this.luz, this.pulso)
    if (this.verde > 0.02) this.visto(this.verde)
    if (this.voz > 0.01) this.escucha(this.voz)

    this.ondas = this.ondas.filter((w) => t - w.t < 0.5)
    for (const w of this.ondas) {
      const q = (t - w.t) / 0.5
      const r = 30 + sale(q) * 190
      const g = c.createRadialGradient(w.x, w.y, r * 0.2, w.x, w.y, r)
      g.addColorStop(0, rgba([255, 255, 255], 0))
      g.addColorStop(0.8, rgba([255, 255, 255], 0.13 * (1 - q)))
      g.addColorStop(1, rgba([255, 255, 255], 0))
      c.save()
      c.beginPath()
      c.arc(C, C, 455, 0, 7)
      c.clip()
      c.fillStyle = g
      c.beginPath()
      c.arc(w.x, w.y, r, 0, 7)
      c.fill()
      c.restore()
    }
    // los colores y los tamaños también tienen que haber llegado: desde ahí solo se redibuja la orbe
    const llego = (a: number, b: number, e: number) => Math.abs(a - b) < e
    const asentado = this.tinta.every((v, i) => llego(v, tinta[i], 0.7)) && this.luz.every((v, i) => llego(v, luz[i], 0.7)) && llego(this.foco, foco, 0.004) && llego(this.iconos, iconos, 0.005) && llego(this.centro, centro, 0.005) && llego(this.verde, verde, 0.01) && llego(this.or, o.r, 0.15)
    // las respuestas que entran palabra por palabra tardan más en quedar completas
    const entra = this.quieta ? 0 : this.comp.piezas.some((p) => p.k === 'texto' && p.cae) ? 1.6 : 0.9
    const quieto = asentado && !this.vieja && t - this.desde > entra && llego(this.oy, o.y, 0.2) && !this.ondas.length && (cara.valor === undefined || this.valor === cara.valor) && this.voz < 0.01 && this.pulso < 0.02 && (this.quieta || !this.comp.piezas.some((p) => p.k === 'ondas')) && ![...this.hundido.values()].some((v) => v > 0.01)
    return !quieto
  }

  /** el visto se dibuja sobre la orbe, de un trazo */
  private visto(v: number) {
    const { c } = this
    const s = this.or / 38
    c.save()
    c.translate(C, this.oy)
    c.scale(s, s)
    c.globalAlpha = v
    c.strokeStyle = '#0b5b41'
    c.lineWidth = 6.5
    c.beginPath()
    const p = [[-13, 1], [-3.5, 10.5], [14, -9.5]]
    const q = this.quieta ? 2 : sale((this.reloj - this.desde - 0.12) / 0.4) * 2
    c.moveTo(p[0][0], p[0][1])
    for (let i = 0; i < 2; i++) {
      const u = Math.min(1, Math.max(0, q - i))
      if (u) c.lineTo(p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u)
    }
    c.stroke()
    c.restore()
  }

  private escucha(v: number) {
    const { c, oido } = this
    const px = this.chica ? 50 : 44, lh = px * 1.24
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    const dicho = oido.parcial.trim()
    if (dicho) {
      // se ve siempre lo último que se dijo
      const ls = renglones(this.medir, dicho, px, 550, 600, this.zh).slice(-3)
      this.fuente(px, 550)
      const y0 = 236 - ((ls.length - 1) * lh) / 2 + (ls.length > 2 ? 18 : 0)
      ls.forEach((l, i) => {
        c.globalAlpha = v * (ls.length > 2 && !i ? 0.55 : 1)
        c.fillStyle = '#fff'
        c.fillText(l, C, y0 + i * lh + px * 0.3)
      })
    } else {
      c.globalAlpha = v
      const pt = cabe(this.medir, oido.titulo, this.chica ? 50 : 42, 550, 560)
      const ls = pt < 34 ? renglones(this.medir, oido.titulo, 36, 550, 520, this.zh) : [oido.titulo]
      this.fuente(ls.length > 1 ? 36 : pt, 550)
      c.fillStyle = '#fff'
      ls.forEach((l, i) => c.fillText(l, C, 240 + i * 46 - (ls.length - 1) * 23))
    }
    c.globalAlpha = v * 0.95
    c.fillStyle = rgba(this.tinta.map((x) => x + (255 - x) * 0.35), 1)
    this.fuente(this.chica ? 35 : 28, 500)
    c.fillText(oido.pie, C, this.chica ? 772 : 776)
    c.globalAlpha = 1
  }

  private piezas(comp: Composicion, cara: Cara, valor: number, ver: (n: number) => number, pasado: number) {
    const { c } = this
    const color = (t: Tono) => (t === 'claro' ? '#fff' : t === 'suave' ? 'rgb(196,209,224)' : rgba(this.tinta.map((x) => x + (255 - x) * 0.25), 1))
    c.textBaseline = 'alphabetic'
    for (const p of comp.piezas) {
      let a = ver(p.n), dy = (1 - a) * 16, pxCifra = 0
      if (p.k === 'cifra' && this.viaja && !this.voz) {
        // la vieja no se dibuja; la nueva arranca donde estaba la otra
        if (comp !== this.comp) continue
        const q = 1 - sale((this.reloj - this.desde) / 0.42)
        a = 1
        dy = (this.viaja.y - p.y) * q
        pxCifra = p.px + (this.viaja.px - p.px) * q
      }
      if (a <= 0.004) continue
      c.globalAlpha = a
      switch (p.k) {
        case 'texto': {
          if (p.tono === 'tinta' && this.oido.encima && this.atiende && comp === this.comp) {
            // el renglón de abajo muestra lo que va oyendo
            const px = Math.max(p.px, this.chica ? 34 : 28), max = cuerda(p.y, 34) * 2
            let s = this.oido.parcial || this.oido.titulo
            while (s.includes(' ') && this.medir(s, px, 550) > max) s = '…' + s.replace(/^…?\S+\s/, '')
            this.fuente(px, 550)
            c.textAlign = 'center'
            c.fillStyle = this.oido.parcial ? '#fff' : rgba(this.luz.map((x) => x + (255 - x) * 0.35), 1)
            c.fillText(s, p.x, p.y + dy)
            break
          }
          this.fuente(p.px, p.peso)
          c.textAlign = p.al
          c.fillStyle = color(p.tono)
          if (p.cae && !this.quieta && pasado < 1.4) {
            // las respuestas aparecen palabra por palabra
            c.textAlign = 'left'
            let x = p.x - this.medir(p.s, p.px, p.peso) / 2
            const orden = comp.piezas.filter((q) => q.k === 'texto' && q.cae && q.y < p.y).reduce((s, q) => s + (q.k === 'texto' ? q.s.split(' ').length : 0), 0)
            p.s.split(' ').forEach((w, i) => {
              c.globalAlpha = a * sale((pasado - (orden + i) * 0.032) / 0.3)
              c.fillText(w, x, p.y + dy)
              x += this.medir(w + ' ', p.px, p.peso)
            })
          } else c.fillText(p.s, p.x, p.y + dy)
          if (p.pasa) {
            const w = this.medir(p.s, p.px, p.peso)
            c.fillRect(p.x, p.y + dy - p.px * 0.3, w, 2.4)
          }
          break
        }
        case 'cifra': {
          const s = p.s ?? (cara.valor !== undefined && cara.formato ? cara.formato(valor) : (cara.grande ?? ''))
          const w100 = anchoCifra(this.medir, s, 100)
          const px = Math.min(pxCifra || p.px, (650 / w100) * 100)
          let x = C - (w100 * px) / 200
          c.textAlign = 'left'
          for (const q of partes(s)) {
            this.fuente(px * q.k, 600, true)
            c.fillStyle = q.k < 1 ? 'rgb(196,209,224)' : '#fff'
            c.fillText(q.s, x, p.y + dy)
            x += this.medir(q.s, px * q.k, 600, true)
          }
          break
        }
        case 'raya':
          c.fillStyle = 'rgba(255,255,255,.13)'
          c.fillRect(p.x, p.y + dy, p.w, 1.6)
          break
        case 'fondo': {
          const f = cara.filas?.find((z) => z.id === p.id)
          const h = this.hunde(p.id)
          const v = (f?.activa ? 0.12 : 0) + h * 0.12
          if (v < 0.01) break
          c.fillStyle = `rgba(255,255,255,${v})`
          c.beginPath()
          c.roundRect(p.x, p.y + dy, p.w, p.h, 20)
          c.fill()
          break
        }
        case 'casilla':
          c.lineWidth = 2.6
          c.beginPath()
          c.arc(p.x, p.y + dy, p.r, 0, 7)
          if (p.hecha) {
            c.fillStyle = rgba(VERDE, 1)
            c.fill()
            c.strokeStyle = '#04130d'
            c.lineWidth = 3.6
            c.beginPath()
            c.moveTo(p.x - p.r * 0.42, p.y + dy + p.r * 0.04)
            c.lineTo(p.x - p.r * 0.1, p.y + dy + p.r * 0.36)
            c.lineTo(p.x + p.r * 0.46, p.y + dy - p.r * 0.32)
          } else c.strokeStyle = 'rgba(255,255,255,.6)'
          c.stroke()
          break
        case 'signo': {
          const h = this.hunde(p.id)
          c.save()
          c.translate(p.x, p.y + dy)
          c.scale(1 - h * 0.08, 1 - h * 0.08)
          c.beginPath()
          c.arc(0, 0, p.r, 0, 7)
          c.fillStyle = `rgba(255,255,255,${0.1 + h * 0.2})`
          c.fill()
          c.strokeStyle = 'rgba(255,255,255,.34)'
          c.lineWidth = 2
          c.stroke()
          c.strokeStyle = '#fff'
          c.lineWidth = p.r * 0.1
          c.beginPath()
          c.moveTo(-p.r * 0.36, 0)
          c.lineTo(p.r * 0.36, 0)
          if (p.mas) {
            c.moveTo(0, -p.r * 0.36)
            c.lineTo(0, p.r * 0.36)
          }
          c.stroke()
          c.restore()
          break
        }
        case 'ondas': {
          // la tarjeta que se acerca: tres ondas que salen una detrás de otra
          const cy = p.y + p.h / 2 + dy
          c.lineWidth = 7
          for (let i = 0; i < 3; i++) {
            const f = this.quieta ? 0.75 : 0.3 + 0.7 * Math.max(0, Math.sin(this.reloj * 2.6 - i * 0.85))
            c.strokeStyle = rgba(this.tinta, f)
            c.beginPath()
            c.arc(C - p.h * 0.36, cy, p.h * (0.2 + i * 0.22), -0.78, 0.78)
            c.stroke()
          }
          break
        }
        case 'boton': {
          const h = this.hunde(p.b.id)
          c.save()
          c.translate(p.x + p.w / 2, p.y + p.h / 2 + dy)
          c.scale(1 - h * 0.035, 1 - h * 0.035)
          if (!p.b.flojo) {
            // el brillo de alrededor, sin sombras
            c.save()
            c.scale(1, (p.h + 60) / (p.w + 60))
            const g = c.createRadialGradient(0, 0, p.w * 0.3, 0, 0, p.w / 2 + 34)
            g.addColorStop(0, rgba(this.tinta, 0.42))
            g.addColorStop(1, rgba(this.tinta, 0))
            c.fillStyle = g
            c.beginPath()
            c.arc(0, 0, p.w / 2 + 34, 0, 7)
            c.fill()
            c.restore()
          }
          c.beginPath()
          c.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.h / 2)
          if (p.b.flojo) {
            c.fillStyle = `rgba(20,25,33,${0.86 - h * 0.3})`
            c.fill()
            c.strokeStyle = `rgba(255,255,255,${0.36 + h * 0.3})`
            c.lineWidth = 2
            c.stroke()
            c.fillStyle = c.strokeStyle = '#fff'
          } else {
            const m = 0.46 + h * 0.3
            c.fillStyle = rgba(this.tinta.map((v) => v + (255 - v) * m), 1)
            c.fill()
            c.fillStyle = c.strokeStyle = '#04070c'
          }
          this.fuente(p.px, 600)
          c.textAlign = 'center'
          const ic = p.b.icono ? p.px * 1.25 : 0
          c.fillText(p.b.texto, ic / 2, p.px * 0.355)
          if (ic) {
            const w = this.medir(p.b.texto, p.px, 600)
            const e = p.px / 21
            c.translate(-w / 2 - ic / 2 + p.px * 0.02, 0)
            c.scale(e, e)
            c.translate(-12, -12)
            c.lineWidth = 2
            c.stroke(trazo('voice'))
          }
          c.restore()
          // al restaurar, el lienzo vuelve a la letra de antes
          this.f = ''
          break
        }
      }
    }
    c.globalAlpha = 1
  }
  /** 0 a 1: cuánto está hundido, con su vuelta suave */
  private hunde(id: string): number {
    const v = this.hundido.get(id) ?? 0
    const m = this.pulsado === id ? 1 : this.sobre === id ? 0.32 : 0
    const n = this.quieta ? m : damp(v, m, m ? 40 : 11, this.dt)
    if (n < 0.004 && !m) this.hundido.delete(id)
    else this.hundido.set(id, n)
    return n
  }
}
