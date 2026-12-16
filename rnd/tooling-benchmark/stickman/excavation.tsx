import React, { useEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { NightActor } from "./NightActor";
import { amber, cyan, Glow, glowMap, paint, pink, sequence } from "./NightMaterials";
import { Box, LightStrip, Pipe } from "./NightSet";
import { DigShovel } from "./DigShovel";
import { digFrames, digSoil, digStudy, scoopSeconds, view } from "./dig";
import { sans } from "../../../src/fonts";

function Tunnel() {
  return <>
    <Box at={[0, 1.3, -3.8]} size={[4, 3.6, 0.1]} color="#101528" />
    {[0.76, 0.94, 1.12, 1.30, 1.48, 1.66, 1.84, 2.02].map(y =>
      <Box key={y} at={[0, y, -3.71]} size={[2.5, 0.153, 0.032]} color="#202e44" />)}
    <Glow at={[-0.3, 0.9, -2.74]} color="#146aff" w={3.6} h={3.8} opacity={0.41} />
    <Glow at={[0.89, 1.12, -2.75]} color={pink} w={1.7} h={2.8} opacity={0.34} />
    {[-1, 1].map(s => <group key={s} scale-x={s}>
      <Box at={[0.99, 1.5, -1.3]} size={[0.32, 3.7, 1.2]} color="#192944" />
      <Pipe points={[[0.985, -0.11, -0.59], [0.985, 2.68, -0.59]]} r={0.127} />
      {[0.32, 1.26, 2.24].map(y =>
        <Pipe key={y} points={[[0.985, y, -0.59], [0.985, y + 0.086, -0.59]]} r={0.153} color="#43506a" />)}
      <LightStrip at={[0.811, 1.44, -1]} size={[0.017, 2.16, 0.021]} tint={s < 0 ? cyan : pink} />
      <Pipe points={[[0.718, 0, -1.81], [0.711, 1.61, -1.81], [0.482, 2, -1.81], [0, 2.1, -1.81]]} r={0.068} />
      {[0.46, 0.57].map(x => <Pipe key={x} points={[[x, 0, -2.28], [x, 1.81, -2.28]]} r={0.03} />)}
      <LightStrip at={[0.513, 1.45, -2.21]} size={[0.012, 0.6, 0.016]} tint={s < 0 ? cyan : pink} />
    </group>)}
    {[0, 0.056].map(y => <Pipe key={y} r={0.012} color="#131b31"
      points={[[-1.3, 3.1, -1.6], [-0.48, 2.37 + y, -1.52], [0.51, 2.35, -1.62], [1.41, 3.6, -1.63]]} />)}
    <Box at={[0, 0.16, -1.46]} size={[2.2, 0.27, 0.1]} />
    <LightStrip at={[0, 0.272, -1.395]} size={[2.15, 0.01, 0.014]} tint={cyan} />
  </>;
}

function earth() {
  const random = sequence(772);
  return paint(1024, 1024, ctx => {
    ctx.fillStyle = "#392c37";
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 47000; i++) {
      const r = 1 + 9 * random() ** 6;
      ctx.fillStyle = ["#dd926544", "#17132498", "#bd796344", "#69455e99"][i % 4];
      ctx.fillRect(random() * 1024, random() * 1024, r, r * 0.65);
    }
  });
}

function Ground() {
  const [texture] = useState(earth);
  useEffect(() => () => texture.dispose(), [texture]);
  return <>
    <mesh position={[0, -0.56, -1.32]}>
      <boxGeometry args={[4.4, 1.12, 4.14]} />
      <meshPhongMaterial map={texture} bumpMap={texture} bumpScale={0.009} shininess={7} specular="#443450" />
    </mesh>
    {Array.from({ length: 30 }, (_, i) => {
      const a = i * 2.4;
      const x = -1.26 + i * 0.087;
      const r = 0.042 + 0.062 * Math.cos(2 * a) ** 2;
      return <mesh key={i} position={[x, -0.034, 0.67 + 0.064 * Math.sin(a)]} rotation={[a, 0.41, 0.1]} scale={[1.34, 0.68, 1]}>
        <dodecahedronGeometry args={[r, 0]} />
        <meshPhongMaterial color={i % 2 ? "#5a3c42" : "#432f42"} flatShading />
      </mesh>;
    })}
  </>;
}

