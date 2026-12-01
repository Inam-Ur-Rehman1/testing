import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, DEFAULT_SCENE_SECONDS, FPS } from "./config";
import { Grain, Vignette } from "./components/Grain";
import { WordReveal } from "./components/WordReveal";
import { Watermark } from "./components/Watermark";
import { SCENES } from "./scenes";
import type { Scene, VideoSpec } from "./types";

const SceneView: React.FC<{ scene: Scene; dur: number; index: number }> = ({ scene, dur, index }) => {
  const f = useCurrentFrame();
  const fadeIn = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(f, [dur - 8, dur], [1, 0], { extrapolateLeft: "clamp" });
  const drift = interpolate(f, [0, dur], [1.0, 1.035]);
  const Visual = SCENES[scene.visual];
  const words = scene.text.split(/\s+/).length;
  const perWord = Math.max(2, Math.min(5, Math.floor((dur * 0.45) / words)));
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <AbsoluteFill style={{ alignItems: "center", top: 210, height: 960, transform: `scale(${drift})` }}>
        <Visual dur={dur} />
      </AbsoluteFill>
      <AbsoluteFill style={{ top: 1230, height: 420, justifyContent: "flex-start" }}>
        <WordReveal text={scene.text} start={index === 0 ? 2 : 10} perWord={perWord} size={index === 0 ? 82 : 74} emphasis={scene.emphasis} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const VideoComposition: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const { durationInFrames } = useVideoConfig();
  let from = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      {video.scenes.map((s, i) => {
        const dur = Math.round((s.duration ?? DEFAULT_SCENE_SECONDS) * FPS);
        const el = (
          <Sequence key={i} from={from} durationInFrames={dur} premountFor={15}>
            <SceneView scene={s} dur={dur} index={i} />
          </Sequence>
        );
        from += dur;
        return el;
      })}
      <Vignette />
      <Grain />
      <Watermark />
      {video.audio ? (
        <Audio
          src={staticFile(`audio/${video.audio}`)}
          volume={(f) => interpolate(f, [0, 15, durationInFrames - 20, durationInFrames], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      ) : null}
    </AbsoluteFill>
  );
};
