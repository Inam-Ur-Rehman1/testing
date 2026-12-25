# CoachFlow Studio — instructions for Claude

Vertical **1080×1920** stickman Shorts built with Remotion and rendered by GitHub Actions — race videos at **60 fps** (H.264,
bt709, yuv420p; user, 2026-12-03), the retired voiced format at 30 fps. **Current format (user,
2026-12-03): zero-voice multi-competitor race & elimination videos, one every 6 hours (4 a day at 03:00 / 09:00 / 15:00 /
21:00 PKT since owner, Dec 11 2026; 6 a day before)** — each one is checked, given its own synth track, rendered and
delivered to Google Drive.
**Delivery = the MP4 + a matching `<video-id>.json`** (same base name, character for character) holding
`{"title", "description", "tags", "pinned_comment"}` for the owner's Google Apps Script YouTube uploader (it reads title /
description / tags; the pinned comment is pinned by hand). No YouTube upload from GitHub.
**+ `<video-id>.txt` (owner, Dec 21 2026, 4:44 PM PKT):** copy-paste-ready social metadata in labelled sections TITLE /
CAPTION / DESCRIPTION / HASHTAGS / PINNED COMMENT, zero #shorts, zero episode / season numbering, zero alcohol / religion —
`upload_meta.social_txt` writes it next to every `.json`, the daily artifact carries it and the repo's Apps Script saves it
between the `.json` and the `.mp4` (an installed copy from before Dec 21 saves only the pair until the owner re-pastes it).

## Memory
Study notes live in `memory/` (start with `memory/MEMORY.md`). Read the relevant note before building a new format.
Notes marked "studied only" are not built yet — build them only when the user clearly says create / make it / start.

