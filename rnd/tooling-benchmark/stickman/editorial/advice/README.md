# Dad, What If I Freeze Again?

Account 5 • cg-son-asks-father-a5 • AdviceStudy • 1,140 frames

A son rehearses for an interview in a rainy living room. At frame 792 the
father becomes a still portrait. His last line is a memory, so the picture
does not lip-sync. The cup lift begins on frame 18 while the son talks.
The soft sip runs from frame 66 through 89.

## Main Account handoff

From the repository root, use this directory's entry.tsx and composition
AdviceStudy. Render frames 0 through 1139 at 1080×1920, 60 fps CFR with
SwiftShader via --gl=swangle and BT.709. The picture is silent. Mux the matching 48 kHz
stereo FLAC once, at time zero, to 256 kbps AAC. Check duration, dialogue, captions,
lip sync, loudness, picture and metadata again on the resulting MP4.

After final QC only, deliver the same-stem MP4, JSON and TXT together to
two person convo (1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41). Keep prior deliveries
and the five studies from PR #145 separate.

## Reproduction

The checked-in FLAC and sync.json belong together. To regenerate from this
directory with Kokoro ONNX, its vocab.json and kokoro-js voice banks, use
an empty output directory and the same ONNX model hash checked in score.py.

```sh
PYTHONPATH=../lamp python3 score.py "$ASSETS" "$OUTPUT"
```

Recheck the new mix and cues before replacing the pair. The score uses
NumPy, ONNX, ONNX Runtime and FFmpeg with rubberband.
FLAC SHA-256 `e07d0b33b1d084063298e818cb57b3424f383f4f55c5817084199c915e9ca90c`
