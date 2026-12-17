# Who Lifts the Gate First?

Isolated 35.5-second Remotion scene for Account 3. The timing follows the Dec 16 Section 3 playback notes for O9dyrnjhzUQ. The two-lane adaptation keeps Discipline’s controlled lift and Obsession’s increasingly frantic impacts. The pressure walls stop short of both characters. The two actors use the shared rig merged in PR #93.

## Review

Run from the repository root with Node 22.18 or newer and the locked dependencies.

```sh
node --test rnd/lift-the-gate/motion.test.mjs rnd/tooling-benchmark/stickman/rig.test.mjs
npx tsc -p rnd/lift-the-gate
npx remotion still rnd/lift-the-gate/index.tsx lift-the-gate-3d out/gate.png --frame=550 --gl=swangle
```

Review frames 0, 139, 550, 1176, 1260, 1341, 1360, 1570 and 2030. Use the impact times exported by motion.ts for the sound effects. This entry point is silent and isolated from production.

## Draft narration for Adam

| Seconds | Line |
| ---: | --- |
| 0.12 | Two gates. One closing wall. |
| 2.25 | He wants to smash his way out. |
| 4.55 | The other one just lifts. |
| 6.75 | The first crack looks promising. |
| 9.10 | But look at the gap upstairs. |
| 11.65 | Every inch he lifts, he keeps. |
| 14.20 | Down below, the hits get faster. |
| 16.85 | The wall keeps coming. |
| 19.15 | He only needs room to duck. |
| 21.45 | One last hit. |
| 23.28 | Both made it through. |
| 25.62 | One can barely stand. |
| 28.17 | The other could do it again. |
| 30.75 | Same finish. Different cost. |
| 33.07 | Who did it better? |

## Production handoff

Import `liftTheGate` from `./layout` for the studio layout registry. It supplies
the two-lane scene, its own HUD and 17 contact cues including the breach.
The isolated entry point registers a root and must stay out of the studio bundle.
Use 2,130 frames at 60 fps. The adapter converts strike times to studio ticks.
Review frames 1360, 1380, 1401 and 2030 for the two groups of fallen rails.

Pending integration by the studio owner: register the layout and fixture,
provide the timed Adam clips and score, master the mix, and run production QA
before scheduling. No ready fixture or slot pin is included.
