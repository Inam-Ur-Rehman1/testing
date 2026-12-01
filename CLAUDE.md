# CoachFlow Studio — instructions for Claude

This repo makes vertical (1080×1920, 30 fps) dark hand-drawn line-art videos with Remotion.
GitHub Actions renders every video in `scripts.json` when it changes on `main`.

## When the user says "generate N new videos about [topics]"
1. Write N **new** video objects and **replace** the `videos` array in `scripts.json` with them
   (old videos are already rendered; keeping them would re-render them).
2. Follow the script formula below and the JSON rules exactly.
3. Run `npx tsc --noEmit`, then render one still per new video to check layout:
   `node scripts/render-stills.mjs <id> 1.5 6 11` and look at the PNGs in `output/stills/`.
4. Commit on a branch, push, and open a PR. Tell the user: merge → Actions renders → download
   the `rendered-videos` artifact.

## Script formula (emotional / relationship POV, high retention)
- **Scene 1, the hook (≤ 2 s to read, 3–3.5 s on screen):** one short, piercing line, 4–8 words.
  It must make someone stop scrolling. Examples: "Some heartbreaks don't make a sound." /
  "You didn't lose them. You outgrew them."
- **Scenes 2–3, relatable realization:** specific, everyday details the viewer recognises
  ("You still reply. You still show up."). Second person ("you"). No clichés like "everything happens for a reason".
- **Final scene, calm payoff:** reframes the pain as growth or peace. Gentle, not preachy. 6–12 words.
- 3–4 scenes, **total 12–16 seconds**. Each scene 3–4.5 s (`duration`). Max ~14 words per scene.
- Pick 1 word per scene to put in `emphasis` (shown in italics), usually the emotional key word.
- Tone: calm, warm, honest. Never insult exes or a gender. No therapy/medical claims.

## Scene library (`visual` values) — pick the metaphor that matches the line
| visual | shows | use for |
|---|---|---|
| `two-paths-diverging` | road splits, figure at the fork, one path glows | choices, growing apart, outgrowing people, new direction |
| `heavy-mind-tangle` | head in profile with a scribble knot inside | overthinking, anxiety, mixed feelings, the hook about inner noise |
| `rain-cloud-clearing` | rain cloud drifts away, sun appears, sprout grows | healing, hard times ending, hope |
| `broken-hourglass` | hourglass cracks, sand leaks out | wasted time, waiting for someone, letting go of the past |
| `lone-figure-on-cliff` | small figure at a cliff edge, moon, sea, birds | loneliness, silence, standing alone, quiet strength |
| `glowing-heart-shield` | shield draws around a glowing heart | self-respect, boundaries, protecting your peace (great final scene) |
Avoid using the same visual twice in one video.

## JSON rules (`scripts.json`)
```json
{
  "id": "topic-words-01",          // lowercase, hyphens, unique, ends with a number
  "title": "Short human title",
  "audio": "ambient1.mp3",          // ambient1–ambient5 in public/audio (rotate them)
  "scenes": [ { "text": "...", "visual": "heavy-mind-tangle", "duration": 3.5, "emphasis": ["word"] } ],
  "caption": "1–2 sentence TikTok caption + 1 emoji (🤍 🌙 🕊️)",
  "hashtags": ["#healing", "#relationships", "#pov", "#fyp", "... 6–9 total, mix broad + niche"]
}
```
Audio moods: ambient1 melancholic · ambient2 open/suspended · ambient3 heavy · ambient4 hopeful · ambient5 night.

## Brand
- Background `#0D0D0F`, ink `#F4F4F0`, serif Cormorant Garamond, sans Inter (bundled in `public/fonts`).
- Watermark handle lives in `src/config.ts` (`WATERMARK`). Never use another creator's handle.
- Only use the bundled original audio, or audio the user confirms they own. No copyrighted songs.
