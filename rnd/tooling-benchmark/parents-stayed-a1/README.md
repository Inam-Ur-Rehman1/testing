# The Only Time My Parents Held Hands

Account 1 · cg-parents-stayed-a1 · [Reference](https://www.youtube.com/watch?v=DbgVrDBuKG8)

Two adults sit beneath the green lamp. A daughter remembers the dinner joke she never finished. The picture on the table separates as she describes tearing it. B takes one sip during A's fridge story. The score, ceramic contact and sip are generated locally. No reference video or music is included.

A uses Kokoro-82M af_heart and B uses am_michael, synthesized locally with kokoro-onnx v1.0 int8 model files, then tempo adjusted with FFmpeg. See the [license](../../../LICENSES/Kokoro-82M-Apache-2.0.txt). The script and caption pages are in this folder. Word highlights are estimated within measured stem durations. Review sync against the actual voice.

## Verify from the repository root

Use installed repo dependencies, FFmpeg and Python with faster-whisper small.en available locally.

```sh
dir=rnd/tooling-benchmark/parents-stayed-a1
python3 scripts/dialogue-gates.py pretts "$dir/script.json"
node "$dir/check.mjs"
npx --no-install tsc -p "$dir"
python3 "$dir/fixture.py" > /tmp/cg-parents-stayed-a1.json
python3 scripts/dialogue-gates.py lock /tmp/cg-parents-stayed-a1.json
python3 scripts/dialogue-gates.py diff /tmp/cg-parents-stayed-a1.json
```

## Single render for Dot 1

After the checks pass and confirming no existing render, use a fresh output directory.

```sh
python3 "$dir/master.py" output/parents-stayed-a1
python3 scripts/dialogue-gates.py diff /tmp/cg-parents-stayed-a1.json --master output/parents-stayed-a1/for-dot-1/cg-parents-stayed-a1.mp4
```

Inspect the review sheets, listen to the full track and complete independent QC before delivery. The builder writes checksums and local MP4, JSON and TXT files. It never publishes.
