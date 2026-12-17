import React, { useEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { CrateStand, LiftCrate } from "./LiftCrate";
import { liftFrames, liftStudy } from "./lift";
import { NightActor } from "./NightActor";
import { skyline } from "./NightAlley";
import { amber, cyan, Glow, glowMap, pink } from "./NightMaterials";
import { Box, LightStrip, metal, Pipe } from "./NightSet";

function LoadingBay() {
  const [windows] = useState(skyline);
  useEffect(() => () => windows.dispose(), [windows]);
  return <>
    <mesh position={[0, 0.32, -4.7]}>
      <planeGeometry args={[5.8, 5.8]} />
      <meshBasicMaterial map={windows} color="#506997" fog={false} toneMapped={false} />
    </mesh>
    <Glow at={[-0.36, 1.3, -3.3]} color="#176fff" w={2.8} h={3.4} opacity={0.38} />
    <Glow at={[0.79, 0.9, -3.1]} color={pink} w={1.86} h={2.94} opacity={0.24} />
    {[-1, 1].map(s => <group key={s} scale-x={s}>
      <Box at={[0.915, 1.5, -1.52]} size={[0.57, 3.4, 0.43]} />
      <Pipe points={[[0.917, -0.3, -0.96], [0.917, 2.96, -0.96]]} r={0.104} />
      <Pipe points={[[0.732, -0.3, -1.14], [0.732, 2.96, -1.14]]} r={0.047} color="#283450" />
      {[0.125, 1.274, 2.37].map(y => <group key={y}>
        <Box at={[0.87, y, -1.104]} size={[0.437, 0.078, 0.289]} color="#243955" />
        <Pipe points={[[0.917, y - 0.06, -0.96], [0.917, y + 0.06, -0.96]]} r={0.121} color="#456384" />
        <LightStrip at={[0.66, y + 0.55, -1.12]} size={[0.014, 0.752, 0.027]} tint={s < 0 ? cyan : pink} />
      </group>)}
      <group position={[0.555, 1.893, -1.17]} rotation-z={0.76}>
        <Box at={[0, 0, 0]} size={[0.162, 0.639, 0.1]} />
        <LightStrip at={[-0.053, 0.045, 0.052]} size={[0.012, 0.445, 0.01]} tint={s < 0 ? cyan : pink} />
      </group>
      {[0.22, 0.54].map(y => <group key={y}>
        <Pipe points={[[0.3, y, -2.2], [0.65, y, -1.46], [0.804, y, -0.613], [1.22, y, 0.56]]} r={0.019} />
        <Pipe points={[[0.634, -0.14, -1.5], [0.634, y, -1.5]]} r={0.018} />
      </group>)}
    </group>)}
    <Box at={[0, -0.03, -2.37]} size={[1.94, 0.306, 0.12]} />
    <Box at={[0, -0.191, 1.4]} size={[4, 0.162, 9.5]} color="#172039" />
    {[-1.54, -0.83, -0.12, 0.59, 1.30, 2.01, 2.72, 3.43, 4.14, 4.85].map(z =>
      <Box key={z} at={[0, -0.11, z]} size={[3, 0.004, 0.008]} color="#364764" />)}
    {[-1, 1].map(s => <group key={s} rotation-y={s * 0.185}>
      <Box at={[0.474 * s, -0.111, 2.12]} size={[0.033, 0.009, 7.3]} color="#485670" />
      <mesh position={[0.474 * s, -0.104, 2.12]}>
        <boxGeometry args={[0.008, 0.005, 7.3]} />
        <meshBasicMaterial toneMapped={false} color={s < 0 ? cyan : pink} />
      </mesh>
    </group>)}
  </>;
}

function Platform({ hold }: { hold: number }) {
  const [surface] = useState(metal);
  useEffect(() => () => surface.dispose(), [surface]);
  return <group position-z={0.146}>
    <mesh position-y={-0.055}>
      <cylinderGeometry args={[0.556, 0.586, 0.11, 72]} />
      <meshPhongMaterial map={surface} color="#aab7d9" specular="#617c8f" shininess={26} />
    </mesh>
    {[-0.036, -0.084].map(y =>
      <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.557 - y * 0.28, 0.005, 8, 72]} />
        <meshBasicMaterial color={hold > 0.01 ? amber : cyan} toneMapped={false} />
      </mesh>)}
    {Array.from({ length: 32 }, (_, i) =>
      <group key={i} rotation-y={i * Math.PI / 16}>
        <mesh position={[0, 0.001, 0.519]}>
          <boxGeometry args={[i % 4 ? 0.006 : 0.017, 0.003, i % 4 ? 0.029 : 0.05]} />
          <meshBasicMaterial color={i % 4 ? "#5a758e" : amber} />
        </mesh>
      </group>)}
  </group>;
}

function Cargo() {
  const frame = useCurrentFrame();
  const motion = liftStudy(frame);
  const { pose, x, y, yaw, tilt, zoom, completed, hold } = motion;
  const dx = (540 - x) / zoom;
  const dy = (y - 960) / 536;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return <AbsoluteFill style={{ background: "#071027" }}>
    <ThreeCanvas width={1080} height={1920} orthographic gl={{ antialias: true }}
      camera={{ zoom: 536, position: [(540 - x) / 536, 8 * s + dy * c, 8 * c - dy * s], rotation: [-tilt, 0, 0] }}>
      <fogExp2 attach="fog" args={["#080f2b", 0.041]} />
      <hemisphereLight args={["#cdd9fe", "#421e4c", 1.2]} />
      <directionalLight position={[-2, 4, 3]} color="#93d8ff" intensity={1.92} />
      <directionalLight position={[2, 2, -3]} color={pink} intensity={2.12} />
      <pointLight position={[-0.7, 0.69, 0.67]} color={cyan} intensity={0.64} distance={1.77} />
      <pointLight position={[0.83, 0.53, 0.38]} color={pink} intensity={0.62} distance={1.88} />
      <group scale={zoom / 536}>
        <group position-x={dx}><LoadingBay /></group>
        <group rotation-y={yaw}>
          <Platform hold={hold} />
          <CrateStand motion={motion} />
          <LiftCrate motion={motion} />
          <NightActor pose={pose} role="hero" hands="fist" seconds={frame * Math.PI / 180} />
          {[pose.left, pose.right].map(({ ankle }, i) =>
            <mesh key={i} rotation-x={-Math.PI / 2} position={[ankle.x * 1.05, 0.002, ankle.z + 0.047]}>
              <planeGeometry args={[0.262, 0.409]} />
              <meshBasicMaterial map={glowMap()} color="#00000a" transparent depthWrite={false} />
            </mesh>)}
        </group>
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#03081af2, #040d21ca 17%, transparent 28%, transparent 78%, #040817ee)" }} />
    <div style={{ position: "absolute", top: 226, left: 136, width: 708, textAlign: "center",
      color: "#eff7ff", font: `900 72px/92px "${sans}"`, letterSpacing: 1, textShadow: "0 3px 14px #010515" }}>
      ONE MORE <span style={{ color: cyan }}>REP</span>
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 12 }}>
        {[0, 1].map(i => <div key={i} style={{ width: 254, height: 10, transform: "skew(-28deg)",
          background: completed > i ? amber : "#52617c", boxShadow: completed > i ? "0 0 12px #ffbd4caa" : "none" }} />)}
      </div>
    </div>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightLift" component={Cargo} width={1080} height={1920} fps={60} durationInFrames={liftFrames} />;
}
registerRoot(Root);
