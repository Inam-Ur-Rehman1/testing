# 7-point pre-release QC: cg-simple-until-the-hotel-claude (#13)

This is the Gate 1 build check, run on the local master render (SHA-256 deea80f3…73732, 17,644,211 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-simple-until-the-hotel-claude.json`: 24 scenes, 274 words, 156 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Peak 120 s 6-act standard:
     - 24 strictly alternating B/A turns (260–310 words), longest turn 25 words (cap 28).
     - B, the listener, sips once during A's turn 16, followed by a 0.8 s pause.
     - The hook ("I always thought I was a simple person") comes back in the hero's last line, on the reference's ending.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (16 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - One fix after the first build: CI's Whisper run split B's "easygoing" (turn 3) into "easy going", so the line became
     "You're the most relaxed person I know." Logged in `config/pronunciation_map.json` as `easygoing` (16 entries).
   - `gate1_dialogue_check.py` on the clip transcript: 24 turns, 285/285 words = 1.00, and again on the master (285/285).
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the low-maintenance hero) and bm_george (B, the friend who booked the room).
   - Sip + mug-down under A's turn 16.
   - The tube light's flicker ticks (turn 6, turns 13–14 and three quiet moments) and a soft pop as it dies after the last
     line, all well under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named.
   - The reference's "ugly", "crime" and dollar amounts are rewritten, because the advertiser-friendly gate reads them as
     harassment, violence and money claims.
   - The hero is funny, low maintenance and kind to the friend; B is the penny-pinching friend, never cruel.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.6 dBTP true peak, LRA 2.7 LU (+0.3 dB master trim, the same as #9–#11).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the wall TV's welcome screen under the lamp in every frame.
   - Both figures, the table and the TV stay in x 100–880, with action from y ≥ 430.
   - The bathroom (x 18–260) and the bed (x 884–1080) are set dressing; the tube light's end is also heard.
7. **Metadata trio: PASS.**
   - Title: "I Am Low Maintenance Until I See the Hotel".
   - Hashtags: #travel #relatable #funny #hotel.
   - Pinned comment: "What is the one thing that makes you high maintenance?"
   - `config/social/cg-simple-until-the-hotel-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
