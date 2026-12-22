# STAGE 3.5 — cg-one-page-by-eight-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | One page. Printed, signed and handed in by eight tomorrow. | One page, printed, signed, and handed in by 8 tomorrow. | PASS |
| 02 | B | Midnight on a Sunday, and you drove fifty-five minutes for one page? | midnight on a Sunday and you drove 55 minutes for one page. | PASS |
| 03 | A | For this page. My new job doesn't start until they hold it. | For this page, my new job doesn't start until they hold it. | PASS |
| 04 | B | It's on your phone. Why can't they take the phone? | It's on your phone, why can't they take the phone? | PASS |
| 05 | A | That office trusts paper more than people. I can't argue tonight. | That office trusts paper more than people. I can't argue tonight. | PASS |
| 06 | B | Your TV talks to the internet. Your lights listen. No printer? | Your TV talks to the internet, your lights listen, no printer. | PASS |
| 07 | A | I texted eight people. Five don't own one. Two have no ink. | I texted eight people, five don't own one, two have no ink. | PASS |
| 08 | B | And number eight? | and number eight | PASS |
| 09 | A | Hasn't touched the Wi-Fi since twenty eighteen. So here I am. | Hasn't touched the Wi-Fi since 2018, so here I am. | PASS |
| 10 | B | Your text said, random question, do you have a printer. Not even a hello. | Your text said, random question, do you have a printer, not even a hello. | PASS |
| 11 | A | It was an emergency. Tomorrow I'm buying my own printer. | It was an emergency. Tomorrow I'm buying my own printer. | PASS |
| 12 | B | You said that two and a half years ago, at this desk. | You said that two and a half years ago at this desk. | PASS |
| 13 | A | Then I'll buy it. It's only eighty dollars. No more midnight calls. | Then I'll buy it. It's only $80, no more midnight calls. | PASS |
| 14 | B | That's what hurts. A printer is the only reason you ever call. | That's what hurts. A printer is the only reason you ever call. | PASS |
| 15 | A | You're right. Every month I didn't call, it got harder. | You're right. Every month I didn't call, it got harder. | PASS |
| 16 | B | So you waited for an emergency. Emergencies don't need an apology. | So you waited for an emergency. Emergencies don't need an apology. | PASS |
| 17 | A | You were the first one I texted. The other eight were in case you said no. | You were the first one I texted. The other eight were in case you said no. | PASS |
| 18 | B | Then why write random question, instead of that? | Then, why write random question instead of that? | PASS |
| 19 | A | Asking for a printer felt easier than asking for my friend back. | Asking for a printer felt easier than asking for my friend back. | PASS |
| 20 | B | No printer? What about the next emergency? | No printer, what about the next emergency? | PASS |
| 21 | A | So no printer. I'll drive here every Tuesday afternoon, with nothing to print. | So no printer. I'll drive here every Tuesday afternoon with nothing to print. | PASS |
| 22 | B | Every Tuesday? Nothing is due on a Tuesday afternoon. | Every Tuesday, nothing is due on a Tuesday afternoon. | PASS |
| 23 | A | That's the point. No deadlines. Just the drive, and I say hello first. | That's the point. No deadlines, just the drive and I say hello first. | PASS |
| 24 | B | Done. One page, still warm. See you Tuesday, not in two and a half years. | Done, one page, still warm. See you Tuesday, not in two and a half years. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.5 dBTP, dead silence > 1.5 s: 0

## Result

PASS

