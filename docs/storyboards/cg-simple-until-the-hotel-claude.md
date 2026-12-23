# Video #13 I Am Low Maintenance Until I See the Hotel — storyboard (`cg-simple-until-the-hotel-claude`)

Gemini's Dec 22 2026 11:10 PM PKT Live Sync assigned this: Claude Code's @davi87dp reference #5, **Dgu8bsLxCi1** ("Simple person until ugly hotel", Instagram, 85.9 s, CoachFlow References file 1wAkwK9zFmkD1fGOWIqQ9VXkzwcV2DXwv). It is built to the owner's **Peak 120 s 6-act standard** (Dec 22, 5:27 PM PKT) and uses **CoachFlow Official.mp3** (Dec 22, 6:23 PM PKT).

**Reference vs our build.** The reference is one person talking to camera. Its beats, in order:
1. I think I'm a simple person until someone books an awful hotel.
2. Normally low maintenance: no designer clothes, no jewelry, happy with pizza on the couch.
3. Brown carpet, fluorescent lighting and an old floral bedspread make me extremely difficult. Absolutely not.
4. "We're only there to sleep." Exactly: sleep matters to me.
5. Enjoying the day while knowing the room waits like a mystery scene.
6. A bathroom like a public swimming pool, and one wooden chair facing the bed.
7. Reading seven-year-old reviews and zooming into a retired couple's photos; Margaret's strange smell in the hallway. That's enough, we're not going.
8. Happily paying a hundred more for a nicer hotel while refusing a small delivery fee: situational money principles.
9. The ending: not needing luxury, just somewhere that feels like a vacation instead of somewhere I've been placed while people look for me.

The two-person standard turns the monologue into a talk in the room itself, just after check-in:
- **A (grey) is the hero.** Genuinely low maintenance, funny about it, and kind when the friend feels bad.
- **B (black) is the friend who booked the cheapest room in town** and insists they are only there to sleep.

Every reference beat is kept in order and rewritten in our own words; no line, title or art is copied. Because they have already checked in, "we're not going" becomes "we're not staying". The reference's "ugly", "crime" and dollar amounts are rewritten ("older than you", "a mystery show", "a hundred more", "four dollars"), because the advertiser-friendly gate reads them as harassment, violence and money claims.

The 6-act arc adds these turns:
- **False fix:** B's plan to stay out all day and only come back at night.
- **Low point:** B feels terrible for trying to save money; A, kindly, says not to.
- **Choice:** A decides they are not staying, and the nicer place is worth a hundred more.

**Format.**
- 120.0 s, 1080×1920, 60 fps, one fixed 1× wide shot (no zoom, no cuts).
- 24 strictly alternating turns, 274 words, longest turn 25 words, 156 wpm of speech.
- Kokoro-82M voices: A am_michael, B bm_george.

**Set "hotel" (new, `Hotel.tsx`): the tired budget room the friend booked.** It uses the Option 7 seating at the room's little table, with the warm pendant and B's plain mug. Around it:
- dated striped wallpaper over a veneer rail, and a brown patterned carpet;
- the open bathroom on the left, with pool-blue tiles, a chrome rail and a floor drain, under a buzzing tube light;
- an old wall TV under the lamp on the hotel's blue welcome screen: WELCOME TO / **CoachFlow** / CHANNEL 3 · ROOM 214;
- the bed on the right, under a faded floral bedspread.
- The tube light flickers (with a soft tick) when A names the buzzing lights and when they talk about the bathroom, and dies with a soft pop as the last line ends.

**Audio.**
- **Music:** `score-cg-simple-until-the-hotel-claude.mp3` is CoachFlow Official.mp3, looped once with a 1 s cross-fade, with a 1 s fade-in and a 1.5 s fade-out. It sits about −12 dB below the speech in pauses and −20 dB under the lines.
- **SFX:** one sip with a mug-down, the tube light's flicker ticks, and the pop when it dies.
- **Master:** −14.0 LUFS, ≤ −2 dBTP, 256 kbps AAC.

