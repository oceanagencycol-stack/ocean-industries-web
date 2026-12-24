/**
 * La línea del agua en tiempo real: WebGL puro, sin librerías. Es la fotografía a medias en el mar: arriba el papel con el
 * logotipo en tinta (HTML de verdad), abajo el mismo logotipo hundido, y el menisco dobla los dos. Se mueve cuando alguien
 * llega o la toca y se calma en menos de cinco segundos: nada queda moviéndose solo.
 */
const VERT = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}'

const FRAG = `precision highp float;
varying vec2 u;uniform vec2 R;uniform float Y,T,F,L;uniform sampler2D A,B;
const vec3 C=vec3(.165,.388,1.);
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float s(float x){float k=x/L;return sin(k*1.15+T*1.25)*.5+sin(k*2.6-T*1.7+1.3)*.25+sin(k*5.1+T*2.4+.7)*.11+sin(k*10.-T*3.1)*.045+(n(vec2(k*4.+T*.7,T*.35))-.5)*.22;}
vec3 a_(vec2 p){return texture2D(A,vec2(p.x/R.x,1.-p.y/R.y)).rgb;}
vec3 b_(vec2 p){return texture2D(B,vec2(p.x/R.x,1.-p.y/R.y)).rgb;}
float red(vec2 p){float t=T*.55;vec2 q=p+vec2(n(p*.9+t),n(p*.9-t+7.))*1.5;float v=1.-abs(2.*n(q*1.25+t*.6)-1.),w=1.-abs(2.*n(q*2.1-t*.8+3.)-1.);return pow(v*w,5.);}
void main(){
 vec2 p=vec2(u.x*R.x,(1.-u.y)*R.y);float U=L/200.,g=L*(.018+.052*F),m=L*(.042+.045*F)+2.;
 float y=Y+g*s(p.x),d=p.y-y,e=g*(s(p.x+2.)-s(p.x-2.))/4.;vec3 c;float al=1.;
 if(d<0.){
  al=smoothstep(-m*1.5,-m*.7,d);if(al<=0.){gl_FragColor=vec4(0.);return;}
  float k=smoothstep(-m,0.,d);vec2 o=vec2(-e*m*1.1*k,k*k*m*1.6);
  c=vec3(a_(p+o*1.03).r,a_(p+o).g,a_(p+o*.97).b);c*=1.-.3*k*k*k;c+=vec3(.75,.9,1.)*pow(k,14.)*.5;
 }else{
  float q=exp(-d/(L*.2)),z=exp(-d/(L*.46)),r=exp(-d/(2.6*U+1.));
  vec2 v=p/(L*.33);float f=.06;
  float a0=n(v+vec2(0.,-T*1.1))+.5*n(v*2.3+T*.8),ax=n(v+vec2(f,-T*1.1))+.5*n((v+vec2(f,0.))*2.3+T*.8),ay=n(v+vec2(0.,f-T*1.1))+.5*n((v+vec2(0.,f))*2.3+T*.8);
  vec2 o=vec2(ax-a0,ay-a0)/f*L*(.028+.05*F)*z;o.y-=q*L*(.07+.07*F);o.x+=e*L*.3*q;
  c=vec3(b_(p+o*1.04).r,b_(p+o).g,b_(p+o*.96).b);
  float l=red(p/(L*.36)+vec2(0.,-T*.25))*(1.-smoothstep(R.y*.8,R.y*.98,p.y));
  c=mix(c,C,q*.4+z*.08);c+=mix(C,vec3(1.),.7)*l*z*(.4+.5*F);
  c+=vec3(.86,.95,1.)*r*.9;c*=1.-.16*smoothstep(2.*U,6.*U,d)*smoothstep(16.*U,6.*U,d);
 }
 gl_FragColor=vec4(c*al,al);}`

