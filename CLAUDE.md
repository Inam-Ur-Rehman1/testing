# CoachFlow Studio — instructions for Claude

This repo makes vertical (1080×1920, 30 fps) dark hand-drawn line-art psychology / healing videos with Remotion,
with a free warm female voiceover (edge-tts, en-US-AvaNeural). GitHub Actions generates the voice and renders every
video in `scripts.json` when it changes on `main`.

## Memory
Study notes live in `memory/` (start with `memory/MEMORY.md`). Read the relevant note before building a new format.
Notes marked "studied only" are not built yet — build them only when the user clearly says create / make it / start.

## When the user says "generate N new videos about [topics]"
1. Write N **new** video objects and **replace** the `videos` array in `scripts.json` with them
   (old videos are already rendered; keeping them would re-render them). Mix templates across the batch.
2. Follow the viral rules, voice rules and JSON rules below exactly. See `examples/template-examples.json` for structure.
3. Run `python3 scripts/generate-voice.py` — it prints each video's runtime and warns if it is outside **11–15 s**.
   Shorten or lengthen lines until every video is inside 11–15 s.
4. Run `npx tsc --noEmit`, then render stills to check layout: `node scripts/render-stills.mjs <id> 1.5 6 11`
   and look at the PNGs in `output/stills/`.
5. Commit (including `public/voiceovers/`) on a branch, push, and open a PR. Tell the user: merge → Actions renders →
   download the `rendered-videos` artifact.

## Viral hook & retention rules (strict)
- **Hook (scene 1): under 8 words**, curiosity- or identity-driven. It must stop the scroll in the first second.
  Proven patterns:
  - "Nobody talks about this stage of healing..."
  - "If you do these 3 things, you're emotionally tired..."
  - "This is what avoidance actually looks like..."
  - "You're not lazy... you're exhausted."
  - "The quietest people... are hurting the most."
- **Total runtime 11–15 seconds** (peak completion rate). Usually 3–4 scenes, 4–9 spoken words each.
- One idea per video. Realization in the middle, calm payoff at the end. No lists longer than 3.
- Mark exactly **one** scene `"key": true` — the key realization line. It gets the bass-drop + chime.
- End on a line that makes people **replay or send it to someone** (identity: "this is you", or relief: "you're not broken").
- **Share-triggering captions:** speak to a person the viewer will think of, or invite a tag. Examples:
  "send this to the friend who always says 'I'm fine' 🤍" · "if this is you, you're healing, not failing 🕊️" ·
  "for the ones who stopped explaining themselves 🌙". 1–2 short sentences, one emoji, no begging for likes.
