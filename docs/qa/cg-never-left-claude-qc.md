# 7-point pre-release QC: cg-never-left-claude (#22)

This is the Gate 1 build check, run on the local master render (SHA-256 1284b9c7…d98da, 21,855,552 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-never-left-claude.json`: 24 scenes, 185 words, 158 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Reference-matched 1-to-1 adaptation of DhTicOczd3E (84.8 s → 85.0 s, within ±3 s):
     - 24 strictly alternating A/B turns, longest turn 27 words (cap 28).
     - B, the listener, sips once during A's turn 7 (20.34 s).
     - The hook (I always notice who shows up) pays off in the last turns: count the ones who never left, and A adds one more name in pen.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (23 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - Fix before the build: the first Whisper pass heard A's bare "Two." (turn 9) as "to", so the line became "Only two names. A night nurse..." (now in the pronunciation map).
   - `gate1_dialogue_check.py` on the clip transcript: 24 turns, 189/189 = 1.00; on the master: 188/189 = 0.99 (on the mixed master Whisper writes turn 1's "I never ask" as "I never asked"; the clip itself matches exactly).
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the hero who kept a quiet list of who checked in) and bm_george (B, the friend who never left).
   - Sip + mug-down under A's turn 7.
   - No set event: the convo scenes stay ambient (the lighthouse beam sweeping over the sea, waves on the rocks and stars).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The mug is plain and never named; no drink is named in any line.
   - The stranger's coffee is now a sandwich (zero drinks). No names or places from the reference.
   - The hero (A) is honest and hurt, keeping a quiet list through eleven hard nights; B is the calm, warm friend who fed the dog and left soup every Tuesday (the reference has no villain, so none is added).
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 5,100 frames, 85.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.2 LUFS integrated, -4.0 dBTP sample peak, LRA 3.4 LU. The production render carries a +0.2 dB master trim (`race.master_trim_db`), which lands it on -14.0 LUFS.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the signpost by the rock in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the lighthouse, the beam and the sea at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why My Best Friend Wasn't on My List".
   - Hashtags: #friendship #relatable #mentalhealth #truefriends.
   - Pinned comment: "Who kept your life running without you noticing?"
   - `config/social/cg-never-left-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
