export const E: any
export const ORG_ID: string
export const WEB_ID: string
export const FUNDADOR_ID: string
export const LANG_NAME: Record<string, string>
export function orgNode(lang?: string, corta?: boolean): Record<string, unknown>
export function webNode(): Record<string, unknown>
export function grafo(o: { lang?: string; path?: string; title?: string; description?: string; extra?: unknown[]; type?: string; corta?: boolean; mas?: Record<string, unknown> }): Record<string, unknown>
export function ldScript(g: unknown): string
