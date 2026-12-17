import React from "react";
import { Composition, registerRoot } from "remotion";
import { Gate } from "./Gate";
import { frames } from "./motion";

registerRoot(() => (
  <Composition
    id="lift-the-gate-3d"
    component={Gate}
    width={1080}
    height={1920}
    durationInFrames={frames}
    fps={60}
  />
));
