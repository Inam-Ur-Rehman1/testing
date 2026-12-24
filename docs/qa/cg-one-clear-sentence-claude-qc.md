# 7-point pre-release QC: cg-one-clear-sentence-claude (#15)

This is the Gate 1 build check, run on the local master render (SHA-256 07aa23f2…9dfc3, 19,395,307 bytes). The same
commit renders in production on merge, and Gate 2 is then re-run on the delivered MP4.

1. **Script lock (Stage 2.5): PASS.**
   - `config/locked/cg-one-clear-sentence-claude.json`: 22 scenes, 267 words, 150 wpm of speech.
   - Air after every line is ≥ 0.3 s, with a 2.00 s tail.
   - Peak 120 s 6-act standard:
     - 22 strictly alternating B/A turns (260–310 words), longest turn 21 words (cap 28).
     - B, the listener, sips once during A's turn 16 (77.17 s), followed by a 0.8 s pause.
     - The hook ("one clear sentence") pays off in the hero's last turn, on the reference's ending: delete the number or keep Thursday free, I have groceries to buy.
   - No contradictions and no duplicated lines. The pre-TTS pronunciation map is clean (16 entries).
2. **Whisper 3-way diff (Stage 3.5): PASS.**
   - Per clip: 22/22 clips match.
   - One fix after the first build: Whisper heard B's "the hard thing straight away" (turn 19) as "hard things", so the line became "So you'd rather hear the hard truth right away?" The script was also tightened by 16 words to fit 120 s.
   - `gate1_dialogue_check.py` on the clip transcript: 22 turns, 276/276 = 1.00; on the master: 274/276 ("Tuesday's" heard as "Tuesdays", one "than" as "and" under the music) = 0.99.
3. **Voice and SFX: PASS.**
   - Kokoro-82M am_michael (A, the clear, warm hero) and bm_george (B, the friend who has been slowly pulling back).
   - Sip + mug-down under A's turn 16.
   - A tick and a soft pop as the window neon flips from OPEN to CLOSED after the last line, well under the voice.
4. **Policy scan: PASS.**
   - Zero alcohol and zero religion. The table mug is plain and never named; no drink is named in any line.
   - The reference's "recovering" stays (no medical claim); its friend's missing second "hey" became "hello" for clearer captions.
   - The hero (A) is clear, kind and funny, and makes it painless to be honest; B is evasive to the end and still answers with a beautifully worded nothing.
5. **Technical: PASS.**
   - Video: H.264, 1080x1920, 60/1 fps CFR, yuv420p, bt709, 7,200 frames, 120.000 s.
   - Audio: AAC 48 kHz stereo at ~252 kbps.
   - Loudness: -14.0 LUFS integrated, -3.6 dBTP sample peak, LRA 2.8 LU (+0.3 dB master trim).
   - blackdetect (≥ 0.5 s), freezedetect (≥ 3 s) and silencedetect (≥ 1.5 s at -50 dB) found nothing.
6. **Captions, graphics and safe zones: PASS.**
   - Word-by-word subtitles sit between the figures, at most 2 balanced lines, with amber accent words.
   - "CoachFlow" is legible on the menu board under the lamp in every frame.
   - Both figures, the table and the sign stay in x 100–880, with action from y ≥ 430; the night window (x 34–258) and the counter (x 888–1080) are set dressing; the neon's end beat is also heard.
7. **Metadata trio: PASS.**
   - Title: "Why I'd Rather Hear the Hard Truth Today".
   - Hashtags: #communication #relatable #funny #honesty.
   - Pinned comment: "One clear sentence or three weeks of guessing, which would you pick?"
   - `config/social/cg-one-clear-sentence-claude.txt` has all 5 sections, with zero #shorts and zero episode numbering.

## Gate 2 (delivered master)

To run on the production MP4 after the merge.
