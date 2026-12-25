# Lane Four · Account 1 → Dot 1

An old swimming course after the races have stopped. The results sheet passes from the friend who always read it aloud to the friend who can finally read it himself. The two men and boat come from [scene 01](https://drive.google.com/file/d/1_IiYoG2b8WOHo1fk-7f11V8hYyDvn-VB/view). No caption or brand layer. The locked text is for dialogue QA only. The shared lock generator uses generic gesture labels. Use lake.cjs and the timed dialogue for actual staging.

## Independent review

Run from Testing root with Node 22+, Python 3.12, FFmpeg, NumPy and faster-whisper. Supply the [official MP3](https://drive.google.com/file/d/1JFxZPNEA_jUY_HnUP2XVjaRIKjb2Qlgi/view) unchanged. The mixer verifies its digest. Use a fresh local output path and check for an existing master first.

```sh
set -eu
D=rnd/tooling-benchmark/lane-four-a1
ID=cg-lane-four-a1
export OFFICIAL="/absolute/path/to/CoachFlow Official.mp3"
WORK=$(mktemp -d)
npm install --prefix "$WORK" --no-audit --no-fund @napi-rs/canvas@0.1.80
export NODE_PATH="$WORK/node_modules"
python3 "$D/fixture.py" > "$WORK/$ID.json"
python3 scripts/dialogue-gates.py pretts "$D/script.json"
python3 scripts/dialogue-gates.py lock "$WORK/$ID.json"
git diff --exit-code -- "config/locked/$ID.json"
python3 scripts/dialogue-gates.py diff "$WORK/$ID.json"
python3 scripts/gate1_dialogue_check.py "config/locked/$ID.json" "docs/qa/$ID-whisper.json"
```

Only after the independent small.en diff clears, run the full render once in that same shell.

```sh
python3 "$D/master.py" "$WORK/master"
python3 scripts/gate1_dialogue_check.py "config/locked/$ID.json" --mp4 "$WORK/master/for-dot-1/$ID.mp4"
```

Inspect review/ under master including handoffs, probe and checksums. Confirm the sip, return, paper transfer and last word by ear and eye. Hold delivery on any failed gate. No upload or publication code is included.

## Local evidence

- Lock passed for 24 turns, 265 words, 147.6 spoken wpm and 120 s. Metadata and social text checks passed.
- Per-clip Whisper tiny scored 267/269 (99.26%) in gate1_dialogue_check.py. Replayed turns 10 and 16 and heard “liked” and “What slow voice?” as scripted. The unedited transcript is in whisper-tiny.json. The small.en download failed with HTTP 403, so Stage 3.5 remains open.
- AAC 48 kHz, 120.000 s, −14.03 LUFS, −2.61 dBTP. Local audio SHA-256 1a83f81e2e503ed1d6b2c9bacccbbe1e1e107606278b71b4469d18ef1871a072.
- Inspected opening, sip and paper stills. Decoded a 90-frame 1080×1920 60 fps smoke test. Full MP4 and delivery remain with Dot 1.
