# Growing Apart

Account 3 → Dot 3. Original father and teenage son dialogue inspired by the 67.57-second emotional arc of Dg8eOn-idso. The reference follows rejection, a hospital scare and reconnection. Here one conversation in recovery reveals two people on opposite sides of the same door. No reference footage or music used. The review copy is for inspection only.

## Gate 2

Work from this folder in a clean checkout. Requires Python 3, numpy, cairocffi, Pillow, Liberation fonts, FFmpeg with libx264 and Tesseract. Use the exact staged master.m4a. mix.flac is the lossless mix before limiting. Do not regenerate voices.

    sha256sum -c SHA256SUMS
    python3 film.py cg-growing-apart-a3.mp4
    python3 check.py cg-growing-apart-a3.mp4
    python3 ocr.py
    python3 scripts/gate1_dialogue_check.py script.json final-whisper.json

Generate final-whisper.json from the actual MP4 audio with a text or transcript field before the last command. Review all 4,080 frames and audio independently using Gate 2 and the eight-area matrix. Check full decode, BT.709 1080×1920 CFR60, AAC copy, sync, captions, levels, artifacts and phone readability. Log any failure with timestamp and evidence. Only on PASS and after checking duplicates, deliver matching TXT, JSON and MP4 directly to https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41 and post IDs, sizes and hashes in Section 5.

## Gate 1 review

- Story and staging. At 0–5.6 s the son asks for a squeeze. Their hands separate as he remembers turning away from a hug at the school gate. At 20.1 s he asks about the missed games. At 25.3 s Dad reveals he watched from the parking lot. His memory of two free throws breaks the tension. At 38.7–58.3 s both admit they waited at the same door. From 60.9 s the son asks for the hug. Dad leans in at 64.95 s. Their eyes close and the embrace holds through 68 s. Locked two-shot with no cuts.
- Sound. Kokoro-82M US voices am_fenrir and am_michael. Original piano and pad with rain, a faint remembered knock and a fabric sound on contact. No drinks. Full listening pass. Script, captions and Whisper agree on all 146 words across 18 turns. Minimum 374 ms turn buffer. AAC 256 kbps target, −13.99 LUFS and −4.45 dBTP. See preflight.json. Copy the AAC unchanged.
- Graphics and readability. Distinct silhouettes, hospital wristband, CoachFlow plaque, aligned word highlights, no external marks. Revised the split to keep “and kicked the bench” intact and adjusted the reach at the embrace. See proof.jpg and cards.jpg. Check the final video against these captions and the locked master.
- Gate 1 covers the 360×640 60 fps review and the source. Only the independent 1080×1920 Gate 2 render is eligible for delivery. No merge, workflow dispatch or additional uploads needed from Account 3.
- Final review-only.mp4 decoded fully, 4,080 frames, both streams start at zero and run 68 s, AAC packets identical to master. motion.jpg samples six consecutive frames around each turn, the tears and embrace. Never upload this preview.
- Gate 2 correction to 336126a. From 64.50 s Dad reaches below the jaw, making contact at the fabric cue and wrapping around the far shoulder. Review hug.jpg and recheck frame 3973 through the hold. Locked audio and script hashes unchanged, reviewed all 4,080 frames by decode and sampled the revised movement. Rerender the corrected picture once.
