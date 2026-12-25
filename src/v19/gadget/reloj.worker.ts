/**
 * Un latido que no se atrasa: con la pestaña en segundo plano, los navegadores frenan los relojes de la página (hasta uno por
 * minuto) y la alarma sonaría tarde. Los de un trabajador no. Late solo mientras haya una cuenta o un aviso pendiente.
 */
let id: ReturnType<typeof setInterval> | undefined
addEventListener('message', (e: MessageEvent<number>) => {
  clearInterval(id)
  if (e.data) id = setInterval(() => postMessage(0), e.data)
})
