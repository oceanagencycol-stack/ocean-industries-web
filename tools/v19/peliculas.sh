#!/bin/bash
# Versiones livianas de una película: AV1 de 10 bits y HEVC, desde un original sin pérdida (nunca desde el .mp4 publicado).
#   bash tools/v19/peliculas.sh <original.mkv> <nombre> [crf av1 = 39] [crf hevc = 28]  → public/v17/intro/<nombre>.av1.mp4 y .hevc.mp4
# El montaje es el de tools/v17/intro-blanco.py con la salida en ffv1 yuv420p10le. Se compara con el filtro ssim de ffmpeg, cuadro
# contra cuadro: cada versión debe parecerse al original igual o más que el H.264. Las usa src/v19/peli.ts.
set -e
O="$(cd "$(dirname "$0")/../.." && pwd)/public/v17/intro/$2"
C="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -movflags +faststart"
ffmpeg -y -v error -i "$1" -an -c:v libsvtav1 -preset 5 -crf "${3:-39}" -g 300 -svtav1-params tune=0:enable-overlays=1 -pix_fmt yuv420p10le $C "$O.av1.mp4"
ffmpeg -y -v error -i "$1" -an -c:v libx265 -preset medium -crf "${4:-28}" -pix_fmt yuv420p -tag:v hvc1 -x265-params log-level=error:keyint=300:aq-mode=3 $C "$O.hevc.mp4"
