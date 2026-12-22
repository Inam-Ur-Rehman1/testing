# STAGE 3.5 — cg-talking-to-future-self-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | C | Remember, kiddo. You only get one wish. | Remember, kiddo, you only get one wish. | PASS |
| 02 | A | And it can be anything I want? | and it can be anything I want. | PASS |
| 03 | C | Anything at all. | anything at all. | PASS |
| 04 | A | Can I talk to someone? Anybody? | Can I talk to someone, anybody? | PASS |
| 05 | A | I want to talk to me. | I want to talk to me. | PASS |
| 06 | C | You could just find a mirror. | You could just find a mirror. | PASS |
| 07 | A | Nope. The big me. The grown-up me. | Nope, the big me, the grown-up me. | PASS |
| 08 | C | But why? | But why? | PASS |
| 09 | A | To see if it gets better. | to see if it gets better. | PASS |
| 10 | B | Wait, what... Oh. It's me. | Wait what? Oh, it's me. | PASS |
| 11 | A | It's you. | It's you. | PASS |
| 12 | B | So then I'm... us? | So then I'm us. | PASS |
| 13 | A | I used my wish so I could talk to you. Well, to me. So I could see if things get better. | I used my wish so I could talk to you. Well, to me, so I could see if things get better. | PASS |
| 14 | B | Wait, really? | Wait, really. | PASS |
| 15 | B | Oh, sorry about the mess. The playroom always looks like this, no matter how often I tidy it. | Oh, sorry about the mess. The playroom always looks like this, no matter how often I tidy it. | PASS |
| 16 | A | You have a playroom? | You have a playroom. | PASS |
| 17 | B | Well, my kids do. | Well, my kids do. | PASS |
| 18 | A | Kids? | Kids. | PASS |
| 19 | B | Yeah. I've got four kids. | Yeah, I've got four kids. | PASS |
| 20 | A | What's that like? | What's that like? | PASS |
| 21 | B | It's the best. They're the best. | It's the best. They're the best. | PASS |
| 22 | A | I bet they're really happy. | I bet they're really happy. | PASS |
| 23 | B | This little one. | This Little One | PASS |
| 24 | A | Wait, who's that? | Wait, who's that? | PASS |
| 25 | B | That's my wife. | That's my wife. | PASS |
| 26 | A | I guess she likes you because you've got everything. | I guess she likes you because you've got everything. | PASS |
| 27 | B | When we met, I had nothing. | When we met, I had nothing. | PASS |
| 28 | A | That's amazing. | That's amazing. | PASS |
| 29 | A | You got your kids so many building sets. | You got your kids so many building sets. | PASS |
| 30 | B | Those are in my office. They're all mine. | Those are in my office. They're all mine. | PASS |
| 31 | A | Oh. I'm too old for blocks. I'm the man of the house now. | Oh, I'm too old for blocks. I'm the man of the house now. | PASS |
| 32 | B | Hey, some of those sets say eighteen and up. | Hey, some of those sets say 18 and up. | PASS |
| 33 | B | Sorry. My kids get really loud sometimes. | Sorry, my kids get really loud sometimes. | PASS |
| 34 | A | Are they going to get in trouble? | Are they going to get in trouble? | PASS |
| 35 | B | Why would they... No. No. They're just kids. Kids are supposed to be loud. | Why would they? No, no, they're just kids. Kids are supposed to be loud. | PASS |
| 36 | A | I guess so. | I guess so. | PASS |
| 37 | B | And this one... catch! | And this one, catch. | PASS |
| 38 | A | Got it! | Got it. | PASS |
| 39 | A | I think it's time for me to go back. | I think it's time for me to go back. | PASS |
| 40 | B | Oh. Okay. Sorry if this didn't help much. | Oh, okay. Sorry if this didn't help much. | PASS |
| 41 | A | No, it did. | No, it did. | PASS |
| 42 | B | Do you have any questions? | Do you have any questions? | PASS |
| 43 | A | When did you get to be a kid again? | When did you get to be a kid again? | PASS |
| 44 | B | When I decided I could. | when I decided I could. | PASS |
| 45 | A | Oh. Do you have any questions for me? | Oh, do you have any questions for me? | PASS |
| 46 | B | How's Dad? | How's Dad? | PASS |
| 47 | A | Dad's good. He's really funny. | Dad's good, he's really funny. | PASS |
| 48 | B | Yeah. He really is. | Yeah, he really is. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 9876 frames, 164.600 s
- loudness: -14.0 LUFS integrated, true peak -3.1 dBTP, dead silence > 1.5 s: 0

## Result

PASS

