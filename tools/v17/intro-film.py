#!/usr/bin/env python3
"""Intro v17 fase 2: el descenso (película v6/v7 de `main`, public/v6/film-*.mp4) recortado y acelerado en ~15 s.

  git show <main>:public/v6/film-hd.mp4 > /tmp/v6/film-hd.mp4   (y film-v-sd.mp4)
  python3 tools/v17/intro-film.py /tmp/v6 public/v17/intro

Tomas (segundos de la película): órbita → reentrada → nubes al atardecer → planeo sobre el mar → amerizaje →
bajo la superficie → cardumen → abismo y la losa que se enciende. Encadenadas con fundidos cortos (sin corte seco).
Salen: intro-1280.mp4 (16:9), intro-v.mp4 (9:16, teléfono), pósters WebP del primer cuadro y el último cuadro.
"""
import subprocess, sys, os

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
# (inicio, fin, velocidad)
CUTS = [(0.2, 3.6, 1.4), (4.6, 11.0, 3.0), (15.0, 21.0, 3.0), (23.0, 28.0, 3.0), (29.6, 35.0, 3.0),
        (37.0, 43.0, 3.0), (45.0, 50.0, 3.0), (54.5, 69.5, 3.0)]
XF = 0.35

def build(src, out, w, h, maxrate):
    parts, labels, durs = [], [], []
    for i, (a, b, s) in enumerate(CUTS):
        parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{s},fps=30,scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1[s{i}]")
        durs.append((b - a) / s)
    chain, prev, off = [], 's0', 0.0
    for i in range(1, len(CUTS)):
        off += durs[i - 1] - XF
        lab = f'x{i}'
        chain.append(f"[{prev}][s{i}]xfade=transition=fade:duration={XF}:offset={off:.3f}[{lab}]")
        prev = lab
    total = off + durs[-1]
    fc = ';'.join(parts + chain) + f";[{prev}]format=yuv420p[v]"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', fc, '-map', '[v]', '-an',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', maxrate, '-bufsize', '4M',
                    '-g', '30', '-movflags', '+faststart', out], check=True)
    return total

t = build(f'{SRC}/film-hd.mp4', f'{OUT}/intro-1280.mp4', 1280, 720, '1.7M')
build(f'{SRC}/film-v-sd.mp4', f'{OUT}/intro-v.mp4', 540, 960, '1.1M')
for name in ('intro-1280', 'intro-v'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{OUT}/{name}.mp4', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '72', f'{OUT}/{name}-poster.webp'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-sseof', '-0.1', '-i', f'{OUT}/{name}.mp4', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '72', f'{OUT}/{name}-end.webp'], check=True)
print(f'duración {t:.2f} s')
