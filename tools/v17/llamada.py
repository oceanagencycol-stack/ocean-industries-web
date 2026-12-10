#!/usr/bin/env python3
"""Arma la llamada de prueba de la web v17 a partir de una línea de audio por archivo.

Une las líneas en una sola pista con silencios medidos, pasa la voz de quien llama por una línea telefónica
(banda 300–3400 Hz), normaliza el volumen para la web y escribe tres cosas:
  <salida>/<nombre>.m4a    AAC mono (por defecto 48 kb/s, faststart)
  <salida>/<nombre>.json   tiempos por línea, marcas para los paneles y la envolvente para dibujar la onda
  <salida>/<nombre>.wav    la mezcla sin comprimir (solo para revisar; no va a la web)

Uso: python3 llamada.py manifiesto.json carpeta_salida [--kbps 48] [--fps 30]

Manifiesto (las rutas de `file` son relativas al manifiesto):
{
  "name": "call-es",
  "lang": "es",
  "head": 0.5,              # silencio antes de la primera línea (s)
  "tail": 0.9,              # silencio después de la última (s)
  "lines": [
    {"id": "l01", "who": "ai", "file": "lineas/es/l01.mp3", "text": "…", "gap": 0.0,
     "cues": [{"id": "panel-clasificacion", "at": "end", "offset": 0.2}]},
    {"id": "l02", "who": "caller", "file": "lineas/es/l02.mp3", "text": "…", "gap": 0.45}
  ]
}
`gap` es el silencio antes de esa línea. `cues[].at` es "start" o "end" de la línea; `offset` se suma (s).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000


def ffmpeg_decode(path: Path, filters: str | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(SR)]
    if filters:
        cmd += ["-af", filters]
    cmd += ["-f", "f32le", "-"]
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(x: np.ndarray, thresh_db: float = -45.0, pad: float = 0.03) -> np.ndarray:
    """Quita el silencio del principio y del final, dejando `pad` segundos de aire."""
    if x.size == 0:
        return x
    win = int(0.01 * SR)
    n = x.size // win
    if n == 0:
        return x
    frames = x[: n * win].reshape(n, win)
    rms = np.sqrt(np.mean(frames ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms + 1e-12)
    voiced = np.where(db > thresh_db)[0]
    if voiced.size == 0:
        return x
    a = max(0, voiced[0] * win - int(pad * SR))
    b = min(x.size, (voiced[-1] + 1) * win + int(pad * SR))
    return x[a:b]


def main() -> None:
    args = sys.argv[1:]
    if len(args) < 2:
        print(__doc__)
        sys.exit(2)
    manifest_path = Path(args[0]).resolve()
    out_dir = Path(args[1]).resolve()
    kbps = int(args[args.index("--kbps") + 1]) if "--kbps" in args else 48
    fps = int(args[args.index("--fps") + 1]) if "--fps" in args else 30
    base = manifest_path.parent
    m = json.loads(manifest_path.read_text(encoding="utf-8"))
    name = m.get("name", "call")
    out_dir.mkdir(parents=True, exist_ok=True)

    # Línea telefónica para quien llama; la IA queda limpia con un filtro suave de graves.
    phone = "highpass=f=320,lowpass=f=3300,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,volume=1.1"
    ai = "highpass=f=70"

    clips = []
    for ln in m["lines"]:
        f = (base / ln["file"]).resolve()
        x = ffmpeg_decode(f, phone if ln.get("who") == "caller" else ai)
        x = trim(x)
        clips.append(x)

    t = float(m.get("head", 0.5))
    timeline = []
    for ln, x in zip(m["lines"], clips):
        t += float(ln.get("gap", 0.4))
        start = t
        end = t + x.size / SR
        timeline.append((ln, x, start, end))
        t = end
    total = t + float(m.get("tail", 0.9))

    mix = np.zeros(int(np.ceil(total * SR)) + 1, dtype=np.float32)
    ring = m.get("ring")
    ring_span = None
    if ring:
        # Un timbre corto sintetizado: Colombia 425 Hz; EE. UU. 440 + 480 Hz. Con rampas para que no haga clic.
        dur, r0 = 1.2, 0.3
        tt = np.arange(int(dur * SR)) / SR
        tone = np.sin(2 * np.pi * 425 * tt) if ring == "co" else 0.5 * (np.sin(2 * np.pi * 440 * tt) + np.sin(2 * np.pi * 480 * tt))
        ramp = np.minimum(1, np.minimum(tt / 0.02, (dur - tt) / 0.04))
        tone = (tone * ramp * 0.05).astype(np.float32)
        i = int(r0 * SR)
        mix[i : i + tone.size] += tone
        ring_span = [r0, round(r0 + dur, 3)]
    for ln, x, start, end in timeline:
        i = int(round(start * SR))
        mix[i : i + x.size] += x

    peak = float(np.max(np.abs(mix))) or 1.0
    mix = (mix / peak * 0.9).astype(np.float32)

    # Mezcla cruda → loudnorm a -16 LUFS (voz en la web) → AAC mono.
    raw_wav = out_dir / f"{name}.raw.wav"
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
         "-c:a", "pcm_s16le", str(raw_wav)],
        input=mix.tobytes(), check=True)
    wav = out_dir / f"{name}.wav"
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(raw_wav),
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(wav)],
        check=True)
    raw_wav.unlink()
    m4a = out_dir / f"{name}.m4a"
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", f"{kbps}k",
         "-ac", "1", "-movflags", "+faststart", str(m4a)],
        check=True)

    # Envolvente para dibujar la onda sin decodificar el audio (sirve también en la vista previa muda).
    final = ffmpeg_decode(wav)
    hop = SR // fps
    n = final.size // hop
    env = np.sqrt(np.mean(final[: n * hop].reshape(n, hop) ** 2, axis=1))
    env = env / (np.percentile(env, 99) or 1.0)
    env = np.clip(env, 0, 1)
    peaks = [int(round(v * 100)) for v in env]

    lines_out, cues_out = [], []
    for ln, x, start, end in timeline:
        lines_out.append({"id": ln["id"], "who": ln.get("who"), "start": round(start, 3), "end": round(end, 3),
                          "text": ln.get("text", "")})
        for c in ln.get("cues", []):
            at = start if c.get("at", "end") == "start" else end
            cues_out.append({"id": c["id"], "t": round(at + float(c.get("offset", 0)), 3)})
    cues_out.sort(key=lambda c: c["t"])

    data = {
        "name": name,
        "lang": m.get("lang"),
        "duration": round(final.size / SR, 3),
        "audio": m4a.name,
        "ring": ring_span,
        "lines": lines_out,
        "cues": cues_out,
        "envelope": {"fps": fps, "data": peaks},
    }
    (out_dir / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = m4a.stat().st_size / 1024
    print(f"{name}: {data['duration']} s, {len(lines_out)} líneas, {len(cues_out)} marcas, {m4a.name} {size_kb:.0f} KB")


if __name__ == "__main__":
    main()
