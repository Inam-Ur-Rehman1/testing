# 7-point pre-release QC: cg-pretend-you-hate-me-claude (#23)

This is the Gate 1 build check, run on the local master render (SHA-256 a6943705…d037a, 19,309,605 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-pretend-you-hate-me-claude.json`: 23 scenes, 278 words, 158 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Peak 120 s 6-act original built from the one-person @davi87dp reference DhVxOjaSwr5 (78.0 s; ORIGINAL_RUNTIME 118–122 s, built at 120.0 s), every reference beat kept in order:
     - 23 strictly alternating A/B turns, longest turn 20 words (cap 28).
     - A, the listener, sips once during B's turn 16 (76.39 s).
     - The hook (pretend you hate me, so you get the details) pays off in the last turn: the gossips' busy version of A runs drama across three friend groups, while the real A is home eating pasta.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (23 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 23/23 clips match.
   - Fix before the master: the ad-safety gate flagged B's turn 2 "Pretend I hate you?" (harassment list), so it became "Pretend I can't stand you?" and was re-voiced; every clip then matched.
   - `gate1_dialogue_check.py` on the clip transcript: 23 turns, 286/286 = 1.00; on the master: 286/286 = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the hero who wants the whole transcript) and bm_george (B, the best friend who goes undercover).
   - Sip + mug-down under B's turn 16.
   - No set event: the convo scenes stay ambient (the low sun over a sea of cloud, drifting cloud and birds).
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The mug is plain and never named; no drink is named in any line.
   - No names or places from the reference; the gossips stay off screen and are never named.
   - The hero (A) is charming, funny and loyal, promising to forgive every act of undercover betrayal; B is the friend who plays along (the bad ones are the off-screen gossips, as in the reference).
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.4 dBTP sample peak, LRA 2.6 LU. This render already carries the +0.4 dB master trim (`race.master_trim_db`) that the production render uses.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit in the dark caption band under the scene (y 1440), at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the bridge fascia in every frame.
   - Both figures, the lantern, the mug and the sign stay in x 100–880, with action from y ≥ 430; the handrail, rebar, sun and cloud at the frame edges are scenery.
7. **Metadata trio: PASS.**
   - Title: "Why I Need My Best Friend to Pretend They Hate Me".
   - Hashtags: #friendship #funny #relatable #bestfriend.
   - Pinned comment: "Would you go undercover for your best friend?"
   - `config/social/cg-pretend-you-hate-me-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
