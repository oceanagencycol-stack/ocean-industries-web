/**
 * El gadget encendido: junta el sistema (sistema.ts), la pantalla redonda, la consola de al lado, la voz y el anillo.
 *
 * Hay tres maneras de pedirle algo y hacen exactamente lo mismo: hablarle, escribirle o tocarlo. La consola repite con botones
 * de verdad lo que muestra el lienzo, para quien usa teclado o lector de pantalla.
 *
 * Reglas de la casa:
 *  - El micrófono solo se abre con un toque y se cierra solo. Si la persona se va de la sección o de la pestaña, se apaga.
 *  - Suena desde que la persona le habla, no antes; el botón «Sonido» manda. La alarma de un temporizador sí suena.
 *  - Los datos viven en esta visita (sessionStorage). No salen del navegador, y a la medición solo va qué se usó.
 */
import { calm, onScroll, scrollToY } from '../../pilotos/comun/scroll'
import { LANG } from '../../pilotos/c/i18n'
import { track } from '../../v18/medir'
import { Pantalla } from './pantalla'
import { cuentas, crearSistema, MISIONES, recuerda, type Mision, type Respuesta } from './sistema'
import { Sonido } from './sonido'
import { TEXTOS, type Voz } from './textos'
import { VOCES_GRABADAS } from './voces'
import { Habla, Oido, permisoMicro, puedeOir, type Fallo } from './voz'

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
const icono = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const MIC = 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.4V21'
const ALTO = 'M8 8h8v8H8z'
const VA = 'M5 12h13.5M12.8 6.2 18.6 12l-5.8 5.8'

