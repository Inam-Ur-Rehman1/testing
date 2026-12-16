import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, staticFile } from "remotion";

// The rider rigs and camera are sampled at the composition rate in rnd/cycling.
// The lossless stem already contains all 20 Adam cues, music and effects.
export const Cycling: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#050a1c" }}>
    <OffthreadVideo muted src={staticFile("race/cycling261-3d.mp4")} />
    <Audio src={staticFile("race/cycling261.flac")} />
  </AbsoluteFill>
);
