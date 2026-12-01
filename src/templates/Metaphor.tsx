import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { SCENES } from "../scenes";
import { Caption, type SceneProps } from "./common";

// Classic: one hand-drawn metaphor + the spoken line
export const MetaphorScene: React.FC<SceneProps> = ({ scene, dur, index, starts }) => {
  const f = useCurrentFrame();
  const drift = interpolate(f, [0, dur], [1.0, 1.035]);
  const Visual = SCENES[scene.visual ?? "heavy-mind-tangle"];
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", top: 210, height: 960, transform: `scale(${drift})` }}>
        <Visual dur={dur} />
      </AbsoluteFill>
      <Caption scene={scene} starts={starts} top={1230} size={index === 0 ? 82 : 74} />
    </AbsoluteFill>
  );
};

// Text-only scene for hooks/payoffs without a drawing
export const TextScene: React.FC<SceneProps & { top?: number; size?: number }> = ({ scene, starts, top = 760, size = 88 }) => (
  <Caption scene={scene} starts={starts} top={top} size={size} />
);
