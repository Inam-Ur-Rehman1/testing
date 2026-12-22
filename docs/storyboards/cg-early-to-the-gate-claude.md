# Video #10 The Dad Who Still Gets Me to the Gate Early — storyboard (`cg-early-to-the-gate-claude`)

Assigned by Gemini's Dec 22 2026 11:10 PM PKT Live Sync: Claude Code's @davi87dp reference #2, **DexOB2dMZd3** ("Travel without family / airport never stressful", Instagram, 107.1 s, CoachFlow References file 1HC5YcwhcWA5sK5We3l0W4CalKUHet8jU), built to the owner's **Peak 120 s 6-act standard** (Dec 22, 5:27 PM PKT) with **CoachFlow Official.mp3** (Dec 22, 6:23 PM PKT).

**Reference vs our build.** The reference is one man talking to camera about flying alone. Its beats, in order:
1. Travelling alone, the airport is calm (two hours early, bag checked, security done, sitting at the gate): where's the yelling?
2. Growing up, Dad woke everyone before four for a noon flight. He stood at the door with the keys, sighing.
3. Mom was still packing, someone lost a passport, and the brother took a shower.
4. Dad drove like the plane was on the runway. They arrived four hours early, and he said "good thing we left when we did", while the plane was still being flown in.
5. Dad made everyone stand at the gate because boarding "could start any minute".
6. Now alone, nobody asks for the passport every seven seconds or announces a missed flight at the gate. It's suspiciously peaceful.
7. Payoff: he still arrives three hours early, because Dad manages the trip from inside his head.

The 120 s two-person standard needs two speakers. So the monologue becomes a conversation at the gate between the grown son (A, grey hero) and a stranger who has been at the gate since four (B, black), the very kind of dad he grew up with.

Every reference beat is kept in order and rewritten in our own words (no line, title or art copied). The beverage becomes a plain unnamed cup, per the content rule. The 6-act arc adds the low point and the choice: travelling alone is peaceful, or just quiet; he checks his passport for his dad anyway; B tells him to call his dad, because asking for the passport twice is how a dad says I love you. The ending keeps the reference payoff, and the callback ("Boarding could start any minute") lands as the board really flips to BOARDING.

**Format.**
- 120.0 s, 1080×1920, 60 fps, one fixed 1× wide shot (no zoom, no cuts).
- 24 strictly alternating turns, 286 words, longest turn 14 words, 163 wpm of speech.
- Kokoro-82M voices: A am_michael, B bm_george.
- Gate files: locked `config/locked/cg-early-to-the-gate-claude.json`; Stage 3.5 `docs/qa/cg-early-to-the-gate-claude-stage35.md`.

**Set "gate" (new, `Airport.tsx`): an airport gate just before nine.** The Option 7 seating, used here as a small gate-café table, with the warm pendant and A's plain cup. Around it:
- a slate terminal wall over grey panels and a terrazzo floor;
- a tall window on the left: dawn over the apron, a parked plane with a blinking red beacon, and runway lights;
- a departures board under the lamp, reading **CoachFlow** over "GATE 12 · ON TIME" (it flips to a green "BOARDING" in the last line);
- a terminal clock at 8:58, three hours before the noon flight;
- B's big red roller suitcase beside his chair.

**Audio.**
- **Music:** `score-cg-early-to-the-gate-claude.mp3`, CoachFlow Official.mp3 (SHA-256 436b3bed…bb730) looped once with a 1 s equal-power cross-fade, with a 1 s fade-in and a 1.5 s fade-out. It sits about −12 dB below the speech in pauses and −20 dB under every line.
- **SFX:** one sip with a cup-down knock, and a two-note gate chime at the BOARDING flip.
- **Master:** −14.0 LUFS, ≤ −2 dBTP, 256 kbps AAC, 48 kHz stereo.

