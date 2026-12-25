# STAGE 3.5 — cg-same-river-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Do you ever miss the person you used to be? | Do you ever miss the person you used to be? | PASS |
| 02 | B | Which part of them? | Which part of them? | PASS |
| 03 | A | The one who laughed out loud. Who sang in the car. | the one who laughed out loud, who sang in the car. | PASS |
| 04 | B | And now? | And now... | PASS |
| 05 | A | Now I just get through the day. | Now I just get through the day. | PASS |
| 06 | B | What happened? | What happened? | PASS |
| 07 | A | Nothing big. Life just took a little at a time. | Nothing big. Life just took a little at a time. | PASS |
| 08 | B | See the water down there? | See the water down there. | PASS |
| 09 | A | Yeah. What about it? | Yeah, what about it? | PASS |
| 10 | B | Is it the same water that was here when we got here? | Is it the same water that was here when we got here? | PASS |
| 11 | A | No. It's moved on. | No, it's moved on. | PASS |
| 12 | B | A thinker said it thousands of years ago. You can't step into the same river twice. | A thinker said it thousands of years ago. You can't step into the same river twice. | PASS |
| 13 | A | So the old me is gone. | So the old me is gone. | PASS |
| 14 | B | Could he have made it through these years? | Could he have made it through these years? | PASS |
| 15 | A | No. He would have given up. | No, he would have given up. | PASS |
| 16 | B | And you? | And you. | PASS |
| 17 | A | I'm still here. Still showing up. Even when I'm tired. | I'm still here, still showing up, even when I'm tired. | PASS |
| 18 | B | He never had to carry what you carry. You're not a broken copy of him. You're the one who made it. | He never had to carry what you carry. You're not a broken copy of him. You're the one who made it. | PASS |
| 19 | A | Then why does it still hurt? | then why does it still hurt? | PASS |
| 20 | B | Same river. This pain can't stay the same either. | Same river, this pain can't stay the same either. | PASS |
| 21 | A | Will I ever laugh like that again? | Will I ever laugh like that again? | PASS |
| 22 | B | Not like before. Louder. So, do you miss who you were? Or are you proud of who you became? | Not like before, louder, so do you miss who you were or are you proud of who you became? | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 4680 frames, 78.000 s
- loudness: -14.2 LUFS integrated, true peak -3.9 dBTP, dead silence > 1.5 s: 0

## Result

PASS

