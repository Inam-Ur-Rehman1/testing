# Video #11 Why Being Single Feels Like a Quiet Upgrade — storyboard (`cg-choosing-carefully-claude`)

Gemini's Dec 22 2026 11:10 PM PKT Live Sync assigned this: Claude Code's @davi87dp reference #3, **Dg5ge15yYbm** ("Single is a strong word / free from all evil", Instagram, 90.7 s, CoachFlow References file 1Ef8LF5RChxhi527nBi4UI_QRVmpHhPVA). It is built to the owner's **Peak 120 s 6-act standard** (Dec 22, 5:27 PM PKT) and uses **CoachFlow Official.mp3** (Dec 22, 6:23 PM PKT).

**Reference vs our build.** The reference is one person talking to camera about being single. Its beats, in order:
1. "Single" sounds like something is missing. What's actually missing is a few specific problems.
2. No suspicious morning texts, and no ex following a personal trainer from Miami.
3. No more being told to sleep, plus seventeen reasons not to.
4. Peaceful evenings, a steady appetite, and screen time that is no longer detective work.
5. When people ask "seeing anybody?", the answer is "improvements in my quality of life".
6. A bad day is now probably my own fault (a spill, an appointment, money).
7. No more decoding "do whatever you want" at work.
8. Free time: hobbies, and sleeping at normal hours. Not a night owl after all.
9. The ending: still believing in love, but keeping the new blood pressure, so choosing more carefully.

The two-person standard turns the monologue into a kitchen-table talk:
- **A (grey) is the hero.** He is content and warm.
- **B (black) is the nosy best friend.** He keeps asking "seeing anybody?", still checks the ex's profile, and pitches a set-up.

Every reference beat is kept in order and rewritten in our own words. The reference's catchphrase becomes "drama-free", and no line, title or art is copied. The reference's spilled drink becomes "something", per the content rule.

The 6-act arc adds these turns:
- **False fix:** the set-up for Friday.
- **Low point:** B's worry that A will wake up alone with nobody to blame.
- **Choice:** B admits he got a "do whatever you want" message herself this morning.

**Format.**
- 120.0 s, 1080×1920, 60 fps, one fixed 1× wide shot (no zoom, no cuts).
- 24 strictly alternating turns, 288 words, longest turn 18 words, 162 wpm of speech.
- Kokoro-82M voices: A am_michael, B bm_george.

**Set "kitchen" (new, `Kitchen.tsx`): a small apartment kitchen in the evening.** It uses the Option 7 seating at the kitchen table, with the warm pendant and B's plain mug. Around it:
- an olive wall over subway tiles;
- a window on a dusky city with a trailing plant on the sill;
- A's small sunset painting (his new hobby);
- a chalkboard under the lamp that reads **CoachFlow** / DINNER FOR ONE;
- a stove behind B, with a simmering pot (steam curls) and a kitchen timer whose red dial runs down all video. It rings as the last line ends.

**Audio.**
- **Music:** `score-cg-choosing-carefully-claude.mp3` is CoachFlow Official.mp3, looped once with a 1 s cross-fade, with a 1 s fade-in and a 1.5 s fade-out. It sits about −12 dB below the speech in pauses and −20 dB under the lines.
- **SFX:** one sip with a mug-down, and three soft timer chimes at the end.
- **Master:** −14.0 LUFS, ≤ −2 dBTP, 256 kbps AAC.

