import React, { useEffect, useState } from "react";
import { CatmullRomCurve3, RepeatWrapping, Shape, Vector3 } from "three";
import { amber, cyan, Glow, paint, pink, sequence, steel } from "./NightMaterials";

type Point = [number, number, number];
const iron = "#162239";

export function Box({ at, size, color = iron }: { at: Point; size: Point; color?: string }) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshPhongMaterial color={color} specular="#7a87a0" shininess={34} />
  </mesh>;
}

export function Pipe({ points, r, color = steel }: { points: Point[]; r: number; color?: string }) {
  const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return <mesh>
    <tubeGeometry args={[path, points.length === 2 ? 2 : 40, r, 14, false]} />
    <meshPhongMaterial color={color} specular="#b9d7ff" shininess={52} />
  </mesh>;
}

export function LightStrip({ at, size, tint }: { at: Point; size: Point; tint: string }) {
  const [x, y, z] = at;
  return <>
    <mesh position={at}><boxGeometry args={size} /><meshBasicMaterial color={tint} toneMapped={false} /></mesh>
    <Glow at={[x, y, z + size[2] * 0.51]} color={tint} w={size[0] + 0.27} h={size[1] + 0.18} opacity={0.58} />
  </>;
}

export function metal() {
  const random = sequence(347);
  const map = paint(512, 128, (ctx) => {
    ctx.fillStyle = "#1c2639";
    ctx.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 5400; i++) {
      ctx.fillStyle = random() > 0.58 ? "#b8e3ff32" : "#06101f5e";
      ctx.fillRect(random() * 512, random() * 128, 0.5 + random() ** 8 * 15, random() * 2);
    }
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = "#c3edff8f";
      ctx.fillRect(random() * 512, random() * 128, 2, 2);
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

export function NightStairs() {
  const [tread] = useState(metal);
  useEffect(() => () => tread.dispose(), [tread]);
  return <group position={[-0.11, 0, -1.56]}>
    {Array.from({ length: 13 }, (_, i) => (
      <group key={i} position={[0, i * 0.154, -0.272 * i]}>
        <mesh position={[0, 0.071, 0]}>
          <boxGeometry args={[1.94, 0.155, 0.28]} />
          <meshPhongMaterial map={tread} bumpMap={tread} bumpScale={0.003} specular="#213553" shininess={58} />
        </mesh>
        <Box at={[0, 0.141, 0.004]} size={[1.97, 0.026, 0.3]} color="#202f49" />
        <Box at={[0.22, 0.079, 0.142]} size={[0.51, 0.062, 0.006]} />
        <LightStrip at={[0.22, 0.079, 0.147]} size={[0.44, 0.014, 0.007]} tint={cyan} />
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.84, 0.079, 0.143]}>
          <sphereGeometry args={[0.013, 8, 6]} /><meshPhongMaterial color="#788196" />
        </mesh>)}
      </group>
    ))}
    {[-1, 1].map((s) => (
      <group key={s} position-x={s * 0.94}>
        {[0, 3, 6, 9, 12].map((k) => (
          <group key={k} position={[0, k * 0.154 + 0.153, -k * 0.272]}>
            <Pipe points={[[0, 0, 0], [0, 0.715, 0]]} r={0.023} />
            <Pipe points={[[0, 0, 0], [0, 0.079, 0]]} r={0.05} />
            <Pipe points={[[0, 0.53, 0], [0, 0.568, 0]]} r={0.031} />
          </group>
        ))}
        <Pipe points={[[0, 0.55, 0], [0, 0.788, 0], [0, 0.89,-0.054], [0, 1.1,-0.41],
          [0, 2.71, -3.26], [0, 2.74, -3.36], [0, 2.74, -3.79]]} r={0.034} color="#475576" />
        <mesh>
          <tubeGeometry args={[new CatmullRomCurve3([new Vector3(0, 0.89, -0.014),
            new Vector3(0, 2.74, -3.27)]), 2, 0.006, 8]} />
          <meshBasicMaterial color={s === -1 ? cyan : pink} toneMapped={false} />
        </mesh>
      </group>
    ))}
  </group>;
}

