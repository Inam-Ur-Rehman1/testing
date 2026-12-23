# 7-point pre-release QC: cg-four-hours-left-claude (#16)

This is the Gate 1 build check, run on the local master render (SHA-256 5c4b7587…000a0, 17,157,924 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-four-hours-left-claude.json`: 22 scenes, 269 words, 157 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 20 words (cap 28).
     - B, the listener, sips once during A's turn 16 (78.41 s), followed by a 0.8 s pause.
     - The hook ("a perfectionist and a procrastinator") pays off when the hero turns the joke into a start: "Four hours, starting now", and the page fills.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (16 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - One fix after the first build: Whisper heard B's "Your project's" (turn 1) as "projects", so the line became "Your project is due Friday."
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 277/277 = 1.00; on the master: 276/277 ("spend" heard as "spent") = 0.996.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the self-aware hero) and bm_george (B, the smug flatmate).
   - Sip + mug-down under A's turn 16.
   - Ten soft key taps after the last line, well under the voice, as the page fills with "Chapter 1".
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's hot drink became a snack, so no drink is named.
   - The hero (A) is self-aware, funny about their own system, and the one who actually starts; B is the smug flatmate who checks up and claims they'd have finished days ago.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.5 dBTP sample peak, LRA 3.5 LU (+0.3 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the plan board under the lamp in every frame.
   - Both figures, the table and the sign stay in x 100–880, with action from y ≥ 430; the DEADLINE calendar (x 40–246) and the monitor on its standing desk (x 890–1080) are set dressing; the typing is also heard.
7. **Metadata trio: PASS.**
   - Title: "Why Perfectionists Start Everything at the Last Minute".
   - Hashtags: #perfectionism #procrastination #relatable #deadline.
   - Pinned comment: "Be honest, how many hours before the deadline do you really start?"
   - `config/social/cg-four-hours-left-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
