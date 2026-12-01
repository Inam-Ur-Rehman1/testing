# CoachFlow Studio — instructions for Claude

Vertical **1080×1920, 30 fps** psychology / mindset Shorts built with Remotion and rendered by GitHub Actions.
One standalone video is generated, voiced, rendered and (optionally) uploaded to YouTube **every day**.

## Memory
Study notes live in `memory/` (start with `memory/MEMORY.md`). Read the relevant note before building a new format.
Notes marked "studied only" are not built yet — build them only when the user clearly says create / make it / start.

## Creative direction (mandatory) — the 4 viral archetypes
Every new video uses exactly one of these templates. The benchmark videos are references for **mechanics only**.
| `template` | Benchmark model (mechanics) | What it shows | Fields |
|---|---|---|---|
| `day-1-to-100` | "Overthinker vs Doer: Same Stone" — STICK TO IT, 13.5M views, 26 s | Top vs bottom split on pure `#000000`, warm overhead spotlights, centre bar with the shared challenge + live **DAY 1 → DAY 100** counter, continuous 3D-shaded stickmen: the top one works on a progressive metaphor (`stone-wheel` = rough square chipped into a rolling wheel, `staircase` = bricks laid and climbed), the bottom one draws endless flowcharts and "??" beside the untouched object | `title`, `top_label` (winning side), `bottom_label` (losing side), `metaphor` |
| `side-by-side-stack` | "You don't need to be perfect — just be consistent" — The Mind Power, 12.3M, 15 s | Left vs right: the left stickman polishes one block, judges it, knocks it down and restarts; the right one throws imperfect blocks onto a growing tower, climbs it and plants a flag at the goal line | `title`, `left_label` (losing), `right_label` (winning) |
| `timeline-evolution` | "Discipline is success" — Starreman, 4.4M, 10–15 s | Four stacked rows TODAY / IN A WEEK / IN A MONTH / IN A YEAR: the same stickman pushes a square that gets rounder and faster each row until it is a fast-rolling wheel; rows appear as the voice names them | `title`, optional `rows` |
| `dark-psych-breakdown` | "Manipulation Tricks" (Darkful Mind) / "Silent Treatment" (NO SHOW.), 1.1–1.8M, 25–30 s | Top: the manipulator under crimson light (`tactic`: `silence` = back turned + "…", `pressure` = pointing + fast clock, `loom` = looming figure); bottom: the calm response. Centre bar: tactic name + step THE TACTIC → WHY IT WORKS → THE COUNTER-MOVE; a red tension line snaps when the counter-move starts | `title`, `top_label`, `bottom_label`, `tactic` |

**Originality (strict):** never copy a benchmark creator's titles, exact lines, characters or signature concepts verbatim
(e.g. "SAME STONE", "IDEAS DON'T ROLL. MOTION DOES."). Use the mechanics with our own words. Generic motifs (square wheels,
"today vs in a year") are fine.

## Every video — strict rules
- **Standalone, 15–26 s** including the end card. No Part 1 / Part 2, no episode badges, no cliffhanger CTAs.
- **Deep male voiceover on every video** (`"voice": "eleven"`): ElevenLabs (default Adam `pNInz6obpgDQGcFmaJgB`, or the
  `ELEVENLABS_VOICE_ID` secret) when `ELEVENLABS_API_KEY` is set; free edge-tts `en-US-ChristopherNeural` otherwise.
  Inside a Claude session the ElevenLabs connector can voice lines instead (Brian `nPczCjzI2devNBz1zQrb`, deep and calm):
  `python3 scripts/import-voice.py <id> <scene#> "<content_url>" elevenlabs:connector:brian`.
- **3 beats synced to the counter:** hook (`day_start` 1 → `day_end` ~22, ≤ 14 words) → contrast (~23 → 95: what the
  winner does vs what the loser does / why the tactic works + the exact counter-move) → payoff (96 → 100: a short line
  that says the same words as the 2-line on-screen punchline). Each beat has a short on-screen `caption`.
- **Ending:** bold 2-line `punchline` + heavy bass drop on the payoff line, then a **1.5 s blurred end card**
  `"FOLLOW\nFOR MORE"`.
- **Sound:** voice 100 %, `cinematic-rise.mp3` 18 % (its hard cut at 20.0 s is aligned to the payoff automatically),
  `day100-drop` on the payoff, small work SFX (taps, scribbles, clock ticks, whooshes). Only generated / owned audio.
- **Never** output "@yourhandle" or any handle / @-mention / username / watermark, Part 1 / Part 2 labels, or static
  wireframe icons.
- Dark psychology: awareness and self-protection framing, accurate psychology, no invented statistics, no diagnoses;
  soften absolutes ("often", "most people").

