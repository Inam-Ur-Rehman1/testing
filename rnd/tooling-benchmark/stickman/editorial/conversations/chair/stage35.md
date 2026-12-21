# cg-first-year-without-him-a5 · Stage 3.5 audio preflight

FLAC SHA-256 `f39050a2b2eaa09f24115130cdb7e6e483a39ff560369a55db4d920e45bfea5d`

ffprobe verified 108 seconds at 48 kHz stereo. FFmpeg measured -14.03 LUFS and -3.58 dBTP. No silence of 1.5 seconds at −60 dBFS.

Whisper Small multilingual (faster-whisper 1.2.1, English, int8, beam 5) decoded the exact mix in consecutive groups up to 25 seconds without prior text or prompts. The table uses the repository’s number and punctuation normalization. For a difference in context, the affected scene must pass an isolated retry. See locked.json for the original line breaks. Main Account still checks the final encode.

**Scenes 1–6**
How can one empty chair take up the whole room? Was it just you and your mom? There were 12 of us. Sunday dinner, kids everywhere. And you kept looking at that chair? I even put a fork there. I had to take it back. Whose place was it?

**Scenes 7–13**
Dad's our first year without him What would he have been doing slicing the roast telling us he knew what he was doing Did he know how he'd be holding the knife upside down? I Saw that smile. That's the first time I've told that story all day

**Scenes 14–19**
How come? Mom was doing okay. I didn't want to make her cry. Did she look over at his place? Every time somebody passed the gravy. Maybe she was waiting for somebody to say his name too. But what if she falls apart?

**Scenes 20–24**
Then sit with her, you know what else might happen. What? She might remember something about him, you've never heard. I found his apron this morning. It still smells like smoke. Take it downstairs, ask her about the roast.

**Scenes 25–27**
She'll tell you about the time he served it with the string still on There's your opening mom remember dad's first roast

## Verified words by scene

| Scene | Voice, Whisper and caption agree after normalization | Buffer (s) |
| --- | --- | --- |
| 01 | how can one empty chair take up the whole room | 1.767 |
| 02 | was it just you and your mom | 0.55 |
| 03 | there were twelve of us sunday dinner kids everywhere | 0.983 |
| 04 | and you kept looking at that chair | 0.767 |
| 05 | i even put a fork there i had to take it back | 1.0 |
| 06 | whose place was it | 0.367 |
| 07 | dad's our first year without him | 2.533 |
| 08 | what would he have been doing | 0.6 |
| 09 | slicing the roast telling us he knew what he was doing | 1.167 |
| 10 | did he know how | 0.467 |
| 11 | he'd be holding the knife upside down | 1.3 |
| 12 | i saw that smile | 0.367 |
| 13 | that's the first time i've told that story all day | 1.517 |
| 14 | how come | 0.817 |
| 15 | mom was doing okay i didn't want to make her cry | 1.083 |
| 16 | did she look over at his place | 0.7 |
| 17 | every time somebody passed the gravy | 1.3 |
| 18 | maybe she was waiting for somebody to say his name too | 2.2 |
| 19 | but what if she falls apart | 1.117 |
| 20 | then sit with her you know what else might happen | 1.967 |
| 21 | what | 1.283 |
| 22 | she might remember something about him you've never heard | 1.333 |
| 23 | i found his apron this morning it still smells like smoke | 1.55 |
| 24 | take it downstairs ask her about the roast | 1.783 |
| 25 | she'll tell you about the time he served it with the string still on | 1.433 |
| 26 | there's your opening | 0.383 |
| 27 | mom remember dad's first roast | 2.317 |

PASS for 27 scenes. Two baked sip effects at frames 1032 and 1434.
