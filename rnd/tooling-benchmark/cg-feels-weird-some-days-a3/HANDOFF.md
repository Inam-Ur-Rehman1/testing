# Everybody Feels Weird Some Days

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
- Audio. Local Kokoro-82M (Apache-2.0), am_fenrir and am_michael. Original synthesized piano, pad and rain, no drink props or sip cues. Full listening pass and exact 58-word Whisper match including normalized twenty. 131 wpm, minimum 366 ms turn buffer, 1.55 s music tail. See preflight.json. AAC 256 kbps target, −14.02 LUFS, −4.51 dBTP.
- Accessibility and graphics. English word highlighting with aligned voice envelope. During preview split at 16.13 s moved earlier to keep “twenty minutes” together. Review proof.jpg and cards.jpg. No private information, embedded links, stock imagery, sponsor marks, religious or alcohol references. CoachFlow plaque and matching social metadata. Single English track.
