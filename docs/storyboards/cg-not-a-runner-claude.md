# Video #12 Why I Will Never Get Into Running — storyboard (`cg-not-a-runner-claude`)

Gemini's Dec 22 2026 11:10 PM PKT Live Sync assigned this: Claude Code's @davi87dp reference #4, **DbylFjNsVNs** ("Not getting into running", Instagram, 79.3 s, CoachFlow References file 1GWnChDkvT5-QbUCf4JWhgkmhoJRfUHAN). It is built to the owner's **Peak 120 s 6-act standard** (Dec 22, 5:27 PM PKT) and uses **CoachFlow Official.mp3** (Dec 22, 6:23 PM PKT).

**Reference vs our build.** The reference is one person talking to camera in a parked car. Its beats, in order:
1. However hard life gets, I'm not getting into running.
2. One hard life event and suddenly people train for a half marathon. I'll get over it differently.
3. Dumped and up at 5:30 for eight miles in the rain, versus dumped and ordering food. Different methods.
4. Runners describe it like an ancient secret to happiness. "It clears my head." My head is fine; it's my lungs.
5. "The first mile is the hardest." I found an easier mile: the one I don't run.
6. The runner's high, versus 45 minutes of runner's low to check.
7. Respect: leaving a warm bed at 6 a.m. on a Saturday, a tiny vest full of snacks, 14 miles for no clear reason.
8. Then uploading a map of escaping nothing and coming back to the same house.
9. The ending: if you ever see me running, don't ask my pace, look behind me.

The two-person standard turns the monologue into a talk at a dining table before dawn:
- **A (grey) is the hero.** Witty, warm and at peace, getting through it his own way, and genuinely respectful of runners.
- **B (black) is the friend who found running after a breakup** and keeps pushing A to come along.

Every reference beat is kept in order and rewritten in our own words; no line, title or art is copied. "Heal" becomes "recover" and "resting", because the advertiser-friendly gate reads it as a medical claim. Two Kokoro fixes changed the wording of beat 6: "runner's" sounds like "runners", so A says "I've heard runners talk about a high" and "Forty-five minutes of lows, just to check? No thanks."

The 6-act arc adds these turns:
- **False fix:** B's "just come once, it clears your head".
- **Low point:** B pictures A stuck at home, sad, while the sun comes up; A answers that he is resting, not stuck.
- **Choice:** B softens ("runners are committed") and A chooses respect.

**Format.**
- 120.0 s, 1080×1920, 60 fps, one fixed 1× wide shot (no zoom, no cuts).
- 24 strictly alternating turns, 286 words, longest turn 21 words, 162 wpm of speech.
- Kokoro-82M voices: A am_michael, B bm_george.

**Set "runner" (new, `Runner.tsx`): the runner friend's flat before dawn.** It uses the Option 7 seating at the dining table, with the warm pendant and B's plain mug. Around it:
- a slate-blue wall over painted wood panelling;
- a window on a sleeping street with one street lamp, rain streaking past and drops sliding down the glass;
- a cork board under the lamp with B's race bib that reads **CoachFlow** / HALF MARATHON · 1402;
- three finisher medals on ribbons, swaying a little;
- the front door behind B, with orange running shoes on the mat. As the last line ends, the porch light comes on behind the frosted glass, a courier's silhouette with a bag appears, and the bell rings twice: the hero's food delivery.

**Audio.**
- **Music:** `score-cg-not-a-runner-claude.mp3` is CoachFlow Official.mp3, looped once with a 1 s cross-fade, with a 1 s fade-in and a 1.5 s fade-out. It sits about −12 dB below the speech in pauses and −20 dB under the lines.
- **SFX:** one sip with a mug-down, and a two-tone doorbell at the end.
- **Master:** −14.0 LUFS, ≤ −2 dBTP, 256 kbps AAC.

