# Study with Haters — private QA preview (removed in the next commit)
`part00a` = the first 32 bytes as hex; `part00`…`part05` = the rest, in order.
Rebuild: `python3 -c "import sys;sys.stdout.buffer.write(bytes.fromhex(open('part00a').read()))" > s.mp4 && cat part00 part01 part02 part03 part04 part05 >> s.mp4 && sha256sum s.mp4`
Expected MP4 SHA-256: efc7c560a23db684a9b547995ac0a002c5f4ffe7e314ff667d5f1065ea47b274 (47.600 s, 2,856 frames, 1080x1920 CFR 60, h264 + aac)
`study-proof-frames.png` = the 3 proof frames (F0 equal start · 10.9 s same hit, different choice · 17.2 s stack intercepts · 26.0 s A+).
