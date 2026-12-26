/**
 * Cada película está en tres formatos: AV1 (Chrome, Edge, Firefox), HEVC (Safari) y el H.264 de siempre. Los dos primeros pesan
 * mucho menos y se parecen igual o más al original (tools/v19/peliculas.sh). Un equipo de pocos núcleos recibe el H.264, que
 * siempre lo dibuja la tarjeta gráfica. Si el elegido falla, se vuelve al H.264 antes de rendirse.
 */
const FORMATOS = [
  ['av1', 'video/mp4; codecs="av01.0.08M.10"'],
  ['hevc', 'video/mp4; codecs="hvc1.1.6.L120.B0"'],
] as const

/** pone la película en el video; `base` es su dirección sin `.mp4`. Devuelve la función que la corre. */
export function ponPelicula(v: HTMLVideoElement, base: string): () => Promise<void> {
  const f = (navigator.hardwareConcurrency || 4) >= 4 ? FORMATOS.find(([, tipo]) => v.canPlayType(tipo) === 'probably') : undefined
  let liviana = !!f
  v.src = f ? `${base}.${f[0]}.mp4` : `${base}.mp4`
  return () =>
    v.play().catch((e: unknown) => {
      // solo si no la pudo leer; una pausa o un permiso negado no se arreglan con otro archivo
      if (!liviana || !v.error) throw e
      liviana = false
      v.src = `${base}.mp4`
      return v.play()
    })
}
