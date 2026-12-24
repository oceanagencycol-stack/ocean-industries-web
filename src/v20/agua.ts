/**
 * La línea de agua, en tiempo real (la firma de la v20). WebGL puro, sin librerías.
 *
 * Es el truco de la fotografía a medias en el mar: arriba de la línea se ve una escena, abajo otra, y el menisco del
 * agua dobla las dos. El lienzo solo pinta la franja del agua; el resto de la pantalla es HTML de verdad (nítido, con
 * sus textos y enlaces). Las dos escenas llegan como texturas que la portada compone en un canvas 2D.
 */
const VERT = `attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`

const FRAG = `precision highp float;
varying vec2 u;uniform vec2 R;uniform float Y,T,F,Z,G;uniform vec2 V;uniform vec3 C;uniform sampler2D A,B;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float s(float x){float k=x/R.y;return sin(k*2.7+T*1.25)*.50+sin(k*5.9-T*1.7+1.3)*.25+sin(k*11.3+T*2.4+.7)*.11+sin(k*23.-T*3.1)*.045+(n(vec2(k*9.+T*.7,T*.35))-.5)*.22;}
vec3 a_(vec2 p){return texture2D(A,vec2(p.x/R.x,1.-p.y/R.y)).rgb;}
vec3 b_(vec2 p){return texture2D(B,vec2(p.x/R.x,1.-p.y/R.y)).rgb;}
// luz del fondo: crestas finas que se cruzan y se mueven
float red(vec2 p){float t=T*.55;vec2 q=p+vec2(n(p*.9+t),n(p*.9-t+7.))*1.5;float v=1.-abs(2.*n(q*1.25+t*.6)-1.),w=1.-abs(2.*n(q*2.1-t*.8+3.)-1.);return pow(v*w,5.);}
void main(){
 vec2 p=vec2(u.x*R.x,(1.-u.y)*R.y);float U=R.y/900.,amp=R.y*(.011+.030*F),m=(15.+13.*F)*U+3.;
 float y=Y+amp*s(p.x),d=p.y-y,pe=amp*(s(p.x+2.)-s(p.x-2.))/4.;
 float hondo=R.y*.42,al=1.;
 if(Z<.5){al=smoothstep(-(amp*1.15+m+26.*U),-(amp*1.15+m),p.y-Y)*(1.-smoothstep(hondo*.66,hondo*.98,p.y-Y));if(al<=0.){gl_FragColor=vec4(0.);return;}}
 vec3 c;
 if(d<0.){ // el aire: el menisco comprime lo que tiene encima
  float k=smoothstep(-m,0.,d);vec2 o=vec2(-pe*m*1.1*k,(k*k)*m*1.6)*smoothstep(V.x-20.*U,V.x+70.*U,p.y);
  c=vec3(a_(p+o*1.03).r,a_(p+o).g,a_(p+o*.97).b);
  c*=1.-.34*k*k*k;c+=vec3(.75,.9,1.)*pow(k,14.)*.55;
 }else{ // bajo el agua: ondas, luz que se cruza y el azul que se aclara con la hondura
  float q=exp(-d/(R.y*.085)),q2=exp(-d/(R.y*.19)),q3=exp(-d/(4.2*U+1.));
  vec2 g=p/(R.y*.135);float e=.06;
  float z0=n(g+vec2(0.,-T*1.1))+.5*n(g*2.3+T*.8),zx=n(g+vec2(e,-T*1.1))+.5*n((g+vec2(e,0.))*2.3+T*.8),zy=n(g+vec2(0.,e-T*1.1))+.5*n((g+vec2(0.,e))*2.3+T*.8);
  vec2 o=vec2(zx-z0,zy-z0)/e*(15.+21.*F)*U*q2;o.y-=q*(30.+22.*F)*U;o.x+=pe*60.*U*q;o*=smoothstep(V.y-20.*U,V.y+70.*U,p.y);
  float fr=smoothstep(hondo*.98,hondo*.5,d);o*=fr;
  c=vec3(b_(p+o*1.04).r,b_(p+o).g,b_(p+o*.96).b);
  float l=red(p/(R.y*.15)+vec2(0.,-T*.25));
  if(Z>.5){float w=1.-smoothstep(R.y*.74,R.y*.97,p.y);l*=w;q2*=w;}
  c=mix(c,C,q*.42+q2*.10);
  c+=mix(C,vec3(1.),.72)*l*q2*(.55+.5*F)*G;
  c+=vec3(.86,.95,1.)*q3*.95;c*=1.-.20*smoothstep(4.*U,10.*U,d)*smoothstep(26.*U,10.*U,d);
 }
 gl_FragColor=vec4(c*al,al);}`

