/**
 * El saludo de año nuevo: la marea sube y cubre el 2026; debajo del agua el 6 se vuelve 7; la marea baja y deja el 2027
 * a medio sumergir, con «Feliz año» encima y el agradecimiento en el agua. Después el mar se retira y queda la portada.
 *
 * WebGL puro, sin librerías, con el mismo mar del pie (src/v19/mar-agua.ts): dos escenas, la seca y la hundida, y la línea
 * del agua que las dobla. Dura unos siete segundos, se pide solo si toca verlo y nunca retiene a nadie: un toque, la
 * rueda, Escape o «Saltar» lo terminan. Sin WebGL queda el 2027 quieto un momento. Las fechas están en index.html.
 */
import { lockScroll } from '../pilotos/comun/scroll'

const VERT = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}'
const FRAG = `precision highp float;
varying vec2 u;uniform vec2 R;uniform float Y,T,F,L,K,E;uniform sampler2D A,B,C,D;
const vec3 M=vec3(.165,.388,1.);
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float s(float x){float k=x/L;return sin(k*1.15+T*1.25)*.5+sin(k*2.6-T*1.7+1.3)*.25+sin(k*5.1+T*2.4+.7)*.11+sin(k*10.-T*3.1)*.045+(n(vec2(k*4.+T*.7,T*.35))-.5)*.22;}
vec2 g_(vec2 p){return vec2(p.x/R.x,1.-p.y/R.y);}
vec3 a_(vec2 p){return K<.5?texture2D(A,g_(p)).rgb:texture2D(C,g_(p)).rgb;}
vec3 b_(vec2 p,float k){return mix(texture2D(B,g_(p)).rgb,texture2D(D,g_(p)).rgb,k);}
float red(vec2 p){float t=T*.55;vec2 q=p+vec2(n(p*.9+t),n(p*.9-t+7.))*1.5;float v=1.-abs(2.*n(q*1.25+t*.6)-1.),w=1.-abs(2.*n(q*2.1-t*.8+3.)-1.);return pow(v*w,5.);}
void main(){
 vec2 p=vec2(u.x*R.x,(1.-u.y)*R.y);float U=L/200.,g=L*(.02+.085*F),m=L*(.042+.045*F)+2.;
 float y=Y+g*s(p.x),d=p.y-y,e=g*(s(p.x+2.)-s(p.x-2.))/4.;vec3 c;float al=1.;
 if(d<0.){
  al=max(smoothstep(-m*1.5,-m*.7,d),1.-E);if(al<=0.){gl_FragColor=vec4(0.);return;}
  float k=smoothstep(-m,0.,d);vec2 o=vec2(-e*m*1.1*k,k*k*m*1.6);
  c=vec3(a_(p+o*1.03).r,a_(p+o).g,a_(p+o*.97).b);c*=1.-.3*k*k*k;c+=vec3(.75,.9,1.)*pow(k,14.)*.5;
 }else{
  float q=exp(-d/(L*.2)),z=exp(-d/(L*.7)),r=exp(-d/(2.6*U+1.));
  vec2 v=p/(L*.33);float f=.06;
  float a0=n(v+vec2(0.,-T*1.1))+.5*n(v*2.3+T*.8),ax=n(v+vec2(f,-T*1.1))+.5*n((v+vec2(f,0.))*2.3+T*.8),ay=n(v+vec2(0.,f-T*1.1))+.5*n((v+vec2(0.,f))*2.3+T*.8);
  float x=smoothstep(0.,1.,K),w=x*(1.-x)*4.;
  vec2 o=vec2(ax-a0,ay-a0)/f*L*((.024+.045*F)*z+.13*w);o.y-=q*L*(.07+.07*F);o.x+=e*L*.3*q;
  float k=smoothstep(0.,.28,K*1.28-n(p/(L*.16)+T*.3));
  c=vec3(b_(p+o*1.04,k).r,b_(p+o,k).g,b_(p+o*.96,k).b);
  float l=red(p/(L*.5)+vec2(0.,-T*.25))*(1.-smoothstep(0.,R.y*1.1,d));
  c=mix(c,M,q*.4+z*.06);c+=mix(M,vec3(1.),.7)*l*(.25+.55*F+.5*w);
  c+=vec3(.86,.95,1.)*r*.9;c*=1.-.16*smoothstep(2.*U,6.*U,d)*smoothstep(16.*U,6.*U,d);
 }
 gl_FragColor=vec4(c*al,al);}`

const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (x: number) => ((x = lim(x)), x * x * x * (x * (x * 6 - 15) + 10))