- Hashtags: 6–9, mix broad (#healing #fyp #pov) and niche (#avoidantattachment #emotionalexhaustion #innerchild).

## Voice rules (warm, reflective, healing)
- The `text` of every scene is **spoken by the voice and shown on screen** word by word, synced to the speech.
- Write for the ear: **short sentences**, simple words, second person ("you"), present tense.
- Use **natural pauses with "..."** where a calm speaker would breathe — usually once per line, never more than twice.
  ✅ "Some heartbreaks... don't make a sound."  ✅ "You still laugh. You still reply."
  ❌ "Some heartbreaks don't make a sound because you have learned to hide them from everyone around you."
- **ElevenLabs via the Claude connector** (when there is no `ELEVENLABS_API_KEY` secret): generate each scene line with
  the connector (`eleven_multilingual_v2`, voice **Brian** `nPczCjzI2devNBz1zQrb` — deep, resonant, calm), pick a take, then
  `python3 scripts/import-voice.py <video-id> <scene-number> "<content_url>" elevenlabs:connector:brian` — it trims dead air,
  times every word from the audio's pauses, and `generate-voice.py` keeps the clip while the scene text is unchanged.
  Brian speaks faster than the free voices: Dark Psychology parts need ~30–33 words to land at 13–15 s. Free ElevenLabs
  tier = no commercial license (attribution required) — tell the user before monetized posting.
- Avoid abbreviations, emojis, symbols and numbers as digits inside `text` (write "three", except in list hooks like "3 signs").
- Tone: calm, warm, honest. Never insult exes or a gender. No therapy/medical claims or diagnoses.

## Dark Psychology & Human Behavior videos (`artwork` template) — strict rules
- **Runtime 13–15 s**, exactly **3 scenes**, ~30–40 spoken words total (fewer is better — the narrator is calm and slow).
- **Scene 1 = curiosity hook, spoken in under 2 s** (≤ 8 words): a surprising claim, a question, or "they" framing.
  e.g. "Stop talking... and watch what people reveal." · "Perfect people are hard to like."
- **Scene 2 = the principle**: name it (Spotlight effect, Zeigarnik effect…) and explain it in one plain sentence.
- **Scene 3 = takeaway + seamless loop**: the last sentence must flow straight back into the first line when the video
  restarts (end on "...because remember," / "...which is why" / an unfinished thought that the hook completes).
  Exception: in 2-part pairs, Part 1 ends on the cliffhanger instead (see below).
- Framing: awareness and self-protection, not instructions to harm. Accurate psychology — no invented statistics or
  absolute claims ("always", "everything"). Soften with "most people", "often".
- `voice: "eleven"` (deep calm male; falls back to free `christopher` without a key). Captions are synced 2–3 word chunks
  automatically — leave `caption` out unless you want one fixed caption for the whole scene.
- Each scene: `art_prompt` (a concrete, distinct scene — characters, pose, setting, light; never text in the image; the
  editorial ink style is added automatically), `motion` (vary: `slow-push-in`, `pull-back-reveal`, `pan-left`, `pan-right`,
  `subtle-float`), and `visual` (the hand-drawn SVG used if no art is generated).
- High-save captions: "Save this before your next argument 🧠", "Send this to someone who overthinks", one emoji, 6–9 hashtags
  (#psychology #darkpsychology #humanbehavior #psychologyfacts + topic tags).
- Art: generated by OpenAI gpt-image-1 when `OPENAI_API_KEY` is set (cached by hash, never re-billed); otherwise the SVG fallback.

## Split-Screen Contrast videos (`split-contrast`) — current priority format
- "X vs Y" in the same situation (like "Overthinker vs Doer: Same Stone"): the **same trigger**, two reactions, shown at once.
  Top = reactive/chaotic side, bottom = composed/winning side. Keep the 2-part cliffhanger structure and 13–15 s.
- One artwork per scene = a **top/bottom diptych** (one 9:16 image, two stacked panels). The template crops each half and
  animates it separately; `scripts/art_prompts.py` builds the exact prompt (never put label words like "THE OVERTHINKER"
  in prompts — the image model would draw them as text). Describe both characters in `series_theme` so they stay identical.
- Labels are 2–3 words in caps (`"THE OVERTHINKER"` / `"THE CALM MIND"`, `"THE MANIPULATOR"` / `"HIGH SELF-RESPECT"`).
- Use `hold` (e.g. 0.4 on scene 1) to let the split image sink in when a part runs short of 13 s.
- **Art without an OpenAI key:** generate each scene's diptych with the ElevenLabs connector (`gpt-image-2.5-sunburst`,
  aspect 9:16, resolution 2K, quality **medium** ≈ 85 credits/image — high costs ~3×), then
  `python3 scripts/import-art.py <video-id> <scene-number> "<content_url>" elevenlabs-gptimage`.
  `generate-art.py` **fails loudly** in the cloud if any scene's art is missing (no silent SVG fallback) unless
  `ALLOW_SVG_FALLBACK=1` is set.

## 2-Part Cliffhanger Pairs (every Dark Psychology batch)
Always structure Dark Psychology batches as **linked pairs** so viewers binge across the profile:
- Two consecutive entries per topic: ids `<topic>-p1` and `<topic>-p2`, the same `series` id, the same `series_theme`
  (recurring art motif + character framing, e.g. "two silhouetted figures — one tall in a long coat, one shorter with
  short hair — under a single overhead spotlight, with a glowing paper calendar"), the same `audio`, and matching `visual` fallbacks.
- **Part 1 — the trap:** hook (≤ 8 words) → name and explain the psychological trap → stop right before the counter-move.
  The last line is unfinished on purpose ("But one sentence breaks the spell. It's..."). No seamless loop on Part 1.
  `"episode_badge": "PART 01"`, `"cliffhanger_cta": "Part 2 is live on my profile →"`.
- **Part 2 — the counter-move:** open by naming the counter-move immediately (viewers arrive from Part 1 — recap ≤ 4 words),
  give the **exact** counter-move (a sentence to say or a concrete action), end on a calm payoff.
  `"episode_badge": "PART 02"`, `"cliffhanger_cta": "Save this before you forget →"`.
- Each part 13–15 s (aim for 14): the end card adds a 1 s tail after the last line, so keep each part to ~26–30 spoken words.
- Use exactly those two CTA texts. **Never put a handle, "@" mention or username in a CTA, caption, scene text or anywhere
  on screen.** Post Part 1 first and Part 2 right after (or pin it), so "Part 2 is live on my profile" is true.
- The end card occupies the final 1.5 s (0.5 s breath + 1 s tail) with a sub-drop hit and a crimson/white pulse; the badge
  sits top-left (160 px) for the whole video.

## Templates (`template` field) — pick the one that fits the idea
| template | looks like | scene fields | use for |
|---|---|---|---|
| `metaphor` (default) | one hand-drawn metaphor per line | `visual` | emotional stories, slow realizations |
| `split-comparison` | vertical divider: "What it looks like" vs "What it really is", two drawn icons | comparison scenes need `left` + `right` (`{caption, icon, label?}`); hook/payoff scenes can be text-only or use `visual` | myths vs truth, "it looks like X, it's actually Y" |
| `three-signs-list` | top story bar with 3 segments, big drawn icon or metaphor + crisp micro-caption | hook + exactly 3 sign scenes with `caption` (≤ 5 words) and an `icon` **or** a `visual`; optional payoff | "3 signs you're…", "3 things that…" |
| `unsent-note` | typing dots (…) then a soft reveal, slow breathing circle | text only (first person, like a message never sent) | letters to an ex / old friend / younger self |
| `artwork` | editorial black-and-white illustration with 2.5D camera, embers, light sweep, bold synced pill captions | `art_prompt`, `motion`, `visual` (fallback), optional `image`/`caption` | Dark Psychology & human behavior |
| `split-contrast` | **top vs bottom split screen**: reactive side on top (muted red tag), composed side below (white/cyan tag), glowing white divider, synced bold captions in the centre band, opposing 2.5D camera moves | video: `top_label`, `bottom_label`; each scene: `top` + `bottom` = `{prompt, motion, visual}`; optional `hold` | "X vs Y" contrasts: Overthinker vs Calm Mind, Manipulator vs High Self-Respect, Reactivity vs Strategic Silence |
| `seamless-loop-diagram` | circular cycle diagram; last frame flows into frame 1 for endless loops | every scene needs `node` (1–2 word label); the last line must lead back into the first | cycles: overthinking, people-pleasing, avoidance |

**Metaphor `visual` values:** `two-paths-diverging` (choices, outgrowing people) · `heavy-mind-tangle` (overthinking, anxiety) ·
`overthinking-tangle-to-calm` (overthinking → peace, stopping the spiral) · `two-souls-one-line` (connection, attachment, soulmates, "they see you") ·
`hand-heart-glow` (self-care, holding yourself gently, compassion) ·
`rain-cloud-clearing` (healing, hope) · `broken-hourglass` (wasted time, waiting, letting go) ·
`lone-figure-on-cliff` (loneliness, quiet strength) · `glowing-heart-shield` (boundaries, self-respect — great payoff).
Avoid the same visual twice in one video.

**Icon values** (split / three-signs): `phone`, `battery-low`, `smile-mask`, `bed`, `closed-door`, `message-bubble`, `eye`,
`cloud-rain`, `cracked-heart`, `moon`, `shield`, `two-people-apart`, `clock`.

## JSON rules (`scripts.json`)
```json
{
  "id": "topic-words-01",            // lowercase, hyphens, unique, ends with a number
  "title": "Short human title",
  "template": "three-signs-list",    // metaphor | split-comparison | three-signs-list | unsent-note | seamless-loop-diagram | artwork | split-contrast
  "audio": "ambient1.mp3",            // ambient1–5 or default-ambient.mp3 (rotate them)
  "voice": "ava",                     // ava (default) | emma | christopher | andrew | eleven | none
  "series": "future-faking",          // optional: links Part 1 / Part 2
  "series_theme": "recurring motif…", // optional: shared art motif + characters for the series
  "episode_badge": "PART 01",         // optional: top-left glass pill
  "cliffhanger_cta": "Part 2 is live on my profile →", // optional: final 1.5 s end card + sub-drop
  "scenes": [
    { "text": "3 signs you're emotionally tired..." },
    { "text": "Small things... feel heavy.", "icon": "battery-low", "caption": "Small tasks feel huge" },
    { "text": "And sleep... doesn't fix it.", "icon": "bed", "caption": "Rest doesn't restore you", "key": true }
  ],
  "caption": "Share-triggering caption + 1 emoji",
  "hashtags": ["#healing", "#emotionalexhaustion", "#pov", "#fyp"]
}
```
`emphasis: ["word"]` (optional) shows a word in italics — copy the word exactly as written in `text`, including punctuation.
Audio moods: ambient1 melancholic · ambient2 open/suspended · ambient3 heavy · ambient4 hopeful · ambient5 night.

## How timing works (don't fight it)
- Each scene lasts **exactly its voiceover length + 0.5 s breath** (`unsent-note` adds a 0.6 s typing lead-in).
  The `duration` field is ignored when a voiceover exists.
- Words appear exactly when spoken (edge-tts word timings in `public/voiceovers/manifest.json`).
- Strokes draw with a spring (damping 14, stiffness 120) scaled to the scene length; every scene springs in,
  breathes slightly, has a soft white glow and a slow 1.0 → 1.06 camera push (no push/breathing on loops).

## 4-layer sound (automatic — never add copyrighted audio)
| layer | what | volume | when |
|---|---|---|---|
| 1 | voiceover: Ava (`-10%`, `-2Hz`) or ElevenLabs Adam / free Christopher for `"eleven"` | 100 % | every line |
| 2 | ambient bed (`audio`, default `default-ambient.mp3`) | 16 %, ducks to ~10 % under the voice, 1 s fades | whole video |
| 3 | `air-whoosh` / `soft-pop` | 35 % | whoosh on every scene cut; pop when split captions, sign captions, unsent lines or loop nodes appear |
| 4 | `deep-hit` (final payoff line; `sub-drop` on artwork videos) / `chime` (`"key": true` line if it isn't the last) | 45 % | realization moments |
All SFX + the default ambient are synthesized by `scripts/generate-audio-assets.py` (also run in GitHub Actions).
To use a custom track, drop an `.mp3` the user owns into `public/audio/` and set `"audio"`.

## Brand
- Background `#0D0D0F`, ink `#F4F4F0`, serif Cormorant Garamond, sans Inter (bundled in `public/fonts`).
- Polish on every video: thin top progress bar (not on loops), slow ambient dust, film grain, vignette, line boil.
- **No watermark and no handle on videos.** There is no bottom watermark component — never add one, and never add a
  username or @-mention to scripts, CTAs, captions or components.
- Paid keys (optional) live only in GitHub Secrets: `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `POLLINATIONS_TOKEN`. Never write keys into files.
- Only use the generated/bundled audio (`public/audio`, `public/sfx`), or audio the user confirms they own. No copyrighted songs.
