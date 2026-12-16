import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-heavy-reps.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (const hit of [2, 7, 12, 17, 24, 31]) {
    add("clank", hit, 0.17);
    add("deep-hit", hit + 1.95, 0.11);
  }
  for (const box of [2, 6, 9, 12, 15, 18, 22, 27]) {
    add("tap", box, 0.22);
    add("soft-pop", box + 0.83, 0.07);
  }
  for (let tick = 29; tick < 39; tick += 0.64) add("tick", tick, 0.08);
  add("air-whoosh", 39.55);
  add("clank", 40, 0.21);
  add("crash", 40.1, 0.23);
  add("deep-hit", 40.29);
  add("crash", 41.38, 0.12);
  add("clank", 52);
  add("deep-hit", 54.4, 0.1);
  return sounds;
}

export const heavyReps: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
