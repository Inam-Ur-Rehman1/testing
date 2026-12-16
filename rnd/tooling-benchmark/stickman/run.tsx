import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { Stickman } from "./Stickman";
import { cast, headerOffset, headerY } from "./study";
import { runStudy, runFrames } from "./stride";

const tilt = 0.19;
const zoom = 490;
const backdrop = [
  "radial-gradient(ellipse 42% 50% at 23% 50%, #126583, transparent 87%)",
  "radial-gradient(ellipse 40% 50% at 68% 50%, #853b26, transparent 90%)",
  "linear-gradient(#040914, #0d1727)",
].join(",");

function Athlete({ actor, frame }: { actor: typeof cast[number]; frame: number }) {
  const { role, facing, accent } = actor;
  const { pose, distance, planted } = runStudy(frame, facing);
  return (
    <group position-x={-facing * 0.38}>
      <pointLight position={[-facing * 0.54, 1.4, -0.52]} intensity={1.7} color={accent} />
      <pointLight position={[0, 0.17, 0.12]} intensity={0.18} distance={1.12} color={accent} />
      <group rotation-y={facing * 0.41}>
        {/* Tick marks pass at the exact speed of a planted shoe. */}
        {Array.from({ length: 6 }, (_, i) => {
          const z = (i * 0.5 + 1.5 - distance % 3 + 3) % 3 - 1.5;
          const opacity = Math.max(0, 1 - Math.abs(z) / 0.87);
          return (
            <mesh key={i} position={[0, 0.001, z]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[0.32, 0.024]} />
              <meshBasicMaterial color={accent} transparent opacity={opacity * 0.5} toneMapped={false} />
            </mesh>
          );
        })}
        {(["left", "right"] as const).map((side) => {
          const ankle = pose[side].ankle;
          const contact = planted[side];
          return (
            <group key={side} position={[ankle.x, 0.002, ankle.z + 0.05]} rotation-x={-Math.PI / 2}>
              <mesh scale={[0.103, 0.158, 1]}>
                <circleGeometry args={[1, 32]} />
                <meshBasicMaterial color="#01050d" transparent opacity={0.9 - ankle.y * 1.5} />
              </mesh>
              {contact && (
                <mesh scale={[0.109, 0.163, 1]} position-z={0.001}>
                  <ringGeometry args={[0.9, 1, 40]} />
                  <meshBasicMaterial color={accent} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
        <Stickman role={role} pose={pose} seconds={frame / 60} knotSide={facing === 1 ? -1 : 1} />
      </group>
    </group>
  );
}

function RunningStudy() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <ThreeCanvas width={1080} height={1920} orthographic gl={{ antialias: true, alpha: true }}
        camera={{ zoom, position: [50 / zoom, 1 + 8 * Math.sin(tilt), 8 * Math.cos(tilt)], rotation: [-tilt, 0, 0] }}>
        <hemisphereLight args={["#eef8ff", "#728ac7", 1.75]} />
        <directionalLight position={[-3, 5, 4]} intensity={2.5} />
        <directionalLight position={[0, 2, -4]} intensity={3.4} color="#ffe9c3" />
        <mesh position={[0, 0, 4.1]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[14, 12]} />
          <meshLambertMaterial color="#11213a" />
        </mesh>
        {cast.map((actor) => <Athlete key={actor.role} actor={actor} frame={frame} />)}
      </ThreeCanvas>
      {cast.map(({ facing, role, accent }) => (
        <div key={role} style={{ position: "absolute", top: headerY, left: 490 - facing * headerOffset - 150,
          width: 300, textAlign: "center", color: accent, font: `800 60px/61px "${sans}"`, letterSpacing: 3 }}>
          {role.toUpperCase()}
          <div style={{ fontSize: 28, lineHeight: "32px", letterSpacing: 1.5, color: "#f5f8ff" }}>
            {role === "hero" ? "STEADY PACE" : "EARLY SPRINT"}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="RunningStudy" component={RunningStudy} width={1080} height={1920} fps={60} durationInFrames={runFrames} />;
}

registerRoot(Root);
