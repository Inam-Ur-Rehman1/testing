# My Inner Voice Rejected Me Before They Could

Account 3 to Dot 3. DFDhPIBPLt5 runs 53.87 s. The reference moves from perceived failure through a challenge by the inner voice to a dry joke. This original version makes self-rejection visible in an unsent application. No source media reused.

## Render once

In a scratch checkout of this folder, verify with `sha256sum -c SHA256SUMS`. Use Python 3, cairocffi, numpy, Pillow, Liberation fonts, FFmpeg with libx264 and Tesseract. Use the staged AAC unchanged.

    python3 film.py cg-inner-voice-a3.mp4
    python3 check.py cg-inner-voice-a3.mp4
    python3 ocr.py

Review the complete export independently including any flagged frames and OCR mismatches. Log fixes or PASS in Section 5. After PASS search for duplicates and deliver exactly the matching TXT, JSON and MP4 to https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41 only. Record parent, sizes, SHA-256 and file links. No uploader changes.

## Builder review

1. Listened through both US Kokoro-82M voices (am_fenrir and am_michael, Apache-2.0). PR #142 pre-TTS passed. Locked script.json drives both tracks. Stage 3.5 Whisper matches all 131 words, 145.56 wpm. See preflight.json.
2. Checked all 21 cards in cards.png for text, margins and speaker timing against timing.json. English only.
3. Mouth animation samples the voice envelope every frame and alternates with the locked speaker. Minimum inter-turn buffer 356 ms. Verify final lip sync on export.
4. AAC stereo 54 s, −13.99 LUFS, −4.47 dBTP, no dead silence over 1.5 s. Original piano, pad, breath accents and two-note send cue.
5. Reviewed 20 stills in proof.jpg. Fixed two-shot under a basement lamp. No cups or drinks. At 0–15.8 s he claims rejection and avoids eye contact. At 15.8–23.36 s pressure builds. MAIL changes to DRAFT at the salutation. At 26.6–41.2 s his excuse collapses. The other speaker identifies himself at 41.2 s. At 49.57 s the tap turns DRAFT into SENT with a chime. Hold the smile through 54 s. Full 3240-frame decode, color and artifact checks belong to Dot 3 after encode.
6. Title, description, tags and pinned question match the social TXT. Target H.264 1080×1920 yuv420p BT.709 CFR60 with AAC copied.
7. Fixed the noun pronunciation at 18 s by rewriting to “cover letter” and the 49.26 s ASR homophone by recording “I sent it.” Rechecked both in the full master. Builder preflight passed. Final MP4 sign-off pending Dot 3.
