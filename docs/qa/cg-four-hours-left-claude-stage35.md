# STAGE 3.5 — cg-four-hours-left-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | B | Your project is due Friday. Have you even started? | Your project is due Friday, have you even started? | PASS |
| 02 | A | Not yet. I'm a perfectionist and a procrastinator, so I'm stressed about the quality of something that doesn't exist. | Not yet. I'm a perfectionist and a procrastinator, so I'm stressed about the quality of something that doesn't exist. | PASS |
| 03 | B | That sounds exhausting. And kind of impossible. | That sounds exhausting and kind of impossible. | PASS |
| 04 | A | It's incredible, really. I get all the stress of doing the work, and none of the benefits of doing it. | It's incredible, really. I get all the stress of doing the work, and none of the benefits of doing it. | PASS |
| 05 | B | You had three whole weeks for this one project. | You had three whole weeks for this one project. | PASS |
| 06 | A | And I spent the first two worrying whether it would meet my standards. | and I spent the first two worrying whether it would meet my standards. | PASS |
| 07 | B | So what's left for the actual work? | So what's left for the actual work? | PASS |
| 08 | A | About four hours. To produce a masterpiece. | about four hours to produce a masterpiece. | PASS |
| 09 | B | Four hours? Who on earth plans their time like that? | Four hours, who on Earth plans their time like that? | PASS |
| 10 | A | Nobody plans it. And somehow I'm still shocked by the working conditions I created for myself. | Nobody plans it and somehow I'm still shocked by the working conditions I created for myself | PASS |
| 11 | B | I saw you at the desk all evening, though. You looked incredibly busy from the hallway. | I saw you at the desk all evening though. You looked incredibly busy from the hallway. | PASS |
| 12 | A | That's the worst part. I spend ages getting ready to be productive. | That's the worst part. I spend ages getting ready to be productive. | PASS |
| 13 | B | Getting ready how, exactly? Walk me through it. | getting ready how, exactly, walk me through it. | PASS |
| 14 | A | First I organize the desk. Every pen in a straight line. Then I make a snack. | First I organize the desk, every pen in a straight line, then I make a snack. | PASS |
| 15 | B | Okay, that's one hour gone. Then what happens? | Okay, that's one hour gone, then what happens? | PASS |
| 16 | A | Then I find the perfect playlist. Then I research the most efficient way to do the whole task. | Then I find the perfect playlist. Then I research the most efficient way to do the whole task. | PASS |
| 17 | B | Did you at least write the first page? Even one sentence? | Did you at least write the first page, even one sentence? | PASS |
| 18 | A | No. I watched a video about beating procrastination. Then I decided I'd done enough for today. | No, I watched a video about beating procrastination. Then I decided I'd done enough for today. | PASS |
| 19 | B | So after all that, nothing actually got done. | So after all that, nothing actually got done. | PASS |
| 20 | A | Not a single thing. But the room where something could get done is immaculate. | Not a single thing, but the room where something could get done is immaculate. | PASS |
| 21 | B | You're hopeless. Honestly, I'd have finished days ago and gone to bed early. | You're hopeless. Honestly, I'd have finished days ago and gone to bed early. | PASS |
| 22 | A | Then you'd have missed the best part. Watch. Four hours, starting now. | then you'd have missed the best part. Watch four hours starting now. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.1 LUFS integrated, true peak -3.5 dBTP, dead silence > 1.5 s: 0

## Result

PASS

