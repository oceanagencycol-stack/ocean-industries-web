// El micrófono del Ocean Gadget, de a pedazos. Aquí no se procesa nada: junta 1.024 muestras y se las pasa a la página
// (src/v19/gadget/micro.ts). Corre en el hilo del audio, así que ni una página ocupada hace perder sonido.
class Oido extends AudioWorkletProcessor {
  constructor() {
    super()
    this.lleva = new Float32Array(1024)
    this.n = 0
  }
  process(entradas) {
    const x = entradas[0][0]
    if (x)
      for (let i = 0; i < x.length; i++) {
        this.lleva[this.n++] = x[i]
        if (this.n === 1024) {
          this.port.postMessage(this.lleva, [this.lleva.buffer])
          this.lleva = new Float32Array(1024)
          this.n = 0
        }
      }
    return true
  }
}
registerProcessor('og-oido', Oido)
