# CoachFlow Studio — instructions for Claude

Vertical **1080×1920, 30 fps** psychology / mindset Shorts built with Remotion and rendered by GitHub Actions.
One standalone video is generated, compliance-checked, voiced, rendered and delivered to Google Drive **every day**.
**Delivery = the MP4 + a matching `<video-id>.json`** (same base name, character for character) holding
`{"title", "description", "tags", "pinned_comment"}` for the owner's Google Apps Script YouTube uploader (it reads title /
description / tags; the pinned comment is pinned by hand). No YouTube upload from GitHub.

## Memory
Study notes live in `memory/` (start with `memory/MEMORY.md`). Read the relevant note before building a new format.
Notes marked "studied only" are not built yet — build them only when the user clearly says create / make it / start.

## Creative direction (mandatory) — 4 archetypes × 11 metaphors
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
  delivered. The daily workflow makes **one video a day** — a `check` job stops the run before any install or credit when
  history already has a video for today (`--made-today-check`); tick **force** on a manual run to make another. Batch
  renders are manual only. Before triggering anything that voices or renders, ask whether its output will be used.
- `.github/workflows/daily-forever-render.yml` (daily 13:37 UTC + a **16:23 UTC backup slot** — GitHub sometimes drops
  scheduled runs, and the check job turns the backup into a no-op when 13:37 made the video — + manual run; both jobs
  check out the latest `main`, so a run that queued behind another never makes a second video): one-a-day check → synthesize audio → topic lint + gate
  tests → `auto-generate-daily.py` (schedule + compliance gate → one-video `scripts.json`, history entry, run-page
  summary, `output/<id>.json`) → licensed voice → render → `write-upload-meta.py` → artifact `daily-video-N`
  (**`<id>.mp4` + `<id>.json`** + `voice-licence.txt`, not `compliance.json`) → commits only the history file.
- **Remake today's video after a fix:** Actions → **Daily forever render** → Run workflow → tick **remake**
  (`--remake-today`): today's topic again with the same palette, camera move and file name, re-checked by the gate and
  re-voiced (≈ 225 characters), no new history entry. The Drive delivery skips a file name that is already in the folder
  or "Uploaded", so the old pair must be deleted from Drive first — by the owner: files the delivery script made belong to
  the channel account, which Claude's Drive connector can't delete.
- **Google Drive delivery (automatic, no Claude / chat dependency):** the owner's Apps Script project "CoachFlow Drive
  delivery" (`apps-script/coachflow-drive-delivery.gs`, in the YouTube channel account, hourly trigger) reads GitHub
  Actions with a read-only fine-grained token (script property `GITHUB_TOKEN`: repo `testing`, Actions: Read-only),
  downloads each new `daily-video-N` artifact (≤ 26 h old) once, and saves the pair into Drive `Video Studio/coachflow-studio`
  (folder id `1iACF4NiKzG90tPS1Wwy7aJE0JYzt2tWH`) — the `.json` first, then the `.mp4`, identical base names — only if
  `voice-licence.txt` says `commercial:<plan>` and the `.mp4` isn't already in the folder or its "Uploaded" subfolder.
  `setup()` marks the artifacts that exist at install time as handled, so nothing old is re-sent. Tests:
  `tests/test_workflow_guards.py` runs it against mocked Apps Script services (`tests/gas_delivery_harness.js`).
  The earlier Claude scheduled task (chat-bound, 17:41 UTC) is retired once this script is installed — never let delivery
  depend on a chat session again (user, 2026-12-02: "don't leave any dependency").
- **YouTube publishing:** the owner's Google Apps Script runs in the owner's YouTube channel account (Editor on the Drive
  folder), publishes each `.mp4` + `.json` pair it finds and moves the pair into the folder's **"Uploaded"** subfolder.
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
