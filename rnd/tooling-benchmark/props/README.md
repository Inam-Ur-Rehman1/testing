# Dec 19 tooling prep — reusable props (Morning Sync item d)

R&D only (isolated branch, no merge, no slot pin, no bake, no paid generation). Review reel: `PropKit.tsx`
(12 s, 1080×1920, 60 fps, orthographic 193 px/m like every production scene, #113 NightActor wardrobe).

| Item | Files | What it does |
|---|---|---|
| (a) track blocks + lane markers + wet-track night reflection | `WetTrack.tsx` (`WetTrack`, `LaneMarks`, `StartingBlocks`) | three `Reflector` mirror (540×960, rippled by a grain texture, broad puddle patches, floodlight streaks along the lanes) on dark blue-grey polyurethane; lane lines, start line, flat lane numbers; steel blocks with angled pedals that shudder on the launch (`kick`). Works under the orthographic camera. |
| (b) modular stone-brick wall builder | `BrickWall.tsx` (`BrickWall`, `ThrownBlock`, `wallTop`) + `physics.ts` (`wallPlan`, `brickDrop`, `dustPuff`, `thrown`) | running-bond wall, flush edges; bricks drop row by row (ease-in fall, squash, one small rebound), a dust ring + side puffs on every touchdown (`snap` = seconds since contact, use it for the SFX frame); row labels (SLEEP / FOCUS / DEEP WORK) light up as the row's last brick seats. A tossed block bounces off the face (restitution 0.42), bounces on the floor, slides to rest and stays. |
| (c) round shield + handheld block toss | `Shield.tsx` (`RoundShield`) + `physics.ts` (`tossLaunch`, `thrown`) | dished teal shield, amber rim, boss, rivets, grip; attached to the solved forearm (elbow → hand), so it never floats or pops; rim flashes on impact. `tossLaunch` solves v0 so the block leaves exactly from the release-frame hand position and reaches its target in `flight` s. |
| (d) label morph / glow | `LabelMorph.tsx` (`MorphKeyword`, `MorphTag`, `TintAura`) + `physics.ts` (`morph`, `mixHex`) | DISCIPLINE (white) → OBSESSION (crimson): the old word blurs out and rises, the new one sharpens in from below; text, border and glow tint on one ease; the pill (HUD band), a floating head tag and a 3D aura + point light on the actor stay in sync. |

All motion is a pure function of time (`physics.ts`, 7 tests in `physics.test.mjs`): frame-order independent, no
random draws, no prop vanishes or pops (bricks keep their seat, thrown blocks stay where they rest).

Reference notes (mzgyP6oBjAw, inspected at 1 frame / 1.5 s): night stadium, a row of floodlights over a dark crowd, a
wet blue-grey track with long mirror reflections of the runners, white lane lines; small white name tags float above
the heads; the hero's tag flips white DISCIPLINE → red OBSESSION at the stairs (with a red aura + lightning burst), then
the starting-blocks rematch and the overtake. 9OgGTQ_39-M is 11 MB, over the Drive connector's 10 MB download limit, so
its beats come from Gemini's Dec 18 9:13 AM log (wall build + bounce-off; the cannon is replaced per Guardrail 2).