const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function montarAgua(caja: HTMLElement): void {
  const cv = caja.querySelector('canvas')!
  const svg = caja.querySelector('svg')!
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return
  const raiz = document.documentElement
  const vb = svg.viewBox.baseVal
  const trazos = [...svg.querySelectorAll<SVGPathElement>('#mar-marca path')].map((p) => new Path2D(p.getAttribute('d')!))
  const papel = getComputedStyle(raiz).getPropertyValue('--paper').trim() || '#f4f2ec'
  const tinta = getComputedStyle(caja).color
  let U: Record<string, WebGLUniformLocation | null> = {}
  let texs: WebGLTexture[] = []
  let W = 0, H = 0, L = 1, Y0 = 0, raf = 0, antes = 0, t = 2, fuerza = 0, nivel = 0, meta = 0, visible = false, listo = false

  const programa = (): boolean => {
    const sh = (tipo: number, txt: string) => {
      const o = gl.createShader(tipo)!
      gl.shaderSource(o, txt)
      gl.compileShader(o)
      return o
    }
    const P = gl.createProgram()!
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(P)
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return false
    gl.useProgram(P)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0)
    gl.clearColor(0, 0, 0, 0)
    U = Object.fromEntries(['R', 'Y', 'T', 'F', 'L', 'A', 'B'].map((k) => [k, gl.getUniformLocation(P, k)]))
    gl.uniform1i(U.A, 0)
    gl.uniform1i(U.B, 1)
    texs = []
    return true
  }

  /** las dos escenas: el papel con la tinta y el fondo con el logotipo hundido */
  const escena = (i: 0 | 1) => {
    const c = document.createElement('canvas')
    const d = Math.min(devicePixelRatio || 1, 2, 2600 / W)
    c.width = Math.round(W * d)
    c.height = Math.round(H * d)
    const g = c.getContext('2d', { alpha: false })!
    g.scale(c.width / W, c.height / H)
    if (i) {
      const l = g.createLinearGradient(0, Y0, 0, H)
      l.addColorStop(0, '#1951fc')
      l.addColorStop(1, '#0b2cb1')
      g.fillStyle = l
    } else g.fillStyle = papel
    g.fillRect(0, 0, W, H)
    const r = svg.getBoundingClientRect(), b = caja.getBoundingClientRect()
    g.translate(r.left - b.left, r.top - b.top)
    g.scale(r.width / vb.width, r.height / vb.height)
    g.translate(-vb.x, -vb.y)
    g.fillStyle = i ? '#cbe9fd' : tinta
    for (const p of trazos) g.fill(p, 'evenodd')
    texs[i] ||= gl.createTexture()!
    gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texs[i])
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
  }

  const pintar = () => {
    gl.viewport(0, 0, cv.width, cv.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(U.R, W, H)
    gl.uniform1f(U.Y, Y0 + nivel * L)
    gl.uniform1f(U.T, t)
    gl.uniform1f(U.F, lim(fuerza))
    gl.uniform1f(U.L, L)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const cuadro = (ahora: number) => {
    raf = 0
    const dt = Math.min(0.05, (ahora - antes) / 1000)
    antes = ahora
    fuerza *= Math.exp(-dt * 0.8)
    nivel += (meta - nivel) * (1 - Math.exp(-dt * 2.2))
    t += dt * lim(fuerza * 3.2)
    if (listo) pintar()
    if (visible && listo && !document.hidden && fuerza > 0.012) raf = requestAnimationFrame(cuadro)
  }
  const mover = (f: number) => {
    fuerza = Math.max(fuerza, f)
    if (raf || !visible || !listo) return
    antes = performance.now()
    raf = requestAnimationFrame(cuadro)
  }
  const medir = () => {
    const w = caja.clientWidth, h = caja.clientHeight
    if (!listo || !w || (w === W && h === H)) return
    W = w
    H = h
    const r = svg.getBoundingClientRect(), b = caja.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75)
    L = (100 * r.height) / vb.height
    Y0 = r.top - b.top + ((50 - vb.y) * r.height) / vb.height
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    escena(0)
    escena(1)
    pintar()
    raiz.classList.add('mar-viva')
  }

  listo = programa()
  if (!listo) return
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    listo = false
    raiz.classList.remove('mar-viva')
  })
  cv.addEventListener('webglcontextrestored', () => {
    listo = programa()
    W = 0
    medir()
  })
  new ResizeObserver(medir).observe(caja)
  medir()
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) mover(0.6)
  }).observe(caja)
  // sigue al puntero: el nivel sube o baja un poco hacia donde está la mano
  caja.addEventListener(
    'pointermove',
    (e) => {
      const r = caja.getBoundingClientRect()
      meta = lim((e.clientY - r.top - Y0) / L, -1, 1) * 0.14
      mover(lim(0.24 + Math.abs(e.movementX) * 0.012, 0, 0.75))
    },
    { passive: true },
  )
  caja.addEventListener('pointerleave', () => (meta = 0))
  let ultimo = scrollY
  addEventListener(
    'scroll',
    () => {
      if (visible) mover(lim(0.18 + Math.abs(scrollY - ultimo) * 0.006, 0, 0.6))
      ultimo = scrollY
    },
    { passive: true },
  )
}
