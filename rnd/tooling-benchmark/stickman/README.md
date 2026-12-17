# CoachFlow stickman

<img src="./reference.jpg" alt="The off-white Hero reads a book. The charcoal Rival scrolls a phone. Both wear CF headbands." width="360" />

Use `Stickman` inside an existing R3F canvas for new builds. The ivory C and gold F sit on a navy panel curved around the forehead. Keep the gold edge, two wrist stripes and split tails on both roles. The hero wears cyan on off-white. The rival wears amber on charcoal. They share the same skeleton and reach.

## Pose an actor

```tsx
import { Stickman } from "./Stickman";
import { Book } from "./Habits";
import { studyMotion } from "./study";

// Inside a lit ThreeCanvas at 60 fps, with the frame supplied by Remotion.
const motion = studyMotion(frame, 1);
return (
  <group rotation-y={motion.turn}>
    <Stickman role="hero" pose={motion.pose} seconds={frame / 60} knotSide={-1} />
    <Book motion={motion} />
  </group>
);
```

Replace the example pose with your own `Pose` from `rig.ts`. Use actor-local metres, +Y up, +Z forward and angles in radians. The actor's left is +X. Place and turn the whole character with a parent group. Use at most two visible actors.

- Set the hip, torso lean, hand centres and ankles each frame. For level shoes, put the ankles at `ANKLE_HEIGHT` above the ground. Rotate the feet around the ankles.
- Optional elbow and knee pole vectors choose bend directions. Unreachable hands and ankles stop at full extension. For prop contact, use the actual endpoints from `solve(pose).sides` in left, right order.
- Turn the head independently with `headYaw` and `headPitch`. Animate `blink` from 0 (open) to 1 (closed). The default `browAngle` is 0.25 radians. Lower it toward zero to relax the expression. Put the knot on the outer side of the pair.

## Reuse the opening turn

`readyTurn(frame)` supplies the knee dip, spring, yaw, zoom and impact timing. The camera moves with the rebound while the titles stay fixed. To use a different base zoom, multiply it by `readyTurn(frame).zoom / readyTurn(0).zoom`.

`studyMotion(frame, 1)` drives the reader and `studyMotion(frame, -1)` drives the scroller. Rotate each parent by its returned `turn` so the feet stay planted. Both start at the same height. After the turn, the Hero follows the page with their eyes while the Rival slouches and swipes. The book and phone use the same local positions as the hand targets.

## Run on a moving or fixed stage

Use `runningStride(cycles, { lead, fatigue })` from `stride.ts`. One cycle is two steps and advances two metres. Pass the accumulated number of cycles as a fractional value. At a steady 180 steps per minute this is `frame / 40` at 60 fps. For changing speeds, derive cycles from the distance travelled divided by `strideLength`. Multiplying the current speed by the entire elapsed time will make the feet slide.

```tsx
import { runningStride } from "./stride";
import { Stickman } from "./Stickman";

const { pose, distance } = runningStride(frame / 40, { lead: 1, fatigue: 0 });
return (
  <group position-z={distance}>
    <Stickman role="hero" pose={pose} seconds={frame / 60} />
  </group>
);
```

Use `lead: 1` for left foot first or `-1` for right foot first. Set `fatigue` between 0 and 1 to lower the head, relax the brows and shorten the arm swing. Each foot stays fixed during ground contact. Use the returned `planted.left` and `planted.right` to time contact effects. Both are false during flight.

For a fixed camera, keep the actor in place and move the ground by `-distance` along the actor's local Z axis. See `run.tsx` for a four-second example. The Hero holds a steady pace while the Rival surges and slows. Both start level and finish six full cycles. The sample loops, so use the unwrapped `runningStride` distance for continuous travel.

## Night Shift

<img src="./night.jpg" alt="Two CF stick figures exchange a glance on wet paving below a neon CoachFlow sign, in front of illuminated steps and a wall display." width="360" />

The night look uses the same cyan light on the left and pink light on the right across the actors, steps, rails, pipes and wall display. The eyes and headbands identify the two roles. Both have dark round faces, with an ivory body for the Hero and charcoal for the Rival.

Use the components inside a perspective `ThreeCanvas`. See `night.tsx` for the camera settings and the two-actor walkthrough.

