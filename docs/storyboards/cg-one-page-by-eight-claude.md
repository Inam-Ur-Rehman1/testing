# Video #9 The Midnight Printer Run That Saved a Friendship — storyboard (`cg-one-page-by-eight-claude`)

Assigned by Gemini's Dec 22 2026 11:10 PM PKT Live Sync: Claude Code's @davi87dp reference #1, **Dgx39MjSlqE "You will need a printer one day"** (Instagram, 84.17 s, CoachFlow References file 1U72Y0iQWcEGRk5CaR28AMm95FkXD1QMf), built to the owner's **Peak 120 s 6-act standard** (Dec 22, 5:27 PM PKT) with **CoachFlow Official.mp3** (Dec 22, 6:23 PM PKT).

**Reference vs our build.** The reference is one man talking to camera in his car. Its beats, in order: you can live without a printer, but every 2.5 years you desperately need one → never on a Tuesday afternoon, always late on a Sunday with a form due by 8 AM → a smart TV and voice-controlled lights but no paper → texting people you haven't spoken to in months, "random question, do you have a printer?", no greeting → everyone has no ink, or a printer off the Wi-Fi since 2018 → the one working printer is 55 minutes away, for a page already on your phone → "tomorrow I'm buying a printer" → the crisis passes, $80 feels too much → "see you in two and a half years". The 120 s two-person standard needs two speakers, so the monologue becomes a dialogue between the man (A, grey hero) and the friend 55 minutes away who owns the printer (B, black). Every beat is kept in order and rewritten in our own words (no line, title or art copied). The standard's 6-act arc adds the low point and the choice: he only ever calls this friend for the printer, he admits B was the first person he texted, and he decides to come every Tuesday afternoon with nothing to print. The callback ending turns the reference's "see you in two and a half years" into "see you Tuesday".

**Format.** 120.0 s, 1080×1920, 60 fps, one fixed 1× wide shot (no zoom, no cuts). 24 strictly alternating turns, 268 words, longest turn 16 words, 159 wpm of speech. Kokoro-82M voices: A am_michael (1.04), B bm_george (1.0). Gate files: locked `config/locked/cg-one-page-by-eight-claude.json`, Stage 3.5 `docs/qa/cg-one-page-by-eight-claude-stage35.md`.

**Set "printer" (new, `Office.tsx`): the friend's home office at midnight.** The Option 7 seating (worn desk seen side-on, green pendant, plain mug by **B**, A's manila folder holding the form), with a new room for the tone:
- deep teal wall over dark wood panelling;
- a rainy night window with a city skyline on the left;
- a wall clock at 11:52 that creeps forward in real time;
- a black felt letter board under the lamp that reads **CoachFlow** in white;
- the story's object, the friend's inkjet printer on the filing cabinet behind B. Its amber light blinks from frame 0. It wakes (green) during turn 23 and prints the page, which hangs from the front slot until the end.

**Audio.**
- **Music:** `score-cg-one-page-by-eight-claude.mp3` is CoachFlow Official.mp3 (SHA-256 436b3bed…bb730) looped once with a 1 s equal-power cross-fade to cover 120 s, with a 1 s fade-in and a 1.5 s fade-out. It sits about −12 dB below the speech in the pauses (measured −26.7 dB RMS vs speech −14.4) and −20 dB under every spoken line.
- **SFX:** one sip with a mug-down knock, the printer's wake chime and soft feed ticks.
- **Master:** −14.0 LUFS, ≤ −2 dBTP, 256 kbps AAC, 48 kHz stereo.

