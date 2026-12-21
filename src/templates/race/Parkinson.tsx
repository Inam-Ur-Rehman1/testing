import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-parkinsons-timer.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

// contact sounds for the baked Parkinson's Timer picture: the wall-clock dial, the brass timer snap and its ticks,
// every brick laid (lazy, rhythmic, then slammed), the calendar flips, the phone, the crack, the stroke of twelve,
// the proof marks, the cutaway and the cards, the foil's own reset
function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (const at of [0.45, 0.65, 0.85, 1.05, 1.25, 1.45]) add("tick", at, 0.08); // the foil dials 1 → 7 DAYS
  add("clank", 1.5, 0.07);
  add("scribble", 2.2, 0.05); // the brass dial turns
  add("tap", 2.6, 0.16); // ... and snaps to 45 MIN
  add("chime", 2.7, 0.06);
  add("tap", 4.9, 0.06); // trowel and hammer shuffled
  add("tap", 5.45, 0.06);
  add("tap", 6.3, 0.1); // the foil's lazy brick 1
  add("air-whoosh", 7.0, 0.06); // the stretch
  add("scribble", 8.25, 0.07); // pencils sorted
  add("soft-pop", 9.15, 0.06); // the phone lights up
  for (const at of [7.55, 8.6, 9.6, 10.38]) add("soft-pop", at, 0.06); // calendar flips
  add("clank", 10.45, 0.07); // DAY 5 red ring
  add("tap", 11.5, 0.1); // the foil's brick 2
  add("crash", 11.85, 0.05); // 2 BRICKS
  add("tap", 13.4, 0.14); // start
  for (const at of [13.95, 14.65, 15.35, 16.05, 16.75, 17.45, 18.15, 18.6, 19.05, 19.45]) {
    add("tap", at, 0.14); // a clean brick
    add("tick", at + 0.2, 0.05);
  }
  add("tap", 19.75, 0.12); // stop at 03:00
  add("chime", 19.65, 0.12); // 10 / 10 check
  add("chime", 19.8, 0.08);
  add("chime", 21.0, 0.08); // 3 minutes to spare
  add("soft-pop", 23.15, 0.1); // DAY 7
  add("deep-hit", 24.49, 0.08); // 11:55 PM
  for (const at of [23.55, 23.9, 24.25, 24.6, 24.95, 25.3, 25.65, 26.0]) add("clank", at, 0.09); // slammed in crooked
  add("deep-hit", 26.75, 0.1); // red X: crooked
  add("crash", 26.85, 0.1);
  add("crash", 27.8, 0.12); // the brick cracks
  add("sub-drop", 28.87, 0.1); // twelve: late
  add("clank", 28.87, 0.1);
  add("soft-pop", 30.05, 0.12); // cutaway card
  add("crash", 32.5, 0.07); // fluff X
  for (let i = 0; i < 10; i++) add("tick", 33.5 + i * 0.18, 0.05); // the tight box packs
  add("chime", 35.6, 0.09); // focus check
  add("deep-hit", 40.75, 0.14); // PARKINSON'S LAW card
  add("chime", 40.8, 0.08);
  add("chime", 42.6, 0.1); // golden pyramid
  add("chime", 42.85, 0.08);
  for (const at of [42.85, 45.35, 47.35]) add("soft-pop", at, 0.1); // rule cards
  add("chime", 47.5, 0.07); // the hero's calm triumph
  for (const at of [50.45, 50.75]) add("tap", at, 0.05); // the foil walks to his clock
  add("scribble", 50.95, 0.06);
  add("tap", 51.2, 0.16); // ... and resets it to 45 MIN
  add("chime", 51.25, 0.07);
  // a whoosh into every camera move baked into the picture (push-ins, snap-zooms, whip-pans)
  for (const at of [0.35, 1.85, 4.15, 6.95, 8.15, 10.35, 11.3, 12.7, 13.15, 19.3, 20.65, 22.8, 26.6, 27.7, 28.7, 30.2, 42.3, 47.2, 50.15, 52.35, 54.85]) add("whoosh", at - 0.3, 0.07);
  return sounds;
}

export const parkinson: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
