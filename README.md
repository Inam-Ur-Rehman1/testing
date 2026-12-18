# CoachFlow Studio

## Dot 3 · The Hidden Cost of Almost · revised logo cut ready for QC

[Handoff and checksums](https://github.com/Inam-Ur-Rehman1/testing/blob/15aab1e358812359287b1a8343ed697efae0e327/rnd/tooling-benchmark/whiteboard/cost-of-almost/HANDOFF.md) · [20-second review](https://github.com/Inam-Ur-Rehman1/testing/blob/15aab1e358812359287b1a8343ed697efae0e327/rnd/tooling-benchmark/whiteboard/cost-of-almost/audio-review.mp4) · [Master WAV](https://github.com/Inam-Ur-Rehman1/testing/blob/15aab1e358812359287b1a8343ed697efae0e327/rnd/tooling-benchmark/whiteboard/cost-of-almost/master.wav) · [Remotion entry point](https://github.com/Inam-Ur-Rehman1/testing/blob/15aab1e358812359287b1a8343ed697efae0e327/rnd/tooling-benchmark/whiteboard/cost-of-almost/index.tsx)

Use both picture and sound from `15aab1e358812359287b1a8343ed697efae0e327` on `codex/design-account-3`. The bridge delivery recorded in Section 5 is an earlier cut. Keep that delivery intact.

## Production release queue (Dec 16, 2026)

Only pin a voiced fixture in `config/slot-pins.json` after its full video QA passes. A merged Testing PR that adds or changes an active pin or updates the pinned fixture starts **Deliver ready videos**. Unpinned drafts, notes, tests, holds and expired slots do not release videos. Merge changes to separate videos together or independently. Each selected slot goes through the same serialized daily renderer as the six-hour backup schedule.

For an already merged current or future pin, use **Deliver ready videos → Run workflow** on main with its exact UTC slot. The normal job skips both recorded slots and previously rendered video IDs. A conflicting artifact without a history entry requires reconciliation against the Actions artifact and Drive before retrying. Never use the daily force or remake overrides for catch-up.

The renderer checks the pin again before handing one MP4, a matching JSON and a commercial licence to the existing Drive bridge as `daily-video-<video-id>`. The bridge polls every 15 minutes, checks Incoming and Uploaded for duplicates and writes JSON before MP4. YouTube publishing remains under the separate Apps Script trigger. Confirm the pair in Drive and the actual publication separately.

## Legacy batch templates

Dark hand-drawn line-art psychology / healing videos (1080×1920, 30 fps) built with [Remotion](https://remotion.dev),
with a licensed ElevenLabs narrator (paid plan only — free voices were removed), rendered in the cloud by GitHub Actions.

**6 templates:** `artwork` (editorial illustrations + 2.5D camera — Dark Psychology) · `metaphor` · `split-comparison` · `three-signs-list` · `unsent-note` · `seamless-loop-diagram`

## Optional paid upgrades (GitHub → Settings → Secrets and variables → Actions)
| Secret | What it upgrades | Without it |
|---|---|---|
| `OPENAI_API_KEY` | gpt-image-1 editorial ink illustrations (1024×1536, high), cached by hash in `public/art/` | hand-drawn SVG line art inside the 2.5D camera |
| `ELEVENLABS_API_KEY` | **required** — key from the paid ElevenLabs account (commercial licence); the narrator Declan Sage on eleven_v4 (fallback eleven_multilingual_v2) | the voice step stops (no free fallback) |
| `ELEVENLABS_VOICE_ID` | use a different ElevenLabs voice | Declan Sage `kqVT88a5QfII1HNAEPTJ` |
| `POLLINATIONS_TOKEN` | Pollinations images without watermark (alternative to OpenAI) | not used |

## Manual batch workflow
1. Open **claude.ai/code** with this repo and type:
   > Generate 5 new videos about silent heartbreak, avoidant attachment and outgrowing old friends.
2. Claude updates `scripts.json` and opens a pull request → **Merge** it.
3. Start the batch: Actions → **Render videos** → **Run workflow** (manual only — it re-voices the batch with paid
   ElevenLabs credits, so it never starts by itself).
4. Download the **rendered-videos** artifact (each `.mp4` with its matching `.json`) and post.

## What's inside
| Path | What it is |
|---|---|
| `scripts.json` | The videos to render (3–4 scenes each, 11–15 s) — see `examples/template-examples.json` |
| `scripts/generate-voice.py` | Licensed ElevenLabs voiceover (paid plan verified; `--check-licence` = read-only check), studio-mic finish, exact durations + word timings → `public/voiceovers/manifest.json` + `output/voice-licence.txt` |
| `scripts/generate-art.py` | Editorial artwork for `artwork` scenes (OpenAI gpt-image-1 / tokened Pollinations), hash-cached → `public/art/manifest.json` |
| `src/components/AnimatedArtworkScene.tsx` | 2.5D Ken Burns camera presets, dark blend, embers, light sweep |
| `src/templates/` | The 5 video templates |
| `scripts/generate-audio-assets.py` | Synthesizes `public/sfx/` (soft-pop, air-whoosh, deep-hit, chime) + `public/audio/default-ambient.mp3` — royalty-free |
| `public/sfx/` | 4-layer sound: whoosh on cuts, pops on captions, deep hit on the payoff, chime on the key line |
| `src/scenes/` | 9 hand-drawn metaphors: two paths, mind tangle, tangle→calm, two souls one line, hand heart, rain cloud, broken hourglass, cliff, heart shield |
| `src/components/` | Self-drawing strokes, line "boil", film grain, dust, progress bars, icons, word-by-word text, episode badge + end card |
| `src/config.ts` | Brand colours and video format (videos carry no handle or watermark) |
| `public/audio/` | 5 original copyright-free ambient tracks (`scripts/make-ambient.py` regenerates them) |
| `public/fonts/` | Cormorant Garamond + Inter (SIL Open Font License) |
| `scripts/render-all.mjs` | Renders all videos + writes `output/captions.md` |
| `scripts/render-stills.mjs` | Renders preview PNGs: `node scripts/render-stills.mjs <id> 1 6 11` |
| `.github/workflows/render-videos.yml` | Batch render of `scripts.json` — manual only (Actions → Render videos → Run workflow) |
| `.github/workflows/ready-on-merge.yml` | Select approved pins from a merged PR or catch up one slot on main |
| `.github/workflows/daily-forever-render.yml` | Shared renderer with six-hour scheduled safety checks and manual recovery controls |
| `CLAUDE.md` | The niche instructions Claude follows when writing new videos |

## Local commands (optional)
```bash
npm ci
pip install mutagen numpy scipy pillow
python3 scripts/generate-audio-assets.py && python3 scripts/generate-art.py && python3 scripts/generate-voice.py
npm run studio      # live preview, incl. the "scene-library" composition
npm run render      # render everything to output/
```