| Time (s) | Turn | Act | Who | Line | Picture / acting |
|---|---|---|---|---|---|
| 0.40–4.53 | 1 | 1 Hook | B | So, are you seeing anybody yet? It's been almost a year. | Frame 0: both seated at the kitchen table under the warm pendant. A, the grey hero, sits relaxed and content; B, the black friend, leans in with a plain mug. Behind them: a dusky city window with a plant on the sill, the chalkboard reading CoachFlow / DINNER FOR ONE, A's small sunset painting, and a pot simmering on the stove with the kitchen timer counting down. |
| 4.92–9.00 | 2 | 1 Hook | A | Single sounds so sad. I prefer to call it drama-free. | A smiles: drama-free. Reference beat: single is the wrong word for it (ref: "single is a strong word", rewritten) |
| 9.39–13.54 | 3 | 1 Hook | B | Drama-free? Single makes it sound like you're missing something. | B protests. |
| 13.93–18.61 | 4 | 2 Rising tension | A | I am missing something. A few specific problems I never want back. |  Reference beat: not missing anything but a few specific problems (ref) |
| 19.00–21.30 | 5 | 2 Rising tension | B | Like what? Sounds like a list. |  |
| 21.69–25.90 | 6 | 2 Rising tension | A | Nobody ruins my morning with a suspicious text anymore. | A smiles, light. Reference beat: no suspicious morning texts (ref) |
| 26.29–31.20 | 7 | 2 Rising tension | B | Speaking of which, your ex just followed a personal trainer from Miami. | Hidden detail: B is still checking the ex's profile for A. Reference beat: the ex following a personal trainer from Miami (ref) |
| 31.59–35.27 | 8 | 2 Rising tension | A | See? That used to be my whole evening. Now it's yours. | A smiles: that used to be his whole evening. |
| 35.66–39.50 | 9 | 2 Rising tension | B | He also posted that he sleeps great these days. |  |
| 39.89–44.80 | 10 | 3 False fix | A | Good for him. He'd tell me to sleep, then give me seventeen reasons not to. | A protests at the memory. Reference beat: told to sleep plus seventeen reasons not to (ref) |
| 45.19–50.70 | 11 | 3 False fix | B | Okay, forget him. My friend from work is single, funny, and he cooks. Friday? | False fix: B pitches a set-up for Friday. |
| 51.09–57.20 | 12 | 3 False fix | A | My evenings are peaceful. My appetite is steady. My screen time isn't detective work. | A, calm and sure: the peaceful list. Reference beat: peaceful evenings, steady appetite, screen time no longer detective work (ref) |
| 57.59–62.47 | 13 | 3 False fix | B | People keep asking me if you're seeing anybody. What do I tell them? |  Reference beat: people asking if I'm seeing anybody (ref) |
| 62.86–66.80 | 14 | 3 False fix | A | Tell them I'm seeing big improvements in my quality of life. | A smiles: the quality-of-life answer. Reference beat: seeing improvements in my quality of life (ref) |
| 67.25–71.64 | 15 | 4 Low point | B | You joke. But I worry you'll wake up alone with nobody to blame. | Low point: B, sad, worries A will wake up alone. |
| 72.03–77.18 | 16 | 4 Low point | A | That's the beautiful part. If my day goes wrong, it's probably my own fault. | A, calm: a bad day is now his own fault. **SIP**: B lifts the plain mug while A talks (72.38 s; sip SFX 73.36 s, mug down 74.50 s). A 0.8 s pause follows. Reference beat: a bad day is now probably my own fault (ref) |
| 78.37–83.65 | 17 | 4 Low point | B | So you spill something, forget an appointment, waste money on something silly. |  Reference beat: spills, appointments, money (ref; the drink becomes "something") |
| 84.04–88.25 | 18 | 5 Choice | A | Sure. But I'm not at work decoding what do whatever you want means. | A smiles. Reference beat: not decoding "do whatever you want" at work (ref) |
| 88.70–93.45 | 19 | 5 Choice | B | Honestly, I got one of those this morning. I still don't know the answer. | Choice: B looks down. B got one of those messages this morning. |
| 93.84–99.01 | 20 | 5 Choice | A | I spent whole evenings on one argument. Now I paint, and I sleep by ten. | A looks up: he paints now and sleeps by ten (the painting on the wall). Reference beat: whole evenings on one argument, now hobbies and sleep (ref) |
| 99.40–101.93 | 21 | 6 Callback | B | You were always a night owl, though. |  |
| 102.32–106.55 | 22 | 6 Callback | A | Turns out I wasn't. I was just dating someone who kept me up. | A smiles. Reference beat: not a night owl after all, just dating someone who kept me up (ref) |
| 106.94–111.35 | 23 | 6 Callback | B | So you've given up on love? No travel buddy, no dinner for two? | B protests: no dinner for two? |
| 111.80–117.94 | 24 | 6 Callback | A | I still believe in love. I just like my new blood pressure. So this time, I choose carefully. | Payoff: A, relieved and warm, still believes in love and chooses carefully. The timer rings as the line ends (three soft chimes), and dinner for one is ready. Reference beat: still believe in love, keeping the new blood pressure, choosing carefully (ref ending) |
| 118.00–120.00 | — | tail | — | (music tail) | The timer finishes ringing and both smile; the music fades over the last 1.5 s. |
