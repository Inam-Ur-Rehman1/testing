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
PYTHONPATH=../lamp python3 score.py "$ASSETS" "$OUTPUT" "$OFFICIAL_MP3"
```

Recheck the new mix and cues before replacing the pair. The score uses
NumPy, ONNX, ONNX Runtime and FFmpeg with rubberband.
FLAC SHA-256 `fcbd0cd2efa4b43a381a3bdf3e97e424d96d08e6c9866e6fa47bd7526d4e5b5e`

For the existing #150 picture use -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k.
Only the new FLAC supplies audio. Discard the earlier soundtrack entirely.
The reference input is CoachFlow Official.mp3, verified by official.py.
