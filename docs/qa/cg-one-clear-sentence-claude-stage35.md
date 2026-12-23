# STAGE 3.5 — cg-one-clear-sentence-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | So... I've been thinking. There's just a lot going on right now. | So, I've been thinking, there's just a lot going on right now. | PASS |
| 02 | A | Good. I love direct communication. Disappoint me in one clear sentence, so I can get on with my day. | Good, I love direct communication. Disappoint me in one clear sentence so I can get on with my day. | PASS |
| 03 | B | It's not that simple. I don't want to hurt you. | It's not that simple, I don't want to hurt you. | PASS |
| 04 | A | I promise I handle rejection far better than I handle confusion. | I promise I handle rejection far better than I handle confusion. | PASS |
| 05 | B | What if I said I'm not sure I like this anymore? | What if I said I'm not sure I like this anymore? | PASS |
| 06 | A | Beautiful. Thank you for the update. See? That took four seconds. | Beautiful, thank you for the update. See, that took four seconds. | PASS |
| 07 | B | And if I'd changed my mind about Friday's plans? | and if I'd changed my mind about Friday's plans. | PASS |
| 08 | A | Fantastic. Pajamas back on. Look how much time we just saved. | Fantastic, pajamas back on. Look how much time we just saved. | PASS |
| 09 | B | You're taking this well. I thought slowly pulling back was easier. | You're taking this well, I thought slowly pulling back was easier. | PASS |
| 10 | A | That's what I can't stand. You change bit by bit, and I'm supposed to work it out. | That's what I can't stand. You change bit by bit, and I'm supposed to work it out. | PASS |
| 11 | B | I figured you'd notice eventually. | I figured you'd notice, eventually. | PASS |
| 12 | A | Through more and more disappointing chats. I compared today's messages to Tuesday's. I examined punctuation. | Through more and more disappointing chats, I compared today's messages to Tuesday's. I examined punctuation. | PASS |
| 13 | B | Punctuation? Really? | Punctuation, really. | PASS |
| 14 | A | I consulted people with no qualifications. My friend explained that a missing second hello meant you were pulling away. | I consulted people with no qualifications. My friend explained that a missing second hello meant you were pulling away. | PASS |
| 15 | B | Well... that one was actually true. | Well, that one was actually true. | PASS |
| 16 | A | Look at what we've become. All of it could have been avoided with one uncomfortable sentence. | look at what we've become, all of it could have been avoided with one uncomfortable sentence. | PASS |
| 17 | B | I thought being vague was kinder. | I thought being vague was kinder. | PASS |
| 18 | A | You spared my feelings by handing me a brand new set of feelings every morning. | You spared my feelings by handing me a brand new set of feelings every morning. | PASS |
| 19 | B | So you'd rather hear the hard truth right away? | So you'd rather hear the hard truth right away. | PASS |
| 20 | A | I'd rather be disappointed on Monday and start recovering Tuesday than spend three weeks wondering if I should be disappointed yet. | I'd rather be disappointed on Monday, and start recovering Tuesday than spend three weeks wondering if I should be disappointed yet. | PASS |
| 21 | B | Okay. I'm just trying to navigate where I'm at emotionally right now. | Okay, I'm just trying to navigate where I'm at emotionally right now. | PASS |
| 22 | A | That says nothing, beautifully. So do I delete your number, or keep Thursday free? I have groceries to buy. | That says nothing beautifully. So do I delete your number or keep Thursday free? I have groceries to buy. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.1 LUFS integrated, true peak -3.7 dBTP, dead silence > 1.5 s: 0

## Result

PASS

