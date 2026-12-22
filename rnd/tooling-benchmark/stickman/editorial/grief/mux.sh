#!/usr/bin/env bash
set -euo pipefail
cd "${1:?work directory}"
slug=cg-dialogue-with-grief-a4
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 picture.mp4)" = 6240
ffmpeg -nostdin -v error -i picture.mp4 -i "$slug.flac" -map 0:v -map 1:a -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -n "$slug.mp4"
ffmpeg -v error -xerror -i "$slug.mp4" -map 0:v -map 0:a -f null -
ffmpeg -nostats -i "$slug.mp4" -vf "blackdetect=d=0.05,freezedetect=n=-60dB:d=1.5" -af "loudnorm=I=-14:TP=-2:LRA=10:print_format=json" -f null - 2>measure.log
ffprobe -v error -show_streams -of json "$slug.mp4" > streams.json
ffprobe -v error -select_streams v -show_entries packet=pts -of csv=p=0 "$slug.mp4" > timestamps
python - <<'PY'
import json
from fractions import Fraction
from pathlib import Path
v,a=json.load(open('streams.json'))['streams']
assert (v['width'],v['height'],v['pix_fmt'],v['codec_name'])==(1080,1920,'yuv420p','h264')
assert all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries'])
assert (a['codec_name'],a['channels'],a['sample_rate'])==('aac',2,'48000')
assert all(float(s['start_time'])==0 and float(s['duration'])==104 for s in [v,a])
assert sorted(int(t)*Fraction(v['time_base'])*60 for t in open('timestamps'))==list(range(6240))
log=Path('measure.log').read_text()
assert 'black_start:' not in log and 'freeze_start:' not in log
m=json.loads(log[log.rindex('{'):log.rindex('}')+1])
print(m)
assert abs(float(m['input_i'])+14)<=.1 and float(m['input_tp'])<=-2
PY
sha256sum "$slug.mp4"
