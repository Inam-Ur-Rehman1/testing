# STAGE 3.5 — cg-six-times-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | You've changed. You're clearly unhappy, and you're hiding it from everyone at this table. | You've changed, you're clearly unhappy and you're hiding it from everyone at this table. | PASS |
| 02 | A | That's fascinating. You think your read on me is more accurate than my own experience of being me. | That's fascinating. You think your read on me is more accurate than my own experience of being me. | PASS |
| 03 | B | I'm just saying what I see. You're stressed. I can feel it from over here. | I'm just saying what I see. You're stressed. I can feel it from over here. | PASS |
| 04 | A | Imagine telling someone how they feel, then getting annoyed when they don't agree. | Imagine telling someone how they feel, then getting annoyed when they don't agree. | PASS |
| 05 | B | Because I know you. I can see it. | Because I know you, I can see it. | PASS |
| 06 | A | I live here. I've been in this head since birth. | I live here. I've been in this head since birth. | PASS |
| 07 | B | And I've known you for years. Since you were tiny. | and I've known you for years since you were tiny. | PASS |
| 08 | A | We've met six times. Birthdays, mostly. Somehow that gave you a fuller picture of my personality than I have. | We've met six times. Birthdays, mostly. Somehow that gave you a fuller picture of my personality than I have. | PASS |
| 09 | B | Six times is plenty. I'm very good with people. Everyone says so. | Six times is plenty. I'm very good with people. Everyone says so. | PASS |
| 10 | A | Please, tell me more about myself. I love hearing about intentions I didn't know I had. | Please tell me more about myself. I love hearing about intentions I didn't know I had. | PASS |
| 11 | B | Like at the last party. You left early just to make a point. | Like at the last party, you left early just to make a point. | PASS |
| 12 | A | I left early because I start work at seven. | I left early because I start work at seven. | PASS |
| 13 | B | See, now you're getting defensive. | See, now you're getting defensive. | PASS |
| 14 | A | And there it is. Once you decide who someone is, everything they do becomes evidence. | And there it is. Once you decide who someone is, everything they do becomes evidence. | PASS |
| 15 | B | That's not true. I'm very open-minded. Ask anyone here. | That's not true. I'm very open-minded. Ask anyone here. | PASS |
| 16 | A | If I defend myself, I'm defensive. If I stay quiet, I'm guilty. | If I defend myself, I'm defensive. If I stay quiet, I'm guilty. | PASS |
| 17 | B | Well, you do go quiet a lot. That says something. | Well, you do go quiet a lot, that says something. | PASS |
| 18 | A | And if I explain myself, I'm making excuses. There's no answer that fits. | And if I explain myself, I'm making excuses. There's no answer that fits. | PASS |
| 19 | B | Then say something that changes my mind. Go on. | then say something that changes my mind, go on. | PASS |
| 20 | A | Nothing I say can get past the verdict you reached before I said a word. | Nothing I say can get past the verdict you reached before I said a word. | PASS |
| 21 | B | I just think you'd be much happier if you took my advice. | I just think you'd be much happier if you took my advice." | PASS |
| 22 | A | I'm happy right now. So honestly... why are we even having this conversation? | I'm happy right now, so honestly, why are we even having this conversation? | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.5 dBTP, dead silence > 1.5 s: 0

## Result

PASS

