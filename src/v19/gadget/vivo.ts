/**
 * El gadget encendido: junta el sistema (sistema.ts), la pantalla redonda, la consola de al lado, la voz y el anillo.
 *
 * Hay tres maneras de pedirle algo y hacen exactamente lo mismo: hablarle, escribirle o tocarlo. La consola repite con botones
 * de verdad lo que muestra el lienzo, para quien usa teclado o lector de pantalla.
 *
 * Reglas de la casa:
 *  - El micrófono solo se abre con un toque y se cierra solo. Si la persona se va de la sección o de la pestaña, se apaga.
 *  - Suena desde que la persona le habla, no antes; el botón «Sonido» manda. La alarma de un temporizador sí suena.
 *  - Habla siempre con la misma voz natural (`habla.ts`), nunca con la del equipo de la persona.
 *  - Los datos viven en esta visita (sessionStorage). No salen del navegador, y a la medición solo va qué se usó.
 */
import { calm, onScroll, scrollToY } from '../../pilotos/comun/scroll'
import { LANG } from '../../pilotos/c/i18n'
import { track } from '../../v18/medir'
// va con el gadget (5 KB) y no aparte: pedirlo al tocar «Descargar PDF» fallaba si se había cortado la red o la web se había actualizado
import * as A from './documentos'
import { android, enApp, iphone, movil, safari } from './equipo'
import { Habla } from './habla'
import { elige, microfonos, permisoMicro } from './micro'
import { nube } from './nube'
import { Pantalla } from './pantalla'
import { cuentas, crearSistema, MISIONES, recuerda, type Efecto, type Entrega, type Mision, type Respuesta } from './sistema'
import { Sonido, usoDelAudio } from './sonido'
import { TEXTOS } from './textos'
import { Oido, puedeOir, type Fallo } from './voz'

const T = TEXTOS[LANG]
const MEMORIA = 'og-memoria'
const SONIDO = 'og-sonido'
const WHATSAPP = '573122766853'
const AGENDA = 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita'
type Via = 'voz' | 'texto' | 'toque' | 'idea' | 'solo'

const guarda = (d: () => Storage, k: string, v: string | null) => {
  try {
    if (v === null) d().removeItem(k)
    else d().setItem(k, v)
  } catch {
    // sin almacenamiento (modo privado): funciona igual, solo que no recuerda
  }
}
const lee = (d: () => Storage, k: string) => {
  try {
    return d().getItem(k)
  } catch {
    return null
  }
}
const visita = () => sessionStorage, equipo = () => localStorage
const crear = <K extends keyof HTMLElementTagNameMap>(t: K, clase: string, texto = '') => Object.assign(document.createElement(t), { className: clase, textContent: texto })
/** dos frases seguidas; en chino van sin espacio */
const junto = (...xs: string[]) => xs.filter(Boolean).join(LANG === 'zh' ? '' : ' ')
/** ¿este equipo pasa un PDF por su menú de compartir? */
const conMenu = () => {
  try {
    return Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }))
  } catch {
    return false
  }
}
/** ¿la persona acaba de tocar algo? sin eso el navegador no deja abrir otra aplicación ni compartir */
const tocando = () => navigator.userActivation?.isActive ?? true
const icono = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const MIC = 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.4V21'
const ALTO = 'M8 8h8v8H8z'
const VA = 'M5 12h13.5M12.8 6.2 18.6 12l-5.8 5.8'

export interface Vivo {
  /** dibuja si hace falta y mueve el anillo. Dice en cuántos milisegundos hace falta el próximo cuadro (0: el que sigue) */
  pinta(dt: number): number
  /** el dedo o el ratón, ya en coordenadas de la pantalla */
  baja(u: number, v: number, dedo: boolean): void
  cancela(): void
  sube(u: number, v: number): void
  pasa(u: number, v: number): boolean
  /** cuánto mide la pantalla en la página */
  mide(px: number): void
  /** la sección entra o sale de la vista */
  visible(si: boolean): void
}

