# CoachFlow Studio

Dark hand-drawn line-art vertical videos (1080×1920, 30 fps) built with [Remotion](https://remotion.dev),
rendered in the cloud by GitHub Actions. No local PC needed.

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
| `scripts.json` | The videos to render (3–4 scenes each, 12–16 s) |
| `src/scenes/` | 6 hand-drawn metaphors: two paths, mind tangle, rain cloud, broken hourglass, cliff, heart shield |
| `src/components/` | Self-drawing strokes, line "boil", film grain, word-by-word text, watermark |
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
npm run studio      # live preview, incl. the "scene-library" composition
npm run render      # render everything to output/
```
