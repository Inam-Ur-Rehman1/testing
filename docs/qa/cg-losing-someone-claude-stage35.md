# STAGE 3.5 — cg-losing-someone-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | I still need you. | I still need you. | PASS |
| 02 | A | Come back to me. Please. | Come back to me, please. | PASS |
| 03 | B | Can we go for a walk tonight? | Can we go for a walk tonight? | PASS |
| 04 | A | Sorry, not today. I'm busy. | Sorry, not today. I'm busy. | PASS |
| 05 | A | Nothing has color without you. | Nothing has color without you. | PASS |
| 06 | A | Does it ever stop hurting? | Does it ever stop hurting? | PASS |
| 07 | A | Everything feels so quiet now. | Everything feels so quiet now. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 3756 frames, 62.600 s
- loudness: -13.9 LUFS integrated, true peak -3.0 dBTP, dead silence > 1.5 s: 0

## Result

PASS

