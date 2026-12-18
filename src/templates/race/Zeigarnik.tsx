import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-zeigarnik-start.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

// contact sounds for the baked Zeigarnik Start picture: the timer click and its ticks, the blueprint unroll, every
// block laid, the ding, the ring filling, the proof marks, the cutaway and the cards, the foil's own click
function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  add("tap", 1.3, 0.16); // the hero clicks the 2-minute timer
  add("clank", 1.32, 0.06);
  add("chime", 1.45, 0.06); // gold ring on the timer
  for (const at of [12.0, 12.5, 13.0]) add("tick", at, 0.1); // the countdown in close-up
  for (const at of [15.4, 15.45]) add("tick", at - 0.5, 0.08);
  add("scribble", 10.75, 0.08); // the blueprint unrolls
  add("whoosh", 10.8, 0.05);
  for (const at of [5.4, 6.5, 7.6, 8.7, 9.8]) add("tap", at, 0.05); // the foil's pacing steps
  add("clank", 9.25, 0.07); // the stuck motivation needle
  for (const at of [14.45, 23.3, 24.25, 25.25]) {
    add("tap", at, 0.14); // a block laid
    add("soft-pop", at + 0.3, 0.08); // the ring fills
  }
  add("chime", 15.5, 0.12); // DING
  add("chime", 15.62, 0.08);
  add("chime", 16.85, 0.07); // step 1 check
  for (const at of [23.3, 24.25, 25.25]) add("chime", at + 0.05, 0.06); // step checks
  add("chime", 18.6, 0.06); // UNFINISHED
  add("air-whoosh", 18.9, 0.06); // the pull starts
  add("crash", 26.8, 0.1); // red X: still at zero
  add("deep-hit", 26.6, 0.1);
  add("soft-pop", 30.05, 0.12); // cutaway card
  add("crash", 32.0, 0.07); // zero pull X
  add("chime", 35.0, 0.09); // brain pulls check
  add("deep-hit", 40.0, 0.14); // ZEIGARNIK EFFECT card
  add("chime", 40.05, 0.08);
  add("tap", 42.75, 0.14); // the last block
  add("sub-drop", 42.75, 0.1);
  add("chime", 42.85, 0.1); // golden 100 %
  add("chime", 43.2, 0.08);
  add("soft-pop", 44.7, 0.1); // START FOR 2 MINUTES ONLY
  add("chime", 47.5, 0.07); // the hero's calm triumph
  add("tap", 50.95, 0.16); // the foil finally clicks his timer
  add("chime", 51.05, 0.07);
  // a whoosh into every camera move baked into the picture (push-ins, snap-zooms, whip-pans)
  for (const at of [1.15, 3.05, 4.6, 7.0, 9.1, 10.7, 11.95, 13.5, 15.35, 16.65, 18.35, 21.5, 26.45, 30.2, 42.3, 47.2, 50.55, 52.35, 54.85]) add("whoosh", at - 0.3, 0.07);
  return sounds;
}

export const zeigarnik: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
