# STAGE 3.5 — cg-long-story-short-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | You sent me a fourteen-minute voice note last night. Fourteen minutes. I timed it. | You sent me a 14-minute voice note last night. 14 minutes. I timed it. | PASS |
| 02 | A | I know. Three minutes in, I said sorry, this is already too long. Then I kept going for another ten. | I know three minutes in I said sorry this is already too long then I kept going for another 10 | PASS |
| 03 | B | So why say sorry at all, if you're not going to stop? | So why say sorry at all, if you're not going to stop? | PASS |
| 04 | A | The apology doesn't mean I'm wrapping up. It's a quick note about the trouble I'm about to keep causing you. | The apology doesn't mean I'm wrapping up. It's a quick note about the trouble I'm about to keep causing you. | PASS |
| 05 | B | Just tell me what happened. That's all a story needs. | Just tell me what happened. That's all a story needs. | PASS |
| 06 | A | That's the problem. I can't tell a story without a huge amount of background first. | That's the problem. I can't tell a story without a huge amount of background first. | PASS |
| 07 | B | You started with something that happened at work this morning. | You started with something that happened at work this morning. | PASS |
| 08 | A | Six minutes later, I'm explaining the personality of a woman from work who left in twenty twenty-one. | Six minutes later, I'm explaining the personality of a woman from work who left in 2021. | PASS |
| 09 | B | Why would I ever need to know about her? | Why would I ever need to know about her? | PASS |
| 10 | A | It's relevant. You'll understand why, eventually. | It's relevant. You'll understand why eventually. | PASS |
| 11 | B | But you never get back to the first story. | But you never get back to the first story. | PASS |
| 12 | A | Every time I get close to the end, I remember another detail, and it opens a whole new storyline. | Every time I get close to the end, I remember another detail, and it opens a whole new storyline. | PASS |
| 13 | B | Like the part where you asked if you ever told me about her sister. | Like the part where you asked if you ever told me about her sister. | PASS |
| 14 | A | And if I ever say long story short, get comfortable. You're getting the longest version there is. | And if I ever say long story short, get comfortable, you're getting the longest version there is. | PASS |
| 15 | B | With details even the people involved would call unnecessary. | with details even the people involved would call unnecessary. | PASS |
| 16 | A | Then come the little breaks where I forget I'm talking to an actual person. | Then come the little breaks, where I forget I'm talking to an actual person. | PASS |
| 17 | B | Hold on, I'm looking for my keys. I heard that part. Twice. | Hold on, I'm looking for my keys. I heard that part twice. | PASS |
| 18 | A | Then, why is this person parked like that? Sorry, I'm opening a snack. Anyway, back to what I was saying. | Then why is this person parked like that? Sorry, I'm opening a snack. Anyway, back to what I was saying. | PASS |
| 19 | B | That's not a voice note. It's a whole documentary about your afternoon. | That's not a voice note, it's a whole documentary about your afternoon. | PASS |
| 20 | A | With the odd mention of the thing we were actually talking about. I know. | With the odd mention of the thing we were actually talking about, I know. | PASS |
| 21 | B | I gave up at minute six. I'm not wasting my evening on that. | I gave up at minute six. I'm not wasting my evening on that. | PASS |
| 22 | A | That's a shame. Minute twelve is where I said I'd already paid for your dinner tonight. | That's a shame. Minute 12 is where I said I'd already paid for your dinner tonight. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.3 LUFS integrated, true peak -3.9 dBTP, dead silence > 1.5 s: 0

## Result

PASS