| Time (s) | Turn | Act | Who | Line | Picture / acting |
|---|---|---|---|---|---|
| 0.40–5.13 | 1 | 1 Hook | B | Rough month? Come running with me tomorrow. It honestly changed my life. | Frame 0: both seated at the dining table under the warm pendant in the runner friend's flat before dawn. A, the grey hero, sits relaxed and amused; B, the black friend, leans in beside a plain mug. Behind them: a rainy window on a sleeping street, a cork board under the lamp with B's race bib reading CoachFlow / HALF MARATHON, three finisher medals, and the front door with orange running shoes on the mat. |
| 5.54–10.06 | 2 | 1 Hook | A | Life can get as hard as it likes. I'm still not getting into running. | A smiles: not happening. Reference beat: not getting into running however hard life gets (ref, rewritten) |
| 10.47–14.28 | 3 | 1 Hook | B | That's exactly what I said before my first race. | B protests. |
| 14.69–19.76 | 4 | 2 Rising tension | A | One hard thing happens, and suddenly people are training for a half marathon. | A, calm, names the pattern. Reference beat: one hard life event and suddenly a half marathon (ref) |
| 20.17–22.91 | 5 | 2 Rising tension | B | Because it works. You should try it. |  |
| 23.32–26.74 | 6 | 2 Rising tension | A | Absolutely not. I'll recover a different way. |  Reference beat: I'll heal differently (ref; "recover" here, see the note above) |
| 27.15–32.61 | 7 | 2 Rising tension | B | After my breakup, I started running eight miles at five thirty, in the rain. | Rain streaks the window behind A: B's 5:30 runs. Reference beat: up at 5:30 for eight miles in the rain after being dumped (ref) |
| 33.02–36.81 | 8 | 2 Rising tension | A | After mine, I ordered food. We all have our methods. | A smiles: food was the method. Reference beat: dumped and ordering food; different methods (ref) |
| 37.22–42.29 | 9 | 2 Rising tension | B | Running is different. It's a secret to happiness nobody told you about. |  Reference beat: runners describe a secret to happiness (ref) |
| 42.70–47.19 | 10 | 3 False fix | A | Every runner says that. Like they found an ancient scroll in a cave. | A protests at the hype. Reference beat: like an ancient secret (ref) |
| 47.60–51.83 | 11 | 3 False fix | B | Just come once. It clears your head. That's all I'm asking. | False fix: B pitches one run. Reference beat: it clears my head (ref) |
| 52.24–55.77 | 12 | 3 False fix | A | My head is fine. It's my lungs I'm worried about. | A smiles. Reference beat: my head is fine, it's my lungs (ref) |
| 56.18–61.12 | 13 | 3 False fix | B | Everyone knows the first mile is the hardest. Then it gets easier. |  Reference beat: the first mile is the hardest (ref) |
| 61.53–65.58 | 14 | 3 False fix | A | I found an even easier mile. It's the one I don't run. | A smiles: the easier mile. Reference beat: an easier mile: the one I don't run (ref) |
| 66.07–70.80 | 15 | 4 Low point | B | I just hate picturing you stuck at home, sad, while the sun comes up. | Low point: B pictures A stuck at home at sunrise. |
| 71.21–76.93 | 16 | 4 Low point | A | I'm not stuck. I'm resting on the couch, with soup. And I've heard runners talk about a high. | A, calm: resting on the couch, with soup. **SIP**: B lifts the plain mug while A talks (71.56 s; sip SFX 72.54 s, mug down 73.68 s). A 0.8 s pause follows. Reference beat: heard of the runner's high (ref) |
| 78.14–82.84 | 17 | 4 Low point | B | It's real. Around forty-five minutes in, everything just lifts. |  |
| 83.25–87.17 | 18 | 5 Choice | A | Forty-five minutes of lows, just to check? No thanks. | A protests: no thanks. Reference beat: 45 minutes of lows to check (ref) |
| 87.66–91.19 | 19 | 5 Choice | B | Fine. But you have to admit, runners are committed. | Choice: B looks down and softens. |
| 91.60–97.37 | 20 | 5 Choice | A | I respect it completely. You leave a warm bed at six on a Saturday. On purpose. | A looks up: real respect for the commitment. Reference beat: respect: leave a warm bed at 6 a.m. on a Saturday, voluntarily (ref) |
| 97.78–101.88 | 21 | 6 Callback | B | With my little vest full of snacks. Fourteen miles. | B's medals sway on the wall. Reference beat: a tiny vest full of snacks, 14 miles (ref) |
| 102.29–106.44 | 22 | 6 Callback | A | For no clear reason. Then you come home and post a map of it. | A smiles. Reference beat: no clear reason; upload a map (ref) |
| 106.85–110.61 | 23 | 6 Callback | B | The map is the best part. It shows where I went. | B protests: the map is the best part. |
| 111.10–117.97 | 24 | 6 Callback | A | You ran in a circle back home. If you ever see me running, don't ask my pace. Check what's chasing me. | Payoff: A, relieved and warm. As the line ends the porch light comes on behind the door's frosted glass, a courier's silhouette with a bag appears and the doorbell rings twice: A's food has arrived. Reference beat: escaped nothing, back to the same house; if you see me running, don't ask my pace, look behind me (ref ending) |
| 118.00–120.00 | — | tail | — | (music tail) | The courier waits behind the glass, the bell's second tone fades, both smile; the music fades over the last 1.5 s. |
