/**
 * Los archivos que entrega el gadget, armados en el navegador con los datos de la persona: la cotización y el acta en PDF, y
 * la cita para el calendario. Nada se sube a ningún lado.
 *
 * Los PDF dicen en el encabezado que son una demostración y en el pie que OCEAN no los emitió: llevan lo que la persona
 * escribió, así que no pueden pasar por un documento de la empresa.
 */
import logo from '../../../marca/v3/logo-sin-r.svg?raw'
import type { Idioma } from './numeros.ts'
import { cuentas, dinero, formatos, type Cita, type Cotizacion, type Listo, type Nota } from './sistema.ts'
import { TEXTOS } from './textos.ts'

// ------------------------------------------------------------------------------------------------------- el logotipo
type P = [number, number]
/** los trazos del logotipo oficial, tal cual, en operadores de PDF: rectas, curvas y arcos (que en PDF son curvas) */
export function trazosPdf(svg: string, x: number, y: number, ancho: number): string {
  const caja = svg.match(/viewBox="([\d.\s-]+)"/)![1].split(/\s+/).map(Number)
  const k = ancho / caja[2]
  const f = ([a, b]: P) => `${(x + (a - caja[0]) * k).toFixed(3)} ${(y - (b - caja[1]) * k).toFixed(3)}`
  let out = ''
  for (const [ruta, d] of svg.matchAll(/<path[^>]*?\sd="([^"]+)"[^>]*>/g)) {
    const t = d.match(/[A-Za-z]|-?[\d.]+/g)!
    let i = 0, op = '', p: P = [0, 0], ini: P = [0, 0]
    const n = () => Number(t[i++])
    while (i < t.length) {
      if (/[A-Za-z]/.test(t[i])) op = t[i++]
      if (op === 'M') {
        p = ini = [n(), n()]
        out += `${f(p)} m\n`
        op = 'L'
      } else if (op === 'L') out += `${f((p = [n(), n()]))} l\n`
      else if (op === 'H') out += `${f((p = [n(), p[1]]))} l\n`
      else if (op === 'V') out += `${f((p = [p[0], n()]))} l\n`
      else if (op === 'C') {
        const a: P = [n(), n()], b: P = [n(), n()]
        p = [n(), n()]
        out += `${f(a)} ${f(b)} ${f(p)} c\n`
      } else if (op === 'A') {
        const [rx, ry] = [n(), n()]
        n()
        const grande = n(), giro = n(), q: P = [n(), n()]
        for (const c of arco(p, q, rx, ry, grande, giro)) out += `${c.map(f).join(' ')} c\n`
        p = q
      } else if (op === 'Z') {
        out += 'h\n'
        p = ini
      } else throw new Error(`trazo ${op}`)
    }
    out += ruta.includes('evenodd') ? 'f*\n' : 'f\n'
  }
  return out
}
/** un arco de elipse como curvas de Bézier (cada cuarto de vuelta, una) */
function arco(a: P, b: P, rx: number, ry: number, grande: number, giro: number): [P, P, P][] {
  const x1 = (a[0] - b[0]) / 2 / rx, y1 = (a[1] - b[1]) / 2 / ry
  const d = x1 * x1 + y1 * y1
  const e = d > 1 ? Math.sqrt(d) : 1
  const RX = rx * e, RY = ry * e
  const s = (grande === giro ? -1 : 1) * Math.sqrt(Math.max(0, 1 / (d > 1 ? 1 : d) - 1))
  const cx = s * y1 * RX + (a[0] + b[0]) / 2, cy = -s * x1 * RY + (a[1] + b[1]) / 2
  const t0 = Math.atan2((a[1] - cy) / RY, (a[0] - cx) / RX)
  let dt = Math.atan2((b[1] - cy) / RY, (b[0] - cx) / RX) - t0
  if (giro && dt < 0) dt += Math.PI * 2
  if (!giro && dt > 0) dt -= Math.PI * 2
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6)), u = dt / n, h = (4 / 3) * Math.tan(u / 4)
  return Array.from({ length: n }, (_, i) => {
    const p = t0 + i * u, q = p + u
    const en = (c: number, z: number): P => [cx + c * RX, cy + z * RY]
    return [en(Math.cos(p) - h * Math.sin(p), Math.sin(p) + h * Math.cos(p)), en(Math.cos(q) + h * Math.sin(q), Math.sin(q) - h * Math.cos(q)), en(Math.cos(q), Math.sin(q))]
  })
}