export function CoachFlowSign() {
  const [face] = useState(() => paint(1536, 320, (ctx) => {
    ctx.fillStyle = "#240b24";
    ctx.fillRect(0, 0, 1536, 320);
    ctx.strokeStyle = ctx.fillStyle = "#ffd8f7";
    ctx.lineWidth = 8;
    ctx.shadowColor = "#ff007c";
    ctx.textAlign = "center";
    ctx.font = "bold 188px sans-serif";
    ctx.beginPath();
    ctx.roundRect(28, 30, 1480, 260, 29);
    for (const blur of [84, 45, 24, 11]) {
      ctx.shadowBlur = blur;
      ctx.stroke();
      ctx.fillText("COACHFLOW", 768, 229, 1340);
    }
  }));
  useEffect(() => () => face.dispose(), [face]);
  return <group position={[-0.047, 2.821, -1.78]} rotation={[0.02, -0.043, -0.011]}>
    <Box at={[0, 0, -0.033]} size={[1.676, 0.327, 0.079]} />
    <mesh position-z={0.009}><planeGeometry args={[1.62, 0.309]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
    <Glow at={[0, 0, 0.012]} w={2.37} h={0.87} color={pink} opacity={0.31} />
    {[-1, 1].map((s) => <group key={s} position-x={s * 0.68}>
      <Pipe points={[[0, 0.16, -0.07], [0, 1.8, -0.07]]} r={0.014} />
      <Box at={[0, 0.18, -0.024]} size={[0.067, 0.095, 0.084]} />
      <mesh position={[0, 0.183, 0.02]}><sphereGeometry args={[0.012, 10, 8]} /><meshPhongMaterial color={steel} /></mesh>
    </group>)}
  </group>;
}

// A decorative silhouette in a wall display, kept separate from the actors.
export function AxeDisplay() {
  const [mark] = useState(() => paint(128, 72, (ctx) => {
    ctx.font = "bold italic 64px sans-serif";
    ctx.fillStyle = amber;
    ctx.fillText("CF", 12, 60);
  }));
  useEffect(() => () => mark.dispose(), [mark]);
  const blade = new Shape();
  blade.moveTo(-0.051, 0.075);
  blade.lineTo(0.052, 0.066);
  blade.quadraticCurveTo(0.027, -0.035, 0.074, -0.102);
  blade.quadraticCurveTo(-0.006, -0.129, -0.113, -0.084);
  blade.quadraticCurveTo(-0.064, -0.035, -0.051, 0.075);
  return <group position={[0.779, 2.53, -2.11]} scale={0.746} rotation-y={-0.16}>
    <Box at={[0, 0, -0.081]} size={[0.595, 0.345, 0.063]} color="#0b172d" />
    <Box at={[0, -0.135, -0.012]} size={[0.596, 0.027, 0.147]} />
    <LightStrip at={[0, 0.138, 0.035]} size={[0.47, 0.011, 0.01]} tint={cyan} />
    {[-0.088, 0.18].map((x) => <Box key={x} at={[x, -0.04, 0.015]} size={[0.017, 0.19, 0.02]} color={steel} />)}
    <group rotation-z={-0.09} position={[0.026, 0.018, 0.045]}>
      <Pipe points={[[-0.21, 0, 0], [0.01, 0.004, 0], [0.217, -0.006, 0]]} r={0.024} color="#793d39" />
      <Pipe points={[[0.111, 0, 0], [0.225,-0.006,0]]} r={0.027} color="#24122d" />
      <Pipe points={[[0.221,-0.006,0], [0.235,-0.006,0]]} r={0.028} color={amber} />
      <group position={[-0.167, 0.006, -0.03]}>
        <mesh>
          <extrudeGeometry args={[blade, { depth: 0.064, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 }]} />
          <meshPhongMaterial color="#558ba6" specular="#8dffff" shininess={13} />
        </mesh>
        <mesh position={[0,0.024,0.071]}>
          <planeGeometry args={[0.081,0.044]} /><meshBasicMaterial map={mark} transparent toneMapped={false} />
        </mesh>
        <mesh position-z={0.07}>
          <tubeGeometry args={[new CatmullRomCurve3([new Vector3(-0.113,-0.084,0),
            new Vector3(-0.018,-0.111,0),new Vector3(0.074,-0.102,0)]), 12, 0.004, 8]} />
          <meshBasicMaterial color={cyan} toneMapped={false} />
        </mesh>
      </group>
    </group>
  </group>;
}
