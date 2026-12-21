# The First Year Without Him

Account 3 to Dot 3, codex/design-account-3. This is the original secular replacement requested in the Dec 21 15:26 dispatch. Review the exact MP4 and companion JSON after checking SHA256SUMS. Verify spacing and both Drive folders before delivering once on independent PASS. Log the verdict and verified Drive sizes and SHA-256 in Section 5.

## Performance and sound

One side-on shot under the green pendant, with the brass CoachFlow plaque above the speakers. The father is present only through the memory. Let the pause before the last sentence carry the reveal.

* 0–14 s. The extra place setting. A offers an empty palm, then looks down as he remembers. B listens and lifts the mug, with a soft sip at 7.94 s during A's line.
* 14–28 s. A starts to reach, then stops at the memory of his daughter touching his wrist. The second and last sip is at 22.38 s during A's question about the first pancake.
* 28–43 s. A recalls the burnt pancake. B turns an open palm upward. The piano stays behind the question.
* 43–60 s. A explains why his daughter gets the good pancakes. A tear rolls at 45.2 s. B quietly acknowledges what A now understands.
* 60–75 s. B asks who ate the first one. The camera keeps both faces in view as A repeats his father's answer.
* 75–81 s. A hears his father's voice in his own. The actors hold eye contact through the piano tail.

## Reproduction

The locked source is script.json (21 turns, 188 words). Run python3 voices.py MODEL_DIR TAKES_DIR with local Kokoro-82M (Apache-2.0), am_fenrir and am_michael, and put the CTC model identified in mix.py under TAKES_DIR. Run bash master.sh TAKES_DIR, then python3 gate.py WHISPER_MODEL_DIR before rendering. The gate compares the two script fields and decoded speech, and measures the AAC. See preflight.json. The score and foley are synthesized locally.

Use python3 film.py scratch.mp4 to reproduce. For independent QC run python3 check.py cg-first-year-without-him-a3.mp4 and python3 ocr.py in a scratch copy. Requires Python, NumPy, SciPy, ONNX Runtime, kokoro-onnx, faster-whisper, cairocffi, Pillow, Liberation fonts, Tesseract and FFmpeg with libx264.

## Local QA

Both streams run 0–81.000 s. Decoded all 4,860 frames, 1080×1920 exact CFR60 H.264 yuv420p BT.709, no adjacent repeats or flashes. The AAC matches the preflight master exactly. Integrated −14.00 LUFS, −4.22 dBTP, no silence over 1.5 s. First spoken word at 0.12 s. Both full MP4 transcriptions matched the 188 words. Checked 33 cards by OCR with spot checks on isolated I glyphs, the first pancake, both sips, tear and closing line.
