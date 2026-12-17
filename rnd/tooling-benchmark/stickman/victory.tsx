import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { NightActor } from "./NightActor";
import { NightStreet } from "./NightAlley";
import { amber, cyan, glowMap } from "./NightMaterials";
import { TriumphLights } from "./TriumphLights";
import { triumphFov, triumphFrames, triumphStudy } from "./triumph";

type Study = ReturnType<typeof triumphStudy>;

function Camera({ x, y, z, tilt }: Study["camera"]) {
  const camera = useThree(state => state.camera);
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.rotation.set(tilt, 0, 0);
    camera.updateMatrixWorld();
  }, [camera, x, y, z, tilt]);
  return null;
}

function Victory() {
  const frame = useCurrentFrame();
  const { pose, camera, phase, raised } = triumphStudy(frame);
  const tint = raised ? amber : cyan;
  return <AbsoluteFill style={{ background: "#0c1a35" }}>
    <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }}
      camera={{ fov: triumphFov, near: 0.05, far: 42 }}>
      <Camera {...camera} />
      <NightStreet frame={frame}>
        <TriumphLights phase={phase} />
      </NightStreet>
      <NightActor role="hero" pose={pose} hands="fist" seconds={frame * Math.PI / 180} />
      {[pose.left, pose.right].map(({ ankle }, i) =>
        <mesh key={i} rotation-x={-Math.PI / 2} position={[ankle.x, 0.003, ankle.z + 0.045]}>
          <planeGeometry args={[0.4, 0.58]} />
          <meshBasicMaterial map={glowMap()} transparent depthWrite={false} color="#010411" opacity={0.97} />
        </mesh>)}
      {[0.47, 0.506].map((r, i) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.004, 0.042]}>
          <ringGeometry args={[r - (i ? 0.006 : 0.015), r, 96]} />
          <meshBasicMaterial color={tint} toneMapped={false} transparent depthWrite={false} opacity={i ? 0.54 : 0.88} />
        </mesh>
      ))}
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#020519ef, #050b24c4 18%, transparent 31%, transparent 74%, #030618c7)" }} />
    <div style={{ position: "absolute", left: 110, top: 232, width: 760, textAlign: "center", whiteSpace: "nowrap",
      font: `900 86px/108px "${sans}"`, color: "#f1faff", letterSpacing: 1, textShadow: "0 3px 14px #010415" }}>
      I SHOWED <span style={{ color: tint, textShadow: `0 0 23px ${tint}66` }}>UP</span>
    </div>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightTriumph" component={Victory} width={1080} height={1920} fps={60} durationInFrames={triumphFrames} />;
}
registerRoot(Root);
