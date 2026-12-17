import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit } from "./kit";
import { fr, STAGE_MID } from "./spec";
import { breach, hits } from "./liftTheGateTiming";

export const liftTheGate: LayoutKit = {
  Scene: () => (
    <OffthreadVideo muted src={staticFile("race/lift-the-gate-3d.mp4")} style={{ width: 1080, height: 1920 }} />
  ),
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: ({ voiceover }) => {
    const cue = (name: string, time: number, gain: number) => {
      const spoken = voiceover?.some(({ at, dur }) => time >= at - 0.12 && time <= at + dur + 0.12);
      return { name, at: fr(time), volume: spoken ? gain * 0.65 : gain };
    };
    return [
      cue("tap", 1.5, 0.18),
      ...hits.map(t => t === breach ? cue("crash", t, 0.28) : cue("deep-hit", t, 0.16)),
      cue("air-whoosh", 19.6, 0.19),
      cue("deep-hit", breach + 0.93, 0.18),
      cue("tap", 24.85, 0.16),
    ];
  },
};