| Time (s) | Turn | Act | Who | Line | Picture / acting |
|---|---|---|---|---|---|
| 0.40–4.34 | 1 | 1 Hook | A | Two hours early, and nobody is yelling. Is this allowed? | Frame 0: both seated at a small gate-café table under the warm pendant. A, the grey hero, sits relaxed by his plain cup. B, the black stranger, sits upright with his big red roller suitcase beside him. Behind them: the window with a parked plane, its red beacon blinking, and runway lights; the departures board reading CoachFlow / GATE 12 · ON TIME; the clock at 8:58. Reference beat: calm, early, no yelling (ref: why am I arriving two hours early, calmly ... where's the yelling?) |
| 4.81–9.02 | 2 | 1 Hook | B | Two hours? That's cutting it close. I've been here since four. | B protests: two hours is cutting it close. |
| 9.49–13.30 | 3 | 1 Hook | A | Since four? You sound like my dad. Is your family here? | A smiles: B sounds exactly like his dad. |
| 13.77–17.87 | 4 | 2 Rising tension | B | They're parking the car. I came ahead to guard the gate for them. |  |
| 18.48–22.42 | 5 | 2 Rising tension | A | My dad woke us at a quarter to four, for a flight at noon. |  Reference beat: woken before four for a noon flight (ref: 3:45 a.m. for a flight leaving at noon) |
| 22.89–28.06 | 6 | 2 Rising tension | B | Smart man. Traffic, security, weather. Noon is basically morning. | B, calm and certain, defends the dad. |
| 28.53–32.63 | 7 | 2 Rising tension | A | The airport wasn't even awake. He stood by the door, sighing. |  Reference beat: the airport not awake; Dad at the door with the keys, sighing (ref) |
| 33.10–37.62 | 8 | 2 Rising tension | B | Because somebody lost a passport. And your mother was still packing. |  Reference beat: a lost passport; Mom still packing (ref) |
| 38.09–42.58 | 9 | 2 Rising tension | A | My brother took a shower, and Dad drove like the plane was rolling. | A smiles at the memory. Reference beat: the brother's shower; driving like the plane is on the runway (ref) |
| 43.05–47.78 | 10 | 3 False fix | B | Then you got there four hours early. Good thing we left when we did. |  Reference beat: four hours early, "good thing we left when we did" (ref) |
| 48.25–52.14 | 11 | 3 False fix | A | They were still flying the plane in. Then we stood at the gate. | A protests the four-hour wait. Reference beat: the plane still being flown in; standing at the gate (ref) |
| 52.61–57.68 | 12 | 3 False fix | B | Boarding could start any minute. The time on the ticket is a suggestion. |  Reference beat: boarding could start any minute; the printed time as a suggestion (ref) |
| 58.29–63.83 | 13 | 3 False fix | A | So now I travel alone. Nobody asks for my passport every seven seconds. | A looks down: travelling alone now. Reference beat: now alone, nobody asks for the passport every seven seconds (ref) |
| 64.30–68.30 | 14 | 3 False fix | B | Then who tells you you'll miss the flight while you're at the gate? |  Reference beat: nobody says we'll miss the flight while at the gate (ref) |
| 68.91–73.61 | 15 | 4 Low point | A | Nobody. I follow the signs and get on. It's suspiciously peaceful. | A sighs: suspiciously peaceful. Reference beat: follow the signs, get on the plane; suspiciously peaceful (ref) |
| 74.18–78.67 | 16 | 4 Low point | B | Peaceful, or just quiet? My kids still roll their eyes at me. | **SIP** — A lifts the plain cup while B talks (74.53 s; sip SFX 75.51 s, cup down 76.65 s). |
| 79.28–84.27 | 17 | 4 Low point | A | Quiet. Last trip I checked my passport every seven seconds. For him. | A, sad: he checks his passport for his dad. A 0.8 s pause follows. |
| 85.54–89.09 | 18 | 5 Choice | B | Then call him. He's probably been awake since four. |  |
| 89.56–93.16 | 19 | 5 Choice | A | If I call, he'll ask where my passport is. Twice. | A looks up: if he calls, Dad will ask for the passport twice. |
| 93.63–98.20 | 20 | 5 Choice | B | So let him ask. That question is how a dad says, I love you. | B, calm: that question is how a dad says I love you. |
| 98.67–103.03 | 21 | 6 Callback | A | Fine. I'll call him, and tell him I got here three hours early. | A smiles: he will call. Reference beat: still arriving three hours early anyway (ref payoff) |
| 103.50–107.58 | 22 | 6 Callback | B | Three hours? He'll be proud. Good thing you left when you did. |  |
| 108.19–112.45 | 23 | 6 Callback | A | He isn't even traveling with me, and he's still managing the trip. | A, relieved and warm. Reference beat: he isn't even travelling with me (ref) |
| 112.92–117.99 | 24 | 6 Callback | B | From inside your head. Now stand up. Boarding could start any minute. | Payoff: as B says "Boarding could start any minute", the board flips to a pulsing green GATE 12 · BOARDING with a soft two-note gate chime. Both smile. Reference beat: he manages the trip from inside my head (ref ending) |
| 118.00–120.00 | — | tail | — | (music tail) | Both hold their smiles under the green BOARDING board; the music fades out over the last 1.5 s. |
