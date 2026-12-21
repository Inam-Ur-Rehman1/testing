#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export XDG_CACHE_HOME="${TMPDIR:-/tmp}/a4-cache"
mkdir -p "$XDG_CACHE_HOME"
echo "export {joints} from '../../src/templates/viral/rig'" | npx --no-install esbuild --bundle --platform=node --loader=tsx --external:react --outfile=../a4-stage/joints.cjs
node scene.cjs | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s 1080x1920 -r 60 -i - -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 16 -preset veryfast -threads 3 picture-final.mp4
