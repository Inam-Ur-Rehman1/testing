import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../../src/fonts";
import { Stickman } from "./Stickman";
import { cast, duration, studyPose, turn, zoom } from "./study";

const tilt = 0.135;
// Keep the near plane behind the foreground even at the bottom of the portrait.
const distance = 8;
const backdrop = [
  "radial-gradient(ellipse 42% 58% at 27% 55%, #12506f, transparent 95%)",
  "radial-gradient(ellipse 42% 54% at 68% 56%, #64392e, transparent 94%)",
  "linear-gradient(#050d18, #172335 70%, #050a12)",
].join(",");

function Study() {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <ThreeCanvas width={width} height={height} orthographic gl={{ antialias: true, alpha: true }}
        camera={{ zoom, position: [0, 1 + distance * Math.sin(tilt), distance * Math.cos(tilt)], rotation: [-tilt, 0, 0] }}>
        <hemisphereLight args={["#ecf6ff", "#7694c4", 1.55]} />
        <directionalLight position={[-3, 5, 4]} intensity={2.35} />
        <directionalLight position={[1, 3, -4]} intensity={2.5} color="#ffe5ba" />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 4]}>
          <planeGeometry args={[14, 12]} />
          <meshLambertMaterial color="#142139" />
        </mesh>
        {cast.map(({ role, x, facing, accent }) => {
          const pose = studyPose(frame, facing);
          return (
            <group key={role} position-x={(x - width / 2) / zoom} rotation-y={facing * turn}>
              <pointLight color={accent} position={[-facing * 0.48, 1.25, -0.42]} intensity={1.25} />
              <mesh rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.325, 0.332, 80]} />
                <meshBasicMaterial color={accent} toneMapped={false} />
              </mesh>
              {[pose.left, pose.right].map(({ ankle }) => (
                <mesh key={ankle.x} rotation-x={-Math.PI / 2} position={[ankle.x, 0, 0.04]} scale={[0.099, 0.158, 1]}>
                  <circleGeometry args={[1, 32]} />
                  <meshBasicMaterial color="#050c18" />
                </mesh>
              ))}
              <Stickman role={role} pose={pose} seconds={frame / fps} knotSide={facing === 1 ? -1 : 1} />
            </group>
          );
        })}
      </ThreeCanvas>
      {cast.map(({ x, role, accent }) => (
        <div key={role} style={{ position: "absolute", left: x - 160, top: 244, width: 320,
          color: accent, font: `800 64px/84px "${sans}"`, letterSpacing: 4, textAlign: "center" }}>
          {role.toUpperCase()}
          <div style={{ margin: "10px auto", width: 58, height: 6, background: accent }} />
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="StickmanStudy" component={Study} width={1080} height={1920} fps={60} durationInFrames={duration} />;
}

registerRoot(Root);
