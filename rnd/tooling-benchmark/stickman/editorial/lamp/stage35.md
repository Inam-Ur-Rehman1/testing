# cg-nobody-checks-a5 · Stage 3.5 audio preflight

FLAC SHA-256 `d303bd98259798d22d2eed6354995cd9e297f8c2ccf8794784e060518bd40b49`

ffprobe verified 104 seconds at 48 kHz stereo. FFmpeg measured -14.03 LUFS and -3.58 dBTP. No silence of 1.5 seconds at −60 dBFS.

Whisper Small multilingual (faster-whisper 1.2.1, English, int8, beam 5) decoded the exact mix in consecutive groups up to 25 seconds without prior text or prompts. The table uses the repository’s number and punctuation normalization. For a difference in context, the affected scene must pass an isolated retry. See locked.json for the original line breaks. Main Account still checks the final encode.

**Scenes 1–10**
Why does nobody ever check in on me? How are you doing? I'm fine. That's why. That's not fair. I check on everybody. I know who called you last week. My sister, she was breaking down. And what did you do? I stayed on the line with her until two in the morning. Did you tell her how your week went?

**Scenes 11–17**
No, she already had too much on her plate. What actually happened in your week? I sat in my car for an hour. I couldn't even walk inside. Who knows about that? You, only you. So they aren't ignoring your pain. They've just never seen it. Shouldn't they be able to tell?

**Scenes 18–23**
You hide it too well, then you ache when nobody finds it. I don't want to feel like a burden. Did your sister feel like a burden? No, never. I was glad she reached out. Then why take that away from her? Take what away?

**Scenes 24–27**
the chance to be there for you. You trained everyone to see you as the strong one, so they bring you their storms and never think to ask about yours. They don't think you're unloved, they just think you're okay. So what do I do now? Tell one person one honest thing. That feels small.

**Scenes 28–32**
It's the hardest sentence you'll ever say. Let's practice. Right now. Yes, how are you doing? I'm... I'm exhausted. I just wished somebody would notice. There you are. I've been waiting to meet you.

## Verified words by scene

| Scene | Voice, Whisper and caption agree after normalization | Buffer (s) |
| --- | --- | --- |
| 01 | why does nobody ever check in on me | 0.367 |
| 02 | how are you doing | 0.367 |
| 03 | i'm fine | 0.367 |
| 04 | that's why | 0.367 |
| 05 | that's not fair i check on everybody | 0.367 |
| 06 | i know who called you last week | 0.367 |
| 07 | my sister she was breaking down | 0.367 |
| 08 | and what did you do | 0.367 |
| 09 | i stayed on the line with her until two in the morning | 0.367 |
| 10 | did you tell her how your week went | 0.367 |
| 11 | no she already had too much on her plate | 0.367 |
| 12 | what actually happened in your week | 0.367 |
| 13 | i sat in my car for an hour i couldn't even walk inside | 0.367 |
| 14 | who knows about that | 0.367 |
| 15 | you only you | 0.517 |
| 16 | so they aren't ignoring your pain they've just never seen it | 0.367 |
| 17 | shouldn't they be able to tell | 1.2 |
| 18 | you hide it too well then you ache when nobody finds it | 0.533 |
| 19 | i don't want to feel like a burden | 0.833 |
| 20 | did your sister feel like a burden | 0.6 |
| 21 | no never i was glad she reached out | 0.683 |
| 22 | then why take that away from her | 0.367 |
| 23 | take what away | 0.367 |
| 24 | the chance to be there for you you trained everyone to see you as the strong one so they bring you their storms and never think to ask about yours they don't think you're unloved they just think you're okay | 0.367 |
| 25 | so what do i do now | 1.067 |
| 26 | tell one person one honest thing | 0.367 |
| 27 | that feels small | 0.467 |
| 28 | it's the hardest sentence you'll ever say let's practice | 0.367 |
| 29 | right now | 0.733 |
| 30 | yes how are you doing | 0.5 |
| 31 | i'm i'm exhausted i just wished somebody would notice | 0.467 |
| 32 | there you are i've been waiting to meet you | 1.517 |

PASS for 32 scenes. Two baked sip effects at frames 1815 and 3367.
