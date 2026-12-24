# STAGE 3.5 — cg-choosing-carefully-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | So, are you seeing anybody yet? It's been almost a year. | So are you seeing anybody yet? It's been almost a year. | PASS |
| 02 | A | Single sounds so sad. I prefer to call it drama-free. | Single sounds so sad. I prefer to call it drama free | PASS |
| 03 | B | Drama-free? Single makes it sound like you're missing something. | Drama-free, single makes it sound like you're missing something. | PASS |
| 04 | A | I am missing something. A few specific problems I never want back. | I am missing something, a few specific problems I never want back. | PASS |
| 05 | B | Like what? Sounds like a list. | Like what sounds like a list? | PASS |
| 06 | A | Nobody ruins my morning with a suspicious text anymore. | Nobody ruins my morning with a suspicious text anymore. | PASS |
| 07 | B | Speaking of which, your ex just followed a personal trainer from Miami. | Speaking of which, your ex just followed a personal trainer from Miami. | PASS |
| 08 | A | See? That used to be my whole evening. Now it's yours. | See, that used to be my whole evening. Now it's yours. | PASS |
| 09 | B | He also posted that he sleeps great these days. | He also posted that he sleeps great these days. | PASS |
| 10 | A | Good for him. He'd tell me to sleep, then give me seventeen reasons not to. | Good for him, he'd tell me to sleep. Then give me 17 reasons not to. | PASS |
| 11 | B | Okay, forget him. My friend from work is single, funny, and he cooks. Friday? | Okay, forget him. My friend from work is single, funny, and he cooks. Friday. | PASS |
| 12 | A | My evenings are peaceful. My appetite is steady. My screen time isn't detective work. | My evenings are peaceful. My appetite is steady. My screen time isn't detective work. | PASS |
| 13 | B | People keep asking me if you're seeing anybody. What do I tell them? | People keep asking me if you're seeing anybody. What do I tell them? | PASS |
| 14 | A | Tell them I'm seeing big improvements in my quality of life. | Tell them I'm seeing big improvements in my quality of life. | PASS |
| 15 | B | You joke. But I worry you'll wake up alone with nobody to blame. | You joke, but I worry you'll wake up alone with nobody to blame. | PASS |
| 16 | A | That's the beautiful part. If my day goes wrong, it's probably my own fault. | That's the beautiful part. If my day goes wrong, it's probably my own fault. | PASS |
| 17 | B | So you spill something, forget an appointment, waste money on something silly. | So you spill something, forget an appointment, waste money on something silly. | PASS |
| 18 | A | Sure. But I'm not at work decoding what do whatever you want means. | Sure, but I'm not at work decoding what do whatever you want means. | PASS |
| 19 | B | Honestly, I got one of those this morning. I still don't know the answer. | Honestly, I got one of those this morning. I still don't know the answer. | PASS |
| 20 | A | I spent whole evenings on one argument. Now I paint, and I sleep by ten. | I spent whole evenings on one argument. Now I paint and I sleep by ten. | PASS |
| 21 | B | You were always a night owl, though. | You were always a night owl, though. | PASS |
| 22 | A | Turns out I wasn't. I was just dating someone who kept me up. | Turns out I wasn't. I was just dating someone who kept me up. | PASS |
| 23 | B | So you've given up on love? No travel buddy, no dinner for two? | So you've given up on love. No travel buddy, no dinner for two. | PASS |
| 24 | A | I still believe in love. I just like my new blood pressure. So this time, I choose carefully. | I still believe in love, I just like my new blood pressure, so this time I choose carefully. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.6 dBTP, dead silence > 1.5 s: 0

## Result

PASS

