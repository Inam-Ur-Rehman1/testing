import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit } from "./kit";
import { fr, STAGE_MID } from "./spec";
import { axeContacts, CUT, honing } from "./axeSharpeningTiming";

const Scene: React.FC = () => (
  <AbsoluteFill>
    <OffthreadVideo src={staticFile("race/axe-sharpening-3d.mp4")} muted style={{ width: 1080, height: 1920 }} />
  </AbsoluteFill>
);

export const axeSharpening: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: () => [
    ...(["hard", "smart"] as const).flatMap((who) => axeContacts(who)
      .filter((at) => at !== CUT.split)
      .map((at) => ({ name: "axe-sharpen-chop", at: fr(at), volume: who === "smart" ? 0.26 : 0.22 }))),
    ...honing.map((at) => ({ name: "axe-sharpen-stone", at: fr(at), volume: 0.27 })),
    { name: "air-whoosh", at: fr(CUT.close - 0.07), volume: 0.15 },
    { name: "air-whoosh", at: fr(CUT.payoff - 0.07), volume: 0.15 },
    { name: "axe-sharpen-split", at: fr(CUT.split), volume: 0.39 },
  ],
};
