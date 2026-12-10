# src/lab — copia del kit web de Ocean

**No se edita aquí.** Una mejora va al kit (repo `oceanagencycol-stack/ocean-brain`, rama `assets/web-lab`) y después se
vuelve a copiar. Es código propio de Ocean.

## Origen
- Repo: `oceanagencycol-stack/ocean-brain`
- Rama: `assets/web-lab`
- Commit: `feedd50` («web-lab: sonda v2 y gestos sintéticos en tools/, referencias reales en el README, nota de render
  en worker pendiente»)
- Copiado el 2026-12-09 por el paquete P0 de la v17 (`docs/v17/paquetes/P0-fundacion.md`).

## Archivos
| Kit | Aquí |
|---|---|
| `src/core/{a11y,assets,audio,gates,gsap,loop,quality,renderer,segments,smooth-scroll,virtual-scroll}.ts` | `src/lab/core/` |
| `src/fx/{abyss,cards,dissolve,frost,fullscreen,post,stacked-alpha,text-reveal}.ts` | `src/lab/fx/` |
| `src/ui/perf-hud.ts` | `src/lab/ui/perf-hud.ts` |
| `tools/audit.mjs`, `tools/budgets.json` | `tools/lab/` |
| `tools/frame-probe.js` (la sonda de cuadros que lee `audit.mjs`) | `tools/lab/` |

Los archivos van byte a byte como en el kit. Con el `tsconfig.json` de este repo compilan sin cambios (no hizo falta
ningún arreglo).

## Reglas de uso en la v17
- Nada de `src/lab` entra en el primer JS. Lo usa el abismo (paquete P5) por `import()`, después de `load` y con el hilo
  libre (`whenCalm()` de `src/v17/base/calma.ts`).
- `assets.ts` espera los decodificadores en `/vendor/draco/` y `/vendor/basis/` (en el kit los copia `tools/vendor.mjs`).
  La v17 no carga glTF ni KTX2: si algún día hace falta, se copia también ese paso.
- `tools/lab/audit.mjs` audita las demos del kit; la versión adaptada a las páginas de la v17 es
  `qa/v17/auditoria.mjs`.
