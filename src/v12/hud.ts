/**
 * v12 · La telemetría cede el paso. El panel de profundidad de la derecha (`.alti`) nunca pisa un texto: en cada cuadro
 * con scroll mide su caja contra los textos visibles del tramo activo y, si se tocan (con 18 px de aire), se retira
 * (`html.hud-yield`); vuelve cuando el texto se va. Solo lecturas en el cuadro y una escritura de clase al final.
 * Prueba: `node qa/hud-choques.cjs http://localhost:4175/` → «la telemetría no toca texto».
 */
const TEXT = '.ln, .mega, .kicker, .deck, .lt, .figs, .stat, .actions, .live__chat, .proof, .where, .valeria-open'
const AIR = 18

export function initHudYield(): void {
  const html = document.documentElement
  const hud = document.querySelector<HTMLElement>('.alti')
  if (!hud) return
  let raf = 0
  let yielded = false
  let clearAt = 0

  const check = () => {
    raf = 0
    if (html.classList.contains('film-past')) {
      if (yielded) { yielded = false; html.classList.remove('hud-yield') }
      return
    }
    // la caja del panel aunque esté retirado (la opacidad no cambia la caja)
    const a = hud.getBoundingClientRect()
    let hit = false
    if (a.width > 0) {
      for (const inner of document.querySelectorAll<HTMLElement>('.beat__in.is-on')) {
        for (const el of inner.querySelectorAll<HTMLElement>(TEXT)) {
          const c = el.getBoundingClientRect()
          if (c.width === 0 || c.height === 0) continue
          if (a.left - AIR < c.right && a.right + AIR > c.left && a.top - AIR < c.bottom && a.bottom + AIR > c.top) {
            hit = true
            break
          }
        }
        if (hit) break
      }
    }
    const now = performance.now()
    if (hit) {
      clearAt = now + 260 // al soltar, espera un poco: nada parpadea en el borde
      if (!yielded) { yielded = true; html.classList.add('hud-yield') }
    } else if (yielded && now > clearAt) {
      yielded = false
      html.classList.remove('hud-yield')
    } else if (yielded) {
      raf = requestAnimationFrame(check)
    }
  }
  const ask = () => { raf ||= requestAnimationFrame(check) }
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask, { passive: true })
  // los rótulos terminan de entrar después del último scroll
  let idle = 0
  addEventListener('scroll', () => { clearTimeout(idle); idle = window.setTimeout(ask, 420) }, { passive: true })
  ask()
  // los rótulos también entran solos (la portada al cargar, una frase al terminar su animación): un vistazo cada 400 ms
  window.setInterval(() => { if (!document.hidden && !html.classList.contains('film-past')) ask() }, 400)
}
