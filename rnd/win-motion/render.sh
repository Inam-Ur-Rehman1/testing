#!/bin/bash
set -eu -o pipefail
cd "$(dirname "$0")"
mkdir -p ../../output
out=../../output/Win-stickman-stride.mp4
node test.cjs
ffmpeg -loglevel error -i ../../public/sfx/tap.mp3 -ac 1 -ar 48000 -f f32le - | node footsteps.cjs > ../../output/steps.f32
node preview.cjs 1080 movie | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgba -s 1080x1920 -r 60 -i pipe:0 -ss 12 -t 4 -i ../../public/audio/phonk-heavy-7.mp3 -i ../../public/sfx/air-whoosh.mp3 -f f32le -ar 48000 -ac 1 -i ../../output/steps.f32 -filter_complex "[1:a]volume=0.68,afade=t=in:d=0.06,afade=t=out:st=3.68:d=0.32[m];[2:a]adelay=2285:all=1,volume=0.42[w];[m][w][3:a]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-2:LRA=6,aresample=48000[mix]" -map 0:v -map '[mix]' -t 4 -c:v libx264 -threads 2 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k "$out"
ffmpeg -loglevel error -y -i "$out" -vf scale=540:-2:flags=lanczos -c:v libx264 -threads 2 -crf 20 -pix_fmt yuv420p -movflags +faststart -c:a copy ../../output/Win-phone.mp4
