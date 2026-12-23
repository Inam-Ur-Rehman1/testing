#!/usr/bin/env bash
set -euo pipefail
out=${1:?output directory}
node animate.cjs 1080 | ffmpeg -v error -n -f rawvideo -pixel_format rgba -video_size 1080x1920 -framerate 60 -i - \
 -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' -c:v libx264 -preset veryfast -crf 16 \
 -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$out/picture.mp4"
