# Everybody Feels Weird Some Days

## December 23 revision for Dot 3

Use this revision for independent Gate 2. The wall plaque is gone. The original voice takes, mouth data, timing, script, TXT and JSON are unchanged. The music is CoachFlow Official.mp3, SHA-256 436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730. For rebuilding only, place it as official.mp3 alongside the takes and alignment model. The mix ducks under speech and fades out over the final 1.25 seconds.

The 360×640 review-only.mp4 passed full decode at 60 fps with the staged AAC intact. Check the new mix by ear and inspect the full-resolution export independently before delivery. Keep the old master in HOLD_A3_OFFICIAL_MUSIC. On PASS, reuse the matching held TXT and JSON by ID and deliver one revised MP4 last. Verify the trio in two person convo and log IDs and hashes. Never deliver the preview.

Account 3 → Dot 3. One original 26.5 s conversation. DKFGlYhgCb6 runs 26.29 s and builds from isolation through reassurance to shared play. No source footage, song, characters or logos used. Here, two friends try to rehearse how to look happy before a party. The quiet choice to stay together gives them something to smile about.

## Gate 2

Work from this folder in a clean checkout. Requires Python 3, numpy, cairocffi, Pillow, Liberation fonts, FFmpeg with libx264 and Tesseract. Use the exact staged master.m4a. mix.flac is the lossless mix before limiting. Do not regenerate voices.

    sha256sum -c SHA256SUMS
    python3 film.py cg-feels-weird-some-days-a3.mp4
    python3 check.py cg-feels-weird-some-days-a3.mp4
    python3 ocr.py
    python3 scripts/gate1_dialogue_check.py script.json final-whisper.json

Generate final-whisper.json from the actual MP4 audio with a text or transcript field before the last command. Review all 1,590 frames and audio independently using Gate 2 and the eight-area matrix. Check full decode, BT.709 1080×1920 CFR60, AAC copy, sync, captions, levels, artifacts and phone readability. Log any failure with timestamp and evidence. Only on PASS and after checking duplicates, deliver matching TXT, JSON and MP4 directly to https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41 and post IDs, sizes and hashes in Section 5.

## Gate 1 review

- Script and acting. Ten alternating turns on one rain-shelter bench. At 0–5.2 A strains to smile. At 5.2–14.1 his face drops as he admits he feels strange. B reassures him and admits rehearsing his own laugh at 14.1. The gap closes at 20.45–21.71. Their smiles arrive separately at 24.94 and 25.20. No cuts, flashes, unsafe actions or abrupt volume shifts.
- Audio. Local Kokoro-82M (Apache-2.0), am_fenrir and am_michael. Official track with rain, no drink props or sip cues. Exact 58-word Whisper match including normalized twenty. 131 wpm, minimum 366 ms turn buffer, 1.55 s music tail. See preflight.json. AAC 256 kbps target, -14.00 LUFS and -4.45 dBTP.
- Accessibility and graphics. English word highlighting with aligned voice envelope. During preview split at 16.13 s moved earlier to keep “twenty minutes” together. Review proof.jpg and cards.jpg. No private information, embedded links, stock imagery, sponsor marks, religious or alcohol references. Unbranded scene and matching social metadata. Single English track.