export interface Agua {
  readonly viva: boolean
  /** hasta dónde llega la franja, en px, por encima y por debajo de la línea */
  readonly arriba: number
  readonly abajo: number
  medir(w: number, h: number): void
  textura(k: string, lienzo: HTMLCanvasElement): void
  tiene(k: string): boolean
  ver(si: boolean): void
  /** `cuida`: hasta qué altura (px) no se dobla la imagen de arriba y la de abajo. Ahí va la cara de una persona: el
   *  agua la cubre y la descubre, pero nunca la deforma. */
  pintar(o: { a: string; b: string; y: number; t: number; fuerza: number; color: string; luz?: number; cuida?: [number, number]; dt?: number }): void
}

export function crearAgua(cv: HTMLCanvasElement, completa = false): Agua | null {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return null
  const tex = new Map<string, { t: WebGLTexture; c: HTMLCanvasElement }>()
  let P: WebGLProgram | null = null
  let U: Record<string, WebGLUniformLocation | null> = {}
  let listo = false
  let W = 1, H = 1, d = 1, tope = 1.5, lentos = 0

  function montar() {
    const g = gl!
    const sh = (tipo: number, src: string) => {
      const o = g.createShader(tipo)!
      g.shaderSource(o, src)
      g.compileShader(o)
      return o
    }
    P = g.createProgram()!
    g.attachShader(P, sh(g.VERTEX_SHADER, VERT))
    g.attachShader(P, sh(g.FRAGMENT_SHADER, FRAG))
    g.linkProgram(P)
    if (!g.getProgramParameter(P, g.LINK_STATUS)) {
      listo = false
      return
    }
    g.useProgram(P)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
    const l = g.getAttribLocation(P, 'a')
    g.enableVertexAttribArray(l)
    g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0)
    g.clearColor(0, 0, 0, 0)
    U = Object.fromEntries(['R', 'Y', 'T', 'F', 'Z', 'G', 'V', 'C', 'A', 'B'].map((k) => [k, g.getUniformLocation(P!, k)]))
    g.uniform1i(U.A, 0)
    g.uniform1i(U.B, 1)
    listo = true
    for (const [k, v] of tex) subir(k, v.c)
  }
  function subir(k: string, c: HTMLCanvasElement) {
    const g = gl!
    const t = g.createTexture()!
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, t)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true)
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, c)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    tex.set(k, { t, c })
  }
  montar()
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    listo = false
  })
  cv.addEventListener('webglcontextrestored', montar)
  if (!listo) return null

  const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number]
  const ajustar = () => {
    d = Math.min(devicePixelRatio || 1, tope)
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
  }
  return {
    get viva() {
      return listo
    },
    get arriba() {
      return H * 0.05 + 60
    },
    get abajo() {
      return H * 0.46
    },
    medir(w, h) {
      if (w === W && h === H) return
      W = w
      H = h
      ajustar()
    },
    textura(k, c) {
      const v = tex.get(k)
      if (v) gl.deleteTexture(v.t)
      if (listo) subir(k, c)
      else tex.set(k, { t: null as unknown as WebGLTexture, c })
    },
    tiene: (k) => tex.has(k),
    ver(si) {
      const v = si ? 'visible' : 'hidden'
      if (cv.style.visibility !== v) cv.style.visibility = v
    },
    pintar({ a, b, y, t, fuerza, color, luz = 1, cuida = [-999, -999], dt = 0 }) {
      const x1 = tex.get(a), x2 = tex.get(b)
      if (!listo || !x1 || !x2) return
      // si el equipo va corto, baja la resolución una sola vez
      if (dt > 0.03 && tope > 1) {
        if (++lentos > 20) {
          tope = 1
          ajustar()
        }
      } else lentos = 0
      const g = gl
      g.disable(g.SCISSOR_TEST)
      g.viewport(0, 0, cv.width, cv.height)
      g.clear(g.COLOR_BUFFER_BIT)
      if (!completa) {
        // solo se calcula la franja del agua
        const y0 = Math.max(0, y - this.arriba), y1 = Math.min(H, y + this.abajo)
        if (y1 <= y0) return
        g.enable(g.SCISSOR_TEST)
        g.scissor(0, Math.floor((H - y1) * d), cv.width, Math.ceil((y1 - y0) * d) + 1)
      }
      g.activeTexture(g.TEXTURE0)
      g.bindTexture(g.TEXTURE_2D, x1.t)
      g.activeTexture(g.TEXTURE1)
      g.bindTexture(g.TEXTURE_2D, x2.t)
      g.uniform2f(U.R, W, H)
      g.uniform1f(U.Y, y)
      g.uniform1f(U.T, t)
      g.uniform1f(U.F, fuerza)
      g.uniform1f(U.Z, completa ? 1 : 0)
      g.uniform1f(U.G, luz)
      g.uniform2f(U.V, cuida[0], cuida[1])
      g.uniform3fv(U.C, rgb(color))
      g.drawArrays(g.TRIANGLES, 0, 3)
    },
  }
}
