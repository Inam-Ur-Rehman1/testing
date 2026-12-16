# CoachFlow stickman

<img src="./reference.jpg" alt="Off-white hero and charcoal rival in matching CF headbands, with cyan and amber accents" width="360" />

Use `Stickman` inside an existing R3F canvas for new builds. The ivory C and gold F sit on a navy panel curved around the forehead. Keep the gold edge, two wrist stripes and split tails on both roles. The hero wears cyan on off-white. The rival wears amber on charcoal. They share the same skeleton and reach.

## Pose an actor

```tsx
import { Stickman } from "./Stickman";
import { studyPose } from "./study";

// Inside a lit ThreeCanvas at 60 fps, with the frame supplied by Remotion.
<Stickman role="hero" pose={studyPose(frame, 1)} seconds={frame / 60} knotSide={-1} />
```

Replace the example pose with your own `Pose` from `rig.ts`. Use actor-local metres, +Y up, +Z forward and angles in radians. The actor's left is +X. Place and turn the whole character with a parent group. Use at most two visible actors.

- Set the hip, torso lean, hand centres and ankles each frame. For level shoes, put the ankles at `ANKLE_HEIGHT` above the ground. Rotate the feet around the ankles.
- Optional elbow and knee pole vectors choose bend directions. Unreachable hands and ankles stop at full extension. For prop contact, use the actual endpoints from `solve(pose).sides` in left, right order.
- Turn the head independently with `headYaw` and `headPitch`. Animate `blink` from 0 (open) to 1 (closed). Put the knot on the outer side of the pair.

## Verify the isolated study

From the repository root with Node 22.18+ and Chromium installed, run

```sh
node --test rnd/tooling-benchmark/stickman/rig.test.mjs
npx tsc --noEmit -p rnd/tooling-benchmark
npx remotion still rnd/tooling-benchmark/stickman/preview.tsx StickmanStudy out/hero-rival.png --frame=0 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/preview.tsx StickmanStudy out/study.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

Review the start, turn, deepest bend, blink, recovery, hand-to-heart nod and loop at frames 0, 30, 60, 83, 119, 180 and 239. Check the four-second sample at 1080×1920 and 360×640. Keep both silhouettes inside x 100–880 and the labels inside y 220–360 at full size. The study has its own entry point and no production registration.