/** segundos: la marea sube, cambia el año, baja, se lee y se retira */
const S = { sube: 0.45, arriba: 2.1, cambia: [1.95, 2.95], baja: 2.7, queda: 4.2, dice: 3.75, sale: 6.5, sale1: 5.9, fin: 1.25 } as const

let corriendo = false

/** `vistas`: se llama cuando la portada puede empezar sus entradas (el mar ya se está yendo). */
export function saludar(vistas: () => void = () => undefined): void {
  const el = document.querySelector<HTMLElement>('[data-ano]')
  const raiz = document.documentElement
  if (!el || corriendo) return vistas()
  corriendo = true
  const quieto = raiz.classList.contains('calm')
  const volver = document.activeElement as HTMLElement | null
  raiz.classList.add('ano-on')
  el.classList.remove('is-viva', 'is-quieto', 'is-dicho', 'is-saliendo')
  scrollTo(0, 0)
  lockScroll(true)
  const tapados = [...document.body.children].filter((n): n is HTMLElement => n instanceof HTMLElement && n !== el && !n.matches('script,style,noscript') && !n.inert)
  tapados.forEach((n) => (n.inert = true))
  el.focus({ preventScroll: true })

  const gestos = new AbortController()
  const op = { signal: gestos.signal, passive: true } as const
  let raf = 0, libre = false
  const reloj: number[] = []
  /** la página queda libre apenas el mar empieza a irse */
  const soltar = () => {
    if (libre) return
    libre = true
    gestos.abort()
    el.classList.add('is-saliendo')
    raiz.classList.add('ano-sale')
    lockScroll(false)
    tapados.forEach((n) => (n.inert = false))
    if (volver && volver !== document.body && volver.isConnected) volver.focus({ preventScroll: true })
    else if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
    vistas()
  }
  const cerrar = () => {
    soltar()
    cancelAnimationFrame(raf)
    reloj.forEach(clearTimeout)
    raiz.classList.remove('ano-on', 'ano-sale')
    el.classList.remove('is-viva', 'is-quieto', 'is-dicho', 'is-saliendo')
    el.querySelector('canvas')?.remove()
    corriendo = false
  }
  let saltar: () => void = () => {
    soltar()
    reloj.push(window.setTimeout(cerrar, 520))
  }
  el.querySelector('[data-ano-salta]')!.addEventListener('click', () => saltar(), { signal: gestos.signal })
  el.addEventListener('pointerup', () => saltar(), op)
  addEventListener('wheel', () => saltar(), op)
  addEventListener('touchmove', () => saltar(), op)
  addEventListener('keydown', (e) => ['Escape', 'ArrowDown', 'PageDown', 'End'].includes(e.key) && saltar(), op)
  document.addEventListener('visibilitychange', () => document.hidden && cerrar(), op)
  // pase lo que pase, a los once segundos la página es de la persona
  reloj.push(window.setTimeout(cerrar, 11000))

  const sinAgua = () => {
    el.classList.add('is-quieto', 'is-dicho')
    reloj.push(window.setTimeout(() => saltar(), 3200))
  }
  if (quieto) return sinAgua()

  const cv = document.createElement('canvas')
  cv.setAttribute('aria-hidden', 'true')
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return sinAgua()
  const P = gl.createProgram()!
  for (const [tipo, txt] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const o = gl.createShader(tipo)!
    gl.shaderSource(o, txt)
    gl.compileShader(o)
    gl.attachShader(P, o)
  }
  gl.linkProgram(P)
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return sinAgua()
  gl.useProgram(P)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0)
  const U = Object.fromEntries(['R', 'Y', 'T', 'F', 'L', 'K', 'E', 'A', 'B', 'C', 'D'].map((k) => [k, gl.getUniformLocation(P, k)]))
  ;['A', 'B', 'C', 'D'].forEach((k, i) => gl.uniform1i(U[k], i))
  const texs = [0, 1, 2, 3].map(() => gl.createTexture()!)

  const papel = getComputedStyle(raiz).getPropertyValue('--paper').trim() || '#f4f2ec'
  const tinta = getComputedStyle(el).color
  const trazo = (id: string) => new Path2D(document.querySelector(`#${id} path`)!.getAttribute('d')!)
  const T2: Record<string, Path2D> = { a2: trazo('a2'), a0: trazo('a0'), a6: trazo('a6'), a7: trazo('a7') }
  let W = 0, H = 0, L = 1, cima = 0, reposo = 0, escala = 1

  const medir = () => {
    W = innerWidth
    H = innerHeight
    const svg = [...el.querySelectorAll<SVGSVGElement>('.ano__n')].find((x) => x.getBoundingClientRect().width > 0)!
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, e = r.width / vb.width
    const alta = svg.classList.contains('ano__n--v')
    L = Math.max(110, 766 * e)
    cima = Math.min(r.top - L * 0.45, r.top - 40)
    reposo = r.bottom - 766 * e * (alta ? 0.46 : 0.44)
    const d = Math.min(devicePixelRatio || 1, W < 800 ? 1.5 : 1.6) * escala
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    // cuatro escenas: seca y hundida, con el 6 y con el 7
    const c = document.createElement('canvas')
    const k = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(W, H))
    c.width = Math.round(W * k)
    c.height = Math.round(H * k)
    const g = c.getContext('2d', { alpha: false })!
    for (let i = 0; i < 4; i++) {
      const hondo = i % 2 === 1, siete = i > 1
      g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0)
      if (hondo) {
        const l = g.createLinearGradient(0, 0, 0, H)
        l.addColorStop(0, '#3781fc')
        l.addColorStop(0.35, '#1951fc')
        l.addColorStop(1, '#0b2cb1')
        g.fillStyle = l
      } else g.fillStyle = papel
      g.fillRect(0, 0, W, H)
      g.translate(r.left, r.top)
      g.scale(e, e)
      g.translate(-vb.x, -vb.y)
      g.fillStyle = hondo ? '#cbe9fd' : tinta
      for (const u of svg.querySelectorAll('use')) {
        const id = u.getAttribute('href')!.slice(1)
        if (id === (siete ? 'a6' : 'a7')) continue
        g.save()
        g.translate(Number(u.getAttribute('x') || 0), Number(u.getAttribute('y') || 0))
        g.fill(T2[id])
        g.restore()
      }
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texs[i])
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c)
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, n, v)
    }
  }
  medir()
  addEventListener('resize', () => !libre && medir(), op)
  cv.addEventListener('webglcontextlost', () => cerrar())
  el.prepend(cv)

  const sale: number = W < 800 ? S.sale1 : S.sale
  let t = 0, antes = performance.now(), fuerza = 0.3, yAntes = H * 1.1, Y = H * 1.1, ola = 2, yendo = -1, desde = 0, cuadros = 0, lento = 0
  const nivel = (s: number) => {
    const fondo = H + L * 0.3
    if (s < S.baja) return fondo + (cima - fondo) * suave((s - S.sube) / (S.arriba - S.sube))
    return cima + (reposo - cima) * suave((s - S.baja) / (S.queda - S.baja))
  }
  const irse = () => {
    if (yendo >= 0) return
    yendo = t
    desde = Y
    soltar()
  }
  saltar = irse
  const cuadro = (ahora: number) => {
    const dt = Math.min(0.1, (ahora - antes) / 1000)
    antes = ahora
    t += dt
    // un equipo que no alcanza a dibujarlo recibe menos puntos, no menos saludo
    if (++cuadros < 26) lento += dt
    else if (cuadros === 26 && lento / 25 > 0.03 && escala === 1) {
      escala = 0.6
      cv.width = Math.round(cv.width * escala)
      cv.height = Math.round(cv.height * escala)
    }
    if (t >= sale) irse()
    const fuera = yendo >= 0 ? (t - yendo) / S.fin : 0
    Y = yendo >= 0 ? desde + (H + L * 0.35 - desde) * suave(0.12 + fuera * 0.88) + (desde - H - L * 0.35) * suave(0.12) * (1 - lim(fuera * 4)) : nivel(t)
    fuerza += (lim(0.22 + Math.abs(Y - yAntes) / Math.max(dt, 0.001) / L / 4.5) - fuerza) * (1 - Math.exp(-dt * 4))
    yAntes = Y
    ola += dt * (0.7 + fuerza * 1.5)
    if (t > S.dice && yendo < 0) el.classList.add('is-dicho')
    gl.viewport(0, 0, cv.width, cv.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(U.R, W, H)
    gl.uniform1f(U.Y, Y)
    gl.uniform1f(U.T, ola)
    gl.uniform1f(U.F, fuerza)
    gl.uniform1f(U.L, L)
    gl.uniform1f(U.K, lim((t - S.cambia[0]) / (S.cambia[1] - S.cambia[0])))
    gl.uniform1f(U.E, lim(fuera * 2.6))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (cuadros === 1) el.classList.add('is-viva')
    if (fuera >= 1) return cerrar()
    raf = requestAnimationFrame(cuadro)
  }
  raf = requestAnimationFrame(cuadro)
}
