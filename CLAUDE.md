# CoachFlow Studio — instructions for Claude

Vertical **1080×1920, 30 fps** psychology / mindset Shorts built with Remotion and rendered by GitHub Actions.
One standalone video is generated, compliance-checked, voiced, rendered, delivered to Google Drive (**MP4 only**) and
uploaded to the owner's YouTube channel **every day**. No captions / titles / description files are produced.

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
| `timeline-evolution` | "Discipline is success" — Starreman, 4.4M, 10–15 s | Four stacked rows that appear as the voice names them | `title`, optional `rows`, `metaphor` |
| `dark-psych-breakdown` | "Manipulation Tricks" / "Silent Treatment", 1.1–1.8M, 25–30 s | Top: manipulator under crimson light; bottom: calm response; centre bar THE TACTIC → WHY IT WORKS → THE COUNTER-MOVE | `title`, `top_label`, `bottom_label`, `tactic`, `metaphor` |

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

## Anti-repetition (enforced by `scripts/auto-generate-daily.py`, tracked in `history/used-topics.json`)
- **Hard:** archetype ≠ previous video · metaphor not in the last **7** videos · a topic, hook or payoff phrasing is
  never repeated (payoff word overlap ≥ 70 % counts as a repeat) · the retired "Same X. One hundred days." hook is banned ·
  no two consecutive "X DON'T… Y DO." payoffs.
- **Rotated:** spotlight `palette` (`warm-amber`, `cool-cyan`, `crimson`, `emerald`, `silver-blue`; not in the last 2) and
  opening camera `intro` (`push-in`, `pull-back`, `rise`, `drift-left`, `drift-right`; ≠ previous).
- **Soft:** hook style ≠ previous, hook opening (first 3 words) not in the last 10, principle not in the last 14.
- History entries record `key, archetype, metaphor, spotlight_palette, intro, principle, hook_style, hook, punchline`.

## Every video — strict rules
- **Standalone, 15–26 s** including the end card. No Part 1 / Part 2, no episode badges, no cliffhanger CTAs.
- **Teaches one named psychological principle, bias or dynamic** (from `PRINCIPLES` in the generator) with an accurate
  one-sentence mechanism and a concrete, actionable `insight`. Fresh hook structure each day (`hook_style`: question,
  named-effect, myth-bust, you-statement, scenario, contrast, observation, warning, instruction). No generic filler.
- **Deep male voiceover on every video** (`"voice": "eleven"`): ElevenLabs (default Adam `pNInz6obpgDQGcFmaJgB`, or the
  `ELEVENLABS_VOICE_ID` secret) when `ELEVENLABS_API_KEY` is set; free edge-tts `en-US-ChristopherNeural` otherwise.
  Inside a Claude session the ElevenLabs connector can voice lines instead (Brian `nPczCjzI2devNBz1zQrb`):
  `python3 scripts/import-voice.py <id> <scene#> "<content_url>" elevenlabs:connector:brian`.
- **3 beats synced to the counter:** hook (`day_start` 1 → `day_end` ~22, ≤ 14 words) → contrast (~23 → 95, ≤ 34 words:
  the mechanism + what the winner does / the exact counter-move) → payoff (96 → 100, ≤ 8 words, says exactly the words of
  the 2-line on-screen punchline). Each beat has a short on-screen `caption`.
- **Captions (+20 %):** spoken captions are Inter ExtraBold **60 px** (split layouts) / **53 px** (header layouts), at most
  **2 balanced lines** (breaks after a clause), measured with the real font metrics (`inter-metrics.json`). Keep captions
  ≤ ~40 characters and punchline lines ≤ ~17 characters — the linter rejects anything that does not fit.
- **Ending:** bold 2-line `punchline` + heavy bass drop on the payoff line, then a **1.5 s blurred end card**
  `"FOLLOW\nFOR MORE"`, centred in the safe window (y ≈ 770–980).
- **Sound:** voice 100 %, `cinematic-rise.mp3` 18 % (hard cut at 20.0 s aligned to the payoff), `day100-drop` on the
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
4. **Honest metadata:** `youtube_title` names the principle the video teaches, ≤ 92 characters (+ " #Shorts"), no
   ALL-CAPS words, exclamation marks, emoji or clickbait; description = one honest sentence + "Principle / Try this";
   **3–5 relevant hashtags** including `#shorts`, from the allowed list (no tag stuffing, no hashtags in the sentence).
5. **Upload metadata:** `status.selfDeclaredMadeForKids = false`; `status.containsSyntheticMedia` = repo variable
   `YOUTUBE_SYNTHETIC_MEDIA` (default **false** — the 2D stickman animation is clearly non-realistic; `true` only if
   realistic AI-generated people, places or events are ever used). Category 27 (Education). The uploader prints a
   compliance summary and refuses any video the gate did not pass.
6. **Voice licence:** the free ElevenLabs tier has no commercial licence (attribution required) and edge-tts is an
   unofficial use of Microsoft's read-aloud service — use a paid ElevenLabs plan before monetized posting.