- `NightActor` accepts the shared `Pose`, a role and elapsed seconds. Place the parent group at the returned X and Z coordinates and rotate it by `yaw` to keep planted shoes still.
- `NightAlley` includes the signs, lights, weather, distant buildings, set pieces and one `WetPavement`. The pavement uses an additional reflected camera pass. Keep one mirror per set. Check render cost before using it in a long shot.
- `NightStairs`, `AxeDisplay` and `CoachFlowSign` work independently. Translate a parent group to move an entire piece together with its fixtures.
- For new objects, use `Box` and `Pipe` for dark structural surfaces, `LightStrip` for inset lights, and `Glow` for soft spill. Use the shared cyan, pink, steel and amber colors from `NightMaterials`. Reserve gold for the CF marks and small trim.
- `GroundContact` follows the walking pose and step count. Its shadows and brief splashes belong in the actor's parent group.

Render the isolated night study with Chromium and SwiftShader. The full-resolution still and all video frames come from the 3D scene. Textures and signs are generated in code.

```sh
npx remotion still rnd/tooling-benchmark/stickman/night.tsx NightWalk out/night.jpg --frame=178 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/night.tsx NightWalk out/night.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

Check frame 5 for the foot splash, 103 and 129 for separate blinks, 178 for the glance and 239 for the settled stance. The sign belongs in the upper safe zone. Keep the wall display clear of both heads.

## Keep Climbing

<img src="./climb.jpg" alt="The CF Hero climbs a metal staircase. Landed steps glow cyan and the next step glows pink." width="360" />

Use `stairClimb` for either role. The first foot starts on tread zero, centered at the origin. The other starts one tread up. The staircase rises 0.154 m and advances 0.272 m along local +Z per step. For a pair, give both actors the same starting progress and place each in its own lane.

```tsx
const {pose, completed, treads} = stairClimb(frame / 36, {lead: 1, effort: 0.6});
return <NightActor pose={pose} role="hero" hands="fist" seconds={frame / 60} />;
```

- Pass cumulative steps, including fractions. Each whole step moves the trailing shoe past the supporting foot. Set `lead` to 1 for left first or −1 for right first. Increase `effort` from 0 to 1 to deepen the lean and knee bend.
- Read `treads.left` and `treads.right` for the contact indices. A lifted foot returns `null`. Use `completed` for progress marks so they light up when the foot lands. The pose already includes forward travel and elevation.
- `NightActor` defaults to open hands. Choose `hands="fist"` for closed hands with wristbands aligned to the forearms.

Render the four-second study from the repository root.

```sh
npx remotion still rnd/tooling-benchmark/stickman/ascent.tsx NightClimb out/climb.jpg --frame=174 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/ascent.tsx NightClimb out/climb.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

Check the first lifted shoe at frame 18 and the six landings at frames 34, 70, 106, 142, 178 and 214. The camera follows the rise and the Hero looks toward the viewer at the finish.

## Push and pull

<img src="./resistance.jpg" alt="The CF Hero presses a sliding handle on a rooftop resistance station." width="360" />

`pushPull(cycles, {lead, effort})` returns the actor pose and the matching carriage position. One cycle presses out along local +Z and rows back to the start. The knees bend before the hands move. Both shoes stay fixed. The handle travels 0.48 m at a height of 1.10 m.

```tsx
const motion = pushPull(frame / 120, {lead: 1, effort: 0.8});
return <group>
  <ResistanceStation motion={motion} />
  <NightActor role="hero" pose={motion.pose} hands="fist" seconds={frame / 60} />
</group>;
```

Import the motion from `./pushPull` and the station from `./ResistanceStation`. Move or rotate their common parent. For a different prop, center the crossbar at `[0, gripHeight, motion.barZ]` and place the two grips at `±gripOffset` on X. The `drive` value ranges from 0 at the near stop to 1 at full extension. The station uses it for the rotor angle and seven lights.

Use `lead: 1` for left foot forward or `-1` for right foot forward. Effort from 0 to 1 changes the knee bend and expression while preserving handle travel. For two roles, start both at the same cycle and effort in separate lanes.

The isolated rooftop study runs for four seconds. Cyan signals the press and gold signals the row. Check the grip at frames 0 and 60, the return at 95, the deeper bend at 139 and the loop at 239.

```sh
npx remotion still rnd/tooling-benchmark/stickman/resistance.tsx NightResistance out/resistance.jpg --frame=35 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/resistance.tsx NightResistance out/resistance.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

## Dig deeper

<img src="./dig.jpg" alt="The CF Hero lifts the first scoop of earth in a cyan and pink service tunnel." width="360" />

`digCycle` returns a two-handed digging pose, the scoop edge position and its rotation. The hands follow a rigid shaft. The feet stay planted as the knees bend for the cut and straighten through the lift.

```tsx
const cycles = frame / (60 * scoopSeconds);
const motion = digCycle(cycles, {lead: 1, effort: 0.6});
return <group>
  <NightActor role="hero" pose={motion.pose} hands="fist" seconds={frame / 60} />
  <DigShovel motion={motion} />
