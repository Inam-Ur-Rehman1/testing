# 7-point pre-release QC: cg-one-page-by-eight-claude (#9)

This is the Gate 1 build check, run on the local master render (SHA-256 912500a1…c535e, 23,460,320 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-one-page-by-eight-claude.json`: 24 scenes, 268 words, 159 wpm of speech, ≥ 0.3 s of air after
     every line, a 2 s tail.
   - Peak 120 s 6-act standard: 24 strictly alternating A/B turns (260–310 words), longest turn 16 words (cap 28), one sip
     by B during turn 15, just before turn 16.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean.
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 24/24 clips match.
   - Four rewordings before the final voicing, all added to `config/pronunciation_map.json`:
     - "the eighth?" was heard as "eight th", so the line became "And number eight?"
     - "No hello." was heard as "know hello", so it became "Not even a hello."
     - "There." and then "Here." were heard as "they're" and "hear", so the closing line opens on "Done."
   - "$80" in Whisper's transcript now normalises to "eighty dollars" in `dialogue-gates.py`.
   - `gate1_dialogue_check.py` passes on the clip transcript and again on the master: 24 turns, 280/280 words = 1.00.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the hero) and bm_george (B, the friend). No voice swaps.
   - Sip + mug-down under A's turn 15 (sip 67.39 s, mug 68.53 s), clear of B's lines.
   - The printer wake chime (~105.7 s) and soft feed ticks (107.3–112.2 s) sit 20 dB under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion in the lines, props, captions, set and metadata.
   - The mug is plain and never named.
   - The hero is warm and honest: he owns his mistake and says hello first. The friend's hurt is calm, never cruel.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~253 kbps (the 256k target).
   - Loudness: -14.0 LUFS integrated, -3.5 dBTP true peak, LRA 3.5 LU, no dead silence over 1.5 s.
   - The first render measured -14.3 LUFS at 192k. Fixed with a +0.3 dB master trim and the 256k AAC, then re-rendered.
   - blackdetect (≥ 0.5 s) and freezedetect (≥ 3 s) found nothing.
6. **Captions, graphics and safe zones: PASS, with one note for Codex.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines.
   - "CoachFlow" is legible on the felt letter board under the lamp in every frame.
   - Both figures and the desk stay in x 100–880, with action from y ≥ 430.
   - **Note:** the printer stands on the filing cabinet at x 896–1072, the same right-edge spot as the approved Option 7
     fan cabinet. Its printed page (107–120 s) may sit partly under the Shorts right-hand buttons. The story never depends
     on seeing it, because the last line says "Done. One page, still warm."
7. **Metadata trio: PASS.**
   - Title: "The Midnight Printer Run That Saved a Friendship".
   - Hashtags: #friendship #adulting #relatable #oldfriends.
   - Pinned comment: "Who do you only text when something breaks?"
   - `config/social/cg-one-page-by-eight-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
