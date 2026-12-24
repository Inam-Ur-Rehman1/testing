# STAGE 3.5 — cg-not-a-runner-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | Rough month? Come running with me tomorrow. It honestly changed my life. | Rough month, come running with me tomorrow, it honestly changed my life. | PASS |
| 02 | A | Life can get as hard as it likes. I'm still not getting into running. | Life can get as hard as it likes. I'm still not getting into running. | PASS |
| 03 | B | That's exactly what I said before my first race. | That's exactly what I said before my first race. | PASS |
| 04 | A | One hard thing happens, and suddenly people are training for a half marathon. | One hard thing happens, and suddenly people are training for a half-marathon. | PASS |
| 05 | B | Because it works. You should try it. | Because it works, you should try it. | PASS |
| 06 | A | Absolutely not. I'll recover a different way. | Absolutely not. I'll recover a different way. | PASS |
| 07 | B | After my breakup, I started running eight miles at five thirty, in the rain. | After my breakup, I started running 8 miles at 5.30 in the rain. | PASS |
| 08 | A | After mine, I ordered food. We all have our methods. | After mine, I ordered food. We all have our methods. | PASS |
| 09 | B | Running is different. It's a secret to happiness nobody told you about. | Running is different. It's a secret to happiness. Nobody told you about | PASS |
| 10 | A | Every runner says that. Like they found an ancient scroll in a cave. | Every runner says that, like they found an ancient scroll in a cave. | PASS |
| 11 | B | Just come once. It clears your head. That's all I'm asking. | Just come once, it clears your head, that's all I'm asking. | PASS |
| 12 | A | My head is fine. It's my lungs I'm worried about. | My head is fine. It's my lungs I'm worried about. | PASS |
| 13 | B | Everyone knows the first mile is the hardest. Then it gets easier. | Everyone knows the first mile is the hardest, then it gets easier. | PASS |
| 14 | A | I found an even easier mile. It's the one I don't run. | I found an even easier mile. It's the one I don't run. | PASS |
| 15 | B | I just hate picturing you stuck at home, sad, while the sun comes up. | I just hate picturing you stuck at home sad while the sun comes up. | PASS |
| 16 | A | I'm not stuck. I'm resting on the couch, with soup. And I've heard runners talk about a high. | I'm not stuck, I'm resting on the couch with soup, and I've heard runners talk about a high. | PASS |
| 17 | B | It's real. Around forty-five minutes in, everything just lifts. | It's real. Around 45 minutes in, everything just lifts. | PASS |
| 18 | A | Forty-five minutes of lows, just to check? No thanks. | 45 minutes of lows just to check. No thanks. | PASS |
| 19 | B | Fine. But you have to admit, runners are committed. | Fine, but you have to admit, runners are committed. | PASS |
| 20 | A | I respect it completely. You leave a warm bed at six on a Saturday. On purpose. | I respect it completely. You leave a warm bed at 6 on a Saturday, on purpose. | PASS |
| 21 | B | With my little vest full of snacks. Fourteen miles. | with my little vest full of snacks, 14 miles. | PASS |
| 22 | A | For no clear reason. Then you come home and post a map of it. | for no clear reason, then you come home and post a map of it. | PASS |
| 23 | B | The map is the best part. It shows where I went. | The map is the best part. It shows where I went. | PASS |
| 24 | A | You ran in a circle back home. If you ever see me running, don't ask my pace. Check what's chasing me. | You ran in a circle back home. If you ever see me running, don't ask my pace. Check what's chasing me. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.7 dBTP, dead silence > 1.5 s: 0

## Result

PASS