// ------------------------------------------------------------------------------------------------------------- el PDF
/** anchos de Helvetica en milésimas, del espacio a la «~»: con ellos se alinea a la derecha y se parten los renglones */
const HELV = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number)
/** lo que Helvetica tiene fuera del latín básico (WinAnsi) */
const WIN: Record<string, number> = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '−': 45 }
const enWin = (c: string) => (c.charCodeAt(0) < 256 && !(c.charCodeAt(0) > 126 && c.charCodeAt(0) < 160) ? c.charCodeAt(0) : WIN[c])
const latino = (s: string) => [...s].every((c) => enWin(c) !== undefined)
const ancho = (s: string, px: number, negra = false) =>
  // en negrita las letras son un poco más anchas y las cifras miden igual
  ([...s].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? 1000 : (HELV[(c.normalize('NFD').charCodeAt(0) || 32) - 32] ?? 556)) * (negra && /\p{L}/u.test(c) ? 1.06 : 1), 0) * px) / 1000
type Tinta = [number, number, number]
const INK: Tinta = [0.067, 0.075, 0.086], GRIS: Tinta = [0.36, 0.39, 0.42], AZUL: Tinta = [0.098, 0.318, 0.988]
const W = 612, H = 792, MG = 56

class Hoja {
  o = ''
  texto(s: string, x: number, y: number, px: number, { negra = false, tinta = INK, al = 'i' as 'i' | 'd' } = {}) {
    if (al === 'd') x -= ancho(s, px, negra)
    // cada tramo con su letra: lo latino en Helvetica y lo demás en la china
    for (const t of s.match(/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]+|[^\p{Script=Han}\u3000-\u303f\uff00-\uffef]+/gu) ?? []) {
      const f = latino(t) ? (negra ? 'F2' : 'F1') : 'F3'
      const cuerpo = f === 'F3' ? `<${[...t].map((c) => (c.codePointAt(0)! > 0xffff ? '25A1' : c.charCodeAt(0).toString(16).padStart(4, '0'))).join('')}>` : `(${[...t].map((c) => enWin(c)!).map((n) => (n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n > 126 ? '\\' + n.toString(8).padStart(3, '0') : String.fromCharCode(n))).join('')})`
      this.o += `${tinta.join(' ')} rg BT /${f} ${px} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm ${cuerpo} Tj ET\n`
      x += ancho(t, px, negra)
    }
  }
  raya(y: number, tinta: Tinta = [0.86, 0.87, 0.88], g = 0.7) {
    this.o += `${tinta.join(' ')} RG ${g} w ${MG} ${y} m ${W - MG} ${y} l S\n`
  }
  logo(x: number, y: number, w: number) {
    this.o += `${INK.join(' ')} rg\n${trazosPdf(logo, x, y, w)}`
  }
}
function parte(s: string, px: number, max: number): string[] {
  const out: string[] = []
  let l = ''
  for (const w of s.split(/(?<=\s)|(?=\p{Script=Han})/u)) {
    if (l && ancho(l + w.trimEnd(), px) > max) {
      out.push(l.trim())
      l = w
    } else l += w
  }
  if (l.trim()) out.push(l.trim())
  return out
}
function arma(hojas: Hoja[], titulo: string): Uint8Array<ArrayBuffer> {
  const n = hojas.length
  const obj: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${hojas.map((_, i) => `${8 + i * 2} 0 R`).join(' ')}] /Count ${n} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [6 0 R] >>',
    '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /FontDescriptor 7 0 R /DW 1000 >>',
    '<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [-25 -254 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 93 >>',
  ]
  for (const h of hojas) {
    const i = obj.length + 1
    obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${i + 1} 0 R >>`)
    obj.push(`<< /Length ${h.o.length} >>\nstream\n${h.o}endstream`)
  }
  obj.push(`<< /Title <feff${[...titulo].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}> /Producer (Ocean Gadget, oceanindustries.com.co) >>`)
  let s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
  const en: number[] = []
  obj.forEach((x, i) => {
    en.push(s.length)
    s += `${i + 1} 0 obj\n${x}\nendobj\n`
  })
  const xref = s.length
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${en.map((x) => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info ${obj.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  // todo lo de arriba es de un byte por letra: el largo del texto es el del archivo
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}
function encabeza(lang: Idioma, titulo: string, datos: [string, string][]): { h: Hoja; y: number } {
  const T = TEXTOS[lang].doc, h = new Hoja()
  h.logo(MG, H - 58, 116)
  h.texto(T.demo, W - MG, H - 72, 10.5, { tinta: AZUL, al: 'd', negra: true })
  h.texto(titulo, MG, H - 148, 30, { negra: true })
  let y = H - 184
  for (const [k, v] of datos) {
    h.texto(k, MG, y, 10.5, { tinta: GRIS })
    parte(v, 12, W - MG * 2 - 92).slice(0, 2).forEach((l, i) => {
      if (i) y -= 16
      h.texto(l, MG + 92, y, 12)
    })
    y -= 20
  }
  pie(h, lang)
  return { h, y: y - 14 }
}
function pie(h: Hoja, lang: Idioma) {
  h.raya(74)
  parte(TEXTOS[lang].doc.pie, 9, W - MG * 2).forEach((l, i) => h.texto(l, MG, 58 - i * 12, 9, { tinta: GRIS }))
}
export const numeroDe = (c: { id: number }) => `OG-${String(c.id).padStart(4, '0')}`

export function pdfCotizacion(c: Cotizacion, lang: Idioma): Uint8Array<ArrayBuffer> {
  const X = TEXTOS[lang], T = X.doc, F = formatos(lang), k = cuentas(c)
  const $ = (n: number) => dinero(n, c.moneda, lang)
  const ini = encabeza(lang, T.cotizacion, [[T.numero, numeroDe(c)], [T.para, c.cliente ?? T.sinCliente], [T.fecha, F.fecha(c.fecha)]])
  const hojas = [ini.h]
  let { h, y } = ini
  const COL = [MG + 262, MG + 382, W - MG] as const
  const cabeza = () => {
    h.texto(T.que, MG, y, 10, { tinta: GRIS })
    h.texto(T.cant, COL[0], y, 10, { tinta: GRIS, al: 'd' })
    h.texto(T.precio, COL[1], y, 10, { tinta: GRIS, al: 'd' })
    h.texto(T.subtotal, COL[2], y, 10, { tinta: GRIS, al: 'd' })
    y -= 10
    h.raya(y, INK, 1)
    y -= 22
  }
  cabeza()
  for (const r of c.renglones) {
    const ls = parte(r.que, 12, 196).slice(0, 3)
    if (y - ls.length * 16 < 210) {
      hojas.push((h = new Hoja()))
      pie(h, lang)
      y = H - 72
      cabeza()
    }
    ls.forEach((l, i) => h.texto(l, MG, y - i * 16, 12))
    h.texto(F.numero(r.cantidad), COL[0], y, 12, { al: 'd' })
    h.texto($(r.precio), COL[1], y, 12, { al: 'd' })
    h.texto($(r.cantidad * r.precio), COL[2], y, 12, { al: 'd' })
    y -= (ls.length - 1) * 16 + 12
    h.raya(y)
    y -= 22
  }
  y -= 6
  const suma = (a: string, b: string) => {
    h.texto(a, COL[1], y, 11.5, { tinta: GRIS, al: 'd' })
    h.texto(b, COL[2], y, 11.5, { al: 'd' })
    y -= 20
  }
  if (c.desc || c.iva) suma(X.subtotal, $(k.subtotal))
  if (c.desc) suma(X.desc(c.desc), `-${$(k.descuento)}`)
  if (c.iva) suma(X.iva(c.iva), $(k.impuesto))
  y -= 10
  h.texto(X.totalR, COL[2] - ancho($(k.total), 22, true) - 18, y, 13, { al: 'd', negra: true })
  h.texto($(k.total), COL[2], y, 22, { al: 'd', negra: true })
  return arma(hojas, `${T.cotizacion} ${numeroDe(c)}`)
}

export function pdfActa(n: Nota, lang: Idioma): Uint8Array<ArrayBuffer> {
  const T = TEXTOS[lang].doc, F = formatos(lang)
  const ini = encabeza(lang, T.acta, [[T.fecha, `${F.fecha(n.fecha)}, ${F.hora(n.fecha)}`]])
  const hojas = [ini.h]
  let { h, y } = ini
  const baja = (d: number) => {
    y -= d
    if (y > 100) return
    hojas.push((h = new Hoja()))
    pie(h, lang)
    y = H - 72
  }
  const lista = (titulo: string, xs: string[], casilla: boolean) => {
    if (!xs.length) return
    h.texto(titulo, MG, y, 14, { negra: true })
    baja(24)
    for (const x of xs) {
      parte(x, 12, W - MG * 2 - 26).forEach((l, i) => {
        if (i) baja(16)
        else if (casilla) h.o += `${INK.join(' ')} RG 1 w ${MG} ${y - 1} 9.5 9.5 re S\n`
        h.texto(l, MG + (casilla ? 22 : 0), y, 12)
      })
      baja(22)
    }
    baja(12)
  }
  lista(T.tareas, n.tareas, true)
  lista(T.fechas, n.fechas, false)
  lista(T.texto, n.texto.split(/\n+/).filter(Boolean), false)
  return arma(hojas, T.acta)
}

// ------------------------------------------------------------------------------------------------------ el calendario
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapa = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')
/** cada renglón de un .ics mide a lo sumo 75 bytes; lo que sobra sigue en el de abajo */
export function dobla(l: string): string {
  const e = new TextEncoder()
  let out = '', r = ''
  for (const c of l) {
    if (e.encode(r + c).length > (out ? 74 : 75)) {
      out += (out ? '\r\n ' : '') + r
      r = ''
    }
    r += c
  }
  return out + (out ? '\r\n ' : '') + r
}
const mayus = (s: string) => s[0].toLocaleUpperCase() + s.slice(1)
/** «en la oficina», en la casilla del lugar, es «La oficina» */
const donde = (s: string) => mayus(s.replace(/^(?:en|por|at|in|on|via)\s+(?=\S)/i, ''))
export function tituloCita(c: Cita, lang: Idioma): string {
  if (lang === 'zh' && c.con) return `与${c.con}的${c.tipo}`
  return [c.tipo, c.con ? TEXTOS[lang].con(c.con) : ''].filter(Boolean).join(' ')
}
export function ics(c: Cita, lang: Idioma, ahora = Date.now()): string {
  const titulo = tituloCita(c, lang)
  return (
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OCEAN//Ocean Gadget//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:og-${c.fecha}-${c.id}@oceanindustries.com.co`, `DTSTAMP:${utc(ahora)}`, `DTSTART:${utc(c.fecha)}`, `DTEND:${utc(c.fecha + c.min * 60_000)}`, `SUMMARY:${escapa(titulo)}`, ...(c.motivo ? [`DESCRIPTION:${escapa(mayus(c.motivo))}`] : []), ...(c.lugar ? [`LOCATION:${escapa(donde(c.lugar))}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapa(titulo)}`, 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
      .map(dobla)
      .join('\r\n') + '\r\n'
  )
}

/** la misma cita, escrita en Google Calendar: la persona la revisa y la guarda allá */
export const enlaceGoogle = (c: Cita, lang: Idioma) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: tituloCita(c, lang), dates: `${utc(c.fecha)}/${utc(c.fecha + c.min * 60_000)}`, ...(c.motivo ? { details: mayus(c.motivo) } : {}), ...(c.lugar ? { location: donde(c.lugar) } : {}) })}`
/** en Android, directo a la aplicación del calendario; si no está, el enlace de siempre */
export const enAplicacion = (u: string) => `intent://${u.slice(8)}#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=${encodeURIComponent(u)};end`

