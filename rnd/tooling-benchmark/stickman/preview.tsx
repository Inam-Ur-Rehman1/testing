import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../../src/fonts";
import { Stickman } from "./Stickman";
import { Book, Phone } from "./Habits";
import { cast, duration, headerOffset, headerY, lane, readyTurn, studyMotion, tilt } from "./study";

// Keep the near plane behind the foreground even at the bottom of the portrait.
const distance = 8;
const backdrop = [
  "radial-gradient(ellipse 42% 58% at 27% 55%, #12506f, transparent 95%)",
  "radial-gradient(ellipse 42% 54% at 68% 56%, #64392e, transparent 94%)",
  "linear-gradient(#050d18, #172335 70%, #050a12)",
].join(",");

function Camera({ zoom }: { zoom: number }) {
  const camera = useThree((state) => state.camera);
  // Keep the safe-column midpoint at x 490 through the punch-in.
  camera.position.x = 50 / zoom;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return null;
}

function Study() {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { zoom, impact } = readyTurn(frame);
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <ThreeCanvas width={width} height={height} orthographic gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 1 + distance * Math.sin(tilt), distance * Math.cos(tilt)], rotation: [-tilt, 0, 0] }}>
        <Camera zoom={zoom} />
        <hemisphereLight args={["#ecf6ff", "#7694c4", 1.55]} />
        <directionalLight position={[-3, 5, 4]} intensity={2.35} />
        <directionalLight position={[1, 3, -4]} intensity={2.5} color="#ffe5ba" />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 4]}>
          <planeGeometry args={[14, 12]} />
          <meshLambertMaterial color="#142139" />
        </mesh>
        {cast.map(({ role, facing, accent }) => {
          const motion = studyMotion(frame, facing);
          const { pose, turn } = motion;
          return (
            <group key={role} position-x={-facing * lane}>
              <pointLight color={accent} position={[-facing * 0.48, 1.25, -0.42]} intensity={1.25 + 3.5 * impact} />
              <mesh rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.31 - 0.03 * impact, 0.326, 80]} />
                <meshBasicMaterial color={accent} toneMapped={false} />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh key={side} rotation-x={-Math.PI / 2} position={[side * 0.164, 0, 0.04]} scale={[0.099, 0.158, 1]}>
                  <circleGeometry args={[1, 32]} />
                  <meshBasicMaterial color="#050c18" />
                </mesh>
              ))}
              <group rotation-y={turn}>
                <Stickman role={role} pose={pose} seconds={frame / fps} knotSide={facing === 1 ? -1 : 1} />
                {role === "hero" ? <Book motion={motion} /> : <Phone motion={motion} />}
              </group>
            </group>
          );
        })}
      </ThreeCanvas>
      {cast.map(({ facing, role, accent, habit }) => (
        <div key={role} style={{ position: "absolute", left: 490 - facing * headerOffset - 150, top: headerY, width: 300,
          color: accent, font: `800 60px/61px "${sans}"`, letterSpacing: 3, textAlign: "center" }}>
          {role.toUpperCase()}
          <div style={{ fontSize: 28, lineHeight: "32px", color: "#eff5ff", letterSpacing: 1.5 }}>{habit}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="StickmanStudy" component={Study} width={1080} height={1920} fps={60} durationInFrames={duration} />;
}

registerRoot(Root);
