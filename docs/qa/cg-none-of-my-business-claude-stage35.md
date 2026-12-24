# STAGE 3.5 — cg-none-of-my-business-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | You bought an arcade machine? And you're dating a drummer now? | You bought an arcade machine, and you're dating a drummer now. | PASS |
| 02 | A | Funny. I have zero interest in other people's lives. That's why I hate it when people step into mine. | Funny, I have zero interest in other people's lives. That's why I hate it when people step into mine. | PASS |
| 03 | B | I'm not stepping in. I'm your friend. Friends say things. | I'm not stepping in, I'm your friend, friends say things. | PASS |
| 04 | A | Think how much freedom I give everyone. Do whatever you want. All I ask is the same courtesy back. | Think how much freedom I give everyone. Do whatever you want. All I ask is the same courtesy back. | PASS |
| 05 | B | So I just stay quiet while you do this? | So I just stay quiet while you do this. | PASS |
| 06 | A | That's what I do for you. I don't care who you're dating, or where your money goes. | That's what I do for you. I don't care who you're dating or where your money goes. | PASS |
| 07 | B | Okay, last summer I bought a boat. You never said a word. | Okay, last summer I bought a boat you never said a word | PASS |
| 08 | A | Or why you changed careers twice. Unless you ask me, I just assume you've got it handled. | or why you changed careers twice, unless you ask me, I just assume you've got it handled. | PASS |
| 09 | B | I don't think you've got this handled. You left the bank to bake bread. | I don't think you've got this handled. You left the bank to bake bread. | PASS |
| 10 | A | That's the part that fascinates me. My choices don't touch your life, and you still get upset. | That's the part that fascinates me. My choices don't touch your life and you still get upset. | PASS |
| 11 | B | I'm not upset. I'm concerned. There's a difference. | I'm not upset. I'm concerned. There's a difference. | PASS |
| 12 | A | Your face went red when you walked in. You're not even involved. | Your face went red when you walked in. You're not even involved. | PASS |
| 13 | B | I lost sleep over the drummer, you know. Two whole nights. | I lost sleep over the drummer, you know, two whole nights. | PASS |
| 14 | A | Picture it. Sitting in your own house, pulse racing, over a decision someone else made in theirs. | Picture it sitting in your own house pulse racing over a decision someone else made in theirs | PASS |
| 15 | B | Somebody has to worry about you. You never explain anything. | Somebody has to worry about you. You never explain anything. | PASS |
| 16 | A | Here's what gets me. People act like I owe them a reason for things that need nobody's approval. | Here's what gets me, people act like I owe them a reason for things that need nobody's approval. | PASS |
| 17 | B | Fine. Then explain this one. Why would you spend your money on that? | Fine, then explain this one. Why would you spend your money on that? | PASS |
| 18 | A | Because that money landed in my account after long hours of my own work. | because that money landed in my account after long hours of my own work. | PASS |
| 19 | B | Exactly. Long hours. You could have saved it. | Exactly, long hours, you could have saved it. | PASS |
| 20 | A | My rent is paid. My savings are full. Then I decided my own fun was a good use of the rest. | My rent is paid, my savings are full, then I decided my own fun was a good use of the rest. | PASS |
| 21 | B | And if I'd bought it? You'd have said something. | And if I'd bought it, you'd have said something. | PASS |
| 22 | A | I would. I'd have asked to play. Speaking of which... player two. You in? | I would I'd have asked to play speaking of which player two you in | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.7 dBTP, dead silence > 1.5 s: 0

## Result

PASS

