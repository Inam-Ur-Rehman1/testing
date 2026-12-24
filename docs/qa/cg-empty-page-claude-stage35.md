# STAGE 3.5 — cg-empty-page-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | I'm not making any plans for next year. | I'm not making any plans for next year. | PASS |
| 02 | B | Why not? | Why not? | PASS |
| 03 | A | Because I made a list for this year. | Because I made a list for this year. | PASS |
| 04 | B | What was on it? | What was on it? | PASS |
| 05 | A | A new job. Some money saved. Asking her to marry me. | A new job, some money saved asking her to marry me. | PASS |
| 06 | B | And? | And... | PASS |
| 07 | A | The job let me go. The savings ran out. She left in April. | The job let me go. The savings ran out. She left in April. | PASS |
| 08 | B | You kept telling me you were just busy. | You kept telling me you were just busy. | PASS |
| 09 | A | I didn't know how to say it. One night, I ended up sitting on the kitchen floor. | I didn't know how to say it. One night, I ended up sitting on the kitchen floor. | PASS |
| 10 | B | Doing what? | Doing what? | PASS |
| 11 | A | Talking out loud, to nobody. I hadn't done that since I was a kid. | Talking out loud to nobody. I hadn't done that since I was a kid. | PASS |
| 12 | B | What did you say? | What did you say? | PASS |
| 13 | A | I can't do this on my own anymore. | I can't do this on my own anymore. | PASS |
| 14 | B | And then? | And then... | PASS |
| 15 | A | Nothing. Just the fridge humming. | Nothing, just the fridge humming. | PASS |
| 16 | B | What time was it? | What time was it? | PASS |
| 17 | A | Three in the morning. Then you called, and said you'd hit my name by accident. | 3 in the morning, then you called and said you'd hit my name by accident. | PASS |
| 18 | B | It wasn't an accident. I woke up with your name in my head, and I didn't know why. | It wasn't an accident. I woke up with your name in my head and I didn't know why. | PASS |
| 19 | A | So why say it was? | So why say it was? | PASS |
| 20 | B | I felt silly, so I lied. You asked for help, and a phone rang. Maybe help isn't a plan. Maybe it's a person. | I felt silly so I lied. You asked for help and a phone rang. Maybe help isn't a plan, maybe it's a person. | PASS |
| 21 | A | I thought nobody heard me. | I thought nobody heard me. | PASS |
| 22 | B | Somebody did. | Somebody did. | PASS |
| 23 | A | So what do I do about next year? | So what do I do about next year? | PASS |
| 24 | B | Leave the page empty. And when I call, pick up. | Leave the page empty, and when I call, pick up. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 5100 frames, 85.000 s
- loudness: -14.2 LUFS integrated, true peak -3.3 dBTP, dead silence > 1.5 s: 0

## Result

PASS

