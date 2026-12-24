# 7-point pre-release QC: cg-moon-light-claude (#21)

This is the Gate 1 build check, run on the local master render (SHA-256 0e23cfb8…e63e4, 24,078,859 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-moon-light-claude.json`: 22 scenes, 167 words, 166 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Reference-matched 1-to-1 adaptation of DhN_kzSRz0C (81.92 s → 82.0 s, within ±3 s):
     - 22 strictly alternating A/B turns, longest turn 27 words (cap 28).
     - B, the listener, sips once during A's turn 5 (14.20 s).
     - The hook (the sun is alone and still shines) pays off on the moon: nobody has to shine alone, and B, who leaves the TV on too, offers company.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (23 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - Fixes before the build: the first Whisper pass heard "the moon weak" as "week", "on too" as "on two" and "you were never" as "you are never", so the lines became "Nobody thinks less of the moon", "I leave my TV on as well" and "You never had to be the sun" (all three are now in the pronunciation map).
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 173/173 = 1.00; on the master: 173/173 = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the hero who admits how quiet the house is) and bm_george (B, the friend who turns the sun line around with the moon).
   - Sip + mug-down under A's turn 5.
   - No set event: the convo scenes stay ambient (falling snow, the flickering street lamp, drifting cloud bands and the moon).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The mug is plain and never named; no drink is named in any line.
   - No names, brands or places from the reference; the cashier's line and the TV are generic.
   - The hero (A) is honest and vulnerable, finally saying out loud that the quiet house scares them; B is the calm, warm friend who shows up and is lonely too (the reference has no villain, so none is added).
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 4,920 frames, 82.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.2 LUFS integrated, -3.8 dBTP sample peak, LRA 4.3 LU. The production render carries a +0.2 dB master trim (`race.master_trim_db`), which lands it on -14.0 LUFS.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the bench's brass plate in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the pines, the lamp post and the moon at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why Nobody Ever Calls the Moon Weak".
   - Hashtags: #friendship #relatable #loneliness #livingalone.
   - Pinned comment: "Whose light reaches you on the quiet nights?"
   - `config/social/cg-moon-light-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
