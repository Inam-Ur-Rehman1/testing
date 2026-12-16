import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit } from "./kit";
import { fr, STAGE_MID } from "./spec";
import { contactTime, HERO_ARRIVAL, STEP_COUNT, TALENT_ARRIVAL } from "./escalatorTiming";

const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/escalator-vs-stairs-3d.mp4")} style={{ width: 1080, height: 1920 }} />
);

export const escalatorStairs: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: () => [
    ...Array.from({ length: STEP_COUNT - 1 }, (_, i) => ({
      name: "tap", at: fr(contactTime(i + 1)), volume: i % 2 ? 0.21 : 0.16,
    })),
    { name: "soft-pop", at: fr(0.43), volume: 0.17 },
    { name: "chime", at: fr(HERO_ARRIVAL), volume: 0.29 },
    { name: "tap", at: fr(TALENT_ARRIVAL), volume: 0.17 },
  ],
};
