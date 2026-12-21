#!/usr/bin/env bash
set -euo pipefail
dir=${1:?absolute work directory required}
shift
root=$(git rev-parse --show-toplevel)
"$root/node_modules/.bin/esbuild" render.cjs --bundle --platform=node --external:@resvg/resvg-js --outfile="$dir/render.cjs"
test ! -e "$dir/set.png" || mv "$dir/set.png" "$dir/set.previous.png"
mkfifo "$dir/frames.pipe"
trap 'unlink "$dir/frames.pipe"' EXIT
node "$dir/render.cjs" "$dir" "$@" > "$dir/frames.pipe" &
pid=$!
exec 4<"$dir/frames.pipe"
while [[ ! -s "$dir/set.png" ]]; do kill -0 "$pid"; sleep 0.2; done
ffmpeg -y -hide_banner -loglevel error -stats -filter_complex_threads 2 -framerate 60 -i "$dir/set.png" -f rawvideo -pixel_format rgba -video_size 960x880 -framerate 60 -i pipe:4 -filter_complex "[0:v]loop=loop=-1:size=1:start=0,setpts=N/(60*TB)[bg];[bg][1:v]overlay=10:520:shortest=1:format=rgb,scale=out_color_matrix=bt709,format=yuv420p" -c:v libx264 -threads 3 -preset veryfast -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$dir/picture.mp4"
wait "$pid"
