import React from "react";
import { Composition } from "remotion";
import { NoiseBench } from "./NoiseBench";
import { PathsBench } from "./PathsBench";
import { ThreeBench } from "./ThreeBench";
import { TrustRock3D, TRUST_ROCK } from "./TrustRock3D";

// Same canvas as production: 1080×1920, constant 60 fps. 3 s each = 180 frames.
export const W = 1080;
export const H = 1920;
export const FPS = 60;
const FRAMES = 180;

export const BenchmarkRoot: React.FC = () => (
  <>
    <Composition id="rnd-noise" component={NoiseBench} width={W} height={H} fps={FPS} durationInFrames={FRAMES} />
    <Composition id="rnd-paths" component={PathsBench} width={W} height={H} fps={FPS} durationInFrames={FRAMES} />
    <Composition id="rnd-three" component={ThreeBench} width={W} height={H} fps={FPS} durationInFrames={FRAMES} />
    {/* Trust Boulder's baked 3D rock layer (17.4 s, transparent): see TrustRock3D.tsx and bake-trust-rock.sh */}
    <Composition id="rnd-trust-rock" component={TrustRock3D} width={TRUST_ROCK.px} height={TRUST_ROCK.px} fps={FPS} durationInFrames={1044} />
  </>
);
