# 7-point pre-release QC: cg-not-a-runner-claude (#12)

This is the Gate 1 build check, run on the local master render (SHA-256 7460731d…6a0e5, 25,580,343 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-not-a-runner-claude.json`: 24 scenes, 288 words, 161 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.03 s tail.
   - Peak 120 s 6-act standard:
     - 24 strictly alternating B/A turns (260–310 words), longest turn 21 words (cap 28).
     - B, the listener, sips once during A's turn 16 (sip 71.56 s), followed by a 0.8 s pause.
     - The hero's opening stance ("not getting into running") comes back in the last line, on the reference's ending.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (15 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - One Kokoro fix before the final voicing: "runner's" is heard as "runners" (scenes 16 and 18), so the lines became
     "I've heard runners talk about a high" and "Forty-five minutes of lows, just to check? No thanks." Logged in
     `config/pronunciation_map.json` as `runners-possessive`. Two lines were also shortened to keep the 2 s music tail, and "heal" became "recover" / "resting" because the advertiser-friendly gate reads it as a medical claim.
   - `gate1_dialogue_check.py` passes on the clip transcript and again on the master: 24 turns, 303/303 words = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the content non-runner) and bm_george (B, the friend who took up running after a breakup).
   - Sip + mug-down under A's turn 16.
   - A two-tone doorbell as the last line ends (`doorbellAt`): the hero's food delivery, well under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named.
   - The hero is witty, warm and at peace, and respects runners. B is the pushy, well-meaning friend, never cruel.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~253 kbps.
   - Loudness: -14.0 LUFS integrated, -3.7 dBTP true peak, LRA 3.0 LU (+0.2 dB master trim; #9–#11 needed +0.3 dB).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the race bib under the lamp in every frame.
   - Both figures, the table, the bib board and the medals stay in x 100–880, with action from y ≥ 430.
   - The front door (x 896–1080) is set dressing: the delivery is also heard as a doorbell, so nothing in the story depends
     on seeing it under the Shorts buttons.
7. **Metadata trio: PASS.**
   - Title: "Why I Will Never Get Into Running".
   - Hashtags: #running #relatable #funny #nonrunner.
   - Pinned comment: "Runner or proud non-runner, which one are you?"
   - `config/social/cg-not-a-runner-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