</group>;
```

Import `digCycle` and `scoopSeconds` from `./dig` and the shovel from `./DigShovel`. Move the parent group to position the actor and shovel together. For a pair, start both at the same phase in separate lanes.

- One cycle takes two seconds in the study. Set `lead` to 1 for left foot forward or −1 for right. Effort from 0 to 1 changes the bend and facial tension without moving the grips.
- For a replacement prop, put its edge at `motion.tip`, apply `motion.rotation` and align its shaft to local +Y. Grips sit 0.74 m and 1.06 m along the shaft. Use `motion.loaded` for contact lighting.
- `digSoil(cycles, {lead})` models two scoops at the study cadence. Pass the cumulative cycle count to keep landed soil in place. The first 16 clods form the top layer and the other 16 form the lower layer. Each reports its position, radius, spin and landing state. The study turns a progress mark gold once every clod in that layer has landed.

Render the isolated four-second study from the repository root.

```sh
npx remotion still rnd/tooling-benchmark/stickman/excavation.tsx NightDig out/dig.jpg --frame=64 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/excavation.tsx NightDig out/dig.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

Check grip clearance at frame 38, the first loaded lift at 64, the releases at 66 and 186, and the transferred pile at 239.

## One More Rep · two-handed crate lift

![CoachFlow hero holding a lit crate above the stand in the loading bay](./lift.jpg)

```tsx
const motion = crateLift(seconds / 2, { lead: 1, effort: 0.8 });
return <group>
  <CrateStand motion={motion} />
  <LiftCrate motion={motion} />
  <NightActor pose={motion.pose} role="hero" hands="fist" seconds={seconds} />
</group>;
```

Import `crateLift` from `./lift` and the two props from `./LiftCrate`. Keep the actor, stand and crate in one group. Set `lead` to 1 for left foot forward or −1 for right. For two actors, give both lanes the same starting phase, stance and load.

- Each cycle braces, lifts 0.692 m, holds level and sets the crate back on its stand. Effort from 0 to 1 slows the middle of the pull and adds facial tension. Both hands stay attached to the handles.
- `motion.base` is the bottom center of the crate. For replacement props, place the two grips at ±0.211 m along X and 0.307 m above that point. The five lamps track `height`. The chevrons and platform turn gold during the hold.
- Pass cumulative cycles to count completed lifts at full height. The study shows two reps in four seconds. Check the brace at frame 10, the first hold at 60, the harder pull at 152, the second hold at 180 and the return to rest at 239.

```sh
npx remotion still rnd/tooling-benchmark/stickman/cargo.tsx NightLift out/lift.jpg --frame=60 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/cargo.tsx NightLift out/lift.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

## Get Back Up · collapse and reset

<img src="./reset.jpg" alt="The CF hero begins to push up from the rain-covered pavement." width="360" />

```tsx
const motion = collapseReset(seconds / 4, { lead: 1, effort: 0.75 });
return <NightActor pose={motion.pose} role="hero" hands="fist" seconds={seconds} />;
```

Import `collapseReset` from `./reset`. Keep the actor on a level surface at local Y = 0. The knuckles and feet stay in place as the elbows and hips absorb the drop. Use closed fists for this contact height. Mirror the weight shift with `lead: -1`. Effort from 0 to 1 slows the middle of the rise without changing the starting pose or contact times. For a pair, use the same phase, effort and ground height in separate lanes.

- Use `motion.supported` for hand contact, `motion.down` for the drop from 0 to 1 and `motion.phase` for repeatable effects. Anchor splashes at the hands from `collapseReset(catchPhase)` so they stay on the pavement as the hands rise.
- The four-second study catches the fall at frame 57, draws breath around 93, pushes off at 126 and stands upright at 198. The pose settles before the next repetition.
- `NightStreet` in `./NightAlley` provides the wet pavement, city, pipes, lights and rain. It accepts optional set pieces as children. The existing `NightAlley` keeps the stairs, wall display and sign.

```sh
npx remotion still rnd/tooling-benchmark/stickman/recovery.tsx NightReset out/reset.jpg --frame=134 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/recovery.tsx NightReset out/reset.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

## I Showed Up · triumph

<img src="./triumph.jpg" alt="The CF hero raises both fists between gold light columns in the wet neon alley." width="360" />

```tsx
const motion = triumphCycle(seconds / 4, { lead: 1, power: 1 });
return <NightActor pose={motion.pose} role="hero" hands="fist" seconds={seconds} />;
```

Import `triumphCycle` from `./triumph`. Both feet stay on the ground. The actor dips, sweeps the fists out into a V, pumps the leading fist and settles back into the starting pose.

