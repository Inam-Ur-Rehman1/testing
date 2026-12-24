# STAGE 3.5 — cg-never-left-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | I never ask for help. But I always notice who shows up. | I never ask for help, but I always notice who shows up. | PASS |
| 02 | B | So, who showed up this year? | So who showed up this year? | PASS |
| 03 | A | I kept a list. | I kept a list. | PASS |
| 04 | B | Why a list? | Why a list? | PASS |
| 05 | A | In March, my dad had a stroke. I slept in a hospital chair for eleven nights. | In March, my dad had a stroke. I slept in a hospital chair for 11 nights. | PASS |
| 06 | B | You never told me that. | You never told me that. | PASS |
| 07 | A | I didn't tell anyone. I just wrote down who checked on me. | I didn't tell anyone. I just wrote down who checked on me. | PASS |
| 08 | B | How many names? | How many names? | PASS |
| 09 | A | Only two names. A night nurse. And a stranger who bought me a sandwich. | Only two names, a night nurse and a stranger who bought me a sandwich. | PASS |
| 10 | B | That's it? | That's it. | PASS |
| 11 | A | Eleven nights. Not one friend asked. | 11 nights, not one friend asked. | PASS |
| 12 | B | Is my name on it? | is my name on it. | PASS |
| 13 | A | No. Not yours. | No, not yours. | PASS |
| 14 | B | Who fed your dog? | Who fed your dog? | PASS |
| 15 | A | My neighbor, I think. | My neighbor, I think. | PASS |
| 16 | B | Who left soup at your door every Tuesday? | who left soup at your door every Tuesday. | PASS |
| 17 | A | I figured that was my sister. | I figured that was my sister. | PASS |
| 18 | B | It was me. I knew you'd say fine, so I just kept your life running. | It was me, I knew you'd say fine, so I just kept your life running. | PASS |
| 19 | A | Then why didn't I see it? | Then why didn't I see it? | PASS |
| 20 | B | Your brain stops noticing what never changes. The clock. The fridge. It's called habituation. Nobody left you. Some of us stayed so long, we became the walls. | Your brain stops noticing what never changes. The clock, the fridge. It's called habituation. Nobody left you. Some of us stayed so long we became the walls. | PASS |
| 21 | A | I only counted the people who showed up. | I only counted the people who showed up. | PASS |
| 22 | B | Count the ones who never left. | Count the ones who never left. | PASS |
| 23 | A | Can I add one more name? | Can I add one more name? | PASS |
| 24 | B | Put it in pen. | Put it in pen. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 5100 frames, 85.000 s
- loudness: -14.2 LUFS integrated, true peak -4.0 dBTP, dead silence > 1.5 s: 0

## Result

PASS

