# Tell One Person One Honest Thing

Account 4 • cg-nobody-checks-a4 • 104 seconds

The first time he hears “How are you doing?” he draws his hand back and looks away. The second time he opens his hand. His friend answers with a nod. The shot stays wide and still so the change reads without a cut. Check the first answer at 4 seconds, the confession at 31, the repeated question at 91, the second tear at 95 and the nod at 100.

## Review master

Use the attached FLAC at frame zero with the 6,240-frame picture. Its SHA-256 is 7274d98eed801a5620d843a6098c6b582ccce5613429632d8a3506348402ffd0. The companion JSON names the final MP4. Check both delivery folders for that exact basename before any delivery. This standalone design does not use production rotation or a slot pin.

The renderer reuses the approved lamp timeline and script, with new phoneme timing for the Onyx and Liam performances. The local piano and pad arrangement grows over the final 30 seconds. No reference audio is included.

From a clean checkout with npm ci, Node 24, FFmpeg, Python 3 and DejaVu Sans Bold installed, run in this directory with a fresh external temp directory.

```sh
dir=$(mktemp -d)
npm install --prefix "$dir" --ignore-scripts @resvg/resvg-js@2.6.2
cp cg-nobody-checks-a4.flac "$dir/"
bash encode.sh "$dir"
bash mux.sh "$dir"
```

For a silent Remotion preview use HonestStudy in entry.tsx. For audio regeneration follow the Kokoro asset instructions in ../lamp/HANDOFF.md. Run speech.py, score.py and master.py from this directory with the absolute asset folder as each script's argument. Keep generated sync.json paired with the resulting FLAC. Recheck timing and levels if either changes.
