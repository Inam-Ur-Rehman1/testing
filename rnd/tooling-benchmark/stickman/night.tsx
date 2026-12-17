import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { NightAlley } from "./NightAlley";
import { NightActor } from "./NightActor";
import { GroundContact } from "./WetPavement";
import { cameraZ, elevation, eyeHeight, fieldOfView, nightFrames, nightWalk } from "./nightMotion";

function NightWalk({ contrast = false }: { contrast?: boolean }) {
  const frame = useCurrentFrame();
  return (
    <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }}
      camera={{ fov: fieldOfView, near: 0.05, far: 42, position: [0.092, eyeHeight, cameraZ], rotation: [elevation, 0, 0] }}>
      <NightAlley frame={frame} />
      {([1, -1] as const).map((side) => {
        const { x, z, yaw, pose, count } = nightWalk(frame, side);
        return <group key={side} position={[x, 0, z]} rotation-y={yaw}>
          <GroundContact pose={pose} count={count} facing={side} />
          <NightActor look={contrast ? "contrast" : "alley"} role={side === 1 ? "hero" : "rival"} pose={pose} seconds={frame / 60} />
        </group>;
      })}
    </ThreeCanvas>
  );
}

function Root() {
  const study = { width: 1080, height: 1920, fps: 60, durationInFrames: nightFrames, component: NightWalk };
  return <>
    <Composition id="NightWalk" {...study} defaultProps={{ contrast: false }} />
    <Composition id="NightWalkContrast" {...study} defaultProps={{ contrast: true }} />
  </>;
}
registerRoot(Root);