## scripts.json schema (viral archetypes)
```json
{
  "id": "discipline-vs-motivation-20261202",
  "title": "SAME STAIRCASE",
  "template": "day-1-to-100",
  "top_label": "DISCIPLINE", "bottom_label": "MOTIVATION", "metaphor": "staircase",
  "audio": "cinematic-rise.mp3", "voice": "eleven",
  "punchline": ["MOTIVATION DOESN'T CLIMB.", "DISCIPLINE DOES."],
  "end_card": "FOLLOW\nFOR MORE",
  "scenes": [
    { "text": "Same staircase. One hundred days. One waits to feel ready.", "caption": "Same stairs. 100 days.", "day_start": 1, "day_end": 22 },
    { "text": "Motivation shows up when the mood is right... discipline lays one brick every single day.", "caption": "Moods quit. Bricks don't.", "day_start": 23, "day_end": 95 },
    { "text": "Motivation doesn't climb. Discipline does.", "caption": "MOTIVATION DOESN'T CLIMB. DISCIPLINE DOES.", "day_start": 96, "day_end": 100, "hold": 0.8 }
  ],
  "caption": "Which one is carrying you right now? 🧱",
  "hashtags": ["#mindset", "#discipline", "#stickman", "#shorts"],
  "youtube_title": "Discipline vs Motivation: Day 1 to Day 100"
}
```
side-by-side-stack uses `left_label` / `right_label`; timeline-evolution optional `rows`; dark-psych-breakdown `tactic`.

## Daily automation
- `.github/workflows/daily-forever-render.yml` (daily 13:37 UTC + manual run): synthesize audio → 
  `scripts/auto-generate-daily.py` (rotates the 4 archetypes, picks the next unused topic from `config/viral-topics.json`,
  logs it in `history/used-topics.json`, writes a one-video `scripts.json`) → voice → render → artifact
  (`daily-video-N`, for TikTok / Reels) → `scripts/upload-youtube.py` → commits only the history file.
- **Google Drive delivery:** a scheduled Claude task (daily 17:41 UTC) downloads the newest `daily-video-N` artifact and
  uploads the MP4 + caption to Drive `Video Studio/coachflow-studio` (folder id `1iACF4NiKzG90tPS1Wwy7aJE0JYzt2tWH`)
  with the Google Drive connector, skipping files already there. YouTube upload is optional and currently not set up.
- **Topic pool:** when fewer than ~8 topics remain unused, or when asked, write new topics in the same format —
  original lines, accurate, varied labels; keep each video 15–26 s (check with `python3 scripts/generate-voice.py`).
- **YouTube upload:** secrets `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN` (OAuth refresh token
  for the upload-only scope `youtube.upload`), passed only to the upload step. Privacy = repo variable `YOUTUBE_PRIVACY`
  (default **private** → review in YouTube Studio). Skips cleanly when the secrets are missing.
- **Batch renders** (like the starter batch): edit `scripts.json` → `.github/workflows/render-videos.yml` renders all.

## When asked for new videos / topics
1. Write them in the schema above (or add topics to `config/viral-topics.json` for the daily rotation).
2. `python3 scripts/generate-voice.py` (runtime check: 15–26 s incl. end card), `npx tsc --noEmit`, then stills:
   `node scripts/render-stills.mjs <id> 1.5 8 <payoff+0.7> <end-0.5>` and look at them.
3. Commit (with `public/voiceovers/`) on a branch, push, open a PR — only once the repo is private.

## Technical notes
- Timing: each beat = voiceover length + 0.5 s breath (+ `hold`); the counter follows `day_start`/`day_end` while each
  line is spoken and ticks to 100 at the start of the payoff line; total = beats + 1.5 s end card.
- Keys live only in GitHub Secrets (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `OPENAI_API_KEY`, `YOUTUBE_*`). Never
  write, print or log keys; `.gitignore` blocks `.env`, `client_secret*.json`, `token*.json`, `*.key`.
- Fonts bundled in `public/fonts` (Inter, Cormorant Garamond). All SFX / music are synthesized by
  `scripts/generate-audio-assets.py`.
- Free ElevenLabs tier = no commercial license (attribution required) — tell the user before monetized posting.

## Legacy (retired — never use for new or daily videos)
`metaphor`, `split-comparison`, `three-signs-list`, `unsent-note`, `seamless-loop-diagram`, `artwork`, `split-contrast`
and the Part 1 / Part 2 cliffhanger system (`episode_badge`, `cliffhanger_cta`) remain in the code only so the archived
examples in `examples/` still render. Static wireframe icons are banned.
