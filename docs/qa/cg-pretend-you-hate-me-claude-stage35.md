# STAGE 3.5 — cg-pretend-you-hate-me-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Promise me something. If anyone starts talking bad about me, pretend you hate me too. | Promise me something if anyone starts talking bad about me pretend you hate me, too | PASS |
| 02 | B | Pretend I can't stand you? Why would I do that? | Pretend I can't stand you, why would I do that? | PASS |
| 03 | A | So you get all the details. Please don't waste a perfect chance by defending my honor. | So you get all the details. Please don't waste a perfect chance by defending my honor. | PASS |
| 04 | B | You want me to just sit there and let them say it? | You want me to just sit there and let them say it. | PASS |
| 05 | A | For fifteen minutes, put our friendship aside and give the performance of your life. | For 15 minutes, put our friendship aside and give the performance of your life. | PASS |
| 06 | B | Fine. Let me try. Honestly, I've never really liked him either. | Fine, let me try. Honestly, I've never really liked him either. | PASS |
| 07 | A | Beautiful. You're doing great. Now we're getting somewhere. | Beautiful, you're doing great. Now we're getting somewhere. | PASS |
| 08 | B | What do I do while they talk? Just stand there? | What do I do while they talk? Just stand there. | PASS |
| 09 | A | Nod now and then. Look a little disgusted. Ask follow-up questions, like you really care. | Nod now and then. Look a little disgusted. Ask follow-up questions like you really care. | PASS |
| 10 | B | And if they start to get suspicious of me? | and if they start to get suspicious of me. | PASS |
| 11 | A | Bring up something annoying I actually do. It builds trust. I'll forgive you later. | Bring up something annoying I actually do. It builds trust. I'll forgive you later. | PASS |
| 12 | B | Something annoying you actually do. That list is long. | Something annoying you actually do. That list is long. | PASS |
| 13 | A | Pick one. We have a bigger goal here. And don't come back with some vague summary. | Pick one, we have a bigger goal here, and don't come back with some vague summary. | PASS |
| 14 | B | What's wrong with, they were talking about you? | What's wrong with they were talking about you? | PASS |
| 15 | A | Everything. What did they say, exactly? Who started it? Who agreed? Who stayed suspiciously quiet? | Everything what did they say exactly who started it who agreed who stayed suspiciously quiet | PASS |
| 16 | B | You want me to take notes on who stayed quiet? | You want me to take notes on who stayed quiet. | PASS |
| 17 | A | Yes. Was my name brought up naturally, or were they waiting for a chance? I need the whole transcript. | Yes, was my name brought up naturally or were they waiting for a chance? I need the whole transcript. | PASS |
| 18 | B | Even their facial expressions? | even their facial expressions. | PASS |
| 19 | A | Facial expressions. Every unnecessary pause. And the things I've supposedly done that I don't remember doing. | facial expressions, every unnecessary pause, and the things I've supposedly done that I don't remember doing. | PASS |
| 20 | B | Wait. What have you supposedly done? | Wait, what have you supposedly done? | PASS |
| 21 | A | Apparently there's a version of me out there who's way busier than I am. Running drama across three friend groups. | Apparently, there's a version of me out there who's way busier than I am, running drama across three friend groups. | PASS |
| 22 | B | And where's the real you while all that happens? | And where's the real you while all that happens? | PASS |
| 23 | A | At home, eating pasta, watching TV. Where am I finding the time? | At home eating pasta, watching TV, where am I finding the time? | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.4 dBTP, dead silence > 1.5 s: 0

## Result

PASS

