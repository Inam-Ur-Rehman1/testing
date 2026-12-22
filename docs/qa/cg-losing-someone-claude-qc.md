# 7-point pre-release QC: cg-losing-someone-claude (#8)

This is the Gate 1 build check, run on the local master render. The same commit renders in production on merge, and
Gate 2 is then re-run on the delivered MP4 (see the Gate 2 section).

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-losing-someone-claude.json`: 7 scenes, 36 words, 143 wpm of speech.
   - Speakers are A (the hero's inner voice) and B (the loved one's old chat message).
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean.
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 7/7 clips match exactly. One rewording before the final voicing: "Want to go" was heard as "wanna go",
     so the line became "Can we go".
   - `gate1_dialogue_check.py` passes on the clip transcript and again on the master transcript: 3 turns, longest
     21 words, 37/37 words matched.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, speed 0.9) and af_heart (B, speed 0.96). No voice swaps.
   - A tap as the phone goes down (24.0 s) and a soft pop under each chat bubble (37.45 s, 39.85 s), both clear of
     consonants.
   - No mug or sips: one figure on screen.
4. **Policy scan: PASS.** Zero alcohol and zero religion in the lines, props, captions, set and metadata. The bowl holds
   soup. The ending is softened to "Everything feels so quiet now." instead of the reference's "Nothing matters now."
5. **Technical: PASS.**
   - Video: 1080x1920, 60/1 fps CFR, yuv420p, bt709, H.264 + AAC, 3756 frames, 62.600 s.
   - Audio: -13.9 LUFS integrated, -3.0 dBTP true peak, no dead silence over 1.5 s.
   - The first render measured -14.6 LUFS / -0.8 dBTP. A low-end bump in the score's first chord at 0.15 s got past the
     limiter. Fixed with a 0.4 s fade-in on the score and a +0.6 dB master trim, then re-rendered.
   - blackdetect (≥ 1 s) found nothing. freezedetect (≥ 3 s) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Title and inner-voice lines sit in the HUD band at y 222–362, at most 2 balanced lines, with no single-word widow.
   - Chat bubbles are Inter 34 px.
   - "CoachFlow" is legible on the framed print in every shot.
   - Key content stays in x 100–880, and the figure's action starts at y ≥ 430.
7. **Metadata trio: PASS.**
   - Title: "The Quiet After Losing Someone You Love".
   - Hashtags: #grief #missingyou #loss.
   - Pinned comment: "Who do you miss the most right now?"
   - `config/social/cg-losing-someone-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

Pending until the production render on merge.
