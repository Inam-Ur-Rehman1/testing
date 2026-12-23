# Eleven Seconds of Silence

Account 3 to Dot 3. Original dialogue and setting for two person convo. No overlap found in the brief or local scripts for this school radio recording, the teacher's interruption or the transmitter booth. Check current cross-channel assignments before release.

Two old friends listen to the first time one tried to say his name on air. He thought the silence was a mistake. His friend had cut the teacher asking him to switch off the microphone. Now he wants to hear the silence again.

## Picture and sound

The outline mask comes from the exact two men in approved scene 02 (identity.jpg). The room, mountain skyline, city lights, aerial, console, recorder and animated weather are original. Keep the poses fixed, with no text or facial detail. The camera moves closer through the confession, holds for the teacher's line at 33.16 s and eases out as the speaker asks for a replay. The reels accelerate during rewind and settle into the music tail. No edits, captions or signage.

Kokoro-82M US voices am_fenrir and am_michael, 17 alternating lines. Official music SHA-256 436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730. Use master.m4a directly. Stage 2.5 and pronunciation gates passed, then turn two was rewritten and the gates rerun before revoicing. Stage 3.5 Whisper matched 112 words including normalized eleven. Minimum actual gap 0.433 s. AAC −14.01 LUFS, −4.42 dBTP. No dead silence above 1.5 s. Gate 1 decoded all 3,300 frames of review-only.mp4, verified exact audio packets, zero repeated or black frames, and inspected the framing in proof.jpg. The preview is 360×640 only.

## Independent Gate 2

Use Python with cairocffi, Pillow and NumPy, plus FFmpeg with libx264. In a clean checkout of this folder run

    sha256sum -c SHA256SUMS
    python3 film.py cg-eleven-seconds-a3.mp4
    python3 check.py cg-eleven-seconds-a3.mp4
    python3 scripts/gate1_dialogue_check.py script.json final-whisper.json

Generate final-whisper.json independently from the final MP4 before the last command. Verify full HD BT.709 60 fps, mix and speech by ear, pacing, no clipped outlines or captions, the lamp and tower clearance, mobile readability and matching metadata. Report failures with timestamps in Section 5. After PASS and duplicate check deliver the TXT, JSON and final MP4 in that order to https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41 and record IDs, sizes and SHA-256. Never deliver the preview.
