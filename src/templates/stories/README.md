# Standalone v4 stories

Built from `origin/notes/v4-study:memory/v4-underdog-flood-study.md` at the owner's explicit request. Read the live CoachFlow Daily Brief & Viral Log before subsequent tasks (see AGENTS.md).

## Registered compositions

- `underdog-comeback`: an observatory apprentice is rejected, practises alone through DAY 1 to DAY 365, recovers a dropped tethered connector, then restores the crew's failed beacon as lead engineer. Character colours/headband preserve identity across explicit time cuts. Original setting and payoff; no firefighter, house fire, or borrowed title/artwork.
- `rising-flood-chamber`: four traits share one stationary room. Panic wastes energy; Rage breaks one grip on a fixed T-handle; Doubt freezes; Discipline uses the remaining grip, loses footing, recovers, closes the inlet and opens the drain, then unlocks the side hatch. All four have a safe exit. No track, percent counters, generated spare tool, or offscreen elimination.

Both are 1080x1920, 60 fps, 1,158 frames (19.3 s), silent, with 4.2 / 9.0 / 13.4 / 16.6 / 18.3 s beats. The final stamp and prompt hold from 18.7 s to the end. The ending cuts back to the opening; the resolved physical scene is not falsely described as a pixel-identical loop. Artwork is original editable SVG/React, with no external asset generation or API credits. Existing cached music and owned SFX are read only.

## Ownership / integration

New scene entry files live in `src/templates/race/` as requested by the brief, but are **not** race layouts. Dedicated rendering/state helpers live in `src/templates/stories/`. Minimal registration touches only Root.tsx, Video.tsx, types.ts and timing.ts. The generic `preview` composition accepts the examples; named compositions appear in Remotion Studio.

Nothing is added to daily production rotation, `scripts.json`, history, generator rules, existing layouts, race engine, workflows, or audio mastering. Claude owns that later integration. Supported first variants are deliberately `observatory` and `water` only; sand/closing walls and career variants are future work, not hidden aliases. The daily generator must not be pointed at these scenes until Claude supplies casting/metadata/licence integration through its own PR.

The flood state is an explicit volume ledger: initial water + cumulative inlet - cumulative drain = stored water. The inlet stops when the same valve opens the drain. The single broken grip falls and remains on the floor; attached + loose grip count is always one. The hatch slides into a visible wall pocket after drainage. All functional geometry exists at frame 0.

## Local verification

```sh
python3 -m unittest discover -s tests
npx tsc --noEmit
python3 scripts/audit-race-frame0.py
python3 scripts/audit-v4-frame0.py
```

Python dependencies: numpy, scipy, pillow, mutagen; full ffmpeg is needed by the existing voice/audio tests. Node 22+ and the locked npm dependencies are required. The pre-existing tests use absolute POSIX paths in inline Node ESM imports; on Windows these require an environment-only file-URL adapter. No existing tests were changed to accommodate the host.

The v4 audit renders frame 0, 0.1 s, 0.5 s and every key story beat, applies the **unchanged** race frame-0 pixel thresholds (40% maximum empty stage, visible HUD in its column, no fade-in, motion by 0.1 s), and writes local contact sheets/reports to ignored `output/v4-audit/`. The stills require human review as well; the pixel audit does not prove physical or editorial correctness. Reproduce just the frames with:

```sh
node scripts/render-stills.mjs --json examples/v4-stories.json underdog-comeback=0,4.2,9,13.9,16.6,18.3,18.7 rising-flood-chamber=0,4.2,9,13.9,16.6,18.3,18.7
```

Never put these previews in Drive. No workflow or MP4 render is required for this PR. Merge only on the owner's explicit `merge`.
