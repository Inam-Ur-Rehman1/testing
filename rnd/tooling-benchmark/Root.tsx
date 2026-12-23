import { EgoTalent3D } from "./EgoTalent3D";
import React from "react";
import { Composition, OffthreadVideo, staticFile } from "remotion";
const EgoReview = () => <OffthreadVideo src={staticFile("ego-review/Ego-vs-Talent.mp4")} />;
import { NoiseBench } from "./NoiseBench";
import { PathsBench } from "./PathsBench";
import { ThreeBench } from "./ThreeBench";
import { TrustRock3D, TRUST_ROCK } from "./TrustRock3D";
import { CrushingRoom3D, CR3D } from "./CrushingRoom3D";
import { OneBar3D, OB3D } from "./OneBar3D";
import { Cave3D, CAVE3D } from "./Cave3D";
import { Study3D, SH3D } from "./Study3D";
import { Fire3D, FIRE3D } from "./Fire3D";
import { IceBath3D, IB3D } from "./IceBath3D";
import { FakeFriend3D, FF3D } from "./FakeFriend3D";
import { ComfortClimb3D, CC3D } from "./ComfortClimb3D";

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
    {/* Crushing Room's baked full-3D scene layer (35.5 s, opaque): see CrushingRoom3D.tsx and bake-crushing-room.sh */}
    <Composition id="rnd-crushing-room" component={CrushingRoom3D} width={CR3D.w} height={CR3D.h} fps={FPS} durationInFrames={CR3D.frames} />
    {/* One Bar's baked full-3D scene layer (50.0 s, opaque): see OneBar3D.tsx and bake-one-bar.sh */}
    <Composition id="rnd-one-bar" component={OneBar3D} width={OB3D.w} height={OB3D.h} fps={FPS} durationInFrames={OB3D.frames} />
    {/* Cave's baked full-3D scene layer (62.5 s, opaque): see Cave3D.tsx and bake-cave.sh */}
    <Composition id="rnd-cave" component={Cave3D} width={CAVE3D.w} height={CAVE3D.h} fps={FPS} durationInFrames={CAVE3D.frames} />
    {/* Study with Haters' baked full-3D scene layer (47.6 s, opaque): see Study3D.tsx and bake-study-haters.sh */}
    <Composition id="rnd-study-haters" component={Study3D} width={SH3D.w} height={SH3D.h} fps={FPS} durationInFrames={SH3D.frames} />
    {/* Fire's baked full-3D scene layer (51.5 s, opaque): see Fire3D.tsx and bake-fire.sh */}
    <Composition id="rnd-fire" component={Fire3D} width={FIRE3D.w} height={FIRE3D.h} fps={FPS} durationInFrames={FIRE3D.frames} />
    {/* Ice Bath's baked full-3D scene layer (54.9 s, opaque): see IceBath3D.tsx and bake-ice-bath.sh */}
    <Composition id="rnd-ice-bath" component={IceBath3D} width={IB3D.w} height={IB3D.h} fps={FPS} durationInFrames={IB3D.frames} />
    {/* Fake Friend vs Real Friend's baked full-3D scene layer (61.0 s, opaque): see FakeFriend3D.tsx and bake-fake-friend.sh */}
    <Composition id="rnd-fake-friend" component={FakeFriend3D} width={FF3D.w} height={FF3D.h} fps={FPS} durationInFrames={FF3D.frames} />
    {/* Comfort Climb's baked full-3D scene layer (40.0 s, opaque): see ComfortClimb3D.tsx and bake-comfort-climb.sh */}
    <Composition id="rnd-comfort-climb" component={ComfortClimb3D} width={CC3D.w} height={CC3D.h} fps={FPS} durationInFrames={CC3D.frames} />
    <Composition id="rnd-ego-talent" component={EgoReview} width={1080} height={1920} fps={60} durationInFrames={2430} />
    <Composition id="rnd-ego-talent-blocking" component={EgoTalent3D} width={1080} height={1920} fps={60} durationInFrames={2430} />
  </>
);
