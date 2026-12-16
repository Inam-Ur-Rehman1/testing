import React, { useEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { NightActor } from "./NightActor";
import { skyline } from "./NightAlley";
import { amber, cyan, Glow, pink } from "./NightMaterials";
import { Box, LightStrip, Pipe } from "./NightSet";
import { ResistanceStation } from "./ResistanceStation";
import { floorY, originX, resistanceFrames, resistanceStudy, scale, tilt, yaw } from "./pushPull";

function Rooftop() {
  const [windows] = useState(skyline);
  useEffect(() => () => windows.dispose(), [windows]);
  return <>
    <mesh position={[-0.4, 0.25, -4.6]}>
      <planeGeometry args={[6.8, 6.8]} />
      <meshBasicMaterial map={windows} color="#68799a" fog={false} toneMapped={false} />
    </mesh>
    <Glow at={[-0.48, 1.1, -2.6]} color="#127aff" w={2.78} h={4.4} opacity={0.31} />
    <Glow at={[0.94, 0.95, -2.5]} color={pink} w={2.1} h={3.12} opacity={0.22} />
    {[-1, 1].map(s => <group key={s} position={[s * 0.954, 0, -1.7]}>
      <Box at={[0, 1.6, 0]} size={[0.177, 3.6, 0.14]} />
      <Pipe points={[[s * 0.125, -0.15, 0], [s * 0.125, 3.5, 0]]} r={0.09} />
      {[0.24, 1.34, 2.44].map(y => <group key={y} position-y={y}>
        <Box at={[s * 0.042, 0, 0]} size={[0.362, 0.077, 0.274]} />
        <LightStrip at={[-s * 0.056, 0.55, 0.076]} size={[0.016, 0.86, 0.012]} tint={s < 0 ? cyan : pink} />
      </group>)}
    </group>)}
    {[0, 0.055].map(y =>
      <Pipe key={y} points={[[-1.5, 3.2, -1.7], [-0.7, 2.46 + y, -1.61], [0.11, 2.73, -1.6], [1.2, 3.3, -1.71]]} r={0.009} />)}
    <Box at={[0, -0.216, 1.5]} size={[4.6, 0.196, 10]} color="#0b1326" />
    {[-1.26, -0.92, -0.58, -0.24, 0.1, 0.44, 0.78, 1.12].map(x =>
      <Box key={x} at={[x, -0.116, 1.5]} size={[0.006, 0.004, 10]} color="#293854" />)}
    {[-1.6, -0.9, -0.2, 0.5, 1.2, 1.9, 2.6, 3.3, 4, 4.7].map(z =>
      <Box key={z} at={[0, -0.116, z]} size={[3.6, 0.004, 0.006]} color="#31415b" />)}
    <Glow at={[0.18, -0.07, 0.73]} color={cyan} w={1.48} h={0.27} opacity={0.22} />
    <Glow at={[0.66, -0.04, 1.07]} color={pink} w={1.09} h={0.33} opacity={0.21} />
    <Pipe points={[[-1.6, 0.08, -1.5], [1.6, 0.08, -1.5]]} r={0.044} />
    <LightStrip at={[0, 0.078, -1.445]} size={[3.2, 0.009, 0.01]} tint={cyan} />
  </>;
}

function Resistance() {
  const frame = useCurrentFrame();
  const motion = resistanceStudy(frame);
  const { pose, pushing } = motion;
  const offset = (floorY - 960) / scale;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return <AbsoluteFill style={{ background: "#070f24" }}>
    <ThreeCanvas width={1080} height={1920} orthographic gl={{ antialias: true }}
      camera={{ zoom: scale, position: [(540 - originX) / scale, 8 * s + offset * c, 8 * c - offset * s],
        rotation: [-tilt, 0, 0] }}>
      <fogExp2 attach="fog" args={["#0b1131", 0.039]} />
      <hemisphereLight args={["#adcaff", "#3c1a58", 1.12]} />
      <directionalLight position={[-2, 3, 4]} color="#89cdff" intensity={1.6} />
      <directionalLight position={[1, 2, -2]} color={pink} intensity={2} />
      <pointLight position={[-0.54, 0.22, 0.52]} intensity={0.41} distance={1.8} color={cyan} />
      <pointLight position={[0.92, 0.17, -0.4]} intensity={0.39} distance={1.6} color={pink} />
      <group position-x={(540 - originX) / scale}><Rooftop /></group>
      <group rotation-y={yaw}>
        <ResistanceStation motion={motion} />
        {/* Sync four headband waves to the two repetitions. */}
        <NightActor role="hero" pose={pose} seconds={frame * Math.PI / 180} hands="fist" />
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#020717f5, #070d21c4 17%, transparent 29%, transparent 78%, #030717b0)" }} />
    <div style={{ position: "absolute", top: 230, left: 160, width: 660, display: "flex", justifyContent: "center",
      alignItems: "center", gap: 36, font: `900 85px/100px "${sans}"`, letterSpacing: 1 }}>
      {["PUSH", "PULL"].map((word, i) => {
        const active = pushing === (i === 0);
        const accent = i ? amber : cyan;
        return <div key={word} style={{ width: 260, textAlign: "center",
          color: active ? accent : "#899bb6", textShadow: active ? "0 0 25px " + accent + "55" : "none" }}>
          {word}
          <div style={{ height: 9, marginTop: 4, transform: "skew(-28deg)", background: active ? accent : "#354664" }} />
        </div>;
      })}
    </div>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightResistance" component={Resistance} width={1080} height={1920} fps={60}
    durationInFrames={resistanceFrames} />;
}
registerRoot(Root);
