# STAGE 3.5 — cg-first-year-without-him-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Why do my eyes keep going back to one empty chair? | Why do my eyes keep going back to one empty chair? | PASS |
| 02 | B | Whose chair is it? | Whose chair is it? | PASS |
| 03 | A | My dad's. It's our first family dinner since we lost him. | My dad's. It's our first family dinner since we lost him. | PASS |
| 04 | B | What's the room like tonight? | What's the room like tonight? | PASS |
| 05 | A | Packed. Mom, my sister, the kids, the TV way too loud. | Packed Mom, My Sister, The Kids. The TV Way Too Loud. | PASS |
| 06 | B | And you? | And you. | PASS |
| 07 | A | All I can see is the one person who isn't here. | All I can see is the one person who isn't here. | PASS |
| 08 | B | A philosopher wrote about that exact feeling. | A philosopher wrote about that exact feeling. | PASS |
| 09 | A | Who? | Who? | PASS |
| 10 | B | Sartre, back in nineteen forty three. A crowded room, and all he noticed was the friend who never came. | Sartre back in 1943, a crowded room and all he noticed was the friend who never came. | PASS |
| 11 | A | So it's not only me. | So it's not only me. | PASS |
| 12 | B | One empty chair can be the loudest thing in a room. | One empty chair can be the loudest thing in a room. | PASS |
| 13 | A | He used to fall asleep in it after dinner... snoring right through the game. Now nobody sits there. Nobody says his name. We just talk about the food. | He used to fall asleep in it after dinner, snoring right through the game. Now nobody sits there. Nobody says his name. We just talk about the food. | PASS |
| 14 | B | Why don't you say it? | Why don't you say it? | PASS |
| 15 | A | If I start, I'll ruin the whole night for everybody. | If I start, I'll ruin the whole night for everybody. | PASS |
| 16 | B | Can I tell you a secret about that table? | Can I tell you a secret about that table? | PASS |
| 17 | A | What? | What? | PASS |
| 18 | B | Everyone's staring at the same chair. Your mom, your sister... all waiting for someone else to say his name first. He's right there, and nobody's allowed to talk to him. | Everyone's staring at the same chair. Your mom, your sister, all waiting for someone else to say his name first. He's right there, and nobody's allowed to talk to him. | PASS |
| 19 | A | They miss him too. | They miss him too. | PASS |
| 20 | B | That isn't you failing to move on. That's love still holding his shape. | That isn't you failing to move on. That's love still holding his shape. | PASS |
| 21 | A | So what do I do? | So what do I do? | PASS |
| 22 | B | Say his name. Tell the snoring story. | Say his name, tell the snoring story. | PASS |
| 23 | A | And if everybody cries? | and if everybody cries. | PASS |
| 24 | B | Then cry together for one minute. And he's back at the table. | Then cry together for one minute, and he's back at the table. | PASS |
| 25 | A | He'd laugh at us... crying over his snoring. | He'd laugh at us, crying over his snoring. | PASS |
| 26 | B | Then let him laugh. Is there an empty chair at your table this year? | Then let him laugh. Is there an empty chair at your table this year? | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 6480 frames, 108.000 s
- loudness: -14.0 LUFS integrated, true peak -3.3 dBTP, dead silence > 1.5 s: 0

## Result

PASS

