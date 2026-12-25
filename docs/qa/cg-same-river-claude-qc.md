# 7-point pre-release QC: cg-same-river-claude (#24)

This is the Gate 1 build check, run on the local master render (SHA-256 46f96699…29754, 14,277,200 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-same-river-claude.json`: 22 scenes, 181 words, 170 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Reference-matched 1-to-1 adaptation of DhIoX08zDbq (77.44 s → 78.0 s, within ±3 s):
     - 22 strictly alternating A/B turns, longest turn 21 words (cap 28).
     - B, the listener, sips once during A's turn 17 (49.88 s).
     - The hook (do you miss the person you used to be?) pays off in the last turn: not like before, louder, and the question turns to the viewer: miss who you were, or proud of who you became?
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (23 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - Fix before the build: the first lock measured 175 wpm of speech, so both voices were slowed (A 0.98, B 0.96) to 170 wpm and re-voiced.
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 186/186 = 1.00; on the master: 185/186 = 0.99 (on the mixed master Whisper writes turn 5's "Now I just" as "No I just"; the clip itself matches exactly).
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the hero who misses who they used to be) and bm_george (B, the calm friend who uses the river).
   - Sip + mug-down under A's turn 17.
   - No set event: the convo scenes stay ambient (fog drifting over the river, reeds and the still reflection).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The mug is plain and never named; no drink is named in any line.
   - The reference names a philosopher; our line says "a thinker". No names or places from the reference.
   - The hero (A) is gentle and honest, still showing up even when tired; B is the calm, warm friend (the reference has no villain, so none is added).
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 4,680 frames, 78.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.2 LUFS integrated, -3.9 dBTP sample peak, LRA 3.7 LU. The production render carries a +0.2 dB master trim (`race.master_trim_db`), which lands it on -14.0 LUFS.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the boat hull in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the reeds, pines and reflection at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Do You Miss Who You Used to Be?".
   - Hashtags: #selfgrowth #relatable #life #friendship.
   - Pinned comment: "Do you miss who you were, or are you proud of who you became?"
   - `config/social/cg-same-river-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
