# 7-point pre-release QC: cg-early-to-the-gate-claude (#10)

This is the Gate 1 build check, run on the local master render (SHA-256 783af8ca…a1dd9, 20,183,315 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-early-to-the-gate-claude.json`: 24 scenes, 286 words, 163 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2 s tail.
   - Peak 120 s 6-act standard:
     - 24 strictly alternating A/B turns (260–310 words), longest turn 14 words (cap 28).
     - A, the listener, sips once during B's turn 16.
     - The opening line comes back as the callback ("Boarding could start any minute" in turns 12 and 24).
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean.
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - One rewording before the final voicing. bm_george's sentence-final "guard the gate." was heard as "gates", so the line
     became "guard the gate for them." This is logged in `config/pronunciation_map.json` as `gate-line-end`.
   - `gate1_dialogue_check.py` passes on the clip transcript and again on the master: 24 turns, 293/293 words = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the grown son) and bm_george (B, the stranger who has been at the gate since four).
   - Sip + cup-down under B's turn 16 (sip 75.5 s).
   - A two-note gate chime at the BOARDING flip in the last line, 20 dB under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The reference's coffee became a plain, unnamed cup, and the word is never said.
   - The hero is calm, kind and loving: he decides to call his dad. B is the comic over-prepared dad type, never cruel.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.6 dBTP true peak, LRA 3.0 LU.
     - The first render measured -14.3 LUFS. Fixed with a +0.3 dB master trim, the same as #9.
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines.
   - "CoachFlow" is legible on the departures board under the lamp in every frame.
   - The gate line flips to a green "GATE 12 · BOARDING" on the payoff.
   - Both figures, the table and the board stay in x 100–880, with action from y ≥ 430.
   - B's red suitcase at x 916–1046 is set dressing only, so nothing in the story depends on it under the Shorts buttons.
7. **Metadata trio: PASS.**
   - Title: "The Dad Who Still Gets Me to the Gate Early".
   - Hashtags: #family #dad #relatable #travel.
   - Pinned comment: "Who in your family turns every trip into an emergency?"
   - `config/social/cg-early-to-the-gate-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
