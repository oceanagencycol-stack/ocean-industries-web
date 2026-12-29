/**
 * Para las pruebas: qué dijo el gadget en voz alta. Mira qué grabación suena (no cuál se bajó) y deja sus palabras en
 * `window.__voces`; `__finHabla` dice cuándo terminó la última. Lo dicho con la voz en vivo lo anota cada prueba al imitar /api/voz.
 */
exports.mapa = async () => {
  const { frases } = await import('../tools/v19/voz/frases.mjs')
  return Object.fromEntries(['es', 'en', 'zh'].flatMap((l) => frases(l).map((f) => [f.id, f.dicho])))
}
exports.OYE = (mapa) => {
  window.__voces = []
  window.__finHabla = -1e9
  const url = new WeakMap(), frase = new WeakMap()
  const { arrayBuffer } = Response.prototype
  Response.prototype.arrayBuffer = async function () {
    const b = await arrayBuffer.call(this)
    url.set(b, this.url)
    return b
  }
  const { decodeAudioData } = BaseAudioContext.prototype
  BaseAudioContext.prototype.decodeAudioData = async function (b, ...mas) {
    const id = (url.get(b) ?? '').match(/\/voz\/\w+\/(\w+)\.mp3/)?.[1]
    const x = await decodeAudioData.call(this, b, ...mas)
    if (id) frase.set(x, mapa[id] ?? `(${id})`)
    return x
  }
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (...a) {
    const f = frase.get(this.buffer)
    if (f) {
      window.__voces.push(f)
      window.__alHablar?.(f)
      this.addEventListener('ended', () => (window.__finHabla = performance.now()))
    }
    return start.apply(this, a)
  }
  // la voz del equipo no se usa nunca: si algo la llama, la prueba lo dice
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speaking: false, pending: false, getVoices: () => [], addEventListener() {}, cancel() {}, speak: (u) => window.__voces.push(`ROBOT: ${u.text}`) } })
}
