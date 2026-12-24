# 7-point pre-release QC: cg-none-of-my-business-claude (#14)

This is the Gate 1 build check, run on the local master render (SHA-256 01eaf2e1…bf117, 20,411,467 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-none-of-my-business-claude.json`: 22 scenes, 300 words, 170 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.01 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 21 words (cap 28).
     - B, the listener, sips once during A's turn 16 (80.72 s), followed by a 0.8 s pause.
     - The hook ("zero interest in other people's lives") pays off in the hero's last turn: A would have asked to play, and offers B player two.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (16 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - One fix after the first build: Whisper heard A's "Rent's paid" (turn 20) as "rents paid", so the line became "My rent is paid. My savings are full."
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 315/315 = 1.00; on the master: 314/315 (the last word, "in", heard as "win" under the coin chime) = 0.997.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the calm hero who gives everyone freedom) and bm_george (B, the meddling friend).
   - Sip + mug-down under A's turn 16.
   - A soft coin clank and a READY! chime after the last line, well under the voice; the cabinet's screen switches to PLAYER 2 / JOIN? on "player two".
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's "high blood pressure" became "pulse racing", because the advertiser-friendly gate reads "blood" as violence. No prices are named.
   - The hero (A) is calm, generous and funny, and ends by inviting B to play; B is the friend who judges A's purchase, partner and career while having bought a boat without hearing a word.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.7 dBTP sample peak, LRA 2.9 LU (+0.3 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the neon sign under the lamp in every frame.
   - Both figures, the table and the sign stay in x 100–880, with action from y ≥ 430; the record shelf (x 30–214) and the arcade cabinet (x 892–1072) are set dressing; the cabinet's end beat is also heard.
7. **Metadata trio: PASS.**
   - Title: "Why My Choices Don't Need Your Approval".
   - Hashtags: #boundaries #relatable #funny #mindyourbusiness.
   - Pinned comment: "Do you explain your choices, or let them speak for themselves?"
   - `config/social/cg-none-of-my-business-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
