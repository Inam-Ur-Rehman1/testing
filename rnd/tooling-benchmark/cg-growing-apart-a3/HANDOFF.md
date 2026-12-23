# Growing Apart

## December 23 revision for Dot 3

Use this revision for independent Gate 2. The wall plaque is gone. The original voice takes, mouth data, timing, script, TXT and JSON are unchanged. The music is CoachFlow Official.mp3, SHA-256 436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730. For rebuilding only, place it as official.mp3 alongside the takes and alignment model. The mix ducks under speech and fades out over the final 1.25 seconds.

The 360×640 review-only.mp4 passed full decode at 60 fps with the staged AAC intact. Check the new mix by ear and inspect the full-resolution export independently before delivery. Keep the old master in HOLD_A3_OFFICIAL_MUSIC. On PASS, reuse the matching held TXT and JSON by ID and deliver one revised MP4 last. Verify the trio in two person convo and log IDs and hashes. Never deliver the preview.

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
- Sound. Kokoro-82M US voices am_fenrir and am_michael. Official track with rain, a faint remembered knock and a fabric sound on contact. No drinks. Script, captions and Whisper agree on all 146 words across 18 turns. Minimum 374 ms turn buffer. AAC 256 kbps target, -14.02 LUFS and -4.24 dBTP. See preflight.json. Copy the AAC unchanged.
- Graphics and readability. Distinct silhouettes, hospital wristband, aligned word highlights, no external marks. Revised the split to keep “and kicked the bench” intact and adjusted the reach at the embrace. See proof.jpg and cards.jpg. Check the final video against these captions and the locked master.
- Gate 1 covers the 360×640 60 fps review and the source. Only the independent 1080×1920 Gate 2 render is eligible for delivery. No merge, workflow dispatch or additional uploads needed from Account 3.
- Final review-only.mp4 decoded fully, 4,080 frames, both streams start at zero and run 68 s, AAC packets identical to master. motion.jpg samples six consecutive frames around each turn, the tears and embrace. Never upload this preview.
- Gate 2 correction to 336126a. From 64.50 s Dad reaches below the jaw, making contact at the fabric cue and wrapping around the far shoulder. Review hug.jpg and recheck frame 3973 through the hold. Dialogue timing and script hashes unchanged, reviewed all 4,080 frames by decode and sampled the revised movement. Rerender the corrected picture once.
