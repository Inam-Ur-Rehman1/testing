# 7-point pre-release QC: cg-empty-page-claude (#20)

This is the Gate 1 build check, run on the local master render (SHA-256 a3c7d0ff…e52d1, 14,697,008 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-empty-page-claude.json`: 24 scenes, 197 words, 170 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Reference-matched 1-to-1 adaptation of DhQtxTtT5ne (84.52 s → 85.0 s, within ±3 s):
     - 24 strictly alternating A/B turns, longest turn 23 words (cap 28).
     - B, the listener, sips once during A's turn 17 (50.76 s).
     - The hook (no plans for next year) pays off in the last turn: leave the page empty, and when I call, pick up.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (22 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - The script passed the per-clip diff on its first full pass; the reference's "2027" / "2026" are spoken as "next year" / "this year" so Kokoro and Whisper agree on every word.
   - `gate1_dialogue_check.py` on the clip transcript: 24 turns, 203/203 = 1.00; on the master: 203/203 = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the honest hero whose year fell apart) and bm_george (B, the friend who made the 3 AM call).
   - Sip + mug-down under A's turn 17.
   - No set event: the convo scenes stay ambient (city lights, a blinking beacon on the tank, a plane crossing and drifting cloud bands).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The mug is plain and never named; no drink is named in any line.
   - The reference's "praying" beat is reworded as "talking out loud, to nobody" (zero religion); the same beat stays: A asked for help aloud.
   - The hero (A) is honest and vulnerable, finally saying out loud that the year fell apart; B is the calm, warm friend who shows up (the reference has no villain, so none is added).
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 5,100 frames, 85.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.2 LUFS integrated, -3.3 dBTP sample peak, LRA 3.8 LU. The production render carries a +0.2 dB master trim (`race.master_trim_db`), which lands it on -14.0 LUFS.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the water tank in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the skyline and the tower legs at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why I'm Not Making Any Plans for Next Year".
   - Hashtags: #friendship #relatable #mentalhealth #newyear.
   - Pinned comment: "Who is the person who picks up when you call?"
   - `config/social/cg-empty-page-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
