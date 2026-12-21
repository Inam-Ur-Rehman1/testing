# I Lost My Job. Dad Kept My Old Sheets.

Account 4 • cg-parents-fighting-a4 • 146 seconds • 8,760 frames

The DhD6oxOIGBo reference is 145.75 seconds at 24 fps. The two friends
stay under the lamp. The speaker draws back at the layoff (13 s) and
the midnight argument (37 s), then describes hiding under a pillow (46 s).
Dad texts from downstairs (58 s). The sheets come up at 70.5 seconds,
followed by the breakfast invitation at 85.3 seconds. The speaker is
still on the stairs at 100 seconds. He admits his fear of coming back
empty-handed, looks up at his friend, then nods before the audience question.

The shot reuses the shared lamp timeline and Honest room. The piano,
pad, gesture timing and dialogue are specific to this cut. Kokoro Onyx
and Liam provide the voices. See docs/voice-attribution.md and
LICENSES/Kokoro-82M-Apache-2.0.txt. No reference media is embedded.

## Render

After npm ci, use Node 24, Python 3 with Pillow, FFmpeg and DejaVu Sans Bold.
Run from this directory. The shared encoder bundles the local render.cjs.

```sh
dir=$(mktemp -d)
npm install --prefix "$dir" --ignore-scripts @resvg/resvg-js@2.6.2
python verify.py
cp cg-parents-fighting-a4.flac "$dir/"
bash ../honest/encode.sh "$dir"
bash mux.sh "$dir"
```

For regeneration, follow ../lamp/HANDOFF.md for external Kokoro assets.
Use phones.json or rebuild with prepare.cjs and phonemizer 1.2.1.
Run speech.py, score.py and master.py in order with the asset directory
as the argument. Keep sync.json paired with the resulting FLAC.
Dot 4 reviews the exact MP4 and JSON. No production pin is assigned.
