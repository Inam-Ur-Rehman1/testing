import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

const Scene: React.FC = () => (
  <OffthreadVideo
    muted
    src={staticFile("race/cg-20-second-rule.mp4")}
    style={{ width: 1080, height: 1920 }}
  />
);

function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  for (const at of [0, 0.34, 0.68, 28, 32.6, 35, 37.3, 55.7])
    add("chime", at, 0.11);
  for (const at of [
    0.89, 4.34, 8.04, 10.45, 12.64, 15.88, 17.22, 19.74, 24, 25.1, 29.12, 31.46,
    33.92, 36.22, 38.56, 41.14, 44.39, 47.04, 49, 52.06, 53.56,
  ])
    add("whoosh", at, 0.07);
  for (let i = 0; i < 20; i++) add("tick", 17.25 + i * 0.243, 0.068);
  for (const at of [
    12.31, 13.42, 14.56, 15.45, 16.85, 21.15, 26.58, 41.94, 47.45,
  ])
    add("tap", at, 0.17);
  add("clank", 22.12, 0.18);
  add("deep-hit", 26.58, 0.09);
  for (const start of [28, 32.6, 35, 37.3]) {
    add("soft-pop", start, 0.11);
    add("tap", start + 0.7, 0.16);
    add("clank", start + 1, 0.085);
    for (let i = 0; i < 3; i++) add("tap", start + 1 + i * 0.43, 0.08);
  }
  for (let i = 0; i < 8; i++) add("tap", 44.52 + i / 2.92, 0.1);
  add("air-whoosh", 45.86, 0.085);
  add("deep-hit", 49.5, 0.09);
  return sounds;
}

export const frictionRule: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
