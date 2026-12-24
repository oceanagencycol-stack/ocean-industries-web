export interface Pagina { slug: string; market: string; lang: 'es' | 'en'; name: string; title: string; description: string; noindex?: boolean; [k: string]: unknown }
export const PAGINAS: Pagina[]
export function porSlug(slug: string): Pagina
export function variantes(p: Pagina): Pagina[]
export function textoDe(v: unknown): string[]
export function validar(anclasPortada?: Set<string>): void