## Topic pool & schemas
`config/viral-topics.json` (one topic = one video; written for one archetype + metaphor):
```json
{ "key": "planning-fallacy-tunnel", "archetype": "day-1-to-100", "metaphor": "mountain-tunnel",
  "principle": "planning fallacy", "hook_style": "you-statement", "title": "THE PLANNING FALLACY",
  "top_label": "ACTION", "bottom_label": "OVER-PLANNING",
  "beats": [["Your brain almost always underestimates how long the road is.", "Every road is longer."],
            ["The planning fallacy: we picture the best case, so perfect maps keep failing. One swing a day ignores the forecast and still breaks through.", "Swings beat forecasts."],
            ["Maps don't dig. Swings do.", "MAPS DON'T DIG. SWINGS DO."]],
  "punchline": ["MAPS DON'T DIG.", "SWINGS DO."],
  "insight": "Add a buffer to every estimate and commit to a small daily amount instead of a finish date.",
  "caption": "Your plan isn't wrong. Your forecast is just optimistic.",
  "hashtags": ["#psychology", "#planningfallacy", "#productivity"],
  "youtube_title": "The Planning Fallacy: Why Everything Takes Longer Than Planned" }
```
Extra fields: side-by-side `left_label` / `right_label`; timeline optional `rows`; dark psych `tactic`.
The generator turns a topic into a `scripts.json` video (adds `id`, `template`, `palette`, `intro`, `voice: "eleven"`,
`audio`, `end_card`, `scenes[]` with `day_start` / `day_end` / `hold`, `description`, `#shorts`).
- When fewer than ~8 topics remain unused (the generator warns), or when asked, write new topics: original lines, a new
  named principle (add it to `PRINCIPLES` only if it is real and well-established), varied hook styles and labels, and
  spread across all 11 metaphors (B / C / D metaphors appear every 8 days, day-1-to-100 metaphors every 20).

## Daily automation
- `.github/workflows/daily-forever-render.yml` (daily 13:37 UTC + manual run): synthesize audio → topic lint + gate
  tests → `auto-generate-daily.py` (schedule + compliance gate → one-video `scripts.json`, history entry, run-page
  summary) → voice → render → artifact `daily-video-N` (**the MP4 only**) → `upload-youtube.py` (owner's channel) →
  commits only the history file.
- **Google Drive delivery:** a scheduled Claude task (daily 17:41 UTC) downloads the newest `daily-video-N` artifact and
  uploads **only the MP4** to Drive `Video Studio/coachflow-studio` (folder id `1iACF4NiKzG90tPS1Wwy7aJE0JYzt2tWH`)
  with the Google Drive connector, skipping files already there. Prompt: `docs/drive-delivery-routine-prompt.txt`.
- **YouTube upload** to the owner's channel (a separate Google account from the Drive one; the address is in the chat
  history, not stored here). One-time setup by the owner: `docs/youtube-setup.md` → secrets `YOUTUBE_CLIENT_ID`,
  `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN` (upload-only scope, passed only to the upload step). Privacy = repo
  variable `YOUTUBE_PRIVACY` (default **private**; `public` publishes automatically). The step skips until the secrets
  exist. Never ask for passwords; never paste the secrets into chat.
- No captions / titles / hashtag files are delivered anywhere (user decision, 2026-12-02); YouTube only gets the
  generated title, one-line description and hashtags as upload metadata.
- **Batch renders:** edit `scripts.json` → `.github/workflows/render-videos.yml` renders all (MP4-only artifact).

## When asked for new videos / topics
1. Write topics in the schema above → `python3 scripts/auto-generate-daily.py --check` and `--simulate 30`
   (both must pass), `python3 -m unittest discover -s tests`.
2. For a batch: `python3 scripts/generate-voice.py` (runtime 15–26 s incl. end card), `npx tsc --noEmit`, stills with
   `node scripts/render-stills.mjs <id>=1.5,8,<payoff+0.7>,<end-0.5>` (add `--json file` for other batches) and look.
3. Layout changes: `python3 scripts/audit-safe-zones.py` must pass.
4. Commit (with `public/voiceovers/`) on a branch, push, open a PR — the repo must stay private.

## Technical notes
- Timing: each beat = voiceover length + 0.5 s breath (+ `hold`); the counter follows `day_start`/`day_end` while each
  line is spoken and ticks to 100 at the start of the payoff line; total = beats + 1.5 s end card.
- Caption fit: `src/templates/viral/textfit.ts` and the generator share `inter-metrics.json`
  (`python3 scripts/font-metrics.py` regenerates it after a font change).
- Any video in any JSON renders through the `preview` composition (duration follows the props).
- Keys live only in GitHub Secrets (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `OPENAI_API_KEY`, `YOUTUBE_*`). Never
  write, print or log keys; `.gitignore` blocks `.env`, `client_secret*.json`, `token*.json`, `*.key`.
- Fonts bundled in `public/fonts` (Inter 400/500/700/800, Cormorant Garamond). All SFX / music are synthesized by
  `scripts/generate-audio-assets.py`.

## Legacy (retired — never use for new or daily videos)
The legacy *templates* `metaphor`, `split-comparison`, `three-signs-list`, `unsent-note`, `seamless-loop-diagram`, `artwork`,
`split-contrast` (not to be confused with the `metaphor` *field* above) and the Part 1 / Part 2 cliffhanger system
(`episode_badge`, `cliffhanger_cta`) remain only so the archived examples in `examples/` still render.
