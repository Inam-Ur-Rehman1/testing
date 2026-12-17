import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-deep-foundation.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (let i = 0; i < 8; i++) {
    add("tap", i * 2 + 0.12, 0.21);
    add("whoosh", i * 2 + 0.66, 0.055);
  }
  for (const at of [2, 5.8, 21, 24]) add("impact", at, 0.18);
  for (const at of [17, 18.6, 20, 24]) add("clank", at, 0.16);
  add("air-whoosh", 27);
  add("thunder", 31, 0.16);
  for (const at of [34, 36, 38, 39.6]) add("air-whoosh", at, 0.12);
  add("sub-drop", 40);
  for (let i = 0; i < 5; i++) add(i % 2 ? "deep-hit" : "crash", 40.68 + i * 0.33, 0.13);
  add("chime", 46, 0.1);
  add("whoosh", 55, 0.08);
  return sounds;
}

export const deepFoundation: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
