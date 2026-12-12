#!/usr/bin/env bash
# Bakes One Bar's full-3D scene (rnd-one-bar, OneBar3D.tsx) to the opaque layer the production scene plays frame-for-frame
# (public/race/one-bar-3d.mp4, 1080×1920, CFR 60, 3,000 frames). WebGL runs only here (SwiftShader via --gl=swangle);
# production only reads the baked file. Re-run after changing any pose, beat or prop in src/templates/race/OneBar.tsx so the
# layer and the flat counter cards / bubbles stay in step.
set -euo pipefail
cd "$(dirname "$0")/../.."
npx remotion render rnd/tooling-benchmark/index.ts rnd-one-bar public/race/one-bar-3d.mp4 \
  --codec=h264 --crf=14 --pixel-format=yuv420p --color-space=bt709 --image-format=jpeg --jpeg-quality=95 --gl=swangle --log=error
ffprobe -v error -count_frames -show_entries stream=width,height,r_frame_rate,nb_read_frames -of compact public/race/one-bar-3d.mp4
