# STAGE 3.5 — cg-moon-light-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Why does everyone say the sun is alone too, and it still shines? | Why does everyone say the sun is alone too, and it still shines? | PASS |
| 02 | B | Because it sounds nice. | Because it sounds nice. | PASS |
| 03 | A | But I'm not the sun. | But I'm not the sun. | PASS |
| 04 | B | So what's it like for you? | So what's it like for you? | PASS |
| 05 | A | I leave the TV on, so the house has voices. | I leave the TV on, so the house has voices. | PASS |
| 06 | B | Do you watch it? | Do you watch it? | PASS |
| 07 | A | No. I just hate how loud my fork is. | No, I just hate how loud my fork is. | PASS |
| 08 | B | When did you last talk to someone? | When did you last talk to someone? | PASS |
| 09 | A | Yesterday. The cashier said, have a good one. | Yesterday, the cashier said, have a good one. | PASS |
| 10 | B | And? | ...and... | PASS |
| 11 | A | I thought about it. The whole way home. | I thought about it the whole way home. | PASS |
| 12 | B | Why didn't you tell me? | Why didn't you tell me? | PASS |
| 13 | A | Tell you what? That I'm a grown man scared of a quiet house? | Tell you what, that I'm a grown man scared of a quiet house. | PASS |
| 14 | B | Look up. What do you see? | Look up, what do you see? | PASS |
| 15 | A | The moon. | The moon. | PASS |
| 16 | B | It doesn't make its own light. Not even a little. That's the sun shining on it. | It doesn't make its own light, not even a little, that's the sun shining on it. | PASS |
| 17 | A | So it needs someone. | So it needs someone. | PASS |
| 18 | B | Every single night. Nobody thinks less of the moon. You never had to be the sun. You don't have to shine alone. Let somebody's light reach you. | Every single night, nobody thinks less of the moon, you never had to be the sun, you don't have to shine alone, let somebody's light reach you. | PASS |
| 19 | A | And if nobody comes? | and if nobody comes. | PASS |
| 20 | B | I leave my TV on as well. | I leave my TV on as well. | PASS |
| 21 | A | You? | You. | PASS |
| 22 | B | Every night. So, your house or mine? | Every night, so, your house or mine. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 4920 frames, 82.000 s
- loudness: -14.2 LUFS integrated, true peak -3.8 dBTP, dead silence > 1.5 s: 0

## Result

PASS

