#!/usr/bin/env bash
set -euo pipefail
d=${1:?audio workspace}
python bed.py "$d/speech.npy" "${2:?approved music path}" |
 ffmpeg -v error -n -f f32le -ar 48000 -ac 2 -i - -af 'loudnorm=I=-14:TP=-2.5:LRA=10,volume=0.56dB,alimiter=limit=0.752:level=false:latency=true' -ar 48000 -sample_fmt s32 -c:a flac cg-emergency-contact-a4.flac