| Time (s) | Turn | Act | Who | Line | Picture / acting |
|---|---|---|---|---|---|
| 0.40–5.42 | 1 | 1 Hook | B | Here we are. Cheap, close to everything, and honestly, it's just a room. | Frame 0: both seated at the little table of the budget hotel room the friend booked, under the warm pendant. A, the grey hero, sits upright and wary; B, the black friend, relaxed beside a plain mug. Behind them: dated striped wallpaper, the open bathroom on the left with pool-blue tiles under a buzzing tube light, an old wall TV on the hotel's blue welcome screen reading CoachFlow, and the bed on the right under a faded floral bedspread; brown patterned carpet underfoot. |
| 5.89–10.44 | 2 | 1 Hook | A | I always thought I was a simple person. Then you booked this hotel. | A protests: this hotel. Reference beat: a simple person until someone books an awful hotel (ref, rewritten) |
| 10.92–14.97 | 3 | 1 Hook | B | What's wrong with it? You're the most easygoing person I know. |  |
| 15.45–20.86 | 4 | 2 Rising tension | A | I am. No designer clothes, no jewelry. Pizza on the couch makes me happy. | A, calm: genuinely low maintenance. Reference beat: no designer clothes, no jewelry, pizza on the couch (ref) |
| 21.34–24.06 | 5 | 2 Rising tension | B | So what's the problem? It's clean. |  |
| 24.54–29.95 | 6 | 2 Rising tension | A | Brown carpet. Buzzing lights. And a flowery bedspread that's older than you. | A protests; the tube light flickers (soft ticks) as A names the buzzing lights. Reference beat: brown carpet, fluorescent lighting, an old floral bedspread (ref) |
| 30.43–33.09 | 7 | 2 Rising tension | B | It's vintage. It has character. |  |
| 33.56–38.11 | 8 | 2 Rising tension | A | It turned me into the most difficult guest alive. Absolutely not. | A smiles at himself. Reference beat: suddenly extremely difficult; absolutely not (ref) |
| 38.59–41.18 | 9 | 2 Rising tension | B | Relax. We're only here to sleep. |  Reference beat: "we're only there to sleep" (ref) |
| 41.66–44.95 | 10 | 3 False fix | A | Exactly. Do you know how much sleep means to me? | A protests: sleep matters. Reference beat: exactly, sleep matters to me (ref) |
| 45.43–50.24 | 11 | 3 False fix | B | So we stay out all day, see everything, and only come back at night. | False fix: B's plan, stay out all day. |
| 50.72–56.49 | 12 | 3 False fix | A | And enjoy myself, knowing this room is waiting for me like the set of a mystery show. | A smiles: the mystery-show room. Reference beat: enjoying the day knowing the room waits like a mystery scene (ref) |
| 56.97–60.50 | 13 | 3 False fix | B | Okay, fine. The bathroom is a little rough. | The tube light flickers as B mentions the bathroom. |
| 60.98–66.02 | 14 | 3 False fix | A | It looks like a public swimming pool. And why is one wooden chair facing the bed? | A looks up: the pool tiles, and the chair question. Reference beat: a bathroom like a public swimming pool; one wooden chair facing the bed (ref) |
| 66.65–71.38 | 15 | 4 Low point | B | I thought you'd be happy I saved us money. Now I feel terrible. | Low point: B feels terrible about trying to save money. |
| 71.86–77.50 | 16 | 4 Low point | A | Don't feel bad. I just read the reviews. Seven years of them, with zoomed in photos. | A, calm and kind: don't feel bad. **SIP**: B lifts the plain mug while A talks (72.21 s; sip SFX 73.19 s, mug down 74.33 s). A 0.8 s pause follows. Reference beat: reading seven-year-old reviews and zooming into photos (ref) |
| 78.78–81.10 | 17 | 4 Low point | B | Seven years? From who? |  |
| 81.57–88.05 | 18 | 5 Choice | A | A retired couple. Margaret says the hallway has a strange smell. That's enough. We're not staying. | Choice: A protests. We're not staying. Reference beat: a retired couple; Margaret's strange smell in the hallway; that's enough; we're not going (ref; "staying" here) |
| 88.69–92.77 | 19 | 5 Choice | B | But the nicer place down the street costs a hundred more. | B looks down at the price. |
| 93.25–96.31 | 20 | 5 Choice | A | Fine. I'll happily pay a hundred more for that. | A smiles: worth every bit. Reference beat: happily paying a hundred more for a nicer hotel (ref) |
| 96.78–100.25 | 21 | 6 Callback | B | You won't even pay four dollars for delivery. |  Reference beat: while refusing a small delivery fee (ref) |
| 100.73–105.51 | 22 | 6 Callback | A | Because that's irresponsible. My money rules are very situational. | A smiles: situational money rules. Reference beat: situational money principles (ref) |
| 105.99–108.84 | 23 | 6 Callback | B | So now you need a luxury suite? | B protests. |
| 109.47–117.99 | 24 | 6 Callback | A | No. I'm still a simple person. I just want a room that feels like a vacation, not a place they hide me while everyone searches. | Payoff: A, relieved and warm, still a simple person. As the line ends the bathroom tube light dies with a soft pop and the tiles go dark: the room agrees. Reference beat: not needing luxury, just somewhere that feels like a vacation instead of somewhere I've been placed while people look for me (ref ending) |
| 118.00–120.00 | — | tail | — | (music tail) | The bathroom stays dark, both smile; the music fades over the last 1.5 s. |
