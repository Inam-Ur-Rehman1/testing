#!/bin/bash
set -eu -o pipefail
cd "$(dirname "$0")"
mkdir -p ../../output
out=../../output/Win-stickman-preview.mp4
node preview.cjs 720 movie | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgba -s 720x1280 -r 60 -i pipe:0 -ss 12 -t 4 -i ../../public/audio/phonk-heavy-7.mp3 -i ../../public/sfx/air-whoosh.mp3 -i ../../public/sfx/tap.mp3 -filter_complex "[1:a]volume=0.68,afade=t=in:d=0.06,afade=t=out:st=3.68:d=0.32[m];[2:a]adelay=2000:all=1,volume=0.42[w];[3:a]atrim=end=0.12,apad=whole_dur=0.298,aresample=48000,aloop=loop=13:size=14304,volume=0.23,adelay=280:all=1[feet];[m][w][feet]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-2:LRA=6,aresample=48000[mix]" -map 0:v -map '[mix]' -t 4 -c:v libx264 -threads 2 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k "$out"
ffmpeg -loglevel error -y -i "$out" -filter_complex "fps=15,scale=288:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" -loop 0 ../../output/Win-stickman.gif
ffmpeg -loglevel error -y -ss 0.135 -i "$out" -frames:v 1 -vf scale=432:768 ../../output/Win-first-look.png
