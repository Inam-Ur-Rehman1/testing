#!/usr/bin/env bash
# Bakes S01E10 Parkinson's Timer's 3D scene (Parkinson.tsx) to the opaque picture the production kit plays
# frame-for-frame (public/race/cg-parkinsons-timer.mp4, 1080×1920, CFR 60, 3,360 frames). WebGL runs only here
# (SwiftShader via --gl=swangle); production only reads the baked file. Concurrency 1: with 2+ tabs SwiftShader returned
# tiled frames in ~10 % of the shots (checked Dec 17).
set -euo pipefail
cd "$(dirname "$0")/../.."
npx remotion render rnd/tooling-benchmark/Parkinson.tsx Parkinson public/race/cg-parkinsons-timer.mp4 \
  --codec=h264 --crf=16 --pixel-format=yuv420p --color-space=bt709 --image-format=jpeg --jpeg-quality=95 --gl=swangle --concurrency=1 --log=error "$@"
ffprobe -v error -count_frames -show_entries stream=width,height,r_frame_rate,nb_read_frames -of compact public/race/cg-parkinsons-timer.mp4
