import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/underground-escape.mp4")} style={{ width: 1080, height: 1920 }} />
);

function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (let hit = 4.125; hit < 9; hit += 0.5) add("tap", hit);
  for (let tap = 10.25; tap < 13; tap++) add("clank", tap);
  add("crash", 12.85);
  for (let dig = 13.5; dig < 24; dig++) add("scribble", dig);
  add("chime", 25);
  add("air-whoosh", 27);
  add("crash", 30.2);
  add("soft-pop", 31.6);
  add("air-whoosh", 32.2);
  add("chime", 33.65);
  return sounds;
}

export const undergroundEscape: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
