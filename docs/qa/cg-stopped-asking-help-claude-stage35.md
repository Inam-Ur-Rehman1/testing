# STAGE 3.5 — cg-stopped-asking-help-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | Why do you never ask anybody for help? | Why do you never ask anybody for help? | PASS |
| 02 | A | Because doing it alone is cheaper. | Because doing it alone is cheaper. | PASS |
| 03 | B | Cheaper than what? | Cheaper than what? | PASS |
| 04 | A | Than paying it back for six months with guilt every time they sigh. | than paying it back for six months with guilt every time they sigh. | PASS |
| 05 | B | When did help start feeling like a debt? | When did help start feeling like a debt? | PASS |
| 06 | A | The first time someone used my worst week against me in an argument. | The first time, someone used my worst week against me in an argument. | PASS |
| 07 | B | So you built a wall and called it strength. | So you built a wall and called it strength. | PASS |
| 08 | A | Yeah. Nobody can drop you if you never hand them anything to carry. | Yeah, nobody can drop you if you never hand them anything to carry. | PASS |
| 09 | B | Wait. You helped three people move last year without keeping score. | Wait, you helped three people move last year without keeping score. | PASS |
| 10 | A | That is different. I wanted them to feel safe. | That is different. I wanted them to feel safe. | PASS |
| 11 | B | Then maybe help is not a debt. Maybe you were just borrowing from the wrong people. | Then maybe help is not a debt, maybe you were just borrowing from the wrong people. | PASS |
| 12 | A | How do I even know who is safe to ask? | How do I even know who is safe to ask? | PASS |
| 13 | B | Watch what happens after you say no once. Safe people stay calm. Scorekeepers keep receipts. | Watch what happens after you say no once, safe people stay calm, scorekeepers keep receipts. | PASS |
| 14 | A | So I do not have to carry all of this tonight? | so I do not have to carry all of this tonight. | PASS |
| 15 | B | Not tonight. Start with one honest text and let someone show up. | Not tonight? Start with one honest text and let someone show up. | PASS |
| 16 | A | Okay. I can try one sentence. | Okay, I can try one sentence. | PASS |
| 17 | B | That is enough. Say it while the room is quiet. | That is enough. Say it while the room is quiet. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 5460 frames, 91.000 s
- loudness: -14.0 LUFS integrated, true peak -3.4 dBTP, dead silence > 1.5 s: 0

## Result

PASS

