import React from "react";
import { Composition } from "remotion";
import scripts from "../scripts.json";
import { FPS, HEIGHT, WIDTH, DEFAULT_SCENE_SECONDS } from "./config";
import { VideoComposition } from "./Video";
import { SceneLibrary, LIBRARY_SECONDS_EACH } from "./SceneLibrary";
import type { ScriptsFile, VideoSpec } from "./types";
import { VISUALS } from "./types";

export const videoFrames = (v: VideoSpec) =>
  v.scenes.reduce((n, s) => n + Math.round((s.duration ?? DEFAULT_SCENE_SECONDS) * FPS), 0);

export const RemotionRoot: React.FC = () => {
  const data = scripts as ScriptsFile;
  return (
    <>
      {data.videos.map((v) => (
        <Composition
          key={v.id}
          id={v.id}
          component={VideoComposition}
          durationInFrames={videoFrames(v)}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ video: v }}
        />
      ))}
      <Composition
        id="scene-library"
        component={SceneLibrary}
        durationInFrames={VISUALS.length * LIBRARY_SECONDS_EACH * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