- Set `lead` to 1 for left or −1 for right. Set `power` between 0 and 1 to control the second accent. Zero keeps both hands aloft. For a pair, give both lanes the same starting phase, lead, framing and ground height.
- Use `motion.raised` for the gold interval. The optional `<TriumphLights phase={motion.phase} />` from `./TriumphLights` goes inside `NightStreet` at the actor’s origin. The two bursts start at `crestPhase` and `pumpPhase`. Keep the lights fixed in the world as the camera moves.
- In the four-second study, inspect the dip at frame 23, wide arm sweep at 62, gold change at 94, fist pull at 125, second burst at 151 and return to ready at 239.

```sh
npx remotion still rnd/tooling-benchmark/stickman/victory.tsx NightTriumph out/triumph.jpg --frame=112 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/victory.tsx NightTriumph out/triumph.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=15 --image-format=png
```

## Focus vs Scroll

<img src="./contrast.jpg" alt="The Hero locks a phone while the Rival keeps scrolling under the neon alley lights." width="360" />

Use `<NightActor look="contrast" role="hero" pose={pose} seconds={seconds} />` for the ivory body and cyan and gold edges. Set `role="rival"` for charcoal with crimson and amber edges. Both use the compact CF crest. Omitting `look` keeps the original alley finish. Compare the same walking pose by rendering `NightWalk` and `NightWalkContrast` from `night.tsx` at frame 178.

The four-second `NightChoice` study mirrors the two actors’ stance, timing and phones through frame 16. The Hero then looks up and lowers a locked phone. The Rival leans in and swipes four times. `choicePose(frame, role)` returns the rig pose, lane placement, handset transform and notification position. The camera stays fixed. Check the opening at frame 0, the phone pivot at 33, the first swipe at 58 and the first heart at 73.

```sh
npx remotion still rnd/tooling-benchmark/stickman/choice.tsx NightChoice out/contrast.jpg --frame=73 --jpeg-quality=94 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/choice.tsx NightChoice out/choice.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=15 --image-format=png
```

## Verify the isolated studies

From the repository root with Node 22.18+ and Chromium installed, run

```sh
node --test rnd/tooling-benchmark/stickman/*.test.mjs
npx tsc --noEmit -p rnd/tooling-benchmark
npx remotion still rnd/tooling-benchmark/stickman/preview.tsx StickmanStudy out/hero-rival.png --frame=0 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/preview.tsx StickmanStudy out/study.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
npx remotion still rnd/tooling-benchmark/stickman/run.tsx RunningStudy out/run.png --frame=165 --gl=swangle --browser-executable="$(command -v chromium)"
npx remotion render rnd/tooling-benchmark/stickman/run.tsx RunningStudy out/run.mp4 --gl=swangle --browser-executable="$(command -v chromium)" --concurrency=2 --crf=14 --image-format=png
```

Review the start, dip, camera punch, settle, swipe, page turn and loop at frames 0, 7, 16, 31, 46, 94 and 239. Check the four-second sample at 1080×1920 and 360×640. Keep both silhouettes inside x 100–880 and the labels inside y 220–360 at full size. The study has its own entry point and no production registration.

For the run, compare contact at frame 0, flight at 16, the early sprint at 65, fatigue at 165 and the transition from 239 to 0. Check that each contact ring stays with its shoe, that both hands clear the thighs and that the CF marks remain readable.

## Optional clothing and explanation shots

Use `<NightActor clothing role="hero" pose={motion.pose} seconds={frame / 60} look="contrast" />`
for the teal hoodie and ivory CF band. Switch to `role="rival"` for the unbranded
coral crew neck. Omitting `clothing` preserves the original costume. The torso
rotates with the spine, sleeves follow the solved elbows, and the foot origin
stays at the existing ankle. Keep the original grip and foot targets.

For an orthographic scene, pass ordered focus points in world units to
`kinetic(frame, shots, hits, pixelsPerUnit)`. Set the world group's position to
`[x, y, 0]` and scale to `zoom` from the result. The destination shot selects
the move. Use push for gradual focus, snap for a detail and whip for a rapid pan.
A hit takes a frame, a maximum displacement in pixels and a duration of 2–4 frames.
Sample the helper directly at any frame, including out of order.

Place `Keyword`, `Callout` and `Principle` from Explain outside ThreeCanvas
in a 1080 × 1920 AbsoluteFill. Callout positions are center coordinates in pixels.
The at prop starts the entrance in local frames. Unmount at the end of the cue.

Run `npx remotion studio rnd/tooling-benchmark/stickman/wardrobeStudy.tsx`.
Wardrobe is a silent 4.5 s cutaway stair comparison. Fit shows both roles
for one second each of lift, stairs, push/pull, digging, reset and victory.
