# Standalone v4 stories

Built from `origin/notes/v4-study:memory/v4-underdog-flood-study.md` at the owner's explicit request. Read the live CoachFlow Daily Brief & Viral Log before subsequent tasks (see AGENTS.md).

## Registered compositions

- `underdog-comeback`: an observatory apprentice is rejected, practises alone through DAY 1 to DAY 365, recovers a dropped tethered connector, then restores the crew's failed beacon as lead engineer. Character colours/headband preserve identity across explicit time cuts. Original setting and payoff; no firefighter, house fire, or borrowed title/artwork.
- `rising-flood-chamber`: four traits share one stationary room. Panic wastes energy; Rage breaks one grip on a fixed T-handle; Doubt freezes; Discipline uses the remaining grip, loses footing, recovers, closes the inlet and opens the drain, then unlocks the side hatch. All four have a safe exit. No track, percent counters, generated spare tool, or offscreen elimination.

Both are 1080x1920, 60 fps, 1,158 frames (19.3 s), silent, with 4.2 / 9.0 / 13.4 / 16.6 / 18.3 s beats. The final stamp and prompt hold from 18.7 s to the end. The ending cuts back to the opening; the resolved physical scene is not falsely described as a pixel-identical loop. Functional artwork is original editable SVG/React. Two owner-requested generated dark backdrops (native 941x1672 PNG) are scaled to the 1080x1920 composition; they contain no functional props, characters or text. Existing cached music and owned SFX are read only.

## Ownership / integration

New scene entry files live in `src/templates/race/` as requested by the brief, but are **not** race layouts. Dedicated rendering/state helpers live in `src/templates/stories/`. Minimal registration touches only Root.tsx, Video.tsx, types.ts and timing.ts. The generic `preview` composition accepts the examples; named compositions appear in Remotion Studio.

PR #28 already wires these stories as **one-shot** production slots. This scene-only change does not alter that policy, casting, metadata, generator rules, history, workflows or core engine. Claude must integrate variant selection and truthful per-variant titles/metadata in a separate PR before allowing repeated daily rotation.

### Variant props (all optional; original defaults remain supported)
- `setting`: `observatory` (telescope/beacon), `radio-station` (antenna/signal console), `greenhouse` (plants/pump). Same rejected apprentice becomes the corresponding team lead; no copied firefighter setting.
- `medium`: `water`, `sand` (granular inlet/sluice), `closing-walls` (plates sliding on visible rails; the valve/latch versions also use a ceiling press, while the roof-ladder version keeps its roof route clear; no invented fluid).
- `mechanism`: `valve` (T-grip), `hatch` (pivoting latch/rod), `ladder` (winch lowers a two-section rigid hinged ladder from a roof exit). The control also shuts the inlet/releases the press. Every ladder section/rung, control, linkage and pocket exists in frame 0. Ladder rungs never stretch or spawn; its roof lid slides aside.
- `palette`: `ice`, `mint`, `sunset`. `cast`: `{role,name,color?}[]`, with roles `hero/mockerA/mockerB` or `panic/rage/doubt/calm`. Uppercase names max 13 characters; optional six-digit hex colors. Unknown variants, duplicate roles and invalid names/colors fail visibly.
- `backdrop: false` selects the vector-only fallback; otherwise the generated rain/bunker image is layered behind the dark SVG action and opaque HUD.
- `music` keeps the existing two-track contract. No pipeline/audio changes.

DAY 1/30/100/365 hold long enough to read. Rivals' chairs and phone exist at frame 0; the solo practice contrasts with sitting/scrolling. Prop functions stay fixed across the explicit time cuts. The final hero label/setting silhouette changes with the selected career.

Use `examples/v4-story-variants.json` for all 3 careers + 9 chamber combinations. Local audits: `python scripts/audit-v4-frame0.py --json examples/v4-story-variants.json --opening-only` checks every opening; omit `--opening-only` for all beat contact sheets. Asset generation was explicitly requested by the owner, with no additional image generation in this variant task.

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

### Real-render Underdog readability revision
The Underdog atmosphere is now full-frame cladding/rain rather than an action-sized rectangular fill. Only its decorative layer renders outside the safe action clip; actors, text, console and materials stay inside it. Flood rendering is unchanged. Dedicated `comebackPose.ts` / `ComebackFigure.tsx` supply explicit seated thighs, knees, supported feet, held phones, Day 100 reclining/crossed-leg silhouettes, a ground-contact knee/palm at 13.9 s and standing recovery. The finale separates the former mockers at x230/775 from the hero at x490, with a compact console at x580..700 below the deck (y930..1135). No core IK, race scene, generator, audio, rotation or workflow changes. These are visual fixes; retention >=60% and like-rate >=1.3% remain future-upload experiment targets, not passed engineering checks.
