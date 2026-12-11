#!/usr/bin/env bash
# Bakes Trust Boulder's 3D rock (rnd-trust-rock, TrustRock3D.tsx) to the transparent VP9 layer the production scene plays.
# WebGL runs only here (SwiftShader via --gl=swangle); production only reads the baked file. Re-run after changing the rock's
# path (rockAt / ROCK_PTS in src/templates/race/TrustBoulder.tsx) so the layer stays frame-for-frame with the scene.
set -euo pipefail
cd "$(dirname "$0")/../.."
npx remotion render rnd/tooling-benchmark/index.ts rnd-trust-rock public/race/trust-rock-3d.webm \
  --codec=vp9 --image-format=png --pixel-format=yuva420p --gl=swangle --crf=30 --log=error
ffprobe -v error -count_frames -show_entries stream=width,height,r_frame_rate,nb_read_frames:stream_tags=alpha_mode \
  -of compact public/race/trust-rock-3d.webm
