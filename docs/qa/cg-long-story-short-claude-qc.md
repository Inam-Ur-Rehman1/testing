# 7-point pre-release QC: cg-long-story-short-claude (#18)

This is the Gate 1 build check, run on the local master render (SHA-256 4c2d782a…ad88b, 23,365,248 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-long-story-short-claude.json`: 22 scenes, 302 words, 166 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 20 words (cap 28).
     - B, the listener, sips once during A's turn 16 (79.86 s), followed by a 0.8 s pause.
     - The hook ("I said sorry... then I kept going for another ten") pays off in the hero's last turn: minute twelve of that long note said A had already paid for B's dinner.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (19 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - Fixes before the build: the pre-TTS map caught "coworker" (turn 8, now "a woman from work"); the first Whisper pass heard "apologize" (turn 3) as "apologise" and "stopped" (turn 13) as "stop", so the lines became "So why say sorry at all..." and "Like the part where you asked..." ("apologize" is now in the pronunciation map). Four lines were trimmed by 11 words so the 22 turns fit 120 s at the normal voice speed.
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 321/321 = 1.00; on the master: 318/321 = 0.99 (Whisper on the mixed master heard "hold on" in turn 17 as "as long" and missed "minute" at the start of the last line; both are clean on the dry clips).
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the warm, self-aware hero) and bm_george (B, the impatient friend).
   - Sip + mug-down under A's turn 16.
   - No set event: the convo scenes stay ambient (drifting mist, softly flickering bus windows, a shooting star every 9 s).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's two "God" exclamations are dropped and its chips became a snack.
   - The hero (A) is warm, self-aware and generous: A laughs at their own long notes and had already paid for B's dinner; B is the impatient friend who timed the note, mocks it and stopped listening at minute six.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.3 dBTP sample peak, LRA 2.7 LU (+0.3 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the bus livery in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the reeds at the frame edges and the sky are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why My Voice Notes Are Always Fourteen Minutes Long".
   - Hashtags: #relatable #funny #friends #voicenotes.
   - Pinned comment: "Be honest, how long was the longest voice note you ever sent?"
   - `config/social/cg-long-story-short-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
