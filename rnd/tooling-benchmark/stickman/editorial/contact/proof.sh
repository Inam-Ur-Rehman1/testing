#!/usr/bin/env bash
set -euo pipefail
# Half-second sampling across the full runtime for review at phone size.
frames=$(seq -s, 0 30 7199)
node animate.cjs 360 "$frames" | ffmpeg -v error -n -f rawvideo -pix_fmt rgba -s 360x640 -r 2 -i - \
 -i cg-emergency-contact-a4.flac -c:v libx264 -pix_fmt yuv420p -crf 15 -c:a aac -b:a 256k "$1"
# Real-time excerpts straddling a handoff near the beginning and the last exchange.
for start in 240 6840; do
 node animate.cjs 360 "$(seq -s, "$start" "$((start+179))")" | ffmpeg -v error -n -f rawvideo -pix_fmt rgba -s 360x640 -r 60 -i - \
  -ss "$((start/60))" -i cg-emergency-contact-a4.flac -t 3 -c:v libx264 -pix_fmt yuv420p -crf 15 -c:a aac -b:a 256k "${1%.mp4}-$start.mp4"
done
