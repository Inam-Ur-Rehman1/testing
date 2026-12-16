import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/work-smart-3d.mp4")} style={{ width: 1080, height: 1920 }} />
);

function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (let hit = 0; hit < 4; hit++) add("tap", hit * 1.35);
  for (let bounce = 1; bounce <= 10; bounce++) add("tick", 5.13 + bounce / 2, 0.1);
  add("air-whoosh", 13.5);
  // A quarter turn brings the next cube face down.
  for (let face = 1; face <= 3; face++) add("clank", 16.8 + face * Math.PI / 2.8);
  add("tap", 22.14);
  for (let rung = 0; rung < 7; rung++) add("soft-pop", 23.4 + 0.29 * rung);
  add("tap", 25.4);
  for (let jump = 1; jump <= 5; jump++) add("tap", 1604 / 60 + jump * 0.91);
  add("chime", 1604 / 60 + 5 * 0.91, 0.2);
  add("air-whoosh", 1604 / 60 + 5.2);
  return sounds.sort((a, b) => a.at - b.at);
}

export const workSmart: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
