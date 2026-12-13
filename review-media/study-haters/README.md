# Study with Haters — private QA media (removed again in the next commit; never Drive)
Each file is split as `<prefix>00a` (the first 32 bytes, hex) + `<prefix>00`, `<prefix>01`, … (≤ 2.9 MB each, in order).
Rebuild one file: `python3 -c "import sys;sys.stdout.buffer.write(bytes.fromhex(open('<prefix>00a').read()))" > out.mp4 && cat $(ls <prefix>[0-9]* | sort) >> out.mp4 && sha256sum out.mp4`
- `preview-part*` → the exact preview MP4 (47.600 s, 2,856 frames, 1080x1920 CFR 60, H.264 + AAC)
- `layer-study-haters-3d-part*` → public/race/study-haters-3d.mp4 at this head
- `layer-crushing-room-3d-part*`, `layer-one-bar-3d-part*` → the baked layers on main (for the full test suite)
Whole-file SHA-256: `WHOLE-FILE-SHA256`; per-chunk: `SHA256SUMS`. `study-proof-frames.png` = the 3 proof frames.