export interface Vivo {
  /** dibuja si hace falta y mueve el anillo */
  pinta(dt: number): void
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
  let oye = puedeOir()
  const ahora = () => Date.now()
  const S = crearSistema({ lang: LANG, ahora, memoria: recuerda(lee(visita, MEMORIA)), oye: () => oye })
  const estilo = getComputedStyle(document.body)
  const P = new Pantalla(o.lienzo.getContext('2d')!, { sans: estilo.getPropertyValue('--sans') || estilo.fontFamily || 'sans-serif', display: estilo.getPropertyValue('--display') || estilo.fontFamily || 'sans-serif' }, LANG === 'zh', calm)
  void document.fonts?.ready.then(() => (P.remide(), despierta()))
  const sonido = new Sonido()
  const habla = new Habla(LANG, sonido, (v: Voz) => (VOCES_GRABADAS[LANG]?.includes(v) ? `/v17/gadget/voz/${LANG}/${v}.mp3` : null))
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
  charla.append(tu, dice, acc)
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
    nota.textContent = oye ? T.ui.nota : T.ui.notaSin
    campo.placeholder = notaEscrita ? T.ui.marcaNota : oye ? T.ui.marca : T.ui.marcaSin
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
    P.oido.modo = 'habla'
    despierta()
    await habla.decir(r.voz, r.texto)
    if (mio !== turno) return
    P.oido.modo = 'nada'
    // la conversación sigue sin tener que volver a tocar; un respiro, para no oírse a sí mismo
    if (via !== 'voz' || !r.espera || !oye) return
    await new Promise((ok) => setTimeout(ok, 180))
    if (mio === turno && enVista && !document.hidden) escuchar(false, true)
  }

  /** archivos, enlaces y micrófono. Devuelve true si ya no hay más que decir */
  async function efecto(r: Respuesta): Promise<boolean> {
    const e = r.efecto!
    switch (e.t) {
      case 'escuchar':
        escuchar()
        return true
      case 'dictar':
        // primero dice qué va a hacer y después abre el micrófono
        if (sonido.activo && !mudo) {
          const mio = turno
          P.oido.modo = 'habla'
          await habla.decir(r.voz, r.texto)
          if (mio !== turno) return true
        }
        escuchar(true)
        return true
      case 'sonido':
        ponSonido(e.si)
        return !e.si
      case 'whatsapp':
        abre(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(T.msjWa)}`)
        return true
      case 'agenda':
        abre(AGENDA)
        return true
      case 'pdf':
      case 'acta':
      case 'ics': {
        const A = await import('./documentos')
        if (e.t === 'pdf') A.descarga(A.pdfCotizacion(e.de, LANG), 'application/pdf', `${A.nombreArchivo(T.doc.cotizacion, A.numeroDe(e.de), e.de.cliente) || 'OG'}.pdf`)
        else if (e.t === 'acta') A.descarga(A.pdfActa(e.de, LANG), 'application/pdf', `${A.nombreArchivo(T.doc.acta, new Date(e.de.fecha).toISOString().slice(0, 10)) || 'OG'}.pdf`)
        else A.descarga(A.ics(e.de, LANG), 'text/calendar;charset=utf-8', `${A.nombreArchivo(A.tituloCita(e.de, LANG)) || 'OG'}.ics`)
        track('gadget_archivo', { tipo: e.t, ...(e.t === 'pdf' ? { renglones: e.de.renglones.length, conTotal: cuentas(e.de).total > 0 } : {}) })
        return false
      }
    }
  }
  function abre(u: string) {
    const a = Object.assign(document.createElement('a'), { href: u, target: '_blank', rel: 'noopener' })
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
    habla.despierta(sonido.activo && !mudo)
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
    if (id === 'orbe' && oido.activo) return oido.parar()
    corta()
    if (id === 'orbe' || id === 'hablar') return oye ? escuchar() : alCampo()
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
    if (m === 'voice' && oye) return escuchar()
    void responder(S.ir(m), via)
  }
  /** calla y deja de escuchar: lo que la persona haga ahora manda */
  function corta() {
    turno++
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

  // ------------------------------------------------------------------------------------------------- escuchar
  const pintaMic = () => {
    const si = P.oido.modo === 'abre' || P.oido.modo === 'oye'
    if (mic.getAttribute('aria-pressed') === String(si)) return
    mic.setAttribute('aria-pressed', String(si))
    mic.setAttribute('aria-label', si ? T.ui.parar : T.ui.hablar)
    mic.innerHTML = icono(si ? ALTO : MIC)
    // mientras escucha, los botones de lo anterior no estorban
    charla.classList.toggle('is-oye', si && !P.oido.encima)
  }
  function escuchar(dictado = false, seguido = false) {
    if (!oye) return alCampo()
    corta()
    const mio = turno
    const vive = () => mio === turno
    habla.despierta(!mudo)
    if (!mudo) sonido.activo = true
    pintaSonido()
    if (!seguido) sonido.tono('abre')
    // si acaba de preguntar algo, la tarjeta se queda a la vista mientras la persona contesta
    Object.assign(P.oido, { modo: 'abre', parcial: '', nivel: 0, titulo: '', pie: '', encima: seguido && S.cara().modo === 'tarjeta' })
    pintaMic()
    // si el navegador está preguntando por el permiso, se explica qué hacer
    const lento = setTimeout(async () => {
      const p = await permisoMicro()
      if (!vive() || P.oido.modo !== 'abre') return
      P.oido.titulo = p === 'granted' ? T.abriendo : T.permiso
      if (!seguido) dice.textContent = P.oido.titulo
      despierta()
    }, 700)
    if (!seguido) trae()
    despierta()
    oido.escuchar(
      {
        abierto() {
          if (!vive()) return
          clearTimeout(lento)
          Object.assign(P.oido, { modo: 'oye', titulo: T.escucho, pie: T.tocaFin })
          if (!seguido) {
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
        final(versiones) {
          if (!vive()) return
          sonido.tono('cierra')
          // el micrófono da varias versiones: se usa la primera que tenga sentido
          const frase = dictado ? versiones[0] : (versiones.find((x) => S.capta(x)) ?? versiones[0])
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
          P.oido.modo = 'nada'
          P.oido.encima = false
          pintaMic()
          if (!seguido) sonido.tono('cierra')
          // si la pregunta quedó sin contestar, la tarjeta sigue ahí con sus botones: no hace falta decir nada
          if (f === 'nada' && seguido) return mostrar()
          if (f === 'sin' || f === 'microfono') oye = false
          tu.textContent = ''
          track('gadget_micro', { fallo: f })
          const r = S.avisa(T.ui[f])
          dice.textContent = r.texto
          mostrar()
        },
      },
      dictado,
    )
  }
  mic.addEventListener('click', () => (oido.activo ? oido.parar() : escuchar()))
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
    if (e.key === 'Escape' && (oido.activo || habla.hablando)) {
      corta()
      mostrar()
    }
  })
  modos.forEach((b, i) => b.addEventListener('click', () => (ir(MISIONES[i], 'texto'), trae())))
  document.addEventListener('visibilitychange', () => document.hidden && (oido.activo || habla.hablando) && (corta(), mostrar()))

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
      if (minuto > 0.25) {
        minuto = 0
        P.poner(S.cara())
      }
      const m = P.oido.modo
      if (m === 'oye' || m === 'abre') P.oido.nivel = oido.nivel()
      else if (m === 'habla') P.oido.nivel = habla.nivel()
      else P.oido.nivel = 0
      // en movimiento, todos los cuadros; quieta, la orbe respira a la mitad
      if (!mueve && m === 'nada' && debe < 1 / 30) return
      mueve = P.dibujar(Math.min(0.05, debe))
      debe = 0
      ponAro()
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
      if (id === 'parar') return oido.activo ? oido.parar() : undefined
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
      if (chica !== P.chica) P.poner(S.cara(), chica)
    },
    visible(si) {
      if (enVista === si) return
      enVista = si
      if (!si && (oido.activo || habla.hablando)) {
        corta()
        mostrar()
      }
      if (si) afuera?.remove()
    },
  }
}
