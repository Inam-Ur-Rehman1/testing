# cg-always-sorry-first-a5 · Stage 3.5 audio preflight

FLAC SHA-256 `ebace115c6d8706c2240581b11b13c191de9783393703a1ae04832d9f7513392`

ffprobe verified 110 seconds at 48 kHz stereo. FFmpeg measured -14.02 LUFS and -3.49 dBTP. No silence of 1.5 seconds at −60 dBFS.

Whisper Small multilingual (faster-whisper 1.2.1, English, int8, beam 5) decoded the exact mix in consecutive groups up to 25 seconds without prior text or prompts. The table uses the repository’s number and punctuation normalization. For a difference in context, the affected scene must pass an isolated retry. See locked.json for the original line breaks. Main Account still checks the final encode.

**Scenes 1–6**
Why am I always the first one to apologize? What happened this time? He made a joke about me. I asked him to stop. And what did you apologize for? Making it awkward. I just wanted dinner to feel normal again. Did it work?

**Scenes 7–13**
Everybody went back to talking. How about you? I sat there cutting the same potato into smaller pieces. So who got to enjoy the peace? Everybody else, I guess. What happens if you leave that apology unsent? I'm scared he'll go quiet for a week.

**Scenes 14–18**
That's a long time to be frightened of a little silence. I thought I was being kind. You were, when did kindness become your job alone? What do I say instead? Try telling him exactly what hurt, give him time to answer.

**Scenes 19–24**
What if he's angry? Let him have his feelings. Leave room for yours too. I just typed, I'm sorry about dinner. Read me the version you meant. I felt small when you laughed. Please don't do that again. How does that feel?

**Scenes 25–27**
My hands are shaking. Who are you anyway? The part of you that was still sitting at that table. I deleted the apology.

## Verified words by scene

| Scene | Voice, Whisper and caption agree after normalization | Buffer (s) |
| --- | --- | --- |
| 01 | why am i always the first one to apologize | 0.667 |
| 02 | what happened this time | 1.017 |
| 03 | he made a joke about me i asked him to stop | 1.583 |
| 04 | and what did you apologize for | 0.517 |
| 05 | making it awkward i just wanted dinner to feel normal again | 1.533 |
| 06 | did it work | 0.85 |
| 07 | everybody went back to talking | 0.85 |
| 08 | how about you | 0.567 |
| 09 | i sat there cutting the same potato into smaller pieces | 1.067 |
| 10 | so who got to enjoy the peace | 1.533 |
| 11 | everybody else i guess | 1.3 |
| 12 | what happens if you leave that apology unsent | 1.5 |
| 13 | i'm scared he'll go quiet for a week | 1.083 |
| 14 | that's a long time to be frightened of a little silence | 1.967 |
| 15 | i thought i was being kind | 0.967 |
| 16 | you were when did kindness become your job alone | 2.55 |
| 17 | what do i say instead | 1.35 |
| 18 | try telling him exactly what hurt give him time to answer | 1.883 |
| 19 | what if he's angry | 1.483 |
| 20 | let him have his feelings leave room for yours too | 1.45 |
| 21 | i just typed i'm sorry about dinner | 1.117 |
| 22 | read me the version you meant | 1.0 |
| 23 | i felt small when you laughed please don't do that again | 2.267 |
| 24 | how does that feel | 0.383 |
| 25 | my hands are shaking who are you anyway | 1.75 |
| 26 | the part of you that was still sitting at that table | 1.917 |
| 27 | i deleted the apology | 1.983 |

PASS for 27 scenes. Two baked sip effects at frames 975 and 5358.
