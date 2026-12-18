import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-biosphere-stress-wood.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

// contact sounds for the baked Biosphere Stress Wood picture: ridge gusts, the comfort dial, mist and growth,
// the glass coming down, the storm, the snap and the landing, the proof marks and the cards
function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (const at of [0.2, 3.6, 13.0, 15.4, 18.6]) add("air-whoosh", at, 0.08); // gusts on the open ridge
  for (const at of [6.9, 7.4, 7.9, 8.4]) add("tick", at, 0.09); // the comfort dial
  add("clank", 8.4, 0.08);
  add("soft-pop", 8.0, 0.08); // mist on
  add("chime", 10.5, 0.07); // the growth spurt
  add("chime", 11.2, 0.06);
  for (const at of [7.0, 18.4]) add("chime", at, 0.06); // gold rings
  add("whoosh", 20.65, 0.1); // the glass retracts
  add("clank", 21.9, 0.15);
  add("thunder", 22.9, 0.14); // the storm arrives
  for (const at of [22.95, 23.8, 24.6, 26.4, 28.2]) add("air-whoosh", at, 0.12);
  add("scribble", 23.9, 0.08); // the trunk groans
  add("crash", 25.1, 0.17); // SNAP
  add("sub-drop", 25.1, 0.15);
  add("deep-hit", 26.05, 0.14); // the top lands
  add("crash", 25.45, 0.07); // red X on the break
  add("chime", 29.2, 0.08); // green check, the bent tree is back
  add("deep-hit", 30.95, 0.08); // HOW?!
  add("soft-pop", 31.75, 0.12); // cross-section card
  add("chime", 33.5, 0.09); // stress wood check
  add("crash", 36.0, 0.07); // weak core X
  add("deep-hit", 40.4, 0.14); // STRESS INOCULATION card
  add("chime", 40.45, 0.08);
  add("chime", 42.5, 0.08); // golden dawn
  add("soft-pop", 46.1, 0.1); // KEEP ONE HARD REP DAILY
  add("chime", 46.6, 0.08);
  add("chime", 49.4, 0.09); // the hero's calm triumph
  // a whoosh into every camera move baked into the picture (push-ins, snap-zooms, whip-pans)
  for (const at of [1.4, 6.4, 10.6, 12.8, 15.3, 18.05, 20.6, 22.95, 25.0, 28.0, 30.8, 31.9, 42.5, 49.4, 52.3, 54.75]) add("whoosh", at - 0.3, 0.07);
  return sounds;
}

export const biosphere: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
