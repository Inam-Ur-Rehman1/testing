# Why People Go Quiet Once You Stop Helping

Account 4 • cg-phone-only-rings-a4 • 90 seconds at 60 fps

The 89.95-second DhLtBZiz-4w reference stays on two people under a lamp.
The brief numbers 22 exchanges. The second birthday question starts at
24.4 seconds to leave 1.6 seconds for a natural response. A's palm folds
in on the dentist joke. Watch the single tear at 35.3–37 seconds, the
second withdrawal at 58 seconds and the answering gesture at 75 seconds.

## Reproduce the master

From this directory after npm ci, with Node 24, FFmpeg, Python 3,
Pillow and DejaVu Sans Bold installed, run

```sh
dir=$(mktemp -d)
npm install --prefix "$dir" --ignore-scripts @resvg/resvg-js@2.6.2
python verify.py
cp cg-phone-only-rings-a4.flac "$dir/"
bash ../honest/encode.sh "$dir"
bash mux.sh "$dir"
```

The shared encoder loads render.cjs from this directory. The picture
uses the lamp dialogue timeline, the Honest room and a performance
adapted for this script. The companion JSON names the final MP4.
This standalone design has no rotation pin. Dot 4 reviews the exact master.

The original score uses felt piano and pad. Dialogue uses Kokoro Onyx
and Liam. See docs/voice-attribution.md and LICENSES/Kokoro-82M-Apache-2.0.txt.
To regenerate, prepare the external assets as described in ../lamp/HANDOFF.md.
Use the committed phones.json or generate it with prepare.cjs and phonemizer
1.2.1. Run speech.py, score.py and master.py in order, each with the absolute
asset directory as its argument. Pair sync.json with the corresponding FLAC.
