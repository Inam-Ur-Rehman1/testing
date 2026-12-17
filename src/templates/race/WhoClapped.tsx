import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit } from "./kit";
import { fr, STAGE_MID } from "./spec";
import { COLD_CLAPS, FALL, FLASH, FOOTFALLS, WARM_CLAPS } from "./whoClappedTiming";

const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/cg-who-clapped-when-you-fell-3d.mp4")} style={{ width: 1080, height: 1920 }} />
);

export const whoClapped: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: () => [
    { name: "deep-hit", at: fr(FALL), volume: 0.35 },
    ...[...COLD_CLAPS, FLASH + 0.28, FLASH + 1.47].map((at) =>
      ({ name: "who-clapped-cold", at: fr(at), volume: 0.49 })),
    ...WARM_CLAPS.map((at) => ({ name: "who-clapped-warm", at: fr(at), volume: 0.51 })),
    ...[6.72, 8.03, 9.36, 10.67, 24.82, ...FOOTFALLS, 45.7, 46.55, 47.4, 48.25]
      .map((at) => ({ name: "tap", at: fr(at), volume: 0.26 })),
  ],
};
