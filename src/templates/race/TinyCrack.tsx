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
  add("chime", 44.5, 0.1);
  add("whoosh", 55, 0.08);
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
