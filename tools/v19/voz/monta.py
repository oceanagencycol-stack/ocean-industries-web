#!/usr/bin/env python3
"""Deja listas las grabaciones del Ocean Gadget y anota cuáles hay.

    python3 tools/v19/voz/monta.py <carpeta>      # carpeta con es/, en/ y zh/, y adentro <huella>.mp3 como salen de ElevenLabs

A cada una le quita el silencio de los bordes, la pone al mismo volumen que las demás (medido solo donde hay voz) sin que ningún
pico se recorte, y la guarda en public/v19/voz/<idioma>/. Borra las que ya no usa ninguna frase y escribe src/v19/gadget/voces.ts.
Necesita ffmpeg y numpy.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parents[3]
HZ = 44100
VOLUMEN = -19.5  # dB, promedio de lo que suena
TECHO = -1.5     # dB, el pico más alto que se permite


def abre(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)


def arregla(x):
    f = HZ // 100
    e = np.array([np.sqrt(np.mean(x[i:i + f] ** 2)) for i in range(0, len(x) - f, f)])
    suena = np.where(e > max(0.0016, e.max() * 0.012))[0]
    a, b = max(0, suena[0] * f - int(0.03 * HZ)), min(len(x), (suena[-1] + 1) * f + int(0.11 * HZ))
    x = x[a:b].copy()
    voz = e[e > e.max() * 0.12]
    g = 10 ** (VOLUMEN / 20) / np.sqrt(np.mean(voz ** 2))
    x *= g
    # lo que pasaría del techo se dobla suave en vez de cortarse
    t = 10 ** (TECHO / 20)
    codo = t * 0.7
    alto = np.abs(x) > codo
    x[alto] = np.sign(x[alto]) * (codo + (t - codo) * np.tanh((np.abs(x[alto]) - codo) / (t - codo)))
    n, m = int(0.004 * HZ), int(0.04 * HZ)
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m)
    return x


def guarda(x, p):
    p.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f64le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', '-id3v2_version', '0', str(p)], input=x.tobytes(), check=True)


def main():
    entra = Path(sys.argv[1])
    pide = json.loads(subprocess.check_output(['node', str(RAIZ / 'tools/v19/voz/frases.mjs')]))
    hay = {}
    for lang, frases in pide.items():
        sale = RAIZ / 'public/v19/voz' / lang
        ids = [f['id'] for f in frases]
        for i in ids:
            crudo = entra / lang / f'{i}.mp3'
            if crudo.exists():
                guarda(arregla(abre(crudo)), sale / f'{i}.mp3')
        for p in sale.glob('*.mp3'):
            if p.stem not in ids:
                p.unlink()
        hay[lang] = sorted(i for i in ids if (sale / f'{i}.mp3').exists())
        faltan = [f['dicho'] for f in frases if f['id'] not in hay[lang]]
        peso = sum(p.stat().st_size for p in sale.glob('*.mp3')) / 1e6 if sale.exists() else 0
        print(f'{lang}: {len(hay[lang])} de {len(ids)}, {peso:.1f} MB', f'· faltan {len(faltan)}: {faltan[:4]}' if faltan else '')
    # el sello cambia con cualquier grabación y va en la dirección: así nadie sigue oyendo la vieja que guardó su navegador
    h = hashlib.sha1()
    for lang, ids in hay.items():
        for i in ids:
            h.update((RAIZ / 'public/v19/voz' / lang / f'{i}.mp3').read_bytes())
    ts = RAIZ / 'src/v19/gadget/voces.ts'
    s = ts.read_text()
    a = s.index('export const TANDA')
    ts.write_text(
        s[:a] + f"export const TANDA = '{h.hexdigest()[:8]}'\n\nexport const GRABADAS: Record<Idioma, string> = {{\n" + ''.join(f"  {k}: '{' '.join(v)}',\n" for k, v in hay.items()) + '}\n'
    )


main()
