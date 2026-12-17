import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit } from "./kit";
import { fr, STAGE_MID } from "./spec";
import { footfallTimes, OPEN_HANDS, SETTLE, YANKS } from "./dropRopeTiming";

const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/cg-drop-the-rope-3d.mp4")} style={{ width: 1080, height: 1920 }} />
);

export const dropRope: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: () => [
    ...YANKS.flatMap((at) => [
      { name: "scribble", at: fr(at - 0.067), volume: 0.18 },
      { name: "deep-hit", at: fr(at), volume: 0.14 },
    ]),
    { name: "air-whoosh", at: fr(OPEN_HANDS + 0.08), volume: 0.31 },
    { name: "deep-hit", at: fr(SETTLE), volume: 0.26 },
    ...[42.7, 43.5, 44.3, ...footfallTimes()].map((at) => ({ name: "tap", at: fr(at), volume: 0.22 })),
  ],
};
