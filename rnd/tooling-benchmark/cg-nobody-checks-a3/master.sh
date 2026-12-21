set -eu
python3 mix.py "$1" > "$1/align.log"
ffmpeg -y -v error -i "$1/mix.wav" -af "alimiter=limit=0.29:attack=5:release=80:level=false:latency=1,volume=5.60dB" -c:a aac -b:a 224k master.m4a
ffmpeg -nostats -i master.m4a -af loudnorm=print_format=json -f null - 2>&1|grep input_
