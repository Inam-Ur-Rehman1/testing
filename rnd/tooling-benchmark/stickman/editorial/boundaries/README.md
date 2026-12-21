# Why I Apologize Just to End the Silence

Account 4 • cg-always-sorry-first-a4 • 110 seconds • 6,600 frames

The DhBxcHCIaN8 reference runs 109.50 seconds at 30 fps. The speaker
opens with a question about apologizing first. The friends distinguish
peace from quiet at 20–33 seconds. The speaker pulls inward at the fear
of abandonment, then practices letting the other person answer. At 94 s
the speaker straightens. The listener begins to mirror the gesture and
head angle as the speaker looks down. The last line belongs to the speaker.

The shot uses the shared lamp timeline and Honest room. Kokoro Onyx and
Liam supply the two voices over a new piano and pad arrangement. See
docs/voice-attribution.md and LICENSES/Kokoro-82M-Apache-2.0.txt.
No reference media is embedded.

## Render

After npm ci, use Node 24, Python 3 with Pillow, FFmpeg and DejaVu Sans Bold.
Run from this directory. The shared encoder bundles the local render.cjs.

```sh
dir=$(mktemp -d)
npm install --prefix "$dir" --ignore-scripts @resvg/resvg-js@2.6.2
python verify.py
cp cg-always-sorry-first-a4.flac "$dir/"
bash ../honest/encode.sh "$dir"
bash mux.sh "$dir"
```

For regeneration follow ../lamp/HANDOFF.md for external Kokoro assets.
Use phones.json or rebuild with prepare.cjs and phonemizer 1.2.1.
Run speech.py, score.py and master.py in order with the asset directory
as the argument. Keep sync.json with the matching FLAC. Dot 4 reviews
the exact MP4 and its JSON. No production slot is assigned.
