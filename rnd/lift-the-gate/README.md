# Who Lifts the Gate First?

35.5-second Remotion scene for Account 3. The source O9dyrnjhzUQ runs 35 seconds at 60 fps. The two-lane adaptation keeps Discipline’s controlled lift and Obsession’s increasingly frantic impacts. The pressure walls stop short of both characters. The two actors use the shared rig from main at 649b102.

## Review

Run from the repository root with Node 22.18 or newer and the locked dependencies.

```sh
node --test rnd/lift-the-gate/motion.test.mjs rnd/tooling-benchmark/stickman/rig.test.mjs
npx tsc -p rnd/lift-the-gate
npx remotion still rnd/lift-the-gate/index.tsx lift-the-gate-3d out/gate.png --frame=550 --gl=swangle
```

Review frames 0, 139, 550, 1176, 1260, 1341, 1360, 1570 and 2030. Use the impact times exported by motion.ts for the sound effects. This entry point is silent and isolated from production.

## Production

Render the silent layer from the repository root after changing motion or lighting.

```sh
npx remotion render rnd/lift-the-gate/index.tsx lift-the-gate-3d public/race/lift-the-gate-3d.mp4 --gl=swangle --concurrency=3 --crf=14 --image-format=png --color-space=bt709
```

The studio plays that layer with the narration and score listed in
`config/fixtures/lift-the-gate.json`. The studio layout and 3D scene share
`src/templates/race/liftTheGateTiming.ts` for all 17 strikes. The final
strike breaks the gate. Check frames 1360, 1380, 1401 and 2030 for the seven
full-size rails behind the runner. The final render copies the reviewed
picture and mixes the studio audio separately.
