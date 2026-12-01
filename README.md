# CoachFlow Studio

Dark hand-drawn line-art psychology / healing videos (1080×1920, 30 fps) built with [Remotion](https://remotion.dev),
with a free warm female voiceover (edge-tts · Ava), rendered in the cloud by GitHub Actions. No local PC, no API keys.

**5 templates:** `metaphor` · `split-comparison` · `three-signs-list` · `unsent-note` · `seamless-loop-diagram`

## Daily workflow (5 minutes, works from your phone)
1. Open **claude.ai/code** with this repo and type:
   > Generate 5 new videos about silent heartbreak, avoidant attachment and outgrowing old friends.
2. Claude updates `scripts.json` and opens a pull request → **Merge** it.
3. GitHub Actions renders everything (Actions tab → latest "Render videos" run, a few minutes).
4. Download the **rendered-videos** artifact (ZIP with all `.mp4` files + `captions.md`) and post.

You can also re-render any time: Actions → Render videos → **Run workflow**.

## What's inside
| Path | What it is |
|---|---|
| `scripts.json` | The videos to render (3–4 scenes each, 11–15 s) — see `examples/template-examples.json` |
| `scripts/generate-voice.py` | Free edge-tts voiceover (Ava; `--voice emma` optional) + exact durations/word timings → `public/voiceovers/manifest.json` |
| `src/templates/` | The 5 video templates |
| `scripts/generate-audio-assets.py` | Synthesizes `public/sfx/` (soft-pop, air-whoosh, deep-hit, chime) + `public/audio/default-ambient.mp3` — royalty-free |
| `public/sfx/` | 4-layer sound: whoosh on cuts, pops on captions, deep hit on the payoff, chime on the key line |
| `src/scenes/` | 9 hand-drawn metaphors: two paths, mind tangle, tangle→calm, two souls one line, hand heart, rain cloud, broken hourglass, cliff, heart shield |
| `src/components/` | Self-drawing strokes, line "boil", film grain, dust, progress bars, icons, word-by-word text, watermark |
| `src/config.ts` | **Your handle (watermark)** and brand colours |
| `public/audio/` | 5 original copyright-free ambient tracks (`scripts/make-ambient.py` regenerates them) |
| `public/fonts/` | Cormorant Garamond + Inter (SIL Open Font License) |
| `scripts/render-all.mjs` | Renders all videos + writes `output/captions.md` |
| `scripts/render-stills.mjs` | Renders preview PNGs: `node scripts/render-stills.mjs <id> 1 6 11` |
| `.github/workflows/render-videos.yml` | Cloud rendering on every `scripts.json` change on `main` |
| `CLAUDE.md` | The niche instructions Claude follows when writing new videos |

## Local commands (optional)
```bash
npm ci
pip install edge-tts mutagen numpy scipy
python3 scripts/generate-audio-assets.py && python3 scripts/generate-voice.py
npm run studio      # live preview, incl. the "scene-library" composition
npm run render      # render everything to output/
```
