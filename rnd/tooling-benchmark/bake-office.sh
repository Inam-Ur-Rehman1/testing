#!/usr/bin/env bash
# Bakes "Two Coins" (the office story, OfficeTwoCoins.tsx) to the opaque picture the production kit plays
# frame-for-frame (public/race/cg-office-two-coins.mp4, 1080×1920, CFR 60, 3,360 frames = 56 s). WebGL runs only here
# (SwiftShader via --gl=swangle); production only reads the baked file. Each part renders in its own process with
# concurrency 1 (2+ tabs in one process gave tiled SwiftShader frames, checked Dec 17); PARTS=4 splits the frame range
# across 4 processes and joins the parts losslessly (stream copy). Usage: PARTS=4 bash rnd/tooling-benchmark/bake-office.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=public/race/cg-office-two-coins.mp4
TOTAL=3360
PARTS=${PARTS:-1}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
npx remotion bundle rnd/tooling-benchmark/OfficeTwoCoins.tsx --out-dir="$TMP/bundle" --log=error
pids=()
for ((i = 0; i < PARTS; i++)); do
  a=$((TOTAL * i / PARTS)); b=$((TOTAL * (i + 1) / PARTS - 1))
  npx remotion render "$TMP/bundle" OfficeTwoCoins "$TMP/part$i.mp4" --frames="$a-$b" \
    --codec=h264 --crf=16 --pixel-format=yuv420p --color-space=bt709 --image-format=jpeg --jpeg-quality=95 \
    --gl=swangle --concurrency=1 --log=error "$@" &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
for ((i = 0; i < PARTS; i++)); do echo "file '$TMP/part$i.mp4'"; done > "$TMP/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy -an -r 60 -video_track_timescale 60000 "$OUT"
ffprobe -v error -count_frames -show_entries stream=width,height,r_frame_rate,nb_read_frames,pix_fmt,color_space -of compact "$OUT"
