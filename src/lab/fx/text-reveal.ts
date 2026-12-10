/**
 * Revelado de texto en canvas: desenfoque hexagonal de 7 muestras (centro ×2 + 6 vecinos en hexágono, dividido por 8)
 * cuyo radio está ligado al progreso. A progreso 0 el texto es una bruma ancha y tenue; a 1 queda nítido (y la lectura
 * vuelve a ser una sola muestra). El hexágono gira un poco durante el revelado para que el desenfoque no "cuadricule".
 *
 * Se usa como lectura de la capa de texto diferido de la pasada final (post.ts): `new PostPass({ textChunk:
 * TEXT_REVEAL_GLSL, textUniforms: textRevealUniforms() })` y se anima `uTextReveal`.
 */

/** Define `vec4 textLayer(sampler2D t, vec2 uv)` (premultiplicado). Usa uTextReveal, uTextTexel, uTextRadius. */
export const TEXT_REVEAL_GLSL = /* glsl */ `
uniform float uTextReveal;
uniform vec2 uTextTexel;
uniform float uTextRadius;
vec4 textLayer(sampler2D t, vec2 uv) {
  float r = (1.0 - uTextReveal) * uTextRadius;
  vec4 c = texture2D(t, uv);
  if (r < 0.35) return c;
  float a = uTextReveal * 1.7;
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 s = uTextTexel * r;
  c *= 2.0;
  c += texture2D(t, uv + rot * vec2(1.0, 0.0) * s);
  c += texture2D(t, uv + rot * vec2(0.5, 0.8660254) * s);
  c += texture2D(t, uv + rot * vec2(-0.5, 0.8660254) * s);
  c += texture2D(t, uv + rot * vec2(-1.0, 0.0) * s);
  c += texture2D(t, uv + rot * vec2(-0.5, -0.8660254) * s);
  c += texture2D(t, uv + rot * vec2(0.5, -0.8660254) * s);
  // Mientras esta borroso tambien es tenue: aparece desde la bruma.
  return c / 8.0 * smoothstep(0.0, 0.45, uTextReveal);
}
`

/** Uniforms del revelado (radio máximo en píxeles de pantalla). `uTextTexel` lo fija la pasada final al cambiar tamaño. */
export function textRevealUniforms(radiusPx = 28) {
  return { uTextRadius: { value: radiusPx } }
}
