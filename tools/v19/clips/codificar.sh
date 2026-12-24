#!/bin/bash
# Codifica los cuadros de un trabajo en WebM (VP9) y MP4 (H.264): 1200×750, 30 por segundo y sin sonido.
#   bash tools/v19/clips/codificar.sh <carpeta con los cuadros 0000.jpg…>
set -e
c=$(basename "$1"); O="$(cd "$(dirname "$0")/../../.." && pwd)/public/v17/trabajo"; T=$(mktemp -d)
E="scale=1200:750:flags=lanczos,format=yuv420p"; C="-color_primaries bt709 -color_trc bt709 -colorspace bt709"
V="-c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 -cpu-used 1 -g 150 -passlogfile $T/p"
ffmpeg -v error -y -framerate 30 -i "$1/%04d.jpg" -vf "$E" $V -pass 1 -an -f null /dev/null
ffmpeg -v error -y -framerate 30 -i "$1/%04d.jpg" -vf "$E" $V -pass 2 $C -an "$O/$c.webm"
ffmpeg -v error -y -framerate 30 -i "$1/%04d.jpg" -vf "$E" -c:v libx264 -preset slow -crf 26 -profile:v high $C -movflags +faststart -an "$O/$c.mp4"
rm -rf "$T"; ls -la "$O/$c.webm" "$O/$c.mp4"
