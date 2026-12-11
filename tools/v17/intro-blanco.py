#!/usr/bin/env python3
"""Arma la intro «Blanco v2» de la v17 desde los originales de ElevenLabs (rama assets/v17-blanco, carpeta media/).

Uso:  python3 tools/v17/intro-blanco.py <carpeta-con-los-originales> [--musica a|b] [--sfx a|b]

Toma las cuatro tomas Kling (v1..v4 en 16:9, v1v..v4v en 9:16), que empiezan y terminan en los mismos cuadros clave,
y las une sin corte visible ajustando la velocidad de cada una a su tramo (CORTES). Escribe en public/v17/intro/:
  blanco-1920.mp4, blanco-1280.mp4, blanco-v.mp4 (+ sus *-poster.webp), ventana-mar.mp4/.webp, ventana-fondo.mp4/.webp
  audio/tema-blanco.m4a (música original + efectos, sincronizados con los cortes, a −16 LUFS).
Si cambias CORTES o DUR, cambia también T en src/pilotos/c/intro.ts.
"""
import json
import os
import subprocess
import sys

DUR = 16.6
CORTES = [5.2, 8.7, 12.2]  # fin de cada toma en la película final
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'v17', 'intro')


def run(*a):
    subprocess.run(a, check=True)


def dur(f):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', f],
                       capture_output=True, text=True, check=True)
    return float(json.loads(p.stdout)['format']['duration'])


def pelicula(src, sufijo, w, h, salida, crf):
    tramos = [CORTES[0], CORTES[1] - CORTES[0], CORTES[2] - CORTES[1], DUR - CORTES[2]]
    ins, fil = [], []
    for i, t in enumerate(tramos):
        f = os.path.join(src, f'v{i + 1}{sufijo}.mp4')
        ins += ['-i', f]
        k = dur(f) / t
        # el último cuadro de cada toma es el primero de la siguiente: se corta 1 cuadro para no repetirlo
        fil.append(f'[{i}:v]setpts=PTS/{k:.5f},fps=30,trim=duration={t:.3f},setpts=PTS-STARTPTS,'
                   f'scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h},setsar=1[s{i}]')
    fil.append('[s0][s1][s2][s3]concat=n=4:v=1:a=0,format=yuv420p[v]')
    tmp = salida + '.tmp.mp4'
    run('ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', ';'.join(fil), '-map', '[v]', '-an',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'high', '-movflags', '+faststart', tmp)
    os.replace(tmp, salida)
    run('ffmpeg', '-y', '-v', 'error', '-i', salida, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82',
        salida.replace('.mp4', '-poster.webp'))


def ventana(f, ini, fin, nombre):
    """Bucle de ida y vuelta (sin salto) de un tramo de una toma, sin audio, para las ventanas al mar."""
    sal = os.path.join(OUT, nombre + '.mp4')
    run('ffmpeg', '-y', '-v', 'error', '-ss', str(ini), '-to', str(fin), '-i', f, '-filter_complex',
        '[0:v]fps=30,scale=1280:-2:flags=lanczos,setpts=PTS*1.6,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0,'
        'format=yuv420p[v]', '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
        '-movflags', '+faststart', sal + '.tmp.mp4')
    os.replace(sal + '.tmp.mp4', sal)
    run('ffmpeg', '-y', '-v', 'error', '-i', sal, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80',
        sal.replace('.mp4', '.webp'))


def sonido(src, m, s):
    """Música de 20 s recortada a la película + aire (órbita→nubes), entrada al agua, ambiente bajo el agua y la
    campana de cristal cuando la hoja se abre (DUR − 0,55 s)."""
    os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
    sal = os.path.join(OUT, 'audio', 'tema-blanco.m4a')
    agua = CORTES[1] + 1.7  # la cámara rompe la superficie a mitad de la tercera toma (medido en v3)
    hoja = DUR - 0.55
    ms = lambda t: int(t * 1000)
    fil = (
        f'[0:a]atrim=0:{DUR + 1.2},afade=t=out:st={DUR - 0.4}:d=1.6,volume=0.9[m];'
        f'[1:a]afade=t=in:d=1.5,afade=t=out:st=6:d=2.6,volume=0.55[a];'
        f'[2:a]adelay={ms(agua - 0.35)}|{ms(agua - 0.35)},volume=0.8[b];'
        # bajo el agua: la mezcla entera pasa por un paso bajo suave desde que entra al agua
        f'[3:a]afade=t=in:d=0.8,afade=t=out:st=5.4:d=1.6,adelay={ms(agua)}|{ms(agua)},volume=0.6[c];'
        f'[4:a]adelay={ms(hoja - 0.6)}|{ms(hoja - 0.6)},volume=0.85[d];'
        f'[m][a][b][c][d]amix=inputs=5:normalize=0:duration=first,'
        f'loudnorm=I=-16:TP=-1.5:LRA=11[o]'
    )
    run('ffmpeg', '-y', '-v', 'error',
        '-i', os.path.join(src, f'musica-{m}.mp3'), '-i', os.path.join(src, f's1-aire-{s}.mp3'),
        '-i', os.path.join(src, f's2-agua-{s}.mp3'), '-i', os.path.join(src, f's3-bajo-{s}.mp3'),
        '-i', os.path.join(src, f's4-chime-{s}.mp3'), '-filter_complex', fil, '-map', '[o]',
        '-ar', '48000', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', sal + '.tmp.m4a')
    os.replace(sal + '.tmp.m4a', sal)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    arg = dict(zip(sys.argv[2::2], sys.argv[3::2]))
    os.makedirs(OUT, exist_ok=True)
    pelicula(src, '', 1920, 1080, os.path.join(OUT, 'blanco-1920.mp4'), 30)
    pelicula(src, '', 1280, 720, os.path.join(OUT, 'blanco-1280.mp4'), 29)
    pelicula(src, 'v', 720, 1280, os.path.join(OUT, 'blanco-v.mp4'), 29)
    ventana(os.path.join(src, 'v3.mp4'), 2.6, 5.0, 'ventana-mar')
    ventana(os.path.join(src, 'v4.mp4'), 0.2, 3.6, 'ventana-fondo')
    sonido(src, arg.get('--musica', 'a'), arg.get('--sfx', 'a'))
    for f in sorted(os.listdir(OUT)):
        p = os.path.join(OUT, f)
        if os.path.isfile(p):
            print(f'{f:28s} {os.path.getsize(p) / 1e6:6.2f} MB')


if __name__ == '__main__':
    main()
