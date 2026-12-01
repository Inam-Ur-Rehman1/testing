import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FPS } from "./config";
import { TimeScale, scaleForScene } from "./components/Draw";
import { Grain, Vignette } from "./components/Grain";
import { Dust, ProgressBar, fadeInOut } from "./components/Polish";
import { Watermark } from "./components/Watermark";
import { HAS_CHIME, leadFor, sceneFrames, voFor, wordStarts } from "./timing";
import type { SceneProps } from "./templates/common";
import { MetaphorScene } from "./templates/Metaphor";
import { SplitScene } from "./templates/SplitComparison";
import { ThreeSignsScene } from "./templates/ThreeSigns";
import { UnsentScene } from "./templates/UnsentNote";
import { LoopScene } from "./templates/LoopDiagram";
import type { Template, VideoSpec } from "./types";

const TEMPLATE_VIEWS: Record<Template, React.FC<SceneProps>> = {
  metaphor: MetaphorScene,
  "split-comparison": SplitScene,
  "three-signs-list": ThreeSignsScene,
  "unsent-note": UnsentScene,
  "seamless-loop-diagram": LoopScene,
};

const MUSIC_VOLUME = 0.16; // background track under the voice
const VOICE_VOLUME = 1.0;

const SceneWrap: React.FC<{ dur: number; fade: boolean; children: React.ReactNode }> = ({ dur, fade, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: fade ? fadeInOut(f, dur) : 1 }}>{children}</AbsoluteFill>;
};

export const VideoComposition: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const { durationInFrames } = useVideoConfig();
  const template: Template = video.template ?? "metaphor";
  const isLoop = template === "seamless-loop-diagram";
  const View = TEMPLATE_VIEWS[template];
  const frames = sceneFrames(video);
  const starts = frames.map((_, i) => frames.slice(0, i).reduce((a, b) => a + b, 0));
  const lead = Math.round(leadFor(video) * FPS);
  const fadeIn = isLoop ? 4 : Math.round(0.8 * FPS);
  const fadeOut = isLoop ? 4 : Math.round(1.0 * FPS);
  const musicVolume = (f: number) =>
    MUSIC_VOLUME * interpolate(f, [0, fadeIn, durationInFrames - fadeOut, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Dust loopFrames={isLoop ? durationInFrames : undefined} />
      {video.scenes.map((scene, i) => {
        const vo = voFor(video, i);
        const props: SceneProps = { video, scene, index: i, dur: frames[i], starts: wordStarts(video, i, frames[i]), sceneStart: starts[i], frames, totalFrames: durationInFrames };
        return (
          <Sequence key={i} from={starts[i]} durationInFrames={frames[i]} premountFor={15}>
            <TimeScale.Provider value={scaleForScene(frames[i])}>
              <SceneWrap dur={frames[i]} fade={!isLoop}>
                <View {...props} />
              </SceneWrap>
            </TimeScale.Provider>
            {vo ? (
              <Sequence from={lead} layout="none">
                <Audio src={staticFile(vo.file)} volume={VOICE_VOLUME} />
              </Sequence>
            ) : null}
            {scene.key && HAS_CHIME ? <Audio src={staticFile("sfx/chime.mp3")} volume={0.5} /> : null}
          </Sequence>
        );
      })}
      <Vignette />
      <Grain />
      {template !== "three-signs-list" && !isLoop ? <ProgressBar /> : null}
      <Watermark />
      {video.audio ? <Audio src={staticFile(`audio/${video.audio}`)} volume={musicVolume} loop /> : null}
    </AbsoluteFill>
  );
};
