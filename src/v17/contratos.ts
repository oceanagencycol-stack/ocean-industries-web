/**
 * OCEAN v17 · contratos entre paquetes (PLAN §9). Dueño: P0. Un cambio aquí se acuerda con el despacho: lo usan P1–P6.
 *
 * - `Senal`: la instancia de una señal montada (P1 la crea; P6, la demo en vivo, la maneja).
 * - `bus`: eventos entre paquetes (`emitir` / `escuchar`, tipados por `Eventos`).
 * - Registro de señales: `registrarSenal()` (P1, al montar) y `senales()` (P6 y el abismo, para encontrarlas).
 *
 * Módulos perezosos: cada módulo que carga `main.ts` por presencia en el DOM exporta `iniciar(): void | Promise<void>`
 * (P1 `./senal/index`, P4 `./lead/index`, P2 `./secciones/index`, P3 `./pagos` y `./foto`, P6 `./vivo/index`); el abismo
 * (P5, `./abismo/index`) exporta `montar(): void | Promise<void>`. Ninguno importa CSS: todo el CSS lo importa `main.ts`
 * en estático (va en línea, sin CLS).
 */

/** Quién habla. La gramática de la señal: la persona en Instrument Serif blanca; la IA en Geist y cian. */
export type Quien = 'ia' | 'persona'

/** Los pasos que se encienden: los de la llamada (AI FrontDesk) y los de la escena (Business OS). */
export type PasoLlamada = 'clasificacion' | 'registro' | 'agenda' | 'seguimiento'
export type PasoEscena = 'solicitud' | 'inventario' | 'compra' | 'aprobacion' | 'despacho'
export type PasoId = PasoLlamada | PasoEscena

/** grabada: suena la llamada grabada (o corre la vista previa muda) · vivo: la maneja la demo en vivo · reposo: quieta */
export type ModoSenal = 'grabada' | 'vivo' | 'reposo'

/** Un nivel de la voz para el abismo y la onda. `nivel` va de 0 a 1. */
export interface Envolvente {
  nivel: number
  quien: Quien
}

/** Una señal montada en la página. */
export interface Senal {
  /** id del escenario que muestra ('cartagena-hotel', 'miami-hvac-en'…) */
  readonly escenario: string
  /** el elemento [data-senal] */
  readonly el: HTMLElement
  /** cambia de modo; 'vivo' detiene la grabada y deja la señal lista para que la escriban desde afuera */
  modo(m: ModoSenal): void
  /** borra la transcripción y deja los pasos pendientes (antes de una demo en vivo) */
  limpiar(): void
  /** agrega o actualiza la última línea de `quien`; `final` = la frase terminó */
  linea(quien: Quien, texto: string, final: boolean): void
  /** enciende un paso con su valor (se escribe y pasa a «listo») */
  paso(id: PasoId, valor: string): void
  /** nivel de voz de 0 a 1 (dibuja la onda y emite `senal:envolvente`) */
  nivel(quien: Quien, v: number): void
}

export type EstadoSenal = 'reposo' | 'vista-previa' | 'cargando' | 'sonando' | 'pausada' | 'terminada' | 'vivo' | 'error'
export type EstadoVivo = 'apagado' | 'aviso' | 'conectando' | 'escuchando' | 'hablando' | 'terminado' | 'limite' | 'error'

/** Los eventos del bus y su detalle. */
export interface Eventos {
  /** una señal quedó montada (lo emite registrarSenal) */
  'senal:montada': { senal: Senal }
  /** la voz suena: la grabada (AnalyserNode) o la de vivo (SDK). El abismo la escucha. */
  'senal:envolvente': Envolvente
  'senal:estado': { escenario: string; estado: EstadoSenal }
  'vivo:estado': { escenario: string; estado: EstadoVivo; detalle?: string }
  /** el formulario llegó (o no) al CRM; `guardado` = /api/lead respondió que quedó guardado */
  'lead:enviado': { producto: string; guardado: boolean }
  /** cambió el permiso de movimiento (preferencia del sistema o «Pausar el movimiento») */
  movimiento: { permitido: boolean }
}

/** El bus de eventos entre paquetes. Usa `emitir` y `escuchar` (tipados) en vez de tocarlo directo. */
export const bus = new EventTarget()

export function emitir<K extends keyof Eventos>(tipo: K, detalle: Eventos[K]): void {
  bus.dispatchEvent(new CustomEvent(tipo, { detail: detalle }))
}

/** Escucha un evento; devuelve la función que deja de escuchar. */
export function escuchar<K extends keyof Eventos>(tipo: K, fn: (detalle: Eventos[K]) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<Eventos[K]>).detail)
  bus.addEventListener(tipo, h)
  return () => bus.removeEventListener(tipo, h)
}

const registro: Senal[] = []

/** Las señales montadas en la página, en orden de montaje. */
export function senales(): readonly Senal[] {
  return registro
}

/** Registra una señal montada y emite `senal:montada`. */
export function registrarSenal(s: Senal): void {
  if (!registro.includes(s)) registro.push(s)
  emitir('senal:montada', { senal: s })
}