// ---------------------------------------------------------------------------------------------- lo mismo, para un mensaje
/** lo que está listo, en texto: así va en un WhatsApp o en un correo */
export function enTexto(x: Listo, lang: Idioma): { titulo: string; texto: string } {
  const X = TEXTOS[lang], T = X.doc, F = formatos(lang)
  const dos = lang === 'zh' ? '：' : ': '
  const l: string[] = []
  let titulo = ''
  if (x.cosa === 'cotizacion') {
    const c = x.de, k = cuentas(c), $ = (n: number) => dinero(n, c.moneda, lang)
    titulo = `${T.cotizacion} ${numeroDe(c)}`
    if (c.cliente) l.push(`${T.para}${dos}${c.cliente}`)
    l.push('')
    for (const r of c.renglones) l.push(`${F.numero(r.cantidad)} × ${r.que}${dos}${$(r.cantidad * r.precio)}${r.cantidad === 1 ? '' : T.cada($(r.precio))}`)
    if (c.desc || c.iva) l.push(`${X.subtotal}${dos}${$(k.subtotal)}`)
    if (c.desc) l.push(`${X.desc(c.desc)}${dos}-${$(k.descuento)}`)
    if (c.iva) l.push(`${X.iva(c.iva)}${dos}${$(k.impuesto)}`)
    l.push(`${X.totalR}${dos}${$(k.total)}`)
  } else if (x.cosa === 'cita') {
    titulo = tituloCita(x.de, lang)
    l.push(`${F.dia(x.de.fecha)}, ${F.hora(x.de.fecha)} (${X.dura(x.de.min)})`)
    if (x.de.motivo) l.push(mayus(x.de.motivo))
    if (x.de.lugar) l.push(mayus(x.de.lugar))
  } else {
    titulo = `${T.acta}, ${F.fecha(x.de.fecha)}`
    for (const [t, xs] of [[T.tareas, x.de.tareas], [T.fechas, x.de.fechas]] as const) if (xs.length) l.push('', t, ...xs.map((y) => `- ${y}`))
    l.push('', T.texto, x.de.texto.length > 1500 ? `${x.de.texto.slice(0, 1497)}…` : x.de.texto)
  }
  return { titulo, texto: [...l, '', T.firma].join('\n').trim() }
}

/** el menú de compartir del teléfono, con el archivo puesto: ahí se guarda, se imprime o se manda */
export async function comparte(datos: BlobPart, tipo: string, nombre: string): Promise<'si' | 'cerrado' | 'no'> {
  try {
    await navigator.share({ files: [new File([datos], nombre, { type: tipo })] })
    return 'si'
  } catch (e) {
    return (e as DOMException).name === 'AbortError' ? 'cerrado' : 'no'
  }
}
/** entrega el archivo; el nombre va sin tildes ni signos para que ningún equipo lo cambie */
export function descarga(datos: BlobPart, tipo: string, nombre: string): void {
  const u = URL.createObjectURL(new Blob([datos], { type: tipo }))
  const a = Object.assign(document.createElement('a'), { href: u, download: nombre })
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 60_000)
}
export const nombreArchivo = (...p: (string | undefined)[]) =>
  p
    .filter((x): x is string => Boolean(x))
    .map((x) => x.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .join('-')
    .slice(0, 80)
