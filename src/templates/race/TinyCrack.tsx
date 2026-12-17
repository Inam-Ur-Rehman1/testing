import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-the-tiny-crack.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

// contact sounds for the baked Tiny Crack picture: drips, the panel slap, every bolt, the
// pressure creak, the burst and the dry payoff
function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (const at of [0.4, 2.2, 3.9]) add("tap", at, 0.12);
  add("soft-pop", 6.2, 0.18);
  for (const at of [7.0, 7.8]) add("scribble", at, 0.08);
  add("whoosh", 9.2, 0.07);
  add("clank", 12.2, 0.16);
  for (let i = 0; i < 4; i++) add("clank", 13.4 + i * 1.4, 0.14);
  add("clank", 22.6, 0.16);
  for (let i = 0; i < 4; i++) add("clank", 23.6 + i * 0.8, 0.14);
  add("air-whoosh", 27, 0.1);
  for (const at of [30, 32.5, 34.6, 36.4, 38.2]) add("air-whoosh", at, 0.1);
  add("thunder", 34.2, 0.12);
  add("sub-drop", 40);
  add("crash", 40.05, 0.16);
  for (let i = 0; i < 4; i++) add(i % 2 ? "deep-hit" : "crash", 40.5 + i * 0.35, 0.11);
  // a whoosh on every camera move (push-ins, snap-zooms, whip-pans) baked into the picture
  for (const at of [4.3, 8.85, 13.3, 17.25, 20.85, 24.35, 27.35, 30.85, 34.3, 36.65, 42.0, 43.95, 49.3, 51.8, 54.5]) add("whoosh", at - 0.3, 0.07);
  for (let i = 0; i < 16; i++) add("tick", 27.4 + i * 0.4, 0.06); // pressure counter
  add("crash", 21.3, 0.07); // red X on the hidden crack
  add("chime", 19.0, 0.07); // green check, brace 1
  add("chime", 26.2, 0.07); // green check, brace 2
  add("deep-hit", 40.6, 0.1); // red X on the burst
  add("chime", 42.2, 0.1); // green check, dry wall
  add("soft-pop", 43.95, 0.12); // cross-section card
  add("deep-hit", 46.76, 0.12); // PRESENT BIAS card
  add("chime", 46.8, 0.08);
  add("chime", 48.9, 0.09); // hero's calm triumph
  return sounds;
}

export const tinyCrack: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