| Time (s) | Turn | Act | Who | Line (as shown) | Picture / acting |
|---|---|---|---|---|---|
| 0.40–4.68 | 1 | 1 Hook | A | One page. Printed, signed and handed in by eight tomorrow. | Frame 0: both seated across the desk under the green pendant; A's folder by his hand; the printer's amber light blinking on the cabinet behind B; rain on the window; clock 11:52. Reference beat: the form due by 8 AM (ref: document to print, sign and submit before 8:00 a.m.) |
| 5.26–9.96 | 2 | 1 Hook | B | Midnight on a Sunday, and you drove fifty-five minutes for one page? |  Reference beat: the worst possible time, 55 minutes away (ref: 10:47 p.m. on a Sunday; the one working printer 55 minutes away) |
| 10.54–14.64 | 3 | 1 Hook | A | For this page. My new job doesn't start until they hold it. | A taps the desk (protest knit) — he needs this page.  |
| 15.22–18.64 | 4 | 2 Rising tension | B | It's on your phone. Why can't they take the phone? |  Reference beat: the info is already on the phone (ref: a sheet with information I already have on my phone) |
| 19.50–23.73 | 5 | 2 Rising tension | A | That office trusts paper more than people. I can't argue tonight. | A sighs and slumps a little.  |
| 24.50–29.23 | 6 | 2 Rising tension | B | Your TV talks to the internet. Your lights listen. No printer? |  Reference beat: smart TV + voice lights, no paper (ref: a TV on the internet, lights by voice, no paper) |
| 29.81–34.07 | 7 | 2 Rising tension | A | I texted eight people. Five don't own one. Two have no ink. |  Reference beat: texting people for a printer; no ink (ref: everybody who owns one has no ink) |
| 34.65–36.19 | 8 | 2 Rising tension | B | And number eight? |   |
| 36.77–40.87 | 9 | 2 Rising tension | A | Hasn't touched the Wi-Fi since 2018. So here I am. | A smiles at the absurdity. Reference beat: Wi-Fi since 2018 (ref: a printer that hasn't connected to Wi-Fi since 2018) |
| 41.45–46.65 | 10 | 3 False fix | B | Your text said, random question, do you have a printer. Not even a hello. |  Reference beat: "random question, do you have a printer" with no greeting (ref) |
| 47.23–51.23 | 11 | 3 False fix | A | It was an emergency. Tomorrow I'm buying my own printer. | A pushes back with a protest gesture. Reference beat: the vow: tomorrow I'm buying a printer (ref) |
| 51.81–55.44 | 12 | 3 False fix | B | You said that two and a half years ago, at this desk. | B stays calm, unmoved.  |
| 56.02–60.41 | 13 | 3 False fix | A | Then I'll buy it. It's only eighty dollars. No more midnight calls. |  Reference beat: $80 (ref: can't justify $80 on a printer) |
| 60.99–65.48 | 14 | 3 False fix | B | That's what hurts. A printer is the only reason you ever call. | B names what hurts; the room holds still.  |
| 66.06–69.59 | 15 | 4 Low point | A | You're right. Every month I didn't call, it got harder. | **SIP** — B lifts the plain mug while A talks (66.41–68.81 s; sip SFX 67.39, mug down 68.53), then a 1 s pause before turn 16.  |
| 71.17–76.03 | 16 | 4 Low point | B | So you waited for an emergency. Emergencies don't need an apology. |   |
| 76.89–81.54 | 17 | 4 Low point | A | You were the first one I texted. The other eight were in case you said no. | A's eyes glisten; a tear; the honest admission.  |
| 83.11–86.66 | 18 | 5 Choice | B | Then why write random question, instead of that? |   |
| 87.52–91.73 | 19 | 5 Choice | A | Asking for a printer felt easier than asking for my friend back. | A's sad face; quiet.  |
| 92.31–95.63 | 20 | 5 Choice | B | No printer? What about the next emergency? |   |
| 96.21–101.51 | 21 | 6 Callback | A | So no printer. I'll drive here every Tuesday afternoon, with nothing to print. | A looks up: the decision.  |
| 102.09–106.32 | 22 | 6 Callback | B | Every Tuesday? Nothing is due on a Tuesday afternoon. |   |
| 106.90–111.71 | 23 | 6 Callback | A | That's the point. No deadlines. Just the drive, and I say hello first. | A smiles. The printer wakes (chime at ~105.7 s, LED amber → green) and feeds the page from ~107.3 s with soft ticks.  |
| 112.57–118.00 | 24 | 6 Callback | B | Done. One page, still warm. See you Tuesday, not in two and a half years. | The printed page hangs from the printer (done ~112.2 s); both smile (relief) — the hero's warm ending. Reference beat: see you in two and a half years (ref ending), turned into "see you Tuesday" |
| 118.00–120.00 | — | tail | — | (music tail) | Both hold the closing smile. The page stays on the printer, the clock reads 11:54, and the music fades out over the last 1.5 s. |