## Race & elimination studio — the current format (user, 2026-12-03)
Zero spoken voiceover, zero lecture text, no brand end card. Built on the *mechanics* of 12–30M-view race / elimination
Shorts — never their characters, lines or titles. `template: "race"` + a `race` spec in scripts.json → `src/templates/race/`.
| `layout` | Racers | Story |
|---|---|---|
| `barbell-elimination` | 3 traits + the mystery `???` | weight ticks 60 → 240 KG (live in the header, huge on the wall); each cracks and drops the bar (close-up, callout, crash) until only ??? holds → "WHO IS ??? COMMENT." |
| `pullup-bar-endurance` | quitter · burnout · steady winner | live rep counters; 30 / 100 / 365 DAYS LATER cards (bass drop + rain / snow / dawn); 2–3 word bubbles ("I'll start tomorrow", "He was lucky"); the obsessive burns out, the steady one wins |
| `rope-climb-race` | 2 surgers · burnout · winner · DAY 1 rookie | "X LEADS" live line + % counters; the surgers shoot ahead then fall in smoke; the winner reaches the checkered finish beam (it lights gold) and pulls DAY 1 up |
| `mountain-climb-race` | false-peak leader · storm victim · fader · comeback winner | stormy face in front of a distant range, "X LEADS" live line + % counters, a false peak (lightning tears the cloud cap off the real summit), the slow starter comes back to win |
| `smart-vs-hard` | HARD (`surge`) vs SMART (winner): "HARD WORK" vs "SMART WORK", "FORCE" vs "LEVERAGE" (half the time) or any `LEVER_HARD` × `LEVER_SMART` pair | **v3 (user, 2026-12-07): 4 physically believable scenarios, rotated (all 4 before a repeat)** in two stacked lanes (`Leverage.tsx`), identical materials on the floor of BOTH lanes from frame 0: `axe` grindstone vs dull axe (SMART sharpens ~3 s, then 3 clean strikes) · `wheel` the same square stone (SMART chisels the corners round and rolls it) · `bridge` a canyon with planks (HARD climbs down and up, SMART tips two planks across) · `rollers` 600 KG on log rollers (HARD leans ~35° with both hands on the block face, never kicking). No sail. HARD leads and mocks "LAZY?"; the tool lands at 0:03–0:05 (ring + push-in), HARD slips ~9 s, SMART's tool slips ~13.4 s, SMART passes late (~16.6 s) and wins ~18.3 s, the burst centred on SMART; HARD says "HOW?!" → "WHICH ONE ARE YOU?" / "SMART OR HARD?" |
| `escape-chase` | caught · burnout · surger (trips) · underdog winner | a churning hazard wave chases four runners through a tunnel (catwalk + floor lanes) toward a glowing EXIT; "X LEADS" → "X ESCAPES" live line + metre counters; one freezes and is caught, one stops, the surger trips; the winner starts last and dives through the exit (2026-12-04) |
| `the-mine` (v3, 2026-12-07) | surger (burns out) · breaker (pick snaps) · quitter (quits ONE HIT short, 97 %) · underdog winner | 4 miners dig 4 shafts (`Mine.tsx`, 1.15×, 2× pickaxes) toward ore glowing through the rock from frame 0 (`ore`: diamond / gold / emerald / ruby = the variant); "X LEADS" + depth % pills; the underdog starts last ("TOO SLOW"), cracks the pick ~13.4 s and tapes it in a 1 s QUICK REPAIR, the leader quits at 97 % ~16.6 s with the ore glowing under their feet, the underdog breaks through ~18.3 s (rock burst, ore flare) |
| `build-with-haters` (v3, 2026-12-07) | 3 haters · the builder (winner) | 3 haters on the ground jeer and throw bricks (`Haters.tsx`); the builder catches every one and lays it as the next stair toward the gold flag (the whole staircase is a dashed blueprint from frame 0); "STEP n OF 12" live line + n/12 pill; the haters give up (~4.2 s), walk off (~9 s) and go quiet (~16.6 s); a brick knocks the builder two steps down (~13.5 s, KNOCKED DOWN); they climb back and lay the last step ~18.3 s |
- **Frame 0 = mid-action:** every racer, every live counter and the bet header ("LAST ONE HOLDING WINS", "WHO REACHES THE
  TOP?") are on screen at frame 0 — no fade-in; the music and a deep synth hit start at 0.00 s.
- **Camera** (`cameraKeys` in `spec.ts`; the wide shot is scene = screen, centred on Zone B at y 850 = `STAGE_MID`): an
  opening tease push-in (×1.35 at 1.6 s on the fake-out lead) → wide → close-up (×1.85) on the racer about to fail → hold
  through the fail, a 2–3 word callout and the crash SFX → pan to the next survivor → wide; extra ×1.35 push-ins (`resets`)
  wherever a stretch would run > 4 s or the 40 % / 80 % marks have no event; finale: close on the winner (×1.55), then back
  out wide for the debate prompt. Fails are ≥ 4 s apart so each close-up lands cleanly; a short screen shake on every crash.
- **End:** the one-line, 2–4 word debate / comment prompt ("WHICH ONE ARE YOU?", "WHO DID YOU PICK?", "WHO IS ??? COMMENT.")
  replaces the bet header in Zone A and holds to the last frame, over the still-visible race — never "COACHFLOW", "FOLLOW
  FOR MORE" or any brand card.
- **Length 18–22 s** (v3, user 2026-12-07; the generator makes ≈ 19.3 s: win ≈ 18.3 s + 0.4 s celebration + 0.6 s overlay).
- **Music = cached ElevenLabs tracks (user, 2026-12-04), see "ElevenLabs music tracks" below;** the procedural fallback when
  none is cached is a driving synthwave track per video (`generate-audio-assets.py --race`: 122–131 BPM; key / tempo / progression seeded per
  video, four-on-the-floor kick, side-chained bass, pads, a 16th-note arp, a riser into every event) exactly as long as the
  video, full level into a 15 ms de-click so it cuts straight back into frame 0 (2026-12-04); SFX: rep / climb ticks, crash thuds, barbell clank, thunder, a bass drop on every elimination
  and time jump. Every sound fades over the final 0.5 s so the loop back to frame 0 is clean. All synthesized here → owned.
- **No voice:** race videos are `voice: "none"`; the workflow skips the ElevenLabs step (no key needed) and the generator
  writes `output/voice-licence.txt` as `<id> commercial:no-voice`, which the Drive delivery accepts (`^<id> commercial:`).
- **v3 rotation (user, 2026-12-07) overrides this bullet:** barbell + pull-up are PAUSED (fallback only); the active pool is
  smart-vs-hard, rope, mountain, escape, the-mine, build-with-haters (see "v3 upgrade" below).
- **Layout mix — motion races first (user, 2026-12-04, 48 h YouTube Studio data: rope 57.8 % / mountain 56.6 % stayed to
  watch vs barbell 44.3 % with 0 feed reach):** `race_studio.layout_order` → ~**75 %** of slots are "who gets to the flag /
  summit / exit?" motion races (`rope-climb-race`, `mountain-climb-race`, `escape-chase`, least-recently-used); a
  stationary challenge (pull-up / barbell) only after 3 motion races in a row (`STATIONARY_GAP`); **`smart-vs-hard` (user,
  2026-12-04) ≈ 20–25 % of slots** (`LEVER_GAP`: never within the last 3 videos, the gap alternating 3 / 4 → 21.5 % in the
  one-year sim; it counts as a moving race, so the 75 % motion share holds); the **barbell at most 1 in
  6** videos (`BARBELL_GAP` 5; in practice 1 in 8); layouts that break the quota are only a fallback; never the same layout
  twice in a row. The barbell opens mid-rep (`openDip` in `Barbell.tsx`): at frame 0 every bar is already dropping into a
  dip-catch (arms buckle, knees drop, plates rattle — a clank per lifter, one shake), rippling 0.07 s across the lifters,
  driven back to lockout by ~1 s — frame-0 motion 2.2 % → 16 % of Zone B (`MotionPriorityTests`).
- **Casting** (`scripts/race_studio.py`): trait libraries (losers, surgers, burnouts, quitters, winners, rookies — each trait
  has its own glowing colour), jittered beats, rotated palette. **Rotation:** the layout never repeats back-to-back
  (least-recently-used first) · a cast never repeats · the winner trait doesn't headline again within the last **7** videos
  (the barbell's ??? is exempt) · palette not in the last 2.
- **Endless variety — never "out of topics" (user, 2026-12-04):** race videos never read the static topic pool
  (`config/viral-topics.json` is the retired voiced format's). Each video = a cast from the trait libraries × a visible
  **variant** that is part of the uniqueness key (`cast_key` = `layout:NAMES|variant`): barbell = one of 55 weight ladders
  (`COUNTERS`, 40–80 → 200–300 KG, 10 KG pops) · pull-up = one of 8 escalating weather arcs over the 3 DAYS LATER cards
  (`WEATHER`, clear / rain / storm / snow / dawn) · escape = the hazard (`HAZARDS`: fire, flood, toxic "SLUDGE", sandstorm —
  its own wave colours in `Escape.tsx`, plus "WHO OUTRUNS THE {H}?" / "ESCAPE THE {H}" headers and "Who Outruns the {H}?"
  titles). A variant never repeats the last 2 of its layout (`recent_variants`). History keys from before variants (no
  `|`) block every variant of that cast (`cast_used`). Capacity: barbell 44,880 · pull-up 6,912 · rope 9,720 · mountain
  7,056 · escape 50,976 · smart-vs-hard 1,344 (64 pairs × 3 tools × 7 loads, `|task-LOADkg`) = **120,888 unique videos**; at the 75 % motion mix the first layout (mountain) runs out of fresh
  casts after ≈ 13 years. Even then it never stops: `race_video` tries `VARIETY_MODES` in order — `fresh` (never used;
  the original seeds, so a slot's video is unchanged) → `rotate` (a cast not used in the last `REPEAT_WINDOW` = 720
  videos ≈ 120 days, winner cooldown kept) → `reuse` (any cast that passes every other check) — and records `variety` in
  the history entry; `check(video, used, safety, mode)` applies the same window. `--simulate 2190` (one year) = 2,190 fresh
  casts, 0 violations; `EndlessVarietyTests` force exhaustion with a 1-cast library and assert the generator never stops.
- **Checks on every video:** structure (racer counts, one winner, fails ≥ 4 s apart, 18–23 s, the end prompt ≤ 1.0 s, an attention reset at least
  every 4 s and at ~40 % / ~80 %, the opening tease by 2 s, resets never colliding with a fail or the finale), variety,
  advertiser-friendly text, safe-zone text fit (bet, prompt, live line and jump cards 2–4 words on ONE line, callouts 2–3
  words ≤ 2 lines, callout and jump card never on screen together, bubbles ≤ 3 words, names ≤ 13 characters — all measured
  with the Inter metrics), metadata.
- **SEO** (`upload_meta.build_race`): `title` = a bet / curiosity hook under 65 characters incl. " #shorts" ("Fear vs Ego vs
  Anger vs ???", "Who Holds 240 KG the Longest?") · `description` = 2 lines (the hook, then "Who did you pick? #shorts
  #motivation #discipline #mindset #stickman") · `tags` = exactly `shorts, motivation, discipline, mindset, stickman` ·
  `pinned_comment` asks who they picked.
- Commands: `python3 scripts/auto-generate-daily.py` (this slot's video) · `--dry-run` · `--layout NAME` · `--slot
  YYYYMMDD-HH` · `--check` (race library lint + the voiced pool) · `--simulate 30` (30 slots) · `--remake-today` (this slot's
  video again, same file name) · `--format voiced` (the retired voiced format). Tests: `tests/test_race_studio.py`.
- After a layout change: render stills of all 6 layouts (`node scripts/render-stills.mjs --json <file> <id>=0,…`) and look;
  frame 0 must show every racer and counter, every fail a close-up. Then `python3 scripts/audit-race-frame0.py` (sample
  videos on 2099 slots — never history or Drive; checks Zone B fill, HUD in Zone A, the x 120–920 column, no fade-in and
  motion from frame 0; contact sheet `output/race-audit/frame0.png`).

### Retention & creative study rules (user, 2026-12-03) — every race video optimizes Stayed-to-Watch + Average % Viewed
**Reference benchmarks** (user, 2026-12-03; view counts as given by the user) — study their *mechanics* (pacing, twists,
camera, end frame) only; never copy their characters, lines, titles or art:
- Pull-up endurance + 365-day plot twists (29.7M) → `pullup-bar-endurance`: http://www.youtube.com/watch?v=MBghiGJ6Gso
- Multi-climber rope race + comeback (12.4M) → `rope-climb-race`: http://www.youtube.com/watch?v=xBqCZDzFmog
- Barbell elimination + close-up zooms + "???" mystery winner → `barbell-elimination`: http://www.youtube.com/watch?v=gBfQycWQmfA
- Survival chase, "Who Escapes?" (170K in 24 h) → `escape-chase` (built 2026-12-04 on the user's request): http://www.youtube.com/watch?v=c-bplG9v9ng

Checked by `race_studio.check` on every video (a failing candidate is never rendered) and `tests/test_race_studio.py`
(`RetentionStudyRuleTests`).
1. **Sound-off frame 0 comprehension:** the stakes read with ZERO audio. At frame 0 every colour-coded competitor, every
   live ticking counter (KG / DAY / %) and the bet header ("WHO REACHES THE TOP?", "LAST ONE HOLDING WINS") are already
   active inside the safe zones (y 190–1560, x 140–940): no fade-in, no intro, no title card.
2. **Plot-twist pacing, every 4–6 s:** never a smooth leader-wins race. Every video has a **fake-out**: an early leader
   (EGO, SHORTCUT, HYPE… = `surge` / `burnout` / `falsepeak` role) shoots ahead, then crashes or burns out with a 2–3 word
   callout / bubble while DISCIPLINE (or the barbell's `???`) overtakes. Twists = each fail, each time jump, the false peak,
   the finish and the debate prompt; the longest stretch without one is **≤ 6 s** (`TWIST_GAP`, from frame 0), fails stay
   ≥ 4 s apart. Beat schedules (s): barbell fails 5.6 / 11.0 / 16.4 → finish 21.4 · rope 5.6 / 10.6 / 15.6 → 20.2 ·
   mountain false peak 5.0 (+1.4 fall) / storm 11.0 / stall 15.6 → 20.4 · pull-up cards 5.4 / 12.4 / 19.4 (quitter +2.8,
   burnout +3.2) → 22.4.
3. **Dynamic camera & SFX sync:** a tight close-up (×1.85) lands on each failing character as it cracks, on the same frame
   as a crisp crash / impact SFX + bass drop, with a riser in the driving synth beat into every event and a short screen
   shake. No voiceover, no brand logo or end card.
4. **Comment-trigger final frame:** end on ONE clean line (`EndPrompt`: one line, 78 → 56 px, never wraps; `PROMPTS` must
   fit one line at 60 px, 2–4 words) — "WHICH ONE ARE YOU?", "WHO DID YOU PICK?", "WHO IS ??? COMMENT.", "GUESS WHO ??? IS." — over
   the still-visible race, held to the last frame, with every sound faded over the final 0.5 s so it loops cleanly into
   frame 0. ("WHO IS ??? COMMENT YOUR GUESS." is too wide for one line at a readable size, so it was shortened.)

### Micro-drama upgrade (user, 2026-12-03) — new videos only, never re-render delivered or uploaded ones
Modelled on the *mechanics* of the 12.4M–29.7M benchmarks above (`MicroDramaTests` in `tests/test_race_studio.py`):
1. **Physical strain + fail effects** (`Racer strain`, `strainOf` in `spec.ts`): in the 2.5 s before each fail the racer
   trembles (arm / leg angles jitter up to ±5°), the straining arms glow red (pulsing) and sweat drops fall from the head;
   0 after the fail. Every fail gets an `Impact` burst (white snap ring + sparks) where it happens (the bar overhead, the
   hands on the rope / bar, the climber's hip), then the layout's fall: bar drop + collapse + dust (barbell), let go +
   fall + slump (pull-up), slide / fall + smoke (rope), stumble + sit + smoke (mountain).
2. **Character payoffs:** the rope winner reaches back and pulls DAY 1 up (glowing link); the two lifters beside the
   barbell's ??? react "HOW?!" + one of `BUBBLES["react"]` ("NO WAY", "WHO IS THAT?", …) after the finish (drawn on top,
   pointing away from the winner); the pull-up burnout says "HOW?!" as the steady one wins (the quitter still blames luck);
   the stalled mountain climber says "HOW?!" at the summit.
3. **Atmosphere progression** (pull-up time jumps, `WEATHER`): dark cold overhead spotlight (Day 1 → 30) → angled rain
   (Day 100) → snow + drifting embers (Day 365) → a warm golden spotlight on the winner (`GoldenSpot`, every layout, from the
   finish). The mountain storm clears (0.85 → 0.25) as the winner tops out.
4. **Camera + audio punch:** `shakeAt` = ≤ 5 px (x) / 3.5 px (y), eased decay over 12 frames, on every impact frame the
   layout lists (`impacts`: each fail + the floor hit / landing, every DAYS LATER bass drop). Synthwave 122–131 BPM (was
   112–124); each fail / time jump lifts bass + arp drive 10 % (max +40 %), 16th hats from the second event, ghost claps
   from the third.

### 9:16 eye-tracking layout (user, 2026-12-03) — every new race video; never re-render delivered or uploaded ones
Geometry in `src/templates/race/zones.ts` (pure, tested with the real Inter metrics in `NineSixteenZoneTests`):
- **Zone A — y 200–380 = the HUD:** the live line (84 → 56 px, one line: "180 KG", "DAY 30", "EGO LEADS"; pops on every
  milestone) over the 2–4 word bet (50 → 36 px, one line), 20 px apart; at the end the one-line prompt (78 → 56 px) takes
  their place. A soft dark scrim over Zones A and C keeps the HUD high-contrast over any scene; it deepens with the zoom
  (0.6 → 0.88 at y 190, 0.15 → 0.8 at y 372) so in a close-up the magnified bars / finish beam never fight the header.
- **Zone B — y 420–1280 = the subject, large and centred:** every layout is drawn for the wide shot (scene = screen, camera
  centre y 850); floor line `GROUND` y 1176. Labels: see "Creative Director upgrade" (head pills on moving races, the
  Zone A scoreboard on stationary ones — no floor tags since 2026-12-04). At frame 0 at most
  **40 %** of Zone B's 40 px cells may be empty (featureless after blurring out the film grain;
  `scripts/audit-race-frame0.py`) — measured 34–37 % on 12 samples. Backdrops carry real depth, not filler: the barbell's
  plate wall, the pull-up's lighting truss with a lamp over each racer (lens in its colour, the accent on the focal one),
  the rope's checkered finish beam, the mountain's distant ridge range with snowcaps behind the face.
- **Zone C — y 1300–1520 = captions:** the fail callout (88 → 60 px, 2–3 words, ≤ 2 lines) and the DAYS LATER cards (80 →
  56 px, one line) — never on screen together.
- **Column x 120–920:** every text box and key visual (racers, counters, tags, cards) stays inside it; text ≤ 784 px wide.
- **≥ 20 px (`PAD`) between any two labels / pills / HUD boxes:** tags never touch; a % / rep counter hides while it would
  touch a speech bubble or a higher-priority counter (`hiddenCounts`).
- **Frame 0 = mid-motion, no fade, understood in 1 s with the sound off:** every racer, counter, tag and the bet are on
  screen at frame 0 (audit: frame 0 ≥ 90 % as bright as 0.5 s, Zone B already moving by 0.1 s).
- **Zero-gap pacing — a pattern reset every 2–4 s, especially at ~40 % and ~80 % of the runtime** (`plan_resets` in
  `scripts/race_studio.py` → `race.resets`): fails (close-up + callout + crash), time jumps, the false peak, the finish and
  the prompt all count (`attention_moments`); an opening tease push-in (×1.35 at 1.6 s, cyan focus on the fake-out lead:
  the barbell's ???, the pull-up burnout, the first rope surger, the mountain's false-peak leader) plus extra push-ins fill
  any stretch > 4 s and cover the 40 % / 80 % marks (± 0.75 s), only in windows clear of every fail close-up and the
  finale. Deterministic (no random draws), so a slot's cast never changes. Gate: longest gap ≤ 4 s (`RESET_GAP`).
- **Mobile readability:** 2–4 words per card and ≤ 2 lines (bet, prompt, live line and jump cards: one line), Inter 800
  uppercase in `#FFFFFF` / off-white with a 1.5 px dark stroke + drop shadow, words spaced with a flex `gap: '0.28em'`
  (`WORD_GAP`); Python's `card_lines` mirrors `cardLines` so the gate measures exactly what renders.

### Visual mastery upgrade (user, 2026-12-03) — new race videos only (`VisualMasteryTests`)
1. **60 fps smooth motion:** race compositions run at **60 fps** (`FPS` in `spec.ts`, `videoFps()` in `src/timing.ts`,
   `calculateMetadata` in `Root.tsx`), rendered H.264 CRF 18, **bt709, yuv420p** (`scripts/render-all.mjs`). Beats stay
   authored in 1/30 s ticks (`TICK = 30`, `fr()`), and the race clock is continuous (`f = frame·30/fps`), so camera
   zooms, limbs, counters and shakes are sampled twice as often with identical timing. SFX land on `round(tick·fps/30)`;
   the 0.5 s end fade is 30 frames. The voiced format stays 30 fps.
2. **Dark-mode contrast, one focus per beat:** secondary text (tags, counters, bet, cards, bubbles) is crisp off-white
   `#F4F4F6` (`OFF_WHITE`) — never faded grey; the neon accents **#FACC15 gold, #38BDF8 cyan, #EF4444 crimson** (`ACCENTS`)
   go only on the single focal racer of the beat (`focusAt`: crimson from 2.5 s before a fail through the crash, gold on the
   winner from the finish run-in, cyan on a tease / reset target or the next racer to fail) — its rim glow, tag ring, counter
   and route; every other racer is muted toward slate (`mute()`), fallen ones dim further.
3. **Tactile depth + kinetic pops:** an animated 3.5 % film grain over the whole frame (`Grain`, `GRAIN` 0.03–0.04), a soft
   outer rim glow on every racer, and a snappy `spring()` scale pop on counter milestones (every 10 KG, every 10 reps, each
   new DAY / leader) and on every callout / DAYS LATER card.

### Creative Director upgrade (user, 2026-12-04) — new race videos only; never re-render delivered or uploaded ones
Supersedes the older lines above where they differ (`CreativeDirectorTests` in `tests/test_race_studio.py`).
1. **Labels:** *moving* races (`rope-climb-race`, `mountain-climb-race`, `escape-chase` = `MOVING`) carry a colour-coded
   `HeadPill` 18 px above each racer's head (name + live % / metres, a pointer to the head; tracks the racer's exact x / y;
   `stackPills` lifts lower-priority pills so no two are < 20 px apart — stacked after the x 120–920 column clamp
   (`pillShift`, 2026-12-04), so a pill pushed in from the frame edge never covers a neighbour — the focal racer's pill never moves; an out pill
   fades 1 s after the fail and returns dimmed after the finish). *Stationary* challenges (`barbell-elimination`,
   `pullup-bar-endurance`) use the Zone A **`Scoreboard`** (`BOARD` / `boardLayout` in `zones.ts`): the bet as a one-line
   title (44 → 30 px) over a row (y 262–358, inside the 240–360 band) of a hub (KG / DAY) + one cell per racer (colour bar,
   name 22 → 16 px, live grip % / reps, OUT in crimson, gold on the winner). No floor labels anywhere.
2. **Camera:** per-layout `CAM_STYLE` (`spec.ts`). Moving races: the wide shot follows the race (`glide`-eased `wide`,
   wide z 1.1 rope / mountain, 1.0 escape over a scrolling `world`), a **1.32×** push-in on each failing racer, 1.2× on the
   winner, then out. Stationary: 1.85× / 1.55× as before. Impact shake `SHAKE = { x: 4, y: 3, decay: 12 }` (3–5 px).
3. **Signature props** (`PROPS`): gold crown on EGO / PRIDE (it tumbles off at the fail) · headband on DISCIPLINE / GRIT /
   CONSISTENCY · red aura + sparks + trembling limbs on OBSESSION / ANGER / OVERDRIVE (`rageOf`: 0.3 from frame 0, building
   to 1 before the burnout, 0 after). **Underdog twist** (`twist: "underdog"`, pull-up / rope / mountain / escape): the
   winner starts last while a rival says "TOO SLOW" by 1.0 s, then overtakes. **`escape-chase`** layout (`Escape.tsx`).
4. **Hook, audio, loop:** frame 0 mid-action with the bet / scoreboard and a **0.00 s synth hit** (`OPEN_HIT` deep-hit +
   the track's opening stab, no fade-in). Before every DAYS LATER jump the music drops out for **0.3 s** (`JUMP_GAP`) and
   slams back with a bass drop + boom, then a higher-energy layer (octave saw 8ths + open hats) per jump. The one-line prompt
   ("WHO DID YOU PICK?") holds **0.9 s** (gate: ≤ 1.0 s), a 1 s loop riser runs under it, and the video cuts straight into
   frame 0 (`END_FADE_S` 0.05) — **18–26 s** total. Schedules (s): barbell 4.4 / 8.8 / 13.2 → 16.8 · rope 4.4 / 8.8 / 13.2
   → 16.8 · mountain false peak 3.0 / storm 8.8 / stall 13.2 → 16.8 · pull-up cards 3.6 / 9.0 / 14.2 · escape 4.4 / 8.8 /
   13.2 → 16.8 · smart-vs-hard tool 4.4 / overtake 8.8 / give-out 13.2 → 16.8 (all ± 0.2); the prompt follows the finish by
   1.6–2.4 s.

### v3 upgrade (user, 2026-12-07) — upcoming renders only; never re-render delivered or uploaded ones
Supersedes the older lines above (and the Creative Director timings) where they differ (`VThreeUpgradeTests`).
1. **Rotation & titles:** `ACTIVE` = smart-vs-hard, rope, mountain, escape, the-mine, build-with-haters; `PAUSED` = barbell +
   pull-up (only a fallback when nothing active can be cast). smart-vs-hard keeps `LEVER_GAP` (≈ 22 % in the one-year sim);
   its 4 scenarios rotate (`recent_variants` n = 3), and once a scenario has no fresh cast left any other one is used. Titles
   are question hooks ("Who Reaches the Top?", "Who Breaks Through?", "Who Moves It First?"); "The Summit Race" is retired;
   rope and mountain carry the ??? mystery winner and "vs ???" titles.
2. **0.5-second clarity:** full-bleed 9:16 (no letterbox; the camera keeps the whole screen inside the scene world), the
   2-line hook in y 220–360 (`HUD`), all character action from y 430 (`ZONE.B`; a racer whose top would cross it fades,
   `aboveHud`), the column x 100–880 (`COL`), at most 4 lanes (`lanes(4, 195)`), stickmen ≈ +35 %, pills 75 px above the
   highest limb in a dark pill with a leader line (`PILL.above`).
3. **Beats** (`BEAT`, `FINISH`, `CELEBRATE`, `PROMPT_HOLD` in `race_studio.py`): a twist inside 0:03–0:05 (fail / tool /
   slip), ≈ 9.0 s, a non-elimination `slip` ≈ 13.4 s (same close-up + callout, the racer recovers), the decisive late
   overtake / quit ≈ 16.6 s (1.2–2.4 s before the win, `DECISIVE`), the win ≈ 18.3 s (≈ 1.5 s later than v2, so viewers
   don't swipe at 0:17), a 0.4 s celebration pose (camera on the winner, `WinBurst` centred on them), then the 2–3 word
   `stamp` ("KEEP SWINGING.") + the prompt for 0.6 s while the camera eases back out wide to match frame 0 for the loop.
4. **Music:** the slowed-phonk pool (race-track-5..8, 7–8 generated 2026-12-07, ~80–88 BPM, zero vocals) is preferred on
   every active layout (`PHONK_LAYOUTS`); the master normalises the final MP4 to -14 LUFS.

### Chaotic personality contrast (user, 2026-12-07) — upcoming renders only (`ChaosContrastTests`)
Mechanic of a 2.09M-view chaotic-fail Short (mechanics only). `CHAOS` in `spec.ts` maps each moving layout to a hyper-speed role,
a rage role and the equipment it breaks: rope surge / burnout (the rope SNAPS at the grip) · mountain falsepeak / storm (ice
axe shatters) · escape rival / burnout (torch smashed) · the-mine surge / breaker (pick snaps). `chaosOf` → `Racer chaos`:
**speed** = 3 afterimages + speed lines along the direction of travel and a ×1.8 limb cycle (`SPEED_CYCLE`) from frame 0, then a
harder wipe-out (one-turn tumble / forward roll / flung pick, bigger impact, dizzy stars `dizzyOf`); **fury** = 0.55 from frame
0 → 1 at the fail (violent tremble, crimson anger mark, steam, red aura via `propFor`), then `Shatter` (wood / steel / glass);
**calm** = the winner keeps ONE even tempo (constant grip / stride / swing rate), never trembles, a slow 2.4 s breathing halo,
and a near-even pace curve (`comeback(..., 1.25)`). Rotation option (a): rope, mountain and smart-vs-hard keep running; no
new wheel / box / hiking variations.

### ElevenLabs music tracks (user, 2026-12-04) — new race videos only; never re-render delivered or uploaded ones
- **Slowed phonk (user, 2026-12-04):** `race-track-5.mp3` / `race-track-6.mp3` = heavy super-slowed Brazilian phonk / dark funk
  (deep 808 sub-bass, hypnotic swung groove ~88 BPM — measured 88 / 87.5 BPM on the kick band, zero vocals), `"style":
  "slowed-phonk"` in the manifest; measured -10.1 / -10.4 LUFS. `pick_track(races, tracks, prefer)` takes them first on
  `smart-vs-hard` (LRU inside the phonk pool, never back-to-back; the whole cache if none is cached) — $0 per run.
- **Cache:** `public/audio/race-track-1.mp3` … `race-track-4.mp3` = 4 distinct 30 s instrumentals (high-energy motivational
  phonk / dark driving synth, instant energy, a build-up and a beat drop at ~11–12 s, zero vocals: `force_instrumental`),
  made with the ElevenLabs Music API (`music_v2_5`, generated 2026-12-04, Starter = commercial) and loudness-normalized
  toward -10 LUFS (measured gain → -1 dBFS limiter, ≤ 3 passes from the original; measured -11.1 / -10.2 / -10.0 / -10.1,
  recorded per file; `--normalize` re-does it without an API call; the workflow installs ffmpeg for it); optional SFX
  `public/sfx/eleven-impact.mp3` / `eleven-whoosh.mp3` (Sound Effects API). `public/audio/race-tracks.json` records each
  file's prompt, model and `licence` (`commercial:<plan>` from `/v1/user/subscription`; a free plan stops the run).
  ElevenLabs music terms: paid plans = online commercial use (not film / TV / radio), no attribution.
- **On demand only — the scheduled 6-hour runs NEVER call ElevenLabs.** `scripts/generate-elevenlabs-music.py` (`--status` = no API
  call; no flag = only missing files; `--refresh` = 4 new tracks). The key lives only in GitHub Secrets, so run it via
  **Actions → "ElevenLabs music tracks" → Run workflow** (`.github/workflows/elevenlabs-music.yml`, `workflow_dispatch` only;
  tick **refresh** for new tracks); it commits the files to the branch it ran on.
  **When the user says "generate new ElevenLabs music tracks":** run that workflow with refresh ticked on `main`
  (`gh api repos/Inam-Ur-Rehman1/testing/actions/workflows/elevenlabs-music.yml/dispatches -f ref=main -F inputs[refresh]=true`),
  or `python3 scripts/generate-elevenlabs-music.py --refresh` where `ELEVENLABS_API_KEY` is set; then check the run, the
  committed files and one stills / audio check. New tracks only affect videos made after they land.
- **Rotation** (`race_studio.cached_tracks` / `pick_track`, used by `auto-generate-daily.py`): least-recently-used of the
  cached, commercially licensed tracks, never the previous race's track; history records `music` (`race-track-N.mp3` or
  `procedural`); `--remake-today` keeps the slot's track. The video's `audio` = the track, `race.music.track` set,
  `race.sfx_pack` when the SFX exist (an impact layered on every shake frame, a whoosh into every push-in / fail).
- **Mix** (`RaceStudio.tsx`): the track plays from 0.00 s at `MUSIC_TRACK` 0.75, is cut to the video length and fades out
  smoothly over the last **0.5 s** (`MUSIC_FADE_S`); it drops out for **0.3 s** before every DAYS LATER card (`JUMP_GAP_S`)
  and slams back on the bass drop. SFX keep the 0.05 s de-click. **Fallback:** no cached track at pick time, or the file
  missing at render time → `generate-audio-assets.py --race` synthesizes `race/<id>.mp3` and repoints `scripts.json`.
- **Master** (`scripts/render-all.mjs`, full ffmpeg): 16 kHz low-pass → loudnorm -14 LUFS → -4 dBFS limiter, so AAC peaks
  stay ≤ -1 dBFS (the synth's bright hats overshot to +4.8 dBFS before); Remotion's bundled ffmpeg keeps plain loudnorm.
- `ElevenLabsMusicRotationTests` in `tests/test_race_studio.py`.

## Dark-lamp two-figure dialogues (Gemini, Dec 21 2026) — `DarkLamp.tsx`
Spoken two-voice dialogues in one fixed wide shot: a dark concrete room under one warm hanging lamp, Speaker A (grey, the
hero: vulnerable, open palm-up hand) and Speaker B (black silhouette, calm), word-by-word subtitles between them (white when
spoken, amber on the script's `accent` words, dim grey upcoming; balanced phrases ≤ 34 characters, ≤ 3 lines, no widows).
- Script → fixture: `config/dark-lamp/<id>.json` (reference, runtime within ±3 s of it, metadata, `[speaker, text, acts]`
  lines) → `python3 scripts/dark-lamp-fixture.py <script>` → `/tmp/kvenv/bin/python scripts/generate-kokoro-vo.py
  config/fixtures/<id>.json` → `python3 scripts/dark-lamp-fixture.py <script> --layout` (0.4 s lead-in, ≥ 2 s music tail).
- `acts` drive the acting from the voiced timeline: tear, sad … calm, sigh, lookdown, lookup, protest, smile, lower … raise, relief.
- Voices: Kokoro-82M (Apache-2.0, local, $0; A `am_michael`, B `bm_george`), licence line `<id> commercial:apache-2.0`,
  notice in `docs/voice-attribution.md` + `LICENSES/Kokoro-82M-Apache-2.0.txt`. Scores: arrangements of the approved Dec 17
  piano score (`score-<id>.mp3`, own key per video, manifest row with `reused_from`). Tags never use "healing" (medical gate).
- Stagger: one dark-lamp upload per day, never the same theme back to back — pin and merge one video per day.
- **Original dialogue scripts (Gemini, Dec 21 2026, 4:19 PM PKT; video #6 `cg-stopped-asking-help-claude`):** no reference, so
  the script carries `"original"` instead of `"reference"` and its runtime must sit in `race_studio.ORIGINAL_RUNTIME` (90–95 s
  for #6; any other id fails). `sip_lines` (1-based) pins the sips to the assigned lines; a row's 4th field `{"caption": …}`
  shows a Stage 2.5 caption_text that differs from the spoken tts_text (timed from the spoken words, `caption_words`);
  `{"pause_after": s}` adds room after a line. The Gemini-locked script lives in `config/dark-lamp/locked/<id>.json`.
- **Setting + CoachFlow text (owner, Dec 21 2026, 5:11 PM PKT) — every future video:** the exact word "CoachFlow" legible
  at phone size in every setting (plaque / sign / bench / wall, clear of characters and captions), and a minimal setting chosen
  for the script's tone (2–3 prominent background elements, same stickmen, dark cinematic lighting; e.g. rainy window + dim
  lamp for loneliness, dark living room for family tension, moonlit bench for friendship, bare bulb basement for overthinking,
  rooftop for heartbreak, mountain campfire for hardship, Option 7 for deep confessions). This replaces "Option 7 every time";
  the cup + 1–5 listener-only sips + sip SFX still apply to every two-figure dialogue. Record the setting in the storyboard.
- **Playroom set (#7 `cg-talking-to-future-self-claude`, Gemini Dec 22 2026, 12:30 PM PKT):** script `"set": "playroom"` →
  `Playroom` in `DarkLamp.tsx`: a dark playroom under the warm lamp, a felt "CoachFlow" banner below it, a shelf of block
  builds, a toy cabinet with the grown-up's plain mug (`"cup": "B"`, sips like Option 7), blocks on a round rug; the kid (A)
  at 0.72×, the grown-up self (B) standing with jointed arms. A script may name its own `voices` ({speaker: [kokoro voice,
  name]}) and a third, off-screen speaker C (here the wishing star: pale-blue subtitles, a glowing star that pulses with its
  words). Prop beats are acts on the voiced lines: wish, photo / photo2, noise, toss / catch, star (`tests/test_option7_set.py`
  VideoSevenPlayroomTests). `config/pronunciation_map.json` entries may carry `voices` so a fix only applies to that voice.
- **Alone set (#8 `cg-losing-someone-claude`, Gemini Dec 22 2026, 3:57 PM PKT):** a silent one-figure reference adapted 1-to-1:
  script `"set": "alone"` → `Alone.tsx` (one fixed night room drawn 1.1×: bed, framed "CoachFlow" print, nightstand lamp,
  table with an untouched bowl, moonlit window; the reference's cuts are lamp-out dips (`DIPS`), its phone close-ups a phone
  card). Only the reference's own text beats are voiced, each pinned to its timecode (row option `{"at": s}` → `pin_at`,
  `--layout` places it exactly): the hero's inner voice A (mouth still, HUD band) and the loved one's old message B (chat
  bubble). No mug or sips (one figure on screen); the title is `race.header`, on screen only.
- **Printer set + CoachFlow Official.mp3 (#9 `cg-one-page-by-eight-claude`, Gemini Live Sync Dec 22 2026, 11:10 PM PKT):** the
  owner's Peak 120 s 6-act standard (5:27 PM PKT: 20–24 alternating turns, 260–310 words, a sip around turn 16) built from a
  one-person @davi87dp reference, so the script carries `"original"` + `adapted_from` and `ORIGINAL_RUNTIME` 118–122 s. Script
  `"set": "printer"` → the Option 7 seating in `Office.tsx`'s midnight home office (rainy window, wall clock, a felt "CoachFlow"
  letter board, the friend's printer on the cabinet that wakes and prints the page before the last line). `"music": {"official":
  true}` → `scripts/official-score.py` writes `score-<id>.mp3` from `public/audio/coachflow-official.mp3` (SHA-256 checked;
  looped with 1 s cross-fades, 1 s fade-in, 1.5 s fade-out; an `owner:coachflow-official` manifest row) and RaceStudio's
  `OFFICIAL` level puts it ≈ −12 dB below the speech in pauses and −20 dB under every line. The final AAC is 256 kbps 48 kHz.
- **Gate set (#10 `cg-early-to-the-gate-claude`, same dispatch and standard as #9):** script `"set": "gate"` → the Option 7
  seating at a gate-café table in `Airport.tsx` (a window on a parked plane at dawn, a terminal clock at 8:58, the stranger's red
  suitcase, a departures board that reads "CoachFlow" over "GATE 12 · ON TIME" and flips to a green BOARDING + a two-note
  chime (`boardingAt`) on the last line); `"cup": "A"` (the listener sips during B's turn 16); CoachFlow Official score.
- **Kitchen set (#11 `cg-choosing-carefully-claude`, same dispatch and standard):** script `"set": "kitchen"` → the Option 7
  seating at the kitchen table in `Kitchen.tsx` (a dusky city window with a plant on the sill, the hero's small sunset painting, a
  chalkboard that reads "CoachFlow" / DINNER FOR ONE, a stove behind B with a simmering pot and a kitchen timer that runs down all
  video and rings with three soft chimes as the last line ends, `timerAt`); `"cup": "B"`; CoachFlow Official score.
- **Runner set (#12 `cg-not-a-runner-claude`, same dispatch and standard):** script `"set": "runner"` → the Option 7 seating
  at the dining table in `Runner.tsx` (the runner friend's flat before dawn: a rainy window on a sleeping street, a cork board
  with a race bib that reads "CoachFlow" / HALF MARATHON, three finisher medals, the front door with running shoes on the mat;
  as the last line ends the porch light comes on, a courier's silhouette appears behind the frosted glass and the bell rings
  twice, `doorbellAt`); `"cup": "B"`; CoachFlow Official score.
- **Hotel set (#13 `cg-simple-until-the-hotel-claude`, same dispatch and standard):** script `"set": "hotel"` → the Option 7
  seating at the room's little table in `Hotel.tsx` (the tired budget room the friend booked: striped wallpaper, brown patterned
  carpet, the open bathroom on the left with pool-blue tiles under a buzzing tube light, an old wall TV whose welcome screen reads
  "CoachFlow", a faded floral bedspread on the right; the tube flickers on the lines about it with a soft tick (`flickers`) and
  dies with a pop as the last line ends, `lightsOutAt`); `"cup": "B"`; CoachFlow Official score. `--layout` now floors each
  line start from the unrounded running time, so 2-decimal rounding can no longer eat into the 2 s tail.
- **#14–#17 (Meta Muse's FOR CLAUDE CODE queue, Dec 23 2026; same dispatch and standard, `"cup": "B"`, CoachFlow Official
  score), one new set each, all on the Option 7 seating:** `"arcade"` → `Arcade.tsx` (#14 `cg-none-of-my-business-claude`: the
  hero's den, a neon "CoachFlow" sign, a record shelf, a retro arcade cabinet that shows PLAYER 2 / JOIN? on "player two" and
  flashes READY! with a coin clank + chime as the last line ends, `coinAt`) · `"diner"` → `Diner.tsx` (#15
  `cg-one-clear-sentence-claude`: a late-night diner, a "CoachFlow" / DINER menu board, a night window whose neon flips from
  OPEN to CLOSED with a tick + soft pop, `closedAt`, a counter with a pie case) · `"deadline"` → `Deadline.tsx` (#16
  `cg-four-hours-left-claude`: a spotless study, a crossed-out DEADLINE calendar, a "CoachFlow" plan board of sticky notes, a
  monitor whose blank page fills with "Chapter 1" under ten key taps, `typingTaps`; `Study.tsx` is the unrelated study-haters
  race) · `"family"` → `Family.tsx` (#17 `cg-six-times-claude`: a dining room after a birthday dinner, a portrait gallery, a
  THE "CoachFlow" FAMILY house sign, a sideboard with cake and balloons, the red one pops, `popAt`). Tests:
  `DavidQueueTwoMixin` in `tests/test_option7_set.py`.
- **Convo set, #18+ (owner VISUAL SPLIT, Dec 23 2026, 12:35 PM PKT; ZERO IDLE 12:57 PM):** every new CoachFlow dialogue
  after PR #156 uses `"set": "convo"` + `"scene"` = one of the owner's 8 "Two Person Convo Scenes (No Subtitles)" backgrounds
  (CoachFlow References) — `fog-boat`, `unfinished-bridge`, `dead-bus`, `stepwell`, `snow-lamp`, `water-tower`, `lighthouse`,
  `railway-end` — redrawn at 1080x1920 in `Outdoor.tsx` WITHOUT the two silhouetted men (never the JPGs, never the silhouette
  pack). The same stickman rig (12:13 PM PKT visual lock: same head, limbs, line weight) sits cross-legged on each scene's
  ledge (`CONVO_GEO`: ledge <= 1300, k 0.72) with a warm rim light, a lantern (stepwell: a candle) between them and the plain
  mug beside the listener (sips as Option 7). "CoachFlow" is part of every scene: boat hull, bridge fascia, bus livery, carved
  stepwell tablet, bench plate, tank lettering, lighthouse signpost, hanging station board. `ConvoSceneSetTests`.
  #18 `cg-long-story-short-claude` (DhT7rWDMA7y, `dead-bus`) and #19 `cg-hour-away-claude` (DhTIjQlyjLc, `railway-end`),
  Meta Muse's Dec 24 6:25 AM PKT queue: Peak 120 s standard, `"cup": "B"`, CoachFlow Official score, no set event
  (`ConvoQueueMixin` in `tests/test_option7_set.py`).
  #20 `cg-empty-page-claude` (owner NON-STOP delivery, Dec 24 3:33 PM PKT; the @davi87dp queue was built out, so the next
  clean general reference @heart41369 DhQtxTtT5ne, already two-person): 1-to-1 at a reference-matched 85 s on `water-tower`,
  the praying beat reworded as talking out loud (`VideoTwentyEmptyPageTests`). #21 `cg-moon-light-claude` (@heart41369 DhN_kzSRz0C,
  "the sun is alone too"): 1-to-1 at 82 s on `snow-lamp`, which now has a full moon over the pines for the reference's "look up" beat
  (`VideoTwentyOneMoonLightTests`). #22 `cg-never-left-claude` (@heart41369 DhTicOczd3E, "I always notice who shows up"): 1-to-1 at
  85 s on `lighthouse`, the stranger's coffee reworded as a sandwich (`VideoTwentyTwoNeverLeftTests`). #23 `cg-pretend-you-hate-me-claude` (Meta Muse's Dec 25 6:13 AM PKT
  @davi87dp upload DhVxOjaSwr5, one person): Peak 120 s standard on `unfinished-bridge`, `"cup": "A"` (`VideoTwentyThreePretendTests`). #24 `cg-same-river-claude` (@heart41369 DhIoX08zDbq, "you can't step into the same river twice"):
  1-to-1 at 78 s on `fog-boat`, the named philosopher reworded as "a thinker" (`VideoTwentyFourSameRiverTests`). Claude Code self-merges and delivers its
  own QC-passed PRs (owner override, Dec 24 3:29 PM PKT).
- **Option 7 set (owner, Dec 21 2026, 2:46–2:50 PM PKT) — deep confessions (was: every dialogue):** script
  `"set": "option7"` + `"cup": "A" | "B"` → `Basement.tsx` (seated side-on across a worn desk, green metal pendant, legible brass
  "CoachFlow" plaque below it, burgundy paint over aged cream tiles, pipes, a fan on a filing cabinet, a folder and a plain mug).
  The figure beside the mug takes 1–5 sips (`race.sips`, placed by `dark-lamp-fixture.py` only inside the other figure's calm
  lines), each with the synthesized `sip` + `mug-down` SFX under the voice; `race_studio.sip_failures` gates it
  (`tests/test_option7_set.py`). Storyboards: `docs/storyboards/<id>.md`.
- **Stage gates (owner, Dec 21 2026, 3:38 PM PKT) — every new build and rebuild:** after voicing, `python3
  scripts/dialogue-gates.py lock config/fixtures/<id>.json` (STAGE 2.5: the locked `config/locked/<id>.json`, one
  {scene_id, duration_sec, tts_text, caption_text, visual_cue} per line, ~140 wpm pace, zero drink / religious words), then
  `/tmp/kvenv/bin/python scripts/dialogue-gates.py diff config/fixtures/<id>.json` (STAGE 3.5: per-clip Whisper 3-way diff
  tts_text ↔ transcript ↔ caption_text; fix any dropped / misheard word by re-wording and re-voicing) BEFORE the full render,
  and again with `--master output/<id>.mp4` after it (ffprobe, -14.0 LUFS / ≤ -2.0 dBTP, no silence > 1.5 s). Report:
  `docs/qa/<id>-stage35.md`. **Pronunciation map + buffer (owner, Dec 21 2026, 5:17 PM PKT):** every verified Kokoro
  mispronunciation / homophone / acronym / number fix goes into `config/pronunciation_map.json` (`match`, `scope` phrase | line,
  `use`, `why`, `found_in`, `date`); `dialogue-gates.py pretts config/dark-lamp/<id>.json` (also run by `dark-lamp-fixture.py`
  before it writes a fixture) and `lock` fail on any known pitfall, and `lock` needs >= 0.3 s of air after every line
  (`SCENE_BUFFER` 0.3–0.5 s target, `END_TAIL` 1.5 s after the last). Never run the unit tests while a temporary `scripts.json` is in place (a voice test prunes
  `public/voiceovers` against it). **CI:** `.github/workflows/dialogue-gates.yml` re-runs `lock` (the committed locked
  JSON must match) and the per-clip `diff` on every PR that touches a voiced dialogue fixture, its script, its locked JSON or one
  of its clips (no render, no artifact); the `--master` checks stay local because they need the rendered MP4. It diffs against the
  merge commit's first parent (`HEAD^1`), never the frozen `pull_request.base.sha` (PR #128, Dec 22), and skips the dialogues
  delivered before the gates existed (`config/dialogue-gates-legacy.json`: #1 nobody-checks, #2 phone-only-rings).
  **Gate 1 dialogue check (owner, Dec 22 2026, 1:25 PM PKT):** `scripts/gate1_dialogue_check.py config/locked/<id>.json
  docs/qa/<id>-whisper.json` (written by `diff`) after Stage 3.5, and `--mp4 output/<id>.mp4` on the master at Gate 2: >= 2 turns,
  speakers A / B / C, <= 28 words per turn (a turn = consecutive lines by one speaker), no duplicate lines, no banned words,
  Whisper word match >= 0.96 with the DIFF opcodes printed. CI runs it after `diff`; #3, #4 and #5 (delivered before the rule,
  longest turns 30–36 words) are listed under `delivered_before_gate1_check` and skip only this check.
- **CoachFlow Official.mp3 swap (owner, Dec 22 2026, 6:23 / 6:25 PM PKT):** a queued, not-yet-uploaded dialogue MP4 gets the locked
  track audio-only with `/tmp/kvenv/bin/python scripts/swap-music.py config/fixtures/<id>.json <old.mp4> <CoachFlow Official.mp3>
  <new.mp4>` (picture `-c:v copy`; dry Kokoro clips + the set's SFX rebuilt at their fixture times; music −20 dB under speech,
  −13 dB in pauses (`--pause-db -5` for a near-silent montage), looped past 113.2 s; −14 LUFS, −3.5 dBFS limiter, AAC 256k 48 kHz).
- **Content (owner, Dec 21 2026, 2:35 PM PKT):** zero drinks / alcohol and zero religious content (no religious holidays) in
  scripts, captions, metadata, props or music; the mug is plain and never named. All `cg-first-christmas-*` cuts are cancelled
  (Claude's was replaced by the secular `cg-first-year-without-him-claude`).

## Retired voiced format (until 2026-12-03; render with `--format voiced`) — 4 archetypes × 11 metaphors
The sections below — through "Topic pool & schemas" — describe the voiced format; they still apply to any voiced video.
Every video uses exactly one archetype (`template`) and one of its metaphors (`metaphor`). Benchmarks are references for
**mechanics only**.
| `template` | Benchmark model (mechanics) | Layout | Fields |
|---|---|---|---|
| `day-1-to-100` | "Overthinker vs Doer" — STICK TO IT, 13.5M, 26 s | Top (winner) vs bottom (loser) on pure black, overhead spotlights, centre bar with the principle + live **DAY 1 → DAY 100** counter | `title`, `top_label`, `bottom_label`, `metaphor` |
| `side-by-side-stack` | "Just be consistent" — The Mind Power, 12.3M, 15 s | Left (losing) vs right (winning) under a title + DAY header | `title`, `left_label`, `right_label`, `metaphor` |
| `timeline-evolution` | "Discipline is success" — Starreman, 4.4M, 10–15 s | Four stacked rows (DAY 1 → DAY 100) that appear as the voice names them | `title`, optional `rows`, `metaphor` |
| `dark-psych-breakdown` | "Manipulation Tricks" / "Silent Treatment", 1.1–1.8M, 25–30 s | Top: manipulator under crimson light; bottom: calm response; centre bar THE TACTIC → WHY IT WORKS → THE COUNTER-MOVE (bar words + bottom label on black plates, so strings / the tension line pass behind them, never through letters) | `title`, `top_label`, `bottom_label`, `tactic`, `metaphor` |

**Metaphor library** (`src/templates/viral/*`, routed by `metaphor`; `staircase` is an alias of `brick-staircase`):
| archetype | `metaphor` | winner / tactic side | loser / response side |
|---|---|---|---|
| day-1-to-100 | `stone-wheel` | chips a rough square into a wheel that rolls away | draws flowcharts beside the untouched stone |
| | `brick-staircase` | lays bricks, climbs each finished step | paces at ground level beside unused bricks |
| | `mountain-tunnel` | pickaxe tunnel with timber supports → daylight at the exit | draws maps on an easel next to a small mountain |
| | `bridge-gap` | pushes one plank a day across a chasm, walks over | walks to the edge, looks down, backs away |
| | `maze-breakthrough` | smashes maze walls toward a glowing door | walks in circles between two walls |
| side-by-side-stack | `block-stack` | throws imperfect blocks onto a tower, plants a flag | polishes one block, knocks it down, restarts |
| | `balance-scale` | one habit block a day tips the scale (slams down at the payoff) | flicks excuse notes onto the pile; they blow away |
| timeline-evolution | `rolling-timeline` | square → wheel, faster each row (tracking camera) | — |
| | `seed-growth` | daily watering: seed → sprout → sapling → glowing fruit tree | — |
| dark-psych-breakdown | `tension-line` | `tactic` `silence` / `pressure` / `loom`; red line snaps at the counter-move | calm figure walks away / steps back |
| | `puppet-strings` | control bar with glowing strings to the figure's limbs | chops through the strings at the counter-move, stands grounded |

**Originality (strict):** never copy a benchmark creator's titles, exact lines, characters or signature concepts verbatim
(e.g. "SAME STONE", "IDEAS DON'T ROLL. MOTION DOES."). Generic motifs (square wheels, "today vs in a year") are fine.

## Topic pillars (mandatory) — `config/topic-pillars.json`
Daily topics come ONLY from 4 proven, high-demand clusters (user, 2026-12-02); dry academic / study-technique topics are
excluded (spacing effect, mere-exposure, endowed progress, temptation bundling, deliberate practice). Every topic names its
`pillar`, a principle from that pillar and a search `keyword` from its list (gate rule `topic_pillar`):
| `pillar` | Principles (examples) | Search keywords |
|---|---|---|
| `overthinking-vs-action` | analysis paralysis, behavioral activation, planning fallacy, Zeigarnik, loss aversion, status quo bias, choice overload, learned helplessness | overthinking, analysis paralysis, procrastination, no motivation, overplanning, fear of failure, comfort zone, indecision, feeling stuck |
| `consistency-vs-perfectionism` | progress principle, if-then plans, self-efficacy, all-or-nothing, self-perception, fresh start, present bias, goal gradient, growth mindset, power law of practice, habit automaticity | consistency, perfectionism, habits, daily habits, self discipline, self confidence, starting over, progress, growth mindset |
| `covert-manipulation-defense` | silent treatment, DARVO, gaslighting, false urgency (scarcity), intermittent reinforcement, FOG / guilt tripping, love bombing, moving the goalposts, foot-in-the-door, reciprocity | silent treatment, gaslighting, false urgency, mixed signals, guilt tripping, love bombing, moving the goalposts, manipulation |
| `social-power-focus` | strategic silence, spotlight effect, scarcity, social comparison | strategic silence, people judging you, focus, comparison, confidence, scarcity |
Keywords are everyday search terms (never jargon like "planning fallacy", "spotlight effect", "DARVO") and never one of the
fixed tags (discipline, motivation, mindset).

## Anti-repetition (enforced by `scripts/auto-generate-daily.py`, tracked in `history/used-topics.json`)
- **Hard:** archetype ≠ previous video · metaphor not in the last **7** videos · a topic, hook or payoff phrasing is
  never repeated (payoff word overlap ≥ 70 % counts as a repeat) · the retired "Same X. One hundred days." hook is banned ·
  no two consecutive "X DON'T… Y DO." payoffs.
- **Rotated:** spotlight `palette` (`warm-amber`, `cool-cyan`, `crimson`, `emerald`, `silver-blue`; not in the last 2) and
  opening camera `intro` (`push-in`, `pull-back`, `rise`, `drift-left`, `drift-right`; ≠ previous).
- **Soft:** hook style ≠ previous, hook opening (first 3 words) not in the last 10, principle not in the last 14.
- History entries record `key, pillar, keyword, archetype, metaphor, spotlight_palette, intro, principle, hook_style, hook, punchline`.

## Every video — strict rules
- **Standalone, 15–22 s** (retention sweet spot, > 100 % average view duration) including the 0.9 s brand sting:
  **35–50 spoken words** — Declan Sage is deliberate (fitted on 6 real clips: ≈ 0.51 s + 0.44 s per word per clip,
  ≈ 2.3 words/s), so in practice **35–39 words** fit; the gate estimates (slightly conservative)
  the runtime and rejects anything outside 15–22 s. No Part 1 / Part 2, no episode badges, no cliffhanger CTAs.
- **Zero-delay frame-0 hook:** the hook caption is fully on screen on frame 0 (no spring / fade), stickman action, the
  spotlight snap-on + swing and the camera move all start on frame 0, and the spoken hook is **≤ 7 words** with no intro
  ("Today we…", "In this video…", "Hey…" are rejected). The voice starts ~0.15 s in, so the hook lands in the first
  ~1.5–2.5 s; the caption carries it from the very first frame (which is also the feed preview).
- **Teaches one named psychological principle, bias or dynamic** (from `PRINCIPLES` in the generator) with an accurate
  one-sentence mechanism and a concrete, actionable `insight`. Fresh hook structure each day (`hook_style`: question,
  named-effect, myth-bust, you-statement, scenario, contrast, observation, warning, instruction). No generic filler.
- **Licensed narration only** (user, 2026-12-02: "use only licensed"). Every line is voiced by ElevenLabs on a **paid
  plan** (the account is on **Starter**, annual, since 2026-12-02 = commercial licence). Before any new line is voiced,
  `generate-voice.py` reads the plan from `/v1/user/subscription` and **stops the run** on a free plan, an inactive
  subscription, a key that can't read the plan (restricted keys need "User: Read"), a missing `ELEVENLABS_API_KEY` or any
  ElevenLabs error. **No fallback voice of any kind** — edge-tts (free Microsoft voices) was removed from the code and the
  repo. Every clip records `"licence": "commercial:<plan>"` in the manifest; a cached clip without it is voiced again; the
  run writes `output/voice-licence.txt` (`<video-id> commercial:<plan>`), which the Drive delivery checks. Old batches
  with the retired keys `ava` / `emma` / `christopher` / `andrew` get the ElevenLabs narrator. Read-only check (no
  credits): `python3 scripts/generate-voice.py --check-licence` or Actions → **Voice licence check** → Run workflow.
- **Human studio-mic narrator on every video** (`"voice": "eleven"`, `scripts/generate-voice.py`): ElevenLabs only.
  Narrator **Declan Sage** `kqVT88a5QfII1HNAEPTJ` (user, 2026-12-02: deep, resonant, slightly husky documentary
  narrator — Voice Library, works on the paid plan; `ELEVENLABS_VOICE_ID` overrides it). Model **`eleven_v4`**, automatic
  fallback to `eleven_multilingual_v2` when the API or the voice rejects v4 — the whole video is then re-voiced on the
  fallback, never mixed (`ELEVENLABS_MODEL_ID` overrides). `voice_settings` per model: **eleven_v4 = {stability 0.32,
  similarity_boost 0.78} only** (v4 has no style / speaker boost — tone comes from the words, punctuation and "..."
  beats); **eleven_multilingual_v2 fallback = + style 0.42 + use_speaker_boost true**. The log and the run summary print
  the voice name + id, the model and the exact `voice_settings` sent. **Studio-mic finish** on every clip (`scripts/voice_align.py`, needs a full ffmpeg —
  Remotion's bundled one has no audio filters): level-matched to −20 dB speech, 80 Hz high-pass, +2 dB warmth at 180 Hz,
  light 2:1 compression (≈3–4 dB less loud-vs-soft spread), −1 dBFS limiter. Only leading / trailing dead air longer than
  150 ms is trimmed — breaths and "..." pauses inside a line stay (checked 2026-12-02 on Declan Sage v4: the 0.8 s
  pause after "line..." is kept).
  Connector clips can still be imported — only from the paid account (check the connector's `account_get_usage` tier
  first): `python3 scripts/import-voice.py <id> <scene#> "<content_url>" elevenlabs:connector:<name> --plan <tier>`
  (a free plan is refused).
- **Spoken lines sound like a creator talking to camera** (linted as `natural_speech`): short sentences (≤ 16 words, one
  breath each), contractions (you're, don't, isn't, that's), at least one natural "..." beat pause, "you / your". **Never
  open with the term** — no "Social comparison theory: …", "Reciprocity: …", "Scarcity makes …", "Gaslighting means …".
  Lead with the situation, then name it ("That's reciprocity.", "It's called…", "Psychologists call it…"). No colons /
  semicolons, no "theory", "refers to", "is defined as".
- **3 beats synced to the counter:** hook (`day_start` 1 → `day_end` ~22, ≤ 7 words) → contrast (~23 → 95, ≤ 34 words:
  the mechanism + what the winner does / the exact counter-move) → payoff (96 → 100, ≤ 8 words, says exactly the words of
  the 2-line on-screen punchline). Each beat has a short on-screen `caption`.
- **Captions (+20 %):** spoken captions are Inter ExtraBold **60 px** (split layouts) / **53 px** (header layouts), at most
  **2 balanced lines** (breaks after a clause), measured with the real font metrics (`inter-metrics.json`). Keep captions
  ≤ ~40 characters and punchline lines ≤ ~17 characters — the linter rejects anything that does not fit.
- **Seamless loop ending:** the payoff line calls back to the hook (shares one of its key words, e.g. hook "Thinking harder
  makes starting harder." ← payoff "Stop thinking. Start chipping."), never signs off ("follow", "subscribe", "the end"),
  so the replay reads as one thought (gate rule `seamless_loop`). Bold 2-line `punchline` + heavy bass drop, 0.4 s hold.
- **COACHFLOW brand sting (`end_card: "COACHFLOW"`, final 0.9 s = 27 frames, `EndCard` in `stage.tsx`):** the final scene
  stays behind, dimmed (68 %) + blurred (13 px, 6-frame ramp) under a subtle radial spotlight glow in the palette colour,
  centred on the safe window (y 875). "COACHFLOW" in Inter 700 uppercase, #FFFFFF, `drop-shadow(0 0 18px
  rgba(255,255,255,0.35))`, springs in with `spring({ damping: 16, stiffness: 180 })` — scale 0.94 → 1.0, tracking 0.34em
  → 0.20em (fades in over frames 1–5 while the blur sets) — between two 3 px white hairlines (matching the centre bar)
  that grow outward 0 → 140 px. Kept to 27 frames so viewers reach the loop before they swipe. No handle / @ / watermark.
- **Sound:** voice 100 %, `cinematic-rise.mp3` 18 % (a 30 s bed: the build peaks on the payoff frame, then carries on — no
  hard cut — to the last frame of any video up to 25 s, with a smooth 0.5 s fade-out over the end of the COACHFLOW sting;
  user, 2026-12-02), `day100-drop` on the
  payoff, small work SFX (taps, scribbles, clock ticks, whooshes). Only generated / owned audio.
- **Never** output "@yourhandle" or any handle / @-mention / username / watermark, Part labels or static wireframe icons.
- Dark psychology: awareness and self-protection framing, accurate psychology, no invented statistics, no diagnoses or
  clinical labels ("narcissist", "psychopath"); soften absolutes ("often", "most people", "tends to").

## 9:16 safe zones (TikTok / YouTube Shorts / Reels) — `src/templates/viral/layout.ts`
- **Top:** every caption, title, header and payoff starts at **y ≥ 190**. **Bottom:** feet, floor lines, labels and
  timeline rows end at **y ≤ 1560** (bottom floor at y 1516). **Sides:** text ≤ **800 px** wide, centred (x 140–940);
  characters never cross **x 940** (designed at ≤ 900). The scene layer is clipped to y 190–1560.
- Camera: the opening move only moves the scene (never the text); zoom is capped per layout (1.06 split / 1.034 header).
- Grid: split = caption → top label (y 346) → top stage (lamp 410, floor 800) → centre bar (838–1006) → bottom label
  (1056) → bottom stage (floor 1516). Header = title (192) + DAY (262) → caption (322–441) → scene (472–1516).
- After any layout change run `python3 scripts/audit-safe-zones.py` (renders all 11 metaphors + every tactic in debug mode
  and fails if a character box or text box leaves the window; contact sheets in `output/safe-audit/`).

## YouTube Monetization & AI Compliance Rules
Every script — daily or manual — must pass the compliance gate in `scripts/auto-generate-daily.py` before it is saved
or rendered (it keeps the videos safe to monetize if the user posts them by hand). A failing candidate is skipped and the next one is tried; if none pass, the run stops.
1. **Inauthentic / repetitious content (YPP):** no duplicate topic, hook or payoff phrasing from history; archetype ≠
   previous day; metaphor not in the last 7; varied hook styles, palettes and opening moves; no low-effort templates.
2. **Original educational value:** a real, named principle from the curated `PRINCIPLES` list, named or explained in the
   voiceover, a mechanism in the contrast beat, and a concrete `insight` (starts with an action verb). No vague filler
   quotes ("never give up", "trust the process", "level up") and no shock bait ("you won't believe", "insane", "100 %").
3. **Advertiser-friendly & safety:** no profanity, self-harm, violence / death / abuse wording, harassment or insults,
   medical / therapy claims or diagnoses, sexual or drug references, or financial / get-rich-quick promises.
4. **Natural speech:** see "Spoken lines" above — the gate rejects stiff, breathless or impersonal narration.
5. **Honest Shorts / TikTok SEO** (`scripts/upload_meta.py` builds `<id>.json`, the gate validates it):
   - `title` = `youtube_title` (**≤ 61 chars**) + `" #shorts"` (under 70), shaped like the top 10M+ stickman Shorts:
     a **contrast** ("Excuses vs Daily Habits: 100 Days", "Overplanning vs Digging: Why Plans Always Run Late") or a
     **curiosity question** starting Why / How / What… ("Why Your Brain Picks Comfort Over Discipline") — user, 2026-12-02.
     It must carry the topic `keyword` (or a close form), echo the narration (honest), ≥ 4 words; **never academic jargon**
     (principle names like "Present Bias", "Planning Fallacy", "Spotlight Effect", "DARVO", or effect / bias / principle /
     fallacy / theory) and **never clinical label framing** ("Problem?", "Explained", "Signs", "Disorder"); no ALL-CAPS,
     "!", emoji or clickbait. Never copy a benchmark's title (e.g. "Overthinker vs Doer") — use an original contrast.
   - `description` = exactly 3 lines: **line 1** one natural SEO sentence (`seo_line`) with the exact keyword + the core
     takeaway · **line 3** `#discipline #motivation #mindset #stickman #shorts` — manipulation videos (pillar
     `covert-manipulation-defense`) use `#darkpsychology` instead of `#stickman`, so YouTube files us with the top
     stickman / mindset Shorts. **line 2** stays `Try this: <insight>`.
   - `tags` = **5**: `["discipline", "motivation", "mindset", "stickman" | "dark psychology", <exact topic keyword>]`.
   - `pinned_comment` = one short debate / reflection question ("Which side are you on right now?"), 4–16 words, ends
     with "?", no links / @ / CTA — the owner pins it by hand (YouTube's API can't pin comments).
6. **Nothing uploads to YouTube from GitHub** — only the MP4 + its `.json` go to Google Drive; the owner's Apps Script
   publishes from there. When posting: "Made for kids" = No; "Altered or synthetic content" = No for these clearly
   non-realistic 2D stickman videos (Yes only if realistic AI-generated people, places or events are used).
7. **Voice licence (enforced):** only commercially licensed narration — a paid ElevenLabs plan, verified on every run
   (see "Licensed narration only"). Free-plan ElevenLabs audio (non-commercial, attribution required) and edge-tts
   (unofficial use of Microsoft's read-aloud service) are never used. Everything else is owned: synthesized music / SFX,
   OFL fonts (Inter, Cormorant Garamond), our own stickman art. On 2026-12-02 every edge-tts video was removed from Drive.

## Topic pool & schemas
`config/viral-topics.json` (one topic = one video; written for one archetype + metaphor; `--check` validates the pool):
```json
{ "key": "planning-fallacy-tunnel", "pillar": "overthinking-vs-action", "keyword": "overplanning",
  "archetype": "day-1-to-100", "metaphor": "mountain-tunnel", "principle": "planning fallacy", "hook_style": "contrast",
  "title": "THE PLANNING FALLACY", "top_label": "ACTION", "bottom_label": "OVER-PLANNING",
  "beats": [["Your plan isn't wrong. Your forecast is.", "Every road is longer."],
            ["It's called the planning fallacy. You picture the best case... so the perfect map keeps failing. One swing a day ignores the forecast and still breaks through.", "Swings beat forecasts."],
            ["Plans guess. Swings dig.", "PLANS GUESS. SWINGS DIG."]],
  "punchline": ["PLANS GUESS.", "SWINGS DIG."],
  "insight": "Add a buffer to every estimate and commit to a small daily amount instead of a finish date.",
  "caption": "Your plan isn't wrong. Your forecast is just optimistic.",
  "seo_line": "Overplanning keeps every project looking shorter than it is, so commit to daily swings instead of a finish date.",
  "pinned_comment": "Be honest, how late is your current plan running?",
  "youtube_title": "Overplanning vs Digging: Why Plans Always Run Late" }
```
Hook ≤ 7 words · payoff calls back to the hook ("plan" → "Plans guess") · 35–50 spoken words · no `hashtags` field (the
hashtag line and tags are a fixed set in `scripts/upload_meta.py`). Extra fields: side-by-side `left_label` / `right_label`; timeline optional `rows`; dark
psych `tactic`.
- **Timeline `rows`** (4 labels) count up inside the header's DAY 1 → DAY 100 counter: start on `DAY 1`, finish on
  `DAY 100`, only `DAY n` or `Nth TRY` — never WEEK / MONTH / YEAR or DAY 365 (user, 2026-12-02; gate rule `structure`).
  The template default (no `rows`) is `DAY 1 · DAY 7 · DAY 30 · DAY 100`. The generator turns a topic into a `scripts.json` video (adds `id`, `template`, `palette`, `intro`,
`voice: "eleven"`, `audio`, `end_card: "COACHFLOW"`, `scenes[]` with `day_start` / `day_end` / `hold`, `seo_line`,
`pinned_comment`, `keyword`, `pillar`, `upload_meta`, `#shorts`).
- When fewer than ~8 topics remain unused (the generator warns), or when asked, write new topics — **only inside the 4
  pillars**: original lines, a principle from the pillar (add a new one to `PRINCIPLES` + the pillar only if it is real and
  well-established), varied hook styles and labels, and spread across all 11 metaphors (B / C / D metaphors appear every
  8 days, day-1-to-100 metaphors every 20). `--simulate 30` must report 0 hard-rule violations.

## Daily automation
- **No unneeded runs (user, 2026-12-02: "stop things which are not needed"):** spend credits / minutes only on what is
  delivered. The daily workflow makes **one video per 6-hour slot** (4 a day, owner Dec 11 2026; 6 a day from 2026-12-03)
  — a `check` job stops the run before any install or render when history already has a video for this slot (`--made-slot-check`, slot key
  `YYYYMMDD-HH`); tick **force** on a manual run to make another. Batch renders are manual only. Before triggering anything
  that voices or renders, ask whether its output will be used.
- `.github/workflows/daily-forever-render.yml` (every 6 hours — cron `0 4,10,16,22 * * *`, i.e. 04/10/16/22 UTC = 09/15/21/
  03 PKT, plus a **backup at :41 in the same slot** (`41 4,10,16,22 * * *`) that makes the slot's video only if the :00 run
  was late or dropped — the check job stops it in seconds otherwise — + manual run; both jobs check out the latest `main`): one-per-slot check → synthesize SFX → lint + tests →
  `auto-generate-daily.py` (race pick + checks → one-video `scripts.json`, history entry, run-page summary,
  `output/<id>.json`, licence line) → race music (`generate-audio-assets.py --race`) → voice (voiced videos only) → render →
  `write-upload-meta.py` → artifact `daily-video-N` (**`<id>.mp4` + `<id>.json`** + `voice-licence.txt`, not
  `compliance.json`) → commits only the history file (rebased first, so a merge mid-run can't lose it).
- **Remake a video after a fix:** Actions → **Daily forever render** → Run workflow → tick **remake** (`--remake-today`):
  this slot's race again (same layout, cast, beats, palette and file name; voiced format: today's topic, re-voiced), re-checked,
  no new history entry. The Drive delivery skips a file name that is already in the folder
  or "Uploaded", so the old pair must be deleted from Drive first — by the owner: files the delivery script made belong to
  the channel account, which Claude's Drive connector can't delete.
- **4 a day (owner, Dec 11 2026, Daily Brief 10:48 AM PKT):** slot keys `YYYYMMDD-HH` = the UTC date + hour the slot started
  (`race_studio.slot_key`, `SLOT_HOURS` 6, `SLOT_START_UTC` 4): `-04` 09:00 PKT · `-10` 15:00 · `-16` 21:00 · `-22` 03:00 PKT
  of the NEXT day (00:00–03:59 UTC still belongs to the previous date's `-22`). `-04` and `-16` kept their old meaning, so pins
  / holds for 9 AM and 9 PM are unchanged; old 4-hour keys (`-00`, `-08`, `-12`, `-20`) never come up again. Protected merge
  windows = :00–:25 of 03 / 09 / 15 / 21 PKT. The repo copy of the delivery script follows the same slots; an installed copy
  from before Dec 11 still dispatches on the old 4-hour grid (its 04 / 16 UTC runs are right, its other runs stop at the
  one-per-slot check), so until the owner re-pastes it the 10 / 22 UTC slots rely on GitHub's cron, with the old copy's
  12:05 / 00:05 UTC dispatch as a ~2 h late safety net.
- **Voice lock (owner policy lock Dec 10, 11:43 PM PKT; Codex QA on PR #63):** from slot `20261210-20` (`VOICE_LOCK_FROM` in
  `auto-generate-daily.py`) a slot renders ONLY an exact QA-cleared voiced fixture pinned to it (`race.voiceover`, every
  fixture check passing). No pin, a redirect pin, an unvoiced / unreadable / failing fixture → `release_block` skips the slot
  like a hold (go=false even with force; the picker refuses every `--layout`) — never a legacy unvoiced video
  (`VoiceLockTests`). Before the lock, a failing pin still falls back to auto-rotation.
- **Render clock = the delivery Apps Script (user, 2026-12-03: "provide videos before every 4 hour").** GitHub's `schedule`
  is unreliable here (2026-12-03 08:00 and 08:41 UTC both missed; on 2026-12-04 it fired, ~50 min late), so every 15-minute delivery
  check also runs `startMissedRender_()`: when no "Daily forever render" run exists 5 minutes into the current 6-hour UTC
  slot, it dispatches one on `main` (once per slot, property `started:<slot>`); the workflow's one-per-slot check stops any
  duplicate. It then watches the slot's runs until one succeeds: when every run of the slot failed (2026-12-04: three
  failed runs left the 16:00 UTC slot empty) it starts **one retry** (`retried:<slot>`), and gives up with a log line if
  that fails too; a run cancelled by hand is never retried (`settled:<slot>`). The token needs **Actions: Read and write**; read-only only logs how to fix it and delivery carries on. The
  crons stay as a second path.
- **Google Drive delivery (automatic, no Claude / chat dependency):** the owner's Apps Script project "CoachFlow Drive
  delivery" (`apps-script/coachflow-drive-delivery.gs`, in the YouTube channel account, **15-minute trigger** — on time for the
  owner's uploader; `useFastDelivery()` switches an installed copy without re-running setup) reads GitHub
  Actions with a fine-grained token (script property `GITHUB_TOKEN`: repo `testing`, Actions: Read and write — write only to start missed renders),
  downloads each new `daily-video-N` artifact (≤ 26 h old) once, and saves the pair into Drive `Video Studio/coachflow-studio`
  (folder id `1iACF4NiKzG90tPS1Wwy7aJE0JYzt2tWH`) — the `.json` first, then the `.mp4`, identical base names — only if
  `voice-licence.txt` says `commercial:<plan>` and the `.mp4` isn't already in the folder or its "Uploaded" subfolder.
  `setup()` marks the artifacts that exist at install time as handled, so nothing old is re-sent. Tests:
  `tests/test_workflow_guards.py` runs it against mocked Apps Script services (`tests/gas_delivery_harness.js`).
  The earlier Claude scheduled task (chat-bound, 17:41 UTC) is retired once this script is installed — never let delivery
  depend on a chat session again (user, 2026-12-02: "don't leave any dependency").
- **YouTube publishing:** the owner's Google Apps Script runs in the owner's YouTube channel account (Editor on the Drive
  folder), publishes each `.mp4` + `.json` pair it finds and moves the pair into the folder's **"Uploaded"** subfolder.
  With 4 videos a day the owner set its timer themselves (Dec 11 2026: "don't worry about that") — never ask them to change
  it. The race pinned comment is still pinned by hand.
  Whatever lands in the folder goes live — never put test renders or previews there.
- **No YouTube upload from GitHub for now** (user decision, 2026-12-02); the owner's Apps Script uploads from Drive using
  the `.json` sidecar. The old GitHub uploader and its setup guide can be restored from commit `975533a` if asked.
- Every rendered MP4 gets its sidecar: `python3 scripts/write-upload-meta.py` (both workflows run it after the render;
  daily videos carry `upload_meta` in `scripts.json`, older batches are derived from their fields).
- **Batch renders (manual only):** edit `scripts.json`, then Actions → **Render videos** → Run workflow renders all
  (artifact: MP4 + `.json` pairs). It never starts on a push — every run re-voices the batch with paid credits.

## When asked for new videos / topics
1. Write topics in the schema above → `python3 scripts/auto-generate-daily.py --check` and `--simulate 30`
   (both must pass), `python3 -m unittest discover -s tests`.
2. For a batch: `python3 scripts/generate-voice.py` (runtime 15–22 s incl. the 0.9 s COACHFLOW sting), `npx tsc --noEmit`, stills with
   `node scripts/render-stills.mjs <id>=1.5,8,<payoff+0.7>,<end-0.5>` (add `--json file` for other batches) and look.
3. Layout changes: `python3 scripts/audit-safe-zones.py` must pass.
4. Commit (with `public/voiceovers/`) on a branch, push, open a PR — the repo must stay private.

## Technical notes
- **Tooling R&D (Dec 11, owner via Gemini):** `@remotion/noise` and `@remotion/paths` are available to scenes; `@remotion/three` + `three` (+ `@react-three/fiber`) stay in the isolated benchmark `rnd/tooling-benchmark/` (own entry + tsconfig, `--gl=swangle` on CI) and out of production scenes unless SVG depth can't match a reference beat. `Tooling R&D check` (`.github/workflows/tooling-rnd-check.yml`, PR-only, no artifact) verifies npm ci / `--offline`, tsc, isolation and a headless render.
- Timing: each beat = voiceover length + 0.35 s breath (+ `hold`, 0.4 s on the payoff); the counter follows
  `day_start`/`day_end` while each line is spoken and ticks to 100 at the start of the payoff line; total = beats + 0.9 s
  COACHFLOW sting (`END_CARD_FRAMES = 27` in `src/timing.ts`).
- Caption fit: `src/templates/viral/textfit.ts` and the generator share `inter-metrics.json`
  (`python3 scripts/font-metrics.py` regenerates it after a font change).
- Any video in any JSON renders through the `preview` composition (duration follows the props).
- Keys live only in GitHub Secrets (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `OPENAI_API_KEY`); non-secret repo
  variables: `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID` (`ALLOW_EDGE_TTS_FALLBACK` is gone — delete it if set). Never
  write, print or log keys; `.gitignore` blocks `.env`, `client_secret*.json`, `token*.json`, `*.key`.
- Fonts bundled in `public/fonts` (Inter 400/500/700/800, Cormorant Garamond). All SFX / music are synthesized by
  `scripts/generate-audio-assets.py`.

## Legacy (retired — never use for new or daily videos)
The legacy *templates* `metaphor`, `split-comparison`, `three-signs-list`, `unsent-note`, `seamless-loop-diagram`, `artwork`,
`split-contrast` (not to be confused with the `metaphor` *field* above) and the Part 1 / Part 2 cliffhanger system
(`episode_badge`, `cliffhanger_cta`) remain only so the archived examples in `examples/` still render.


## Reference adaptation — 1-to-1 (owner, MANDATORY, 2026-12-09) — every slot built from a reference
Whenever a reference video is provided, adapt it 1-to-1. Do NOT reinvent the concept, change the core story or add characters,
lanes or mechanics.
1. **Exact concept and story:** the reference's plot, character count (2 characters → 2 lanes, never forced to 3), visual
   metaphors, beat order and ending payoff.
2. **Zero creative twists:** no new objects, extra competitors or alternate endings unless the owner explicitly asks for a variation.
3. **Only the technical execution changes:** 1080×1920, constant 60 fps, a **reference-matched runtime** (owner, Dec 10 2026,
   relayed + approved by Gemini: within ±3 s of the reference's own runtime, e.g. a 36.9 s reference → ~36.9 s, never squeezed into
   19.3 s; the fixture names it as `"reference": {"id": "<YouTube id>", "seconds": <runtime>}` and `race_studio.runtime_failures`
   enforces it on the pin, while fixtures without a reference and auto-rotation keep 18–22 s; references pinned before this rule,
   e.g. Overthinker vs Doer, stay 19.3 s; a cached 30 s ElevenLabs track plays a second pass cross-faded over 1 s, `musicSegments`
   in `RaceStudio.tsx`), one 1× fixed wide shot (no zoom, no
   cuts), no spoken voiceover, approved ElevenLabs music + SFX only (existing plan credits may be used; no spoken voice, paid
   top-ups or plan upgrades), current HUD / safe-zone rules (HUD y 220–360, action y ≥ 430, key content x 100–880). Pacing may
   compress time but never drops or reorders a beat.
4. **Handoff:** Gemini locks the reference's exact beats and psychological message · Codex writes the script strictly on those
   beats (no new ideas) · Claude storyboards (chat only) and codes the same visual sequence inside the safe zones.
- Still never copied (copyright / YouTube reused-content): the creator's character art, exact on-screen wording, title, voice
  or music — those are redrawn and rewritten in our own style. Structure, count, story and payoff are kept 1-to-1.
- **BLOCKED / fallback:** if the reference can't be verified, or can't fit its reference-matched runtime without changing its beats, the build is
  marked BLOCKED, the slot keeps its existing fallback (normal auto-rotation) and nothing is improvised.
- Slots without a reference keep normal auto-rotation; this rule applies to every slot built from a reference, from now on.

## Two-Builder Boundary

- **Daily brief first:** Before every future task, read the latest brief and active queue in [CoachFlow Daily Brief & Viral Log](https://docs.google.com/document/d/1rhfjC-bjmEg5LJzuvYAsvNUypUsuKtpTuxXk_FgM9Zw/edit). If Google Drive cannot be accessed directly, ask the owner to paste the latest brief before editing any code. Treat benchmark metrics as supplied research unless independently verified.

- **Codex** owns new non-race story/survival scenes, their dedicated helpers/tests/examples/assets, and this boundary in `AGENTS.md` and `CLAUDE.md`. Current assignments: Underdog Comeback and Rising-Flood Chamber. Minimal top-level registration in `src/Root.tsx`, `src/Video.tsx`, `src/types.ts`, and `src/timing.ts` is allowed; do not refactor unrelated behavior.
- **Claude Code** owns the core Remotion engine/physics, `RaceStudio.tsx`, `ik.ts`, `zones.ts`, `spec.ts`, `scripts/race_studio.py`, `auto-generate-daily.py`, audio mastering, workflows, and existing v3 templates. Codex must not edit those files. Claude must not rebuild Codex-assigned scenes or edit Codex's branch. Automatic production rotation/integration remains Claude-owned.
- **Both** fetch latest `main` before starting, use separate branches/PRs, never edit the other's branch, and update from latest `main` before merging. Merge only when the owner explicitly says **"merge"**. Keep the repository private. Do not force-push `main`.
- Keep boundary text identical in both files. Preserve the other builder's separate documentation blocks. If registration requires protected-file changes, provide an integration handoff instead of crossing ownership.
- New scenes are silent, original, 1080x1920 at 60 fps, ~19.3 s, with HUD y=220..360, action y>=430 and key content x=100..880. No voice, handles, watermarks, brand cards, race tracks or percentage pills. Show every functional material from frame 0 and retain moved/broken parts. Changes affect new videos only; never change delivered/uploaded videos or put test renders in Drive.
- This feature's local still renders/audits are explicitly requested by the owner. Do not trigger GitHub render workflows, spend generation credits, or deliver previews.
