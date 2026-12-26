/**
 * Lo que vive más abajo se monta por turnos: cada función en su propia tarea, para que el teléfono pinte y responda entre una
 * y otra en vez de quedarse ocupado de una sola vez al abrir. Lo que cambia el largo de la página no va aquí: va primero.
 */
export function porTurnos(tareas: (() => void)[]): void {
  let i = 0
  const sigue = () => {
    const f = tareas[i++]
    if (!f) return
    // el turno siguiente queda pedido antes de correr este: si uno falla, los demás se montan igual
    setTimeout(sigue)
    f()
  }
  setTimeout(sigue)
}
