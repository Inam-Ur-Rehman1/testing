# The Christmas We Finally Said Dad’s Name

Account 4 • cg-first-christmas-a4 • 108 seconds • 6,480 frames

The reference DhGPo-rxSw6 is 107.77 seconds at 30 fps. The new dialogue
moves from the chair (0 s) to the family noise (11 s), Sartre’s café
(28 s), Dad falling asleep (42 s), avoiding his name (49.5 s), shared grief
(66 s) and the invitation to tell his story (87 s). At 97 seconds both
friends soften as the speaker remembers the snoring. The last question
leaves space for the viewer’s own memory.

The shot uses the shared lamp timeline and the Honest room. The actor
performance, caption pages and score follow the new dialogue. Kokoro Onyx
and Liam provide the voices. See docs/voice-attribution.md and
LICENSES/Kokoro-82M-Apache-2.0.txt. No source audio or images are embedded.

## Render

After npm ci, use Node 24, Python 3 with Pillow, FFmpeg and DejaVu Sans Bold.
Run from this directory. The common encoder bundles the local render.cjs.

```sh
dir=$(mktemp -d)
npm install --prefix "$dir" --ignore-scripts @resvg/resvg-js@2.6.2
python verify.py
cp cg-first-christmas-a4.flac "$dir/"
bash ../honest/encode.sh "$dir"
bash mux.sh "$dir"
```

For speech regeneration only, follow ../lamp/HANDOFF.md for external
Kokoro assets. Use phones.json or rebuild with prepare.cjs and phonemizer
1.2.1. Run speech.py, score.py and master.py in order with that asset
directory as the argument. Keep the new sync.json and FLAC together.
Dot 4 reviews the exact MP4 and companion JSON. No production pin is assigned.
