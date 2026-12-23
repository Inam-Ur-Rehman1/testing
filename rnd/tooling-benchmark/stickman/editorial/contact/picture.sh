#!/usr/bin/env bash
set -euo pipefail
# One optical push toward the lantern, then pull back as the friends make plans.
out=${1:?output directory}
z='(0.065-0.065*cos(2*PI*in/7200))'
x="W*0.5*$z"
y="H*0.49*$z"
ffmpeg -v error -n -framerate 60 -loop 1 -i 06.jpg -frames:v 7200 \
 -vf "scale=1080:1920:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,perspective=eval=frame:x0=$x:y0=$y:x1=W-$x:y1=$y:x2=$x:y2=H-H*0.51*$z:x3=W-$x:y3=H-H*0.51*$z" \
 -c:v libx264 -preset veryfast -crf 16 -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$out/picture.mp4"
