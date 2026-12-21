# cg-parents-fighting-a5 · Stage 3.5 audio preflight

FLAC SHA-256 `2f0ae31b821c1bb6f93be098f623e985f5682d62391f742130b19a21b35d4571`

ffprobe verified 146 seconds at 48 kHz stereo. FFmpeg measured -14.03 LUFS and -3.41 dBTP. No silence of 1.5 seconds at −60 dBFS.

Whisper Small multilingual (faster-whisper 1.2.1, English, int8, beam 5) decoded the exact mix in consecutive groups up to 25 seconds without prior text or prompts. The table uses the repository’s number and punctuation normalization. For a difference in context, the affected scene must pass an isolated retry. See locked.json for the original line breaks. Main Account still checks the final encode.

**Scenes 1–6**
Last night, I heard my parents arguing about me. Through your bedroom wall? Yeah, I was eight years old again for a minute. What brought you back home? I lost my job. Yesterday, I packed everything into my car. What did you hear?

**Scenes 7–11**
Dad said he couldn't believe I'd come back like this. And then? I put my pillow over my ears. Same thing I did as a kid. So you missed the rest? I knew the rest. I was the one who was supposed to make it.

**Scenes 12–17**
What happened this morning? Mom was putting a load of laundry in. I said I was sorry. For coming home? Yeah, she looked at me like I'd started speaking French. Did you tell her what you heard? I did. She said they were arguing about the sheets.

**Scenes 18–22**
What about the sheets? She put the good ones on my bed. Dad wanted the old blue ones. How come? He said losing a job was hard enough. I should get to sleep in my own bed. Did you ask him about it?

**Scenes 23–27**
He's downstairs playing piano. I can hear him from here. What's keeping you up here? I told him I'd come back somebody. I came back with two boxes. And while you were counting boxes, he was looking for your favorite sheets. He kept them all this time.

**Scenes 28–31**
Sounds like he was ready for you to come home. He just started playing our old duet. Go tell him the part you heard. Let him finish this time. Dad, can I play the other part with you?

## Verified words by scene

| Scene | Voice, Whisper and caption agree after normalization | Buffer (s) |
| --- | --- | --- |
| 01 | last night i heard my parents arguing about me | 1.55 |
| 02 | through your bedroom wall | 0.95 |
| 03 | yeah i was eight years old again for a minute | 1.7 |
| 04 | what brought you back home | 1.033 |
| 05 | i lost my job yesterday i packed everything into my car | 1.05 |
| 06 | what did you hear | 1.567 |
| 07 | dad said he couldn't believe i'd come back like this | 1.717 |
| 08 | and then | 0.983 |
| 09 | i put my pillow over my ears same thing i did as a kid | 2.383 |
| 10 | so you missed the rest | 1.117 |
| 11 | i knew the rest i was the one who was supposed to make it | 2.6 |
| 12 | what happened this morning | 0.933 |
| 13 | mom was putting a load of laundry in i said i was sorry | 1.7 |
| 14 | for coming home | 0.417 |
| 15 | yeah she looked at me like i'd started speaking french | 2.383 |
| 16 | did you tell her what you heard | 0.833 |
| 17 | i did she said they were arguing about the sheets | 2.617 |
| 18 | what about the sheets | 0.417 |
| 19 | she put the good ones on my bed dad wanted the old blue ones | 2.25 |
| 20 | how come | 0.817 |
| 21 | he said losing a job was hard enough i should get to sleep in my own bed | 2.433 |
| 22 | did you ask him about it | 0.983 |
| 23 | he's downstairs playing piano i can hear him from here | 2.017 |
| 24 | what's keeping you up here | 1.2 |
| 25 | i told him i'd come back somebody i came back with two boxes | 2.15 |
| 26 | and while you were counting boxes he was looking for your favorite sheets | 2.717 |
| 27 | he kept them all this time | 2.083 |
| 28 | sounds like he was ready for you to come home | 2.217 |
| 29 | he just started playing our old duet | 2.483 |
| 30 | go tell him the part you heard let him finish this time | 2.483 |
| 31 | dad can i play the other part with you | 3.467 |

PASS for 31 scenes. Two baked sip effects at frames 1997 and 6435.
