# STAGE 3.5 — cg-always-sorry-first-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Why am I always the one who says sorry first? | Why am I always the one who says sorry first? | PASS |
| 02 | B | Because the silence scares you more than it scares them. | Because the silence scares you more than it scares them. | PASS |
| 03 | A | But I wasn't even wrong. | But I wasn't even wrong. | PASS |
| 04 | B | I know. | I know. | PASS |
| 05 | A | Then why does it feel like I lost? | Then why does it feel like I lost? | PASS |
| 06 | B | Because you traded your truth for their comfort. | because you traded your truth for their comfort. | PASS |
| 07 | A | Isn't that what peace looks like? | Isn't that what peace looks like? | PASS |
| 08 | B | No. That's what quiet looks like. | No, that's what quiet looks like. | PASS |
| 09 | A | So what's the difference? | So what's the difference? | PASS |
| 10 | B | Peace is when both people feel safe. Quiet is when only one of them does. | Peace is when both people feel safe, quiet is when only one of them does. | PASS |
| 11 | A | So who felt safe? | So who felt safe? | PASS |
| 12 | B | Not you. | Not you. | PASS |
| 13 | A | I just didn't want to fight. | I just didn't want to fight. | PASS |
| 14 | B | Wanting peace is good. Paying for it alone isn't. | Wanting peace is good, paying for it alone isn't. | PASS |
| 15 | A | But if I stop apologizing... they might leave. | But if I stop apologizing, they might leave. | PASS |
| 16 | B | Then you'll finally learn what they stayed for. | Then you'll finally learn what they stayed for. | PASS |
| 17 | A | That's a scary thought. | That's a scary thought. | PASS |
| 18 | B | Scarier than saying sorry for the rest of your life? | scarier than saying sorry for the rest of your life. | PASS |
| 19 | A | No. It's not. | No, it's not. | PASS |
| 20 | B | Psychologists call it people pleasing. It starts as kindness, and slowly turns into fear. | Psychologists call it people-pleasing. It starts as kindness and slowly turns into fear. | PASS |
| 21 | A | So what do I do next time? | So what do I do next time? | PASS |
| 22 | B | Say what happened. Then stop talking. | Say what happened, then stop talking. | PASS |
| 23 | A | And if they get angry? | and if they get angry. | PASS |
| 24 | B | Let them. Their anger is not your emergency. | Let them, their anger, is not your emergency. | PASS |
| 25 | A | Doesn't that sound cold? | Doesn't that sound cold? | PASS |
| 26 | B | It's not cold. It's honest. Kind people are allowed to have edges. The ones who truly care will meet you there. And the ones who don't were only ever comfortable with your silence. | It's not cold, it's honest. Kind people are allowed to have edges, the ones who truly care will meet you there, and the ones who don't were only ever comfortable with your silence. | PASS |
| 27 | A | Will it ever get easier? | Will it ever get easier? | PASS |
| 28 | B | Every time you don't shrink, you grow a little. | Every time you don't shrink, you grow a little. | PASS |
| 29 | A | Wait. Who are you? | Wait, who are you? | PASS |
| 30 | B | Look down. | Look down. | PASS |
| 31 | A | You're my shadow. | You're my shadow. | PASS |
| 32 | B | I only show up when you stand in the light. | I only show up when you stand in the light. | PASS |
| 33 | A | Then I guess I'll stand here more often. | then I guess I'll stand here more often. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 6600 frames, 110.000 s
- loudness: -14.0 LUFS integrated, true peak -3.4 dBTP, dead silence > 1.5 s: 0

## Result

PASS

