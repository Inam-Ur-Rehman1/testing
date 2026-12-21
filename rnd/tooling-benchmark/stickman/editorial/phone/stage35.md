# cg-phone-only-rings-a5 · Stage 3.5 audio preflight

FLAC SHA-256 `1b8e0fd78ce29bd8024ae67fd20aa75bd26172f9e5f21ea63d6bb96d8202b63e`

ffprobe verified 90 seconds at 48 kHz stereo. FFmpeg measured -13.97 LUFS and -3.56 dBTP. No silence of 1.5 seconds at −60 dBFS.

Whisper Small multilingual (faster-whisper 1.2.1, English, int8, beam 5) decoded the exact mix in consecutive groups up to 25 seconds without prior text or prompts. The table uses the repository’s number and punctuation normalization. For a difference in context, the affected scene must pass an isolated retry. See locked.json for the original line breaks. Main Account still checks the final encode.

**Scenes 1–7**
Why does my phone only light up when somebody wants a favor? Like what? A quick drive, 20 bucks. Hey, you busy Saturday. And you never say no. Never, not even the midnight airport pickup. When was the last time someone called just to hear you? My birthday, two messages. One from the dentist.

**Scenes 8–13**
And the second one. Asking if I still had his spare cable. Yeah, that hurts. I didn't ask for a surprise party. Just one person wondering how I actually am. Hear me out. Aristotle wrote ten books on living well. Two are just on friendship. Two whole books about friends.

**Scenes 14–17**
Three types, ones who need you, ones who just want fun, and the rare real kind. Let me guess, I only get the first kind. A lot of us do, the second you stop being handy, they disappear. So I'm only worth keeping around when I'm useful.

**Scenes 18–21**
No, that just shows what they are offering. The real kind wants you well, period. He said you don't truly know someone until you've shared enough hard days together. It builds slow, but it doesn't leave. Then where's mine? It's two in the morning. I'm right here. What did I ask you for tonight? Nothing you just showed up.

**Scenes 22–22**
That's the third kind, so tell me honestly, do you already have one, or are you still looking?

## Verified words by scene

| Scene | Voice, Whisper and caption agree after normalization | Buffer (s) |
| --- | --- | --- |
| 01 | why does my phone only light up when somebody wants a favor | 0.367 |
| 02 | like what | 0.367 |
| 03 | a quick drive twenty bucks hey you busy saturday | 0.433 |
| 04 | and you never say no | 0.367 |
| 05 | never not even the midnight airport pickup | 0.367 |
| 06 | when was the last time someone called just to hear you | 0.367 |
| 07 | my birthday two messages one from the dentist | 0.367 |
| 08 | and the second one | 0.367 |
| 09 | asking if i still had his spare cable | 0.8 |
| 10 | yeah that hurts | 0.367 |
| 11 | i didn't ask for a surprise party just one person wondering how i actually am | 0.367 |
| 12 | hear me out aristotle wrote ten books on living well two are just on friendship | 0.367 |
| 13 | two whole books about friends | 0.367 |
| 14 | three types ones who need you ones who just want fun and the rare real kind | 0.367 |
| 15 | let me guess i only get the first kind | 0.367 |
| 16 | a lot of us do the second you stop being handy they disappear | 0.367 |
| 17 | so i'm only worth keeping around when i'm useful | 0.367 |
| 18 | no that just shows what they are offering the real kind wants you well period he said you don't truly know someone until you've shared enough hard days together it builds slow but it doesn't leave | 0.367 |
| 19 | then where's mine | 0.367 |
| 20 | it's two in the morning i'm right here what did i ask you for tonight | 0.5 |
| 21 | nothing you just showed up | 0.983 |
| 22 | that's the third kind so tell me honestly do you already have one or are you still looking | 1.517 |

PASS for 22 scenes. Two baked sip effects at frames 433 and 2108.
