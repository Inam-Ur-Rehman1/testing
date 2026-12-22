# When I Heard My Dad in My Own Laugh

Account 4 • cg-dialogue-with-grief-a4 • 104 seconds • 6,240 frames

## Dot 4 render and review

Use a fresh output directory. This composition renders picture only. The stereo master already contains the listener's sip and mug contacts. Do not add another sound layer.

From the repository root with dependencies installed, run the following commands.

```bash
study=rnd/tooling-benchmark/stickman/editorial/grief
out=$(mktemp -d)
cp "$study/cg-dialogue-with-grief-a4.flac" "$out/"
node_modules/.bin/remotion render "$study/entry.tsx" GriefStudy "$out/picture.mp4" --codec=h264 --pixel-format=yuv420p --color-space=bt709 --crf=16
bash "$study/mux.sh" "$out"
```

Review the decoded file, captions, eye lines, mouth timing, cup contacts and sound independently. Check for duplicates and deliver the matching MP4, JSON and TXT only to [two person convo](https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41) after independent QC. No slot pin.

## Dialogue checks

The Option 7 scene reads locked.json and sync.json. To reproduce the dry track in this folder, use Python with NumPy, ONNX and ONNX Runtime. Set ASSETS to a writable directory containing the hash-checked k.onnx, vocab.json and node_modules/kokoro-js/voices. Use the checked-in phones.json or regenerate with node prepare.cjs and phonemizer after a new script lock.

```bash
python speech.py "$ASSETS"
python verify.py "$ASSETS" "$WHISPER_SMALL_EN"
python score.py "$ASSETS" "$OFFICIAL_MP3"
python master.py "$ASSETS"
```

OFFICIAL_MP3 points to [CoachFlow Official.mp3](https://drive.google.com/file/d/1JFxZPNEA_jUY_HnUP2XVjaRIKjb2Qlgi/view). The mixer checks its SHA-256 before use.

WHISPER_SMALL_EN points to a local faster-whisper small.en model directory. Verification requires faster-whisper and FFmpeg. Compare transcript.json to the script and captions before using any replacement master.

Run `python check_master.py` against the study FLAC before handoff. The locked start times index the original dry track. During scoring, spacing.py moves whole clips earlier in 400-sample frame increments, preserving every voiced sample and relative caption offset. timing.json provides the resulting picture and sound timeline, with a minimum 300 ms between turns and 1.5 s of music at the end.
