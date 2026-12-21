set -eu
python3 score.py "$1"
ffmpeg -v error -y -i "$1/score.wav" -af 'alimiter=limit=0.29:attack=5:release=80:level=false:latency=1,volume=9.77dB' -ac 2 -c:a aac -b:a 224k master.m4a
ffmpeg -nostats -i master.m4a -af loudnorm=print_format=json -f null - 2>&1|grep input_
