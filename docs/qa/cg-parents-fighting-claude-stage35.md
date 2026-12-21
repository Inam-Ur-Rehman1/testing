# STAGE 3.5 — cg-parents-fighting-claude

3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.

| Scene | Who | tts_text | Whisper | Result |
|---|---|---|---|---|
| 01 | A | Last night I heard my parents fighting about me. | Last night, I heard my parents fighting about me. | PASS |
| 02 | B | About you? | About you | PASS |
| 03 | A | Through the wall. Just like when I was twelve. | through the wall, just like when I was 12. | PASS |
| 04 | B | What happened? | What happened? | PASS |
| 05 | A | I lost my job two weeks ago. I didn't tell anyone. | I lost my job two weeks ago. I didn't tell anyone. | PASS |
| 06 | B | And yesterday? | and yesterday. | PASS |
| 07 | A | Yesterday I packed the car and drove four hours home. Didn't even call first. | Yesterday I packed the car and drove 4 hours home. Didn't even call first. | PASS |
| 08 | B | How did they take it? | How did they take it? | PASS |
| 09 | A | Mom hugged me at the door. Dad just took my bag. Nobody said a word. | Mom hugged me at the door. Dad just took my bag. Nobody said a word. | PASS |
| 10 | B | That sounds okay. | That sounds okay. | PASS |
| 11 | A | That's what I thought. Then, around midnight... Mom's voice. Dad's voice. My name. | That's what I thought. Then around midnight, Mom's voice, Dad's voice my name. | PASS |
| 12 | B | What were they saying? | What were they saying? | PASS |
| 13 | A | I didn't want to know. I put a pillow over my head. I'm twenty four, and I hid under a pillow. | I didn't want to know. I put a pillow over my head. I'm 24 and I hid under a pillow. | PASS |
| 14 | B | So you never found out? | So you never found out. | PASS |
| 15 | A | I did, this morning. Dad texted me... from downstairs. | I did this morning. Dad texted me from downstairs. | PASS |
| 16 | B | He texted you from downstairs? | He texted you from downstairs. | PASS |
| 17 | A | Yeah. That's my dad. | Yeah, that's my dad. | PASS |
| 18 | B | What did it say? | What did it say? | PASS |
| 19 | A | They were fighting about my sheets. Mom wanted to put fresh ones on. Dad said, leave them. He'll want the old ones. | They were fighting about my sheets. Mom wanted to put fresh ones on. Dad said, leave them. He'll want the old ones. | PASS |
| 20 | B | That was the fight? | That was the fight. | PASS |
| 21 | A | That was the whole fight. | That was the whole fight. | PASS |
| 22 | B | What else did he write? | What else did he write? | PASS |
| 23 | A | Losing a job isn't losing at life. Sleep as long as you need. I'm making eggs. You don't need a plan to come down for breakfast. I'm proud of you either way. | Losing a job isn't losing at life. Sleep as long as you need. I'm making eggs. You don't need a plan to come down for breakfast. I'm proud of you either way. | PASS |
| 24 | B | Did you go down? | Did you go down? | PASS |
| 25 | A | Not yet. I'm sitting on the stairs. I can smell the eggs. I've been sitting here twenty minutes. | Not yet I'm sitting on the stairs. I can smell the eggs. I've been sitting here 20 minutes. | PASS |
| 26 | B | Why not? | Why not? | PASS |
| 27 | A | Because I left this house to become somebody... and I came back with nothing. | Because I left this house to become somebody, and I came back with nothing. | PASS |
| 28 | B | Man, your dad argued with your mom over bed sheets for you. You really think he cares about the job? | Man, your dad argued with your mom over bed sheets for you. You really think he cares about the job. | PASS |
| 29 | A | He kept my old sheets. | He kept my old sheets. | PASS |
| 30 | B | Go eat your eggs. They're getting cold. | Go eat your eggs, they're getting cold. | PASS |
| 31 | A | Yeah. | Yeah. | PASS |
| 32 | B | Some of you just thought, that's my dad. And some of you thought, I'd give anything for that. Which one are you? | Some of you just thought that's my dad, and some of you thought I'd give anything for that. Which one are you? | PASS |

## Master

- ffprobe: 1080x1920, 60/1 fps, yuv420p, bt709, 8760 frames, 146.000 s
- loudness: -13.9 LUFS integrated, true peak -3.3 dBTP, dead silence > 1.5 s: 0

## Result

PASS

