# 7-point pre-release QC: cg-choosing-carefully-claude (#11)

This is the Gate 1 build check, run on the local master render (SHA-256 bc29ecca…ee9f23, 18,359,898 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-choosing-carefully-claude.json`: 24 scenes, 290 words, 162 wpm of speech.
   - Air after every line is ≥ 0.3 s (shortest 0.39 s), with a 2.06 s tail.
   - Peak 120 s 6-act standard:
     - 24 strictly alternating B/A turns (260–310 words), longest turn 18 words (cap 28).
     - B, the listener, sips once during A's turn 16 (sip 72.38 s), followed by a 0.8 s pause.
     - The opening question comes back as the callback ("seeing anybody" in turns 1 and 13), and the hero closes on the
       reference's ending ("I choose carefully").
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (14 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - Three rewordings before the final voicing, two logged in `config/pronunciation_map.json`:
     - "coworker" was heard as "co worker", so it became "friend from work".
     - "buy something" was heard as "by something", so it became "waste money on something".
     - Turn 5 was shortened to "Like what? Sounds like a list." to keep the 2 s music tail.
   - `gate1_dialogue_check.py` passes on the clip transcript and again on the master: 24 turns, 302/302 words = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the content single hero) and bm_george (B, the nosy best friend).
   - Sip + mug-down under A's turn 16.
   - Three soft kitchen-timer chimes as the last line ends (`timerAt`), well under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The reference's spilled drink became "something", and its catchphrase is not used.
   - The hero is calm, warm and content, and still believes in love. B is the comic nosy friend, never cruel.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~253 kbps.
   - Loudness: -14.0 LUFS integrated, -3.6 dBTP true peak, LRA 2.9 LU (+0.3 dB master trim, the same as #9 and #10).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the chalkboard under the lamp in every frame.
   - Both figures, the table and the chalkboard stay in x 100–880, with action from y ≥ 430.
   - The stove and its timer (x 900–1080) are set dressing: the timer's ring is also heard, so nothing in the story depends
     on seeing it under the Shorts buttons. The timer dial now starts full at frame 0 (fixed after the first render).
7. **Metadata trio: PASS.**
   - Title: "Why Being Single Feels Like a Quiet Upgrade".
   - Hashtags: #single #selflove #relatable #peaceofmind.
   - Pinned comment: "What is the best part of your peaceful season?"
   - `config/social/cg-choosing-carefully-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
