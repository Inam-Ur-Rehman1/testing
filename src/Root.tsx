import React from "react";
import { Composition } from "remotion";
import scripts from "../scripts.json";
import { FPS, HEIGHT, WIDTH } from "./config";
import { videoFrames } from "./timing";
import { VideoComposition } from "./Video";
import { SceneLibrary, LIBRARY_SECONDS_EACH } from "./SceneLibrary";
import type { ScriptsFile } from "./types";
import { VISUALS } from "./types";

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
