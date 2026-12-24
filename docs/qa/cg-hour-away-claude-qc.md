# 7-point pre-release QC: cg-hour-away-claude (#19)

This is the Gate 1 build check, run on the local master render (SHA-256 e1b9906b…54924, 20,498,698 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-hour-away-claude.json`: 22 scenes, 298 words, 165 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 18 words (cap 28).
     - B, the listener, sips once during A's turn 16 (79.36 s), followed by a 0.8 s pause.
     - The hook ("I like it here") pays off in the hero's last turn, on the reference's ending flipped: B carries today's problems to dinner, A leaves them on the highway.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (19 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - Fixes before the build: the first Whisper pass heard "six fifteen" (turn 14) as "six hundred fifteen" and "asked" (turn 16) as "ask", then "roadwork" as "road work", so the lines became "If I leave before quarter past six, I miss the construction on the highway." and "...if you said please." (all three are now in the pronunciation map). Two lines were trimmed so the 22 turns fit 120 s.
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 310/310 = 1.00; on the master: 310/310 = 1.00 (Whisper on the mixed master also writes "seven thirty" and "four forty-five" in turn 9 with an extra "hundred", which the check ignores as an insert).
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the calm commuter hero) and bm_george (B, the coworker who mocks the commute).
   - Sip + mug-down under A's turn 16.
   - No set event: the convo scenes stay ambient (sun rays, water shimmer, birds and swaying reeds).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's first name and coffee brand are dropped; the coffee shop became a donut shop.
   - The hero (A) is calm, cheerful and sure of the choice: A likes the dawn drive and the team, and leaves the day on the highway; B is the coworker who mocks the commute and carries the day's problems home.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.6 dBTP sample peak, LRA 3.0 LU (+0.2 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the hanging station board in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the telegraph poles, the track and the reeds at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why My Coworker Drives an Hour to Work Here".
   - Hashtags: #relatable #funny #work #commute.
   - Pinned comment: "How long is your drive to work, and do you secretly love it?"
   - `config/social/cg-hour-away-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
