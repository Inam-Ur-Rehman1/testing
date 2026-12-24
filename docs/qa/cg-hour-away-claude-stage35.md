# STAGE 3.5 — cg-hour-away-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | You live an hour from this job. Why do you even work here? | You live an hour from this job. Why do you even work here? | PASS |
| 02 | A | Good morning to you too. I like it here. | Good morning to you too. I like it here. | PASS |
| 03 | B | Did you not pass any other jobs on your way over? | Did you not pass any other jobs on your way over? | PASS |
| 04 | A | I passed a few. Three towns, two shopping centers, a hospital. | I passed a few. Three towns, two shopping centers, a hospital. | PASS |
| 05 | B | About four hundred businesses, just to come here and be miserable with us. | about 400 businesses just to come here and be miserable with us. | PASS |
| 06 | A | I'm not miserable. You're the one who looks miserable. | I'm not miserable. You're the one who looks miserable. | PASS |
| 07 | B | Your commitment to this place fascinates me. Neither of us wants to be here. | Your commitment to this place fascinates me. Neither of us wants to be here. | PASS |
| 08 | A | Speak for yourself. I chose this place. It's the best team I've ever worked with. | Speak for yourself. I chose this place. It's the best team I've ever worked with. | PASS |
| 09 | B | I complain about waking up at seven thirty, and you casually say you've been up since four forty-five. | I complain about waking up at 7.30 and you casually say you've been up since 4.45. | PASS |
| 10 | A | I like the quiet roads. I listen to a book and watch the sun come up. | I like the quiet roads. I listen to a book and watch the sun come up. | PASS |
| 11 | B | For what? We answer emails and update spreadsheets. We're not launching a satellite. | For what, we answer emails and update spreadsheets. We're not launching a satellite. | PASS |
| 12 | A | Maybe not. But the people who read those spreadsheets still need them done right. | Maybe not, but the people who read those spreadsheets still need them done right. | PASS |
| 13 | B | And you know way too much about the traffic in three different counties. | and you know way too much about the traffic in three different counties. | PASS |
| 14 | A | If I leave before quarter past six, I miss the construction on the highway. That's just planning. | If I leave before quarter past six, I miss the construction on the highway. That's just planning. | PASS |
| 15 | B | After that, you describe it like a supply chain. Make a left at the donut shop. | After that you describe it like a supply chain make a left at the donut shop | PASS |
| 16 | A | It's a good donut shop. I'd bring you one, if you said please. | It's a good donut shop. I'd bring you one if you said please. | PASS |
| 17 | B | Imagine a terrible day at work, then sitting in your car another hour, thinking about it. | Imagine a terrible day at work, then sitting in your car another hour, thinking about it. | PASS |
| 18 | A | That hour is the best part. By the time I get home, I've forgiven everybody. | That hour is the best part. By the time I get home, I've forgiven everybody. | PASS |
| 19 | B | Or gotten angry again, thought about quitting, and started dreading tomorrow. | or gotten angry again, thought about quitting and started dreading tomorrow. | PASS |
| 20 | A | Sometimes. Then I'm ready for tomorrow, and I walk in the door calm. | Sometimes, then I'm ready for tomorrow and I walk in the door calm. | PASS |
| 21 | B | Meanwhile, I'm home in my pajamas eating dinner before you've left the parking lot. | Meanwhile, I'm home in my pajamas eating dinner before you've left the parking lot. | PASS |
| 22 | A | And still bringing today's problems to the table. I leave mine on the highway. | and still bringing today's problems to the table, I leave mine on the highway. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.2 LUFS integrated, true peak -3.9 dBTP, dead silence > 1.5 s: 0

## Result

PASS

