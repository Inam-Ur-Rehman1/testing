#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
export PIXELS="$temp/pixels.so"
g++ -Ofast -std=c++17 -shared -fPIC pixels.cpp -o "$PIXELS"
part() {
  node film.cjs 1080 stream "$1" "$2" | ffmpeg -nostdin -y -v error -f rawvideo -pix_fmt rgb24 -s 1080x1920 -framerate 60 -i - -an -vf scale=out_color_matrix=bt709 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 2 -preset veryfast -crf 18 -pix_fmt yuv420p -g 60 "$3"
  test "$(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 "$3")" = "$(($2-$1))"
}
if [ "$#" = 3 ]; then part "$@";exit;fi
part 0 2500 "$temp/film.mp4"
ffmpeg -nostdin -v error -y -i "$temp/film.mp4" -c copy -movflags +faststart ../../public/race/cycling261-3d.mp4
