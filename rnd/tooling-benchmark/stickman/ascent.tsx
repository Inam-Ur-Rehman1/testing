import React, { useEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { NightActor } from "./NightActor";
import { skyline } from "./NightAlley";
import { cyan, pink, Glow, glowMap } from "./NightMaterials";
import { Box, LightStrip, metal, Pipe } from "./NightSet";
import { cameraTilt, climbFrames, climbStudy, rise, run, viewAngle, zoom } from "./climb";

type Motion = ReturnType<typeof climbStudy>;

function Skyline({ travel }: { travel: number }) {
  const [windows] = useState(skyline);
  useEffect(() => () => windows.dispose(), [windows]);
  return <>
    <mesh position={[-0.38 - travel * 0.045, -1.8 - travel * 0.018, -5.3]}>
      <planeGeometry args={[6.3, 6.3]} />
      <meshBasicMaterial map={windows} color="#6584a4" fog={false} toneMapped={false} />
    </mesh>
    <Glow at={[-0.55, 0.18, -3.2]} color="#158dff" w={3.1} h={3.9} opacity={0.23} />
    <Glow at={[0.85, 0.18, -3.3]} color={pink} w={1.8} h={3.4} opacity={0.17} />
    <group position={[-travel * 0.145, -0.72 - travel * 0.082, -2.16]}>
      {[-0.96, 0.21, 1.38].map((x, i) => (
        <group position-x={x} key={x}>
          <Box at={[0,0,0]} size={[0.099,6,0.14]} />
          <Pipe points={[[0.086,-3,0], [0.086,3,0]]} r={0.032} />
          {[-1.2, 0, 1.2, 2.4].map((y) => <group key={y} position-y={y}>
            <Box at={[0.02,0,0]} size={[0.206,0.062,0.17]} />
            <LightStrip at={[-0.041,0.52,0.071]} size={[0.013,0.81,0.012]} tint={i===1 ? pink : cyan} />
          </group>)}
        </group>
      ))}
      <Pipe points={[[-1.4,2.96,0], [-0.28,2.17,0.05], [0.58,2.21,0.08], [1.54,3.2,0]]} r={0.013} />
      <Pipe points={[[-1.4,2.81,0], [-0.28,2.09,0.05], [0.58,2.18,0.08], [1.54,3.12,0]]} r={0.008} />
    </group>
  </>;
}

function Flight({ motion }: { motion: Motion }) {
  const [surface] = useState(metal);
  useEffect(() => () => surface.dispose(), [surface]);
  const { pose, treads, completed } = motion;
  return <>
    {Array.from({ length: 17 }, (_, i) => i - 4).map((n) => {
      const lit = n <= completed + 1;
      const bearing = n === treads.left || n === treads.right;
      return (
        <group key={n} position={[0, n * rise, n * run]}>
          <mesh position-y={-0.088}>
            <boxGeometry args={[0.97, 0.14, run - 0.004]} />
            <meshPhongMaterial map={surface} specular="#597f98" shininess={23} />
          </mesh>
          <Box at={[0,-0.014,0]} size={[1,0.028,run]} color="#364760" />
          <Box at={[0,-0.112,0]} size={[0.955,0.136,run - 0.008]} />
          <Box at={[0,-0.041,-0.117]} size={[0.997,0.026,0.033]} color="#284b6a" />
          <mesh position={[0,-0.003,-0.127]}>
            <boxGeometry args={[0.967,0.008,0.012]} />
            <meshBasicMaterial color={lit ? cyan : "#93205a"} toneMapped={false} />
          </mesh>
          <group position-x={-0.495} rotation-y={-Math.PI / 2}>
            <LightStrip at={[0,-0.072,0]} size={[0.153,0.014,0.01]} tint={lit ? cyan : pink} />
            {[-0.108,0.108].map((x) => <mesh position={[x,-0.072,0]} key={x}>
              <sphereGeometry args={[0.011,8,6]} />
              <meshPhongMaterial color="#91b6d6" />
            </mesh>)}
          </group>
          {bearing && <Glow at={[-0.06,0.016,-0.105]} w={0.48} h={0.11} color={cyan} opacity={0.36} />}
        </group>
      );
    })}
    {[-1,1].map((s) => (
      <Pipe key={s} points={[[s*0.41,-0.868,-run*4],[s*0.41,rise*12-0.252,run*12]]}
        r={0.1} color="#152541" />
    ))}
    <group position-x={0.465}>
      {[-4,-2,0,2,4,6,8,10,12].map((n) => (
        <group key={n} position={[0,n*rise,n*run]}>
          <Pipe points={[[0,0,0],[0,0.675,0]]} r={0.015} />
          <Pipe points={[[0,0,0],[0,0.055,0]]} r={0.031} />
        </group>
      ))}
      <Pipe points={[[0,0.675-4*rise,-4*run],[0,0.675+12*rise,12*run]]} r={0.029} color="#47668a" />
    </group>
    {(["left", "right"] as const).map((side) => {
      const n = treads[side];
      if (n === null) return null;
      const { ankle } = pose[side];
      return <mesh key={side} rotation-x={-Math.PI/2} position={[ankle.x, n*rise+0.002, n*run]}>
        <planeGeometry args={[0.33,0.268]} />
        <meshBasicMaterial color="#010513" map={glowMap()} transparent opacity={0.94} depthWrite={false} />
      </mesh>;
    })}
  </>;
}

function Ascent() {
  const frame = useCurrentFrame();
  const motion = climbStudy(frame);
  const { tracking, progress, pose, completed } = motion;
  return (
    <AbsoluteFill style={{ background: "#090f23" }}>
      <ThreeCanvas width={1080} height={1920} orthographic gl={{ antialias: true }}
        camera={{ zoom, position: [50/zoom, 8*Math.sin(cameraTilt), 8*Math.cos(cameraTilt)], rotation: [-cameraTilt,0,0] }}>
        <fogExp2 attach="fog" args={["#091135",0.042]} />
        <hemisphereLight args={["#adcaff","#3c1a58",1.13]} />
        <directionalLight position={[-2,3,4]} color="#8de8ff" intensity={1.68} />
        <directionalLight position={[1,2,-1]} color={pink} intensity={2.1} />
        <pointLight position={[-0.49,-0.53,0.35]} intensity={0.54} distance={2.3} color={cyan} />
        <Skyline travel={progress} />
        <group rotation-y={viewAngle}>
          <group position={[-tracking.x, -tracking.y, -tracking.z]}>
            <Flight motion={motion} />
            <NightActor hands="fist" role="hero" pose={pose} seconds={frame / 60} />
          </group>
        </group>
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "linear-gradient(#020817ee, #070d21b8 16%, transparent 29%)" }} />
      <div style={{ position: "absolute", width: 680, left: 150, top: 228, color: "#edf9ff", textAlign: "center",
        font: `800 67px/80px "${sans}"`, letterSpacing: 2, textShadow: "0 2px 17px #021129" }}>
        KEEP <span style={{ color: cyan }}>CLIMBING</span>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 16 }}>
          {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ width: 78, height: 9, transform: "skew(-25deg)",
            backgroundColor: i < completed ? cyan : "#506180", boxShadow: i < completed ? "0 0 10px #00edff99" : "none" }} />)}
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="NightClimb" component={Ascent} width={1080} height={1920} fps={60} durationInFrames={climbFrames} />;
}
registerRoot(Root);
