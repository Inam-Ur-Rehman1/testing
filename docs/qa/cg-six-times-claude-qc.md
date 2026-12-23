# 7-point pre-release QC: cg-six-times-claude (#17)

This is the Gate 1 build check, run on the local master render (SHA-256 ab204997…e1f4e, 17,336,858 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-six-times-claude.json`: 22 scenes, 270 words, 159 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 19 words (cap 28).
     - B, the listener, sips once during A's turn 16 (81.44 s), followed by a 0.8 s pause.
     - The hook ("That's fascinating") pays off in the hero's last turn, on the reference's ending: "why are we even having this conversation?"
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (16 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - Three fixes after the first build: Whisper heard "you are quiet" (turn 17) as "you acquired" and "a conclusion" (turn 20) as "the conclusion", so the lines became "Well, you do go quiet a lot." and "Nothing I say can get past the verdict you reached before I said a word." Then CI's Whisper heard "if you listened to me" (turn 21) as "listen", so that line became "...if you took my advice."
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 289/289 = 1.00; on the master: 289/289 = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the calm hero) and bm_george (B, the relative who has met A six times).
   - Sip + mug-down under A's turn 16.
   - A soft pop as the red balloon bursts after the last line, well under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's general "someone" became a relative at a birthday dinner; the setting is secular (no religious holiday).
   - The hero (A) is calm, good-humoured and sure of who they are, never angry; B is the know-it-all relative who explains A to A and calls every answer evidence.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.5 dBTP sample peak, LRA 3.3 LU (+0.4 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the house sign under the lamp in every frame.
   - Both figures, the table and the sign stay in x 100–880, with action from y ≥ 430; the portrait gallery (x 36–262) and the sideboard with cake and balloons (x 890–1080) are set dressing; the balloon's pop is also heard.
7. **Metadata trio: PASS.**
   - Title: "Why People Who Barely Know You Think They Do".
   - Hashtags: #relatable #funny #family #boundaries.
   - Pinned comment: "Who in your life thinks they know you better than you do?"
   - `config/social/cg-six-times-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
