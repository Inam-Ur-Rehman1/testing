# STAGE 3.5 — cg-simple-until-the-hotel-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | Here we are. Cheap, close to everything, and honestly, it's just a room. | Here we are, cheap, close to everything, and honestly it's just a room. | PASS |
| 02 | A | I always thought I was a simple person. Then you booked this hotel. | I always thought I was a simple person. Then you booked this hotel. | PASS |
| 03 | B | What's wrong with it? You're the most easygoing person I know. | What's wrong with it? You're the most easygoing person I know. | PASS |
| 04 | A | I am. No designer clothes, no jewelry. Pizza on the couch makes me happy. | I am no designer clothes. No jewelry pizza on the couch makes me happy | PASS |
| 05 | B | So what's the problem? It's clean. | So what's the problem? It's clean. | PASS |
| 06 | A | Brown carpet. Buzzing lights. And a flowery bedspread that's older than you. | brown carpet, buzzing lights, and a flowery bedspread that's older than you. | PASS |
| 07 | B | It's vintage. It has character. | It's vintage, it has character. | PASS |
| 08 | A | It turned me into the most difficult guest alive. Absolutely not. | It turned me into the most difficult guest alive, absolutely not. | PASS |
| 09 | B | Relax. We're only here to sleep. | Relax, we're only here to sleep. | PASS |
| 10 | A | Exactly. Do you know how much sleep means to me? | Exactly. Do you know how much sleep means to me? | PASS |
| 11 | B | So we stay out all day, see everything, and only come back at night. | So we stay out all day, see everything, and only come back at night. | PASS |
| 12 | A | And enjoy myself, knowing this room is waiting for me like the set of a mystery show. | and enjoy myself, knowing this room is waiting for me like the set of a mystery show. | PASS |
| 13 | B | Okay, fine. The bathroom is a little rough. | Okay, fine. The bathroom is a little rough. | PASS |
| 14 | A | It looks like a public swimming pool. And why is one wooden chair facing the bed? | It looks like a public swimming pool, and why is one wooden chair facing the bed? | PASS |
| 15 | B | I thought you'd be happy I saved us money. Now I feel terrible. | I thought you'd be happy. I saved us money. Now I feel terrible." | PASS |
| 16 | A | Don't feel bad. I just read the reviews. Seven years of them, with zoomed in photos. | Don't feel bad, I just read the reviews. Seven years of them with zoomed in photos. | PASS |
| 17 | B | Seven years? From who? | Seven years from who? | PASS |
| 18 | A | A retired couple. Margaret says the hallway has a strange smell. That's enough. We're not staying. | A retired couple. Margaret says the hallway has a strange smell. That's enough. We're not staying. | PASS |
| 19 | B | But the nicer place down the street costs a hundred more. | But the nicer place down the street costs a hundred more. | PASS |
| 20 | A | Fine. I'll happily pay a hundred more for that. | Fine, I'll happily pay a hundred more for that. | PASS |
| 21 | B | You won't even pay four dollars for delivery. | You won't even pay $4 for delivery. | PASS |
| 22 | A | Because that's irresponsible. My money rules are very situational. | Because that's irresponsible. My money rules are very situational. | PASS |
| 23 | B | So now you need a luxury suite? | So now you need a luxury suite. | PASS |
| 24 | A | No. I'm still a simple person. I just want a room that feels like a vacation, not a place they hide me while everyone searches. | No, I'm still a simple person. I just want a room that feels like a vacation, not a place they hide me while everyone searches. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -2.6 dBTP, dead silence > 1.5 s: 0

## Result

PASS