export function encender(o: { og: HTMLElement; caja: HTMLElement; prueba: HTMLElement; modos: HTMLButtonElement[]; lienzo: HTMLCanvasElement; aro: HTMLElement; despierta: () => void; fija: () => boolean }): Vivo {
  const { og, caja, prueba, modos, aro, despierta } = o
  // en un teléfono siempre se le puede hablar: si no es con la página, con el micrófono del teclado
  let oye = puedeOir() || movil
  let teclado = movil && !puedeOir()
  const ahora = () => Date.now()
  const menu = movil && conMenu()
  // el iPhone abre los archivos descargados a medias: allá todo sale por el menú de compartir
  const entrega: Entrega = { archivo: iphone && menu ? 'comparte' : android && enApp ? 'no' : 'baja', enviar: menu ? 'menu' : 'whatsapp', cita: android || (iphone && !safari) ? 'google' : 'archivo' }
  // en Colombia un precio sin moneda es en pesos, y «a 18» son 18.000
  const enCasa = LANG === 'es' && /^America\/Bogota$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '')
  const S = crearSistema({ lang: LANG, ahora, memoria: recuerda(lee(visita, MEMORIA)), oye: () => oye, entrega, enCasa })
  const estilo = getComputedStyle(document.body)
  const P = new Pantalla(o.lienzo.getContext('2d')!, { sans: estilo.getPropertyValue('--sans') || estilo.fontFamily || 'sans-serif', display: estilo.getPropertyValue('--display') || estilo.fontFamily || 'sans-serif' }, LANG === 'zh', calm)
  void document.fonts?.ready.then(() => (P.remide(), (mueve = true), despierta()))
  const sonido = new Sonido()
  const habla = new Habla(LANG, sonido)
  const oido = new Oido(LANG)
  let mudo = lee(equipo, SONIDO) === 'no'
  /** al dictar una nota sin micrófono, lo siguiente que se escriba entra entero */
  let notaEscrita = false
  const dichas: string[] = []
  /** la conversación por voz sigue abierta: después de una pregunta se vuelve a escuchar */
  let turno = 0
  let enVista = false

  // ------------------------------------------------------------------------------------------------- la consola
  const forma = crear('form', 'og__pide')
  const mic = crear('button', 'og__mic')
  const campo = crear('input', 'og__campo')
  const va = crear('button', 'og__va')
  mic.type = 'button'
  mic.innerHTML = icono(MIC)
  va.type = 'submit'
  va.innerHTML = icono(VA)
  va.setAttribute('aria-label', T.ui.enviar)
  Object.assign(campo, { type: 'text', autocomplete: 'off', maxLength: 400, placeholder: T.ui.marca, enterKeyHint: 'send' })
  campo.setAttribute('aria-label', T.ui.escribe)
  campo.setAttribute('autocapitalize', 'sentences')
  forma.append(mic, campo, va)
  const ideas = crear('div', 'og__ideas')
  ideas.setAttribute('role', 'group')
  ideas.setAttribute('aria-label', T.ui.ideas)
  const charla = crear('div', 'og__charla')
  const tu = crear('p', 'og__tu')
  const dice = crear('p', 'og__dice')
  dice.setAttribute('role', 'status')
  const acc = crear('div', 'og__acc')
  /** los otros micrófonos conectados, cuando el de siempre no suena */
  const micros = crear('div', 'og__micros')
  micros.setAttribute('role', 'group')
  micros.setAttribute('aria-label', T.ui.otroMicro)
  micros.hidden = true
  charla.append(tu, dice, micros, acc)
  const pie = crear('div', 'og__pie')
  const son = crear('button', 'og__son', T.ui.sonido)
  son.type = 'button'
  const nota = crear('p', 'og__nota')
  pie.append(son, nota)
  const grupo = prueba.querySelector('.og__modes')
  // primero lo que se pide y lo que contesta; después, qué más se le puede pedir
  prueba.insertBefore(forma, grupo)
  prueba.insertBefore(charla, grupo)
  prueba.insertBefore(ideas, grupo)
  prueba.append(pie)

  const pintaSonido = () => {
    const si = sonido.activo && !mudo
    son.setAttribute('aria-pressed', String(si))
  }
  function ponSonido(si: boolean) {
    mudo = !si
    sonido.activo = si
    guarda(equipo, SONIDO, si ? null : 'no')
    if (!si) habla.callar()
    else habla.prepara()
    pintaSonido()
  }
  son.addEventListener('click', () => {
    habla.despierta()
    ponSonido(!(sonido.activo && !mudo))
    if (sonido.activo) sonido.tono('listo')
  })

  let tema = ''
  function pintaConsola() {
    const usada = tu.dataset.frase ?? ''
    const frases = T.sugiere[S.tema()].filter((x) => x !== usada && !S.sobra(x)).slice(0, 4)
    if (frases.join('|') !== tema) {
      tema = frases.join('|')
      ideas.replaceChildren(
        ...frases.map((x) => {
          const b = crear('button', '', x)
          b.type = 'button'
          b.addEventListener('click', () => pide(x, 'idea'))
          return b
        }),
      )
    }
    mic.hidden = !oye
    nota.textContent = nube.puesta ? T.ui.notaViva : oye && !teclado ? T.ui.nota : T.ui.notaSin
    campo.placeholder = notaEscrita ? T.ui.marcaNota : teclado ? T.ui.marcaDicta : oye ? T.ui.marca : T.ui.marcaSin
    campo.maxLength = notaEscrita ? 4000 : 400
    const cara = S.cara()
    modos.forEach((b, i) => b.setAttribute('aria-pressed', String(MISIONES[i] === cara.mision && (cara.mision !== 'voice' || cara.modo !== 'inicio'))))
    // los mismos botones de la pantalla; el micrófono y el inicio ya tienen el suyo en la consola
    const bs = cara.botones.filter((b) => !/^(?:hablar|inicio|ejemplos)$/.test(b.id))
    const clave = bs.map((b) => b.id + b.texto).join('|')
    if (acc.dataset.clave === clave) return
    const foco = (document.activeElement as HTMLElement | null)?.closest('.og__acc') ? (document.activeElement as HTMLElement).dataset.id : undefined
    acc.dataset.clave = clave
    acc.replaceChildren(
      ...bs.map(({ id, texto, flojo }) => {
        const b = crear('button', `og__btn${flojo ? ' og__btn--flojo' : ''}`, texto)
        b.type = 'button'
        b.dataset.id = id
        b.addEventListener('click', () => toca(id, 'texto'))
        return b
      }),
    )
    if (foco) (acc.querySelector<HTMLElement>(`[data-id="${foco}"]`) ?? acc.querySelector('button') ?? campo).focus({ preventScroll: true })
  }

  /** en el teléfono la consola va debajo: al pedir algo, la pantalla del gadget vuelve a la vista */
  function trae() {
    if (o.fija()) return
    const r = caja.getBoundingClientRect()
    if (r.top < 0 || r.top > innerHeight * 0.3) scrollToY(r.top + scrollY - 62)
  }

  // ------------------------------------------------------------------------------------------------- responder
  let atento = 0
  let contado = ''
  function mostrar() {
    mueve = true
    gesto = performance.now()
    P.poner(S.cara())
    pintaConsola()
    guarda(visita, MEMORIA, JSON.stringify(S.memoria()))
    vigila()
    despierta()
  }
  /** mientras haya una cuenta o un aviso pendiente se mira el reloj, aunque la sección o la pestaña no estén a la vista */
  let latido: Worker | null | undefined
  function mira() {
    const r = S.tic()
    if (r) void responder(r, 'solo')
    if (S.espera()) return
    clearInterval(atento)
    latido?.postMessage(0)
    atento = 0
  }
  function vigila() {
    if (!S.espera() || atento) return
    if (latido === undefined)
      try {
        latido = new Worker(new URL('./reloj.worker.ts', import.meta.url), { type: 'module' })
        latido.onmessage = mira
        // si el navegador no lo deja correr, queda el reloj de siempre
        latido.onerror = () => ((latido = null), atento && (clearInterval(atento), (atento = window.setInterval(mira, 250))))
      } catch {
        latido = null
      }
    latido?.postMessage(250)
    atento = latido ? 1 : window.setInterval(mira, 250)
  }
  async function responder(r: Respuesta, via: Via, frase = '') {
    const mio = ++turno
    acc.querySelector('.is-llama')?.classList.remove('is-llama')
    if (frase) {
      tu.textContent = LANG === 'es' ? `«${frase}»` : `“${frase}”`
      tu.dataset.frase = frase
    }
    if (r.texto) dice.textContent = r.texto
    mostrar()
    // dejar hundido el «+» es una sola acción, no veinte
    if (via !== 'solo' && !(r.calla && r.hizo === contado)) track('gadget_uso', { accion: r.hizo, via })
    contado = r.hizo
    if (r.tono === 'listo' && via !== 'voz') navigator.vibrate?.([8, 40, 14])
    if (r.tono === 'aviso') {
      navigator.vibrate?.([180, 90, 180, 90, 260])
      sonido.tono('aviso', !mudo)
      if (!enVista) avisaAfuera(r.texto)
      if (document.hidden) enTitulo(r.texto)
    } else if (r.tono) sonido.tono(r.tono)
    if (r.efecto && (await efecto(r))) return
    // habla si le hablaron, o si la persona pidió sonido
    if (!r.texto || r.calla || !sonido.activo || mudo || (via === 'solo' && !enVista)) return
    await new Promise((ok) => setTimeout(ok, r.tono === 'aviso' ? 1500 : r.tono ? 260 : 60))
    if (mio !== turno) return
    // en iPhone, hablar encima de un micrófono que se está cerrando lo deja sordo para la próxima
    await oido.cerrado()
    if (mio !== turno) return
    P.oido.modo = 'habla'
    despierta()
    await habla.decir(r.voz, r.texto)
    if (mio !== turno) return
    P.oido.modo = 'nada'
    // la conversación sigue sin tener que volver a tocar; un respiro, para no oírse a sí mismo
    if (via !== 'voz' || !r.espera || !oye) return
    await new Promise((ok) => setTimeout(ok, 180))
    if (mio === turno && enVista && !document.hidden) void escuchar({ seguido: true })
  }

  /** archivos, enlaces y micrófono. Devuelve true si ya no hay más que decir */
  async function efecto(r: Respuesta): Promise<boolean> {
    const e = r.efecto!
    switch (e.t) {
      case 'escuchar':
        void escuchar()
        return true
      case 'dictar':
        if (teclado) return alTeclado(true), true
        // primero dice qué va a hacer y después abre el micrófono
        if (sonido.activo && !mudo) {
          const mio = turno
          P.oido.modo = 'habla'
          await habla.decir(r.voz, r.texto)
          if (mio !== turno) return true
        }
        void escuchar({ dictado: true })
        return true
      case 'sonido':
        ponSonido(e.si)
        return !e.si
      case 'whatsapp':
        abre(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(e.pide ? T.msjPide(e.pide) : T.msjWa)}`)
        return true
      case 'idioma':
        // el mismo enlace de la barra: deja apuntada la preferencia y lleva a la portada en ese idioma
        document.querySelector<HTMLAnchorElement>(`[data-lang="${e.a}"]`)?.click()
        return true
      case 'agenda':
        abre(AGENDA)
        return true
      default:
        return saca(r, e)
    }
  }
  /** lo que sale del gadget: el PDF, el acta, la cita o un mensaje ya escrito. Cada equipo lo recibe por donde mejor le funciona */
  async function saca(r: Respuesta, e: Extract<Efecto, { t: 'pdf' | 'acta' | 'ics' | 'google' | 'enviar' }>): Promise<boolean> {
    const pdf = (que: Extract<Efecto, { t: 'enviar' }>['que']) =>
      que.cosa === 'cotizacion'
        ? { datos: A.pdfCotizacion(que.de, LANG), nombre: A.nombreArchivo(T.doc.cotizacion, A.numeroDe(que.de), que.de.cliente) }
        : que.cosa === 'nota'
          ? { datos: A.pdfActa(que.de, LANG), nombre: A.nombreArchivo(T.doc.acta, new Date(que.de.fecha).toISOString().slice(0, 10)) }
          : null
    const cuenta = (como: string) => track('gadget_archivo', { tipo: e.t, como, ...(e.t === 'pdf' ? { renglones: e.de.renglones.length, conTotal: cuentas(e.de).total > 0 } : {}) })
    /** sin un toque el navegador no abre nada afuera: se dice cuál botón es */
    const conToque = () => {
      const b = acc.querySelector<HTMLElement>(`[data-id="${e.t}"]`) ?? acc.querySelector<HTMLElement>('[data-id="pdf"], [data-id="acta"]')
      if (!b) return false
      dice.textContent = r.texto = junto(r.texto, T.toca(b.textContent ?? ''))
      b.classList.add('is-llama')
      return false
    }
    if (e.t === 'google' || (e.t === 'ics' && entrega.cita === 'google')) {
      const u = A.enlaceGoogle(e.de, LANG)
      cuenta('google')
      if (android && !enApp) abre(A.enAplicacion(u), '_self')
      else abre(u)
      return true
    }
    if (e.t === 'ics') {
      cuenta(safari ? 'calendario' : 'baja')
      if (safari) {
        // abierto, y no descargado, el iPhone ofrece añadirlo al calendario. Un enlace data: lo bloquea sin decir nada
        const u = URL.createObjectURL(new Blob([A.ics(e.de, LANG)], { type: 'text/calendar;charset=utf-8' }))
        abre(u, '_self')
        setTimeout(() => URL.revokeObjectURL(u), 60_000)
      } else A.descarga(A.ics(e.de, LANG), 'text/calendar;charset=utf-8', `${A.nombreArchivo(A.tituloCita(e.de, LANG)) || 'OG'}.ics`)
      return false
    }
    const que = e.t === 'enviar' ? e.que : e.t === 'pdf' ? { cosa: 'cotizacion' as const, de: e.de } : { cosa: 'nota' as const, de: e.de }
    const p = pdf(que)
    if (e.t === 'enviar' && (e.por || entrega.enviar === 'whatsapp' || !p)) {
      if (!tocando()) return conToque()
      const { titulo, texto } = A.enTexto(que, LANG)
      cuenta(e.por || 'whatsapp')
      if (e.por === 'correo') abre(`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(texto.replace(/\n/g, '\r\n'))}`, '_self')
      else abre(`https://wa.me/?text=${encodeURIComponent(`*${titulo}*\n${texto}`)}`)
      return false
    }
    const nombre = `${p!.nombre || 'OG'}.pdf`
    if (e.t === 'enviar' || entrega.archivo === 'comparte') {
      if (!tocando()) return conToque()
      const como = await A.comparte(p!.datos, 'application/pdf', nombre)
      if (como !== 'no') return cuenta(como === 'si' ? 'comparte' : 'cerrado'), true
    }
    A.descarga(p!.datos, 'application/pdf', nombre)
    cuenta('baja')
    return false
  }
  function abre(u: string, donde = '_blank') {
    const a = Object.assign(document.createElement('a'), { href: u, target: donde, rel: 'noopener' })
    // va dentro de la sección para que la medición sepa de dónde salió
    a.hidden = true
    og.append(a)
    a.click()
    a.remove()
  }

  /** una frase escrita, dicha o escogida */
  function pide(frase: string, via: Via) {
    const f = frase.trim()
    if (!f) return
    corta()
    habla.despierta()
    if (notaEscrita) {
      notaEscrita = false
      void responder(S.dictado(f), via, f)
    } else {
      const r = S.decir(f)
      notaEscrita = r.hizo === 'dicta' && !r.efecto
      void responder(r, via, f)
    }
    // con el teclado del teléfono cerrándose, la medida buena llega un momento después
    if (via === 'texto') setTimeout(trae, 260)
    else if (via !== 'voz') trae()
  }
  function toca(id: string, via: Via) {
    // la orbe abre y cierra el micrófono
    if (id === 'orbe' && abriendo()) return deja()
    corta()
    if (id === 'orbe' || id === 'hablar') return oye ? void escuchar() : alCampo()
    if (id === 'ejemplos') return void responder(S.ir('voice'), via)
    if (id.startsWith('ir:')) return void ir(id.slice(3) as Mision, via)
    const r = S.tocar(id)
    if (!r) return
    notaEscrita = r.hizo === 'dicta' && !r.efecto
    void responder(r, via)
  }
  function ir(m: Mision, via: Via) {
    corta()
    notaEscrita = false
    if (m === 'voice' && oye) return void escuchar()
    void responder(S.ir(m), via)
  }
  /** calla y deja de escuchar: lo que la persona haga ahora manda */
  function corta() {
    turno++
    micros.hidden = true
    oido.abortar()
    habla.callar()
    P.oido.modo = 'nada'
    P.oido.parcial = ''
    P.oido.encima = false
    pintaMic()
  }
  function alCampo() {
    void responder(S.ir('voice'), 'toque')
    if (matchMedia('(hover: hover)').matches) campo.focus({ preventScroll: true })
  }
  /** con el micrófono del teclado: el mismo toque lo abre, y lo que se dicta entra por el campo */
  function alTeclado(dictado = false) {
    corta()
    // el teclado solo sale si el campo se enfoca dentro del toque
    campo.focus()
    habla.despierta()
    if (!mudo) sonido.activo = true
    pintaSonido()
    notaEscrita = dictado
    tu.textContent = ''
    mostrar()
    dice.textContent = T.ui.conTeclado
  }

  // ------------------------------------------------------------------------------------------------- escuchar
  const abriendo = () => oido.activo || P.oido.modo === 'abre'
  /** terminar de hablar; si todavía estaba abriendo, no escuchar */
  const deja = () => (oido.activo ? oido.parar() : (corta(), mostrar()))
  const pintaMic = () => {
    const si = P.oido.modo === 'abre' || P.oido.modo === 'oye'
    if (mic.getAttribute('aria-pressed') === String(si)) return
    mic.setAttribute('aria-pressed', String(si))
    mic.setAttribute('aria-label', si ? T.ui.parar : T.ui.hablar)
    mic.innerHTML = icono(si ? ALTO : MIC)
    // mientras escucha, los botones de lo anterior no estorban
    charla.classList.toggle('is-oye', si && !P.oido.encima)
  }
  /** `seguido`: se abre sola después de una pregunta · `otra`: no se había oído y se le pidió que repitiera */
  async function escuchar({ dictado = false, seguido = false, otra = false } = {}) {
    if (!oye) return alCampo()
    if (teclado) return alTeclado(dictado)
    corta()
    const mio = turno
    const vive = () => mio === turno
    habla.despierta()
    if (!mudo) (sonido.activo = true), habla.prepara()
    pintaSonido()
    const avisa = !seguido && !dictado && !mudo && oido.pideAviso
    if (!seguido && !avisa) sonido.tono('abre')
    // si acaba de preguntar algo, la tarjeta se queda a la vista mientras la persona contesta
    Object.assign(P.oido, { modo: 'abre', parcial: '', nivel: 0, titulo: avisa ? T.voz.dime : '', pie: '', encima: seguido && !otra && S.cara().modo === 'tarjeta' })
    pintaMic()
    if (!seguido) trae()
    despierta()
    // el micrófono del iPhone recupera el sonido si el gadget habla justo antes de abrirlo
    if (avisa) {
      tu.textContent = ''
      dice.textContent = T.voz.dime
      await habla.decir('dime', T.voz.dime)
      if (!vive()) return
    }
    // si el navegador está preguntando por el permiso, se explica qué hacer
    const lento = setTimeout(async () => {
      const p = await permisoMicro()
      if (!vive() || P.oido.modo !== 'abre') return
      P.oido.titulo = p === 'granted' ? T.abriendo : T.permiso
      if (!seguido) dice.textContent = P.oido.titulo
      despierta()
      // en un computador la pregunta sale arriba, chiquita, y es fácil no verla
      if (p === 'granted' || movil) return
      await new Promise((ok) => setTimeout(ok, 6000))
      if (vive() && P.oido.modo === 'abre' && (await permisoMicro()) === 'prompt') dice.textContent = T.ui.permisoBusca
    }, 700)
    oido.escuchar(
      {
        abierto() {
          if (!vive()) return
          clearTimeout(lento)
          Object.assign(P.oido, { modo: 'oye', titulo: T.escucho, pie: T.tocaFin })
          if (!seguido || otra) {
            tu.textContent = ''
            dice.textContent = T.escucho
          }
          despierta()
        },
        parcial(t) {
          if (!vive()) return
          P.oido.parcial = t
          tu.textContent = t
          despierta()
        },
        pausa: (t) => S.pausa(t),
        final(versiones) {
          if (!vive()) return
          sonido.tono('cierra')
          // el micrófono da varias versiones: se usa la que tenga más sentido
          const frase = dictado ? versiones[0] : S.mejor(versiones)
          P.oido.parcial = frase
          P.oido.modo = 'piensa'
          P.oido.pie = T.pienso
          pintaMic()
          despierta()
          setTimeout(() => {
            if (!vive()) return
            P.oido.modo = 'nada'
            P.oido.encima = false
            const r = dictado ? S.dictado(frase) : S.decir(frase)
            void responder(r, 'voz', frase.length > 160 ? `${frase.slice(0, 157)}…` : frase)
          }, calm ? 0 : 260)
        },
        fallo(f: Fallo) {
          clearTimeout(lento)
          if (!vive()) return
          // a alguien a quien ya se le había oído se le pregunta, como haría una persona, y se vuelve a abrir
          if (f === 'nada' && !seguido && !dictado && !mudo && oido.reintenta) return void deNuevo()
          P.oido.modo = 'nada'
          P.oido.encima = false
          pintaMic()
          // si la pregunta quedó sin contestar, la tarjeta sigue ahí con sus botones: no hace falta decir nada
          if ((f === 'nada' || f === 'callado' || f === 'confuso') && seguido && !otra) return mostrar()
          if (!seguido) sonido.tono('cierra')
          sinOir(f)
        },
        baja() {
          clearTimeout(lento)
          if (vive()) (P.oido.titulo = T.abriendo), (dice.textContent = T.ui.baja), despierta()
        },
        lista() {
          if (!abriendo()) dice.textContent = T.ui.yaOigo
        },
      },
      { dictado, seguido: seguido && !otra },
    )
  }
  async function deNuevo() {
    const mio = ++turno
    tu.textContent = ''
    dice.textContent = T.voz.repite
    Object.assign(P.oido, { modo: 'abre', titulo: T.voz.repite, pie: '', parcial: '' })
    pintaMic()
    despierta()
    await habla.decir('repite', T.voz.repite)
    if (mio !== turno) return
    if (enVista && !document.hidden) void escuchar({ seguido: true, otra: true })
    else corta(), mostrar()
  }
  /** no se pudo oír: por qué y cómo seguir. En un teléfono siempre queda el micrófono del teclado */
  let sinPermiso = false
  function sinOir(f: Fallo) {
    const sordo = f === 'nada' && oido.sordo
    // una falla de paso (la red, otra aplicación con el micrófono) no alcanza para dejar de ofrecerlo: se vuelve a intentar
    const dePaso = /^(?:nada|callado|confuso|baja|cerrado|ocupado)$/.test(f) || ((f === 'red' || f === 'trabado') && oido.van < 2)
    const nadieOye = !puedeOir()
    if (movil && (!dePaso || sordo || nadieOye)) teclado = true
    else if (f === 'sin' || (nadieOye && nube.apagada)) oye = false
    sinPermiso = f === 'permiso' || f === 'sistema' || f === 'cerrado'
    tu.textContent = ''
    track('gadget_micro', { fallo: sordo ? 'sordo' : f, van: oido.van, movil, viva: nube.si })
    const que = f === 'callado' && oido.microfono ? T.sinSonido(oido.microfono) : f === 'sistema' && /Macintosh/.test(navigator.userAgent) ? T.ui.sistemaMac : T.ui[sordo ? 'sordo' : f]
    // la primera vez basta con volver a tocar; si se repite, la otra manera de pedirlo
    const sigue = teclado ? T.ui.porTeclado : f === 'permiso' && !movil ? T.ui.permisoComo : f === 'baja' || (dePaso && f !== 'red' && oido.van < 2) ? '' : T.ui.porEscrito
    const r = S.avisa(junto(que, sigue))
    dice.textContent = r.texto
    mostrar()
    if (!movil && /^(?:callado|ocupado|confuso|nada)$/.test(f)) void ofreceMicros()
  }
  /** con más de uno conectado, el que no suena suele no ser el que la persona cree: se escoge aquí mismo */
  async function ofreceMicros() {
    const mio = turno
    const otros = (await microfonos()).filter((m) => m.nombre !== oido.microfono).slice(0, 4)
    if (mio !== turno || !otros.length) return
    micros.replaceChildren(
      crear('span', '', T.ui.otroMicro),
      ...otros.map((m) => {
        const b = crear('button', 'og__btn og__btn--flojo', m.nombre)
        b.type = 'button'
        b.addEventListener('click', () => (elige(m.id), void escuchar()))
        return b
      }),
    )
    micros.hidden = false
  }
  // quien dijo que no y después lo permite en su navegador no tiene que recargar la página
  void navigator.permissions
    ?.query({ name: 'microphone' as PermissionName })
    .then((p) =>
      p.addEventListener('change', () => {
        if (p.state !== 'granted' || !sinPermiso || abriendo()) return
        sinPermiso = false
        oye = puedeOir() || movil
        teclado = movil && !puedeOir()
        pintaConsola()
        dice.textContent = T.ui.yaOigo
      }),
    )
    .catch(() => {})
  // con ?voz en la dirección se ve qué va pasando con el micrófono, para saber en qué paso falla un equipo
  if (new URLSearchParams(location.search).has('voz')) {
    const b = crear('pre', 'og__bita', '?voz')
    prueba.append(b)
    oido.alApuntar = () => (b.textContent = [navigator.userAgent, navigator.languages?.join(', '), ...oido.bitacora].join('\n'))
  }
  mic.addEventListener('click', () => (abriendo() ? deja() : void escuchar()))
  forma.addEventListener('submit', (e) => {
    e.preventDefault()
    const f = campo.value
    if (!f.trim()) return campo.focus()
    campo.value = ''
    atras = 0
    if (dichas.at(-1) !== f.trim()) dichas.push(f.trim())
    // en el teléfono el teclado tapa el aparato: se guarda para que se vea la respuesta
    if (!matchMedia('(hover: hover)').matches) campo.blur()
    pide(f, 'texto')
  })
  // flecha arriba: lo último que se pidió, para corregirlo sin volver a escribirlo
  let atras = 0
  campo.addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || !dichas.length || (campo.value && !dichas.includes(campo.value))) return
    e.preventDefault()
    atras = Math.max(0, Math.min(dichas.length, atras + (e.key === 'ArrowUp' ? 1 : -1)))
    campo.value = atras ? dichas[dichas.length - atras] : ''
  })
  campo.addEventListener('input', () => (atras = 0))
  og.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (abriendo() || habla.hablando)) {
      corta()
      mostrar()
    }
  })
  modos.forEach((b, i) => b.addEventListener('click', () => (ir(MISIONES[i], 'texto'), trae())))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) (abriendo() || habla.hablando) && (corta(), mostrar())
    // hay teléfonos que sueltan el dibujo con la pestaña atrás: al volver se rehace entero
    else (mueve = true), despierta()
  })

  // ------------------------------------------------------------------------------ la alarma, si la persona ya va en otra parte
  /** con la pestaña atrás, el aviso queda también en su nombre hasta que vuelva */
  function enTitulo(texto: string) {
    const era = document.title
    document.title = `● ${texto}`
    document.addEventListener('visibilitychange', () => (document.title = era), { once: true })
  }
  let afuera: HTMLElement | null = null
  function avisaAfuera(texto: string) {
    afuera?.remove()
    const p = crear('div', 'og-aviso')
    p.setAttribute('role', 'alert')
    const b = crear('b', '', T.ui.aviso), s = crear('span', '', texto)
    const ver = crear('button', '', T.ui.ver), x = crear('button', 'og-aviso__x', '×')
    ver.type = x.type = 'button'
    x.setAttribute('aria-label', T.ui.cerrar)
    p.append(b, s, ver, x)
    afuera = p
    const cierra = () => (p.remove(), (afuera = null))
    ver.addEventListener('click', () => {
      cierra()
      const r = og.getBoundingClientRect()
      scrollToY(o.fija() ? r.top + scrollY + (og.offsetHeight - innerHeight) * 0.97 : caja.getBoundingClientRect().top + scrollY - 72)
    })
    x.addEventListener('click', cierra)
    document.body.append(p)
  }
  onScroll(() => enVista && afuera && (afuera.remove(), (afuera = null)))

  // ------------------------------------------------------------------------------------------------- el dedo
  let repite = 0
  let hizo = false
  const sueltaRepite = () => {
    clearTimeout(repite)
    repite = 0
  }

  // ------------------------------------------------------------------------------------------------- cada cuadro
  let mueve = true
  /** el último gesto en la página: un rato después, la orbe deja de respirar y la pantalla no gasta nada */
  let gesto = performance.now()
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel']) addEventListener(ev, () => (gesto = performance.now()), { passive: true })
  let debe = 0
  let minuto = 0
  let estadoAro = ''
  function ponAro() {
    const m = P.oido.modo
    const c = S.cara()
    const e = m === 'oye' || m === 'abre' ? 'escucha' : m === 'piensa' ? 'piensa' : c.aro
    if (e !== estadoAro) aro.dataset.estado = estadoAro = e
    if (e === 'escucha') aro.style.setProperty('--nivel', P.oido.nivel.toFixed(3))
    if (e === 'tiempo') aro.style.setProperty('--p', Math.max(0, S.avance()).toFixed(4))
  }

  dice.textContent = oye ? T.ui.dice : T.ui.diceSin
  pintaMic()
  pintaSonido()
  P.poner(S.cara())
  pintaConsola()
  vigila()
  ponAro()

  return {
    pinta(dt) {
      debe += dt
      minuto += dt
      // el reloj y la cuenta se miran cuatro veces por segundo; lo demás solo cambia cuando pasa algo
      if (minuto > 0.24) {
        minuto = 0
        if (P.poner(S.cara())) mueve = true
      }
      const m = P.oido.modo
      if (m === 'oye' || m === 'abre') P.oido.nivel = oido.nivel()
      else if (m === 'habla') P.oido.nivel = habla.nivel()
      else P.oido.nivel = 0
      if (!mueve && m === 'nada') {
        ponAro()
        // nadie ha tocado nada en un rato (o pidió quietud): solo se mira el reloj
        if (calm || performance.now() - gesto > 40_000) return S.espera() ? 250 : 1000
        // quieta, la orbe respira a la mitad de cuadros
        const falta = 1000 / 26 - debe * 1000
        if (falta > 4) return falta
        P.respirar(Math.min(0.06, debe))
        debe = 0
        return 1000 / 26
      }
      mueve = P.dibujar(Math.min(0.05, debe))
      debe = 0
      ponAro()
      return mueve || m !== 'nada' ? 0 : 1000 / 26
    },
    baja(u, v, dedo) {
      const id = P.toque(u, v)
      hizo = false
      P.gota(u, v)
      P.pulsado = id ?? undefined
      mueve = true
      if (dedo && id) navigator.vibrate?.(6)
      if (id) sonido.tono('toque')
      if (id === 'mas' || id === 'menos') {
        // dejándolo hundido sigue sumando, cada vez más rápido
        hizo = true
        corta()
        const paso = (ms: number) => {
          const r = S.tocar(id)
          if (r) void responder(r, 'toque')
          repite = window.setTimeout(() => {
            sonido.tono('toque')
            paso(Math.max(46, ms * 0.86))
          }, ms)
        }
        paso(420)
      }
    },
    cancela() {
      sueltaRepite()
      P.pulsado = undefined
      mueve = true
    },
    sube(u, v) {
      sueltaRepite()
      const id = P.toque(u, v), era = P.pulsado
      P.pulsado = undefined
      mueve = true
      if (hizo || !id || id !== era) return
      if (id === 'parar') return void (abriendo() && deja())
      toca(id, 'toque')
    },
    pasa(u, v) {
      const id = P.toque(u, v) ?? undefined
      if (id !== P.sobre) {
        P.sobre = id
        mueve = true
      }
      return Boolean(id)
    },
    mide(px) {
      const chica = px < 430
      if (chica !== P.chica && P.poner(S.cara(), chica)) mueve = true
    },
    visible(si) {
      if (enVista === si) return
      enVista = si
      mueve = true
      if (!si && (abriendo() || habla.hablando)) {
        corta()
        mostrar()
      }
      if (si) afuera?.remove()
      else usoDelAudio('nada')
    },
  }
}