function Excavation() {
  const frame = useCurrentFrame();
  const motion = digStudy(frame);
  const soil = digSoil(frame / (60 * scoopSeconds));
  const { tilt, zoom, x, y, yaw } = view;
  const dx = (540 - x) / zoom;
  const dy = (y - 960) / zoom;
  const s = Math.sin(tilt);
  const c = Math.cos(tilt);
  return <AbsoluteFill style={{ background: "#070c1c" }}>
    <ThreeCanvas width={1080} height={1920} orthographic gl={{ antialias: true }}
      camera={{ zoom, position: [dx, 8 * s + dy * c, 8 * c - dy * s], rotation: [-tilt, 0, 0] }}>
      <fogExp2 attach="fog" args={["#091231", 0.048]} />
      <hemisphereLight args={["#bacdec", "#4a1a42", 1.21]} />
      <directionalLight position={[-3, 4, 4]} color="#a2d9ff" intensity={1.55} />
      <directionalLight position={[2, 1, -2]} color={pink} intensity={2.35} />
      <pointLight position={[0.816, 0.83, 0.26]} color="#ffac53" intensity={0.96} distance={1.48} />
      <pointLight position={[-0.62, 0.68, 0.3]} color={cyan} intensity={0.86} distance={1.7} />
      <group position-x={dx}><Tunnel /><Ground /></group>
      <group rotation-y={yaw}>
        <NightActor pose={motion.pose} role="hero" hands="fist" seconds={frame / 60} />
        <DigShovel motion={motion} />
        <mesh rotation-x={-Math.PI / 2} position={[0.081, 0.003, 0.932]}>
          <planeGeometry args={[0.6, 0.59]} />
          <meshBasicMaterial color="#090511" map={glowMap()} depthWrite={false} transparent opacity={0.97} />
        </mesh>
        {[motion.pose.left, motion.pose.right].map(({ ankle }, i) =>
          <mesh key={i} rotation-x={-Math.PI / 2} position={[ankle.x, 0.002, ankle.z + 0.047]}>
            <planeGeometry args={[0.32, 0.49]} />
            <meshBasicMaterial color="#060419" map={glowMap()} depthWrite={false} transparent opacity={0.92} />
          </mesh>)}
        {soil.map(({ pos, spin, radius }, i) =>
          <mesh key={i} position={pos} rotation={[spin + i, 0.72 * i, -spin]} scale={[1.13, 0.91, 1.07]}>
            <dodecahedronGeometry args={[radius, 0]} />
            <meshPhongMaterial color={["#d58947", "#ae7044", "#a26232", "#854827"][i % 4]} flatShading />
          </mesh>)}
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#030919f5, #040e21cf 17%, transparent 31%, transparent 73%, #050817f8 99%)" }} />
    <div style={{ position: "absolute", top: 226, left: 132, width: 716, textAlign: "center",
      color: "#f5f5ff", font: `900 79px/94px "${sans}"`, letterSpacing: 2, textShadow: "0 4px 16px #030616" }}>
      DIG <span style={{ color: cyan }}>DEEPER</span>
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 11 }}>
        {[0, 1].map(i => {
          const count = soil.length / 2;
          const landed = soil.slice(i * count, (i + 1) * count).every(clod => clod.landed);
          return <div key={i} style={{ width: 238, height: 10, transform: "skew(-27deg)",
            backgroundColor: landed ? amber : "#52617f", boxShadow: landed ? "0 0 12px #ffcc569b" : "none" }} />;
        })}
      </div>
    </div>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightDig" component={Excavation} width={1080} height={1920} fps={60} durationInFrames={digFrames} />;
}
registerRoot(Root);
