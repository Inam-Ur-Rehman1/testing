# STAGE 3.5 — cg-early-to-the-gate-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Two hours early, and nobody is yelling. Is this allowed? | Two hours early and nobody is yelling, is this allowed? | PASS |
| 02 | B | Two hours? That's cutting it close. I've been here since four. | Two hours, that's cutting it close. I've been here since 4. | PASS |
| 03 | A | Since four? You sound like my dad. Is your family here? | Since 4, you sound like my dad, is your family here? | PASS |
| 04 | B | They're parking the car. I came ahead to guard the gate for them. | They're parking the car. I came ahead to guard the gate for them. | PASS |
| 05 | A | My dad woke us at a quarter to four, for a flight at noon. | My dad woke us at a quarter to four for a flight at noon. | PASS |
| 06 | B | Smart man. Traffic, security, weather. Noon is basically morning. | Smart man, traffic, security, weather, noon is basically morning. | PASS |
| 07 | A | The airport wasn't even awake. He stood by the door, sighing. | The airport wasn't even awake. He stood by the door, sighing. | PASS |
| 08 | B | Because somebody lost a passport. And your mother was still packing. | because somebody lost a passport and your mother was still packing. | PASS |
| 09 | A | My brother took a shower, and Dad drove like the plane was rolling. | My brother took a shower, and Dad drove like the plane was rolling. | PASS |
| 10 | B | Then you got there four hours early. Good thing we left when we did. | Then you got there four hours early. Good thing we left when we did. | PASS |
| 11 | A | They were still flying the plane in. Then we stood at the gate. | They were still flying the plane in, then we stood at the gate. | PASS |
| 12 | B | Boarding could start any minute. The time on the ticket is a suggestion. | Boarding could start any minute. The time on the ticket is a suggestion. | PASS |
| 13 | A | So now I travel alone. Nobody asks for my passport every seven seconds. | So now I travel alone. Nobody asks for my passport every seven seconds. | PASS |
| 14 | B | Then who tells you you'll miss the flight while you're at the gate? | Then who tells you you'll miss the flight while you're at the gate? | PASS |
| 15 | A | Nobody. I follow the signs and get on. It's suspiciously peaceful. | Nobody, I follow the signs and get on. It's suspiciously peaceful. | PASS |
| 16 | B | Peaceful, or just quiet? My kids still roll their eyes at me. | Peaceful or just quiet, my kids still roll their eyes at me. | PASS |
| 17 | A | Quiet. Last trip I checked my passport every seven seconds. For him. | Quiet. Last trip I checked my passport every seven seconds. For him. | PASS |
| 18 | B | Then call him. He's probably been awake since four. | Then call him. He's probably been awake since 4. | PASS |
| 19 | A | If I call, he'll ask where my passport is. Twice. | If I call, he'll ask where my passport is, twice. | PASS |
| 20 | B | So let him ask. That question is how a dad says, I love you. | So let him ask, that question is how a dad says I love you. | PASS |
| 21 | A | Fine. I'll call him, and tell him I got here three hours early. | Fine, I'll call him, and tell him I got here three hours early. | PASS |
| 22 | B | Three hours? He'll be proud. Good thing you left when you did. | Three hours, he'll be proud. Good thing you left when you did." | PASS |
| 23 | A | He isn't even traveling with me, and he's still managing the trip. | He isn't even traveling with me, and he's still managing the trip. | PASS |
| 24 | B | From inside your head. Now stand up. Boarding could start any minute. | From inside your head, now stand up. Boarding could start any minute. | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 7200 frames, 120.000 s
- loudness: -14.0 LUFS integrated, true peak -3.6 dBTP, dead silence > 1.5 s: 0

## Result

PASS

