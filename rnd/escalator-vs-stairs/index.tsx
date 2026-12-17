import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { Quaternion, Vector3, type OrthographicCamera } from "three";
import { Stickman } from "../tooling-benchmark/stickman/Stickman";
import { ANKLE_HEIGHT, type Pose } from "../tooling-benchmark/stickman/rig";
import {
  beltProgress, clamp01, ease, ESCALATOR_FPS, ESCALATOR_FRAMES, heightAt, HERO_ARRIVAL,
  progress, RISE, STEP_COUNT, TALENT_ARRIVAL, TREAD,
} from "../../src/templates/race/escalatorTiming";

type Point = [number, number, number];
const GOLD = "#ffc364";
const TEAL = "#7ee9ea";
const HERO_X = -0.93;
const TALENT_X = 0.93;
const WIDTH = 1.49;
const SUMMIT_Z = STEP_COUNT * TREAD;
const SUMMIT_Y = STEP_COUNT * RISE;
const UP = new Vector3(0, 1, 0);

function Box({ p, size, color, light = 0 }: {
  p: Point; size: Point; color: string; light?: number;
}) {
  return <mesh position={p}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.68} emissive={color} emissiveIntensity={light} />
  </mesh>;
}

function Rail({ a, b, radius, color }: { a: Point; b: Point; radius: number; color: string }) {
  const direction = new Vector3(...b).sub(new Vector3(...a));
  const length = direction.length();
  const center = new Vector3(...a).lerp(new Vector3(...b), 0.5);
  return <mesh position={center} quaternion={new Quaternion().setFromUnitVectors(UP, direction.normalize())}>
    <cylinderGeometry args={[radius, radius, length, 8]} />
    <meshStandardMaterial color={color} roughness={0.32} metalness={0.53} />
  </mesh>;
}

function Stairs() {
  return <group>
    {Array.from({ length: STEP_COUNT }, (_, i) => {
      const y = heightAt(i);
      return <React.Fragment key={i}>
        <Box p={[HERO_X, (y - 0.35) / 2, i * TREAD]} size={[WIDTH, y + 0.35, TREAD + 0.005]} color="#5c484a" />
        <Box p={[HERO_X, y - 0.023, i * TREAD]} size={[WIDTH, 0.046, TREAD - 0.008]} color="#c49465" />
        <Box p={[HERO_X, y + 0.001, i * TREAD - TREAD / 2 + 0.029]} size={[WIDTH - 0.17, 0.012, 0.033]} color={GOLD} light={0.6} />
      </React.Fragment>;
    })}
  </group>;
}

function Escalator({ t }: { t: number }) {
  const fractional = (t * STEP_COUNT / TALENT_ARRIVAL) % 1;
  return <group>
    {Array.from({ length: STEP_COUNT + 4 }, (_, i) => {
      const step = i - 2 + fractional;
      const top = heightAt(step);
      return <React.Fragment key={i}>
        <Box p={[TALENT_X, top - 0.082, step * TREAD]} size={[WIDTH - 0.12, 0.164, TREAD - 0.013]} color="#465d66" />
        <Box p={[TALENT_X, top - 0.011, step * TREAD - TREAD / 2 + 0.026]} size={[WIDTH - 0.19, 0.022, 0.025]} color="#9caab0" />
        {[-0.49, -0.25, 0, 0.25, 0.49].map((rib) =>
          <Box key={rib} p={[TALENT_X + rib, top + 0.002, step * TREAD + 0.009]} size={[0.014, 0.012, TREAD - 0.08]} color="#29373e" />
        )}
      </React.Fragment>;
    })}
    {[-1, 1].map((side) => {
      const x = TALENT_X + side * WIDTH * 0.5;
      return <React.Fragment key={side}>
        <Rail a={[x, 0.135, -0.47]} b={[x, SUMMIT_Y + 0.13, SUMMIT_Z + 0.02]} radius={0.075} color="#253340" />
        <Rail a={[x, 0.83, -0.47]} b={[x, SUMMIT_Y + 0.83, SUMMIT_Z + 0.02]} radius={0.061} color="#769697" />
        {[0, 4, 8, 12, 16, 18].map((i) =>
          <Rail key={i} a={[x, heightAt(i), i * TREAD]} b={[x, heightAt(i) + 0.82, i * TREAD]} radius={0.027} color="#6d868f" />
        )}
      </React.Fragment>;
    })}
    <Box p={[TALENT_X, 0.012, -0.62]} size={[1.22, 0.025, 0.32]} color="#357f7c" light={0.26} />
  </group>;
}

function Landing() {
  return <group>
    <Box p={[0, -0.32, 2.3]} size={[32, 0.6, 40]} color="#141d28" />
    <Box p={[0, -0.12, -0.98]} size={[3.88, 0.24, 2.32]} color="#3c4b51" />
    <Box p={[0, SUMMIT_Y - 0.34, SUMMIT_Z + 0.95]} size={[3.82, 0.68, 2.52]} color="#50525b" />
    <Box p={[0, SUMMIT_Y - 0.018, SUMMIT_Z + 0.90]} size={[3.72, 0.036, 2.29]} color="#9b895f" />
    <Box p={[0, SUMMIT_Y + 0.002, SUMMIT_Z + 0.43]} size={[3.60, 0.012, 0.052]} color={GOLD} light={0.45} />
    <Box p={[0, SUMMIT_Y + 2.65, SUMMIT_Z + 0.85]} size={[1.64, 0.16, 0.24]} color="#e8c889" light={0.8} />
    <pointLight position={[0, SUMMIT_Y + 2.51, SUMMIT_Z + 0.64]} color="#ffd494" intensity={22} />
    <mesh position={[0, SUMMIT_Y + 1.3, SUMMIT_Z + 0.71]}>
      <cylinderGeometry args={[0.24, 1.39, 2.55, 32, 1, true]} />
      <meshBasicMaterial color="#fbdba3" transparent opacity={0.065} depthWrite={false} />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <Box key={i} p={[5.7, 1.83, -3.4 + i * 2.05]} size={[0.11, 4.5, 0.12]} color={i % 2 ? "#283542" : "#3d4454"} />
    ))}
  </group>;
}

function FeetShadow({ foot, t }: { foot: Point; t: number }) {
  return <mesh position={[foot[0], foot[1] + 0.011, foot[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.29, 0.3, 1]}>
    <circleGeometry args={[1, 24]} /><meshBasicMaterial color="#111621" transparent opacity={0.22 + 0.02 * Math.sin(t)} depthWrite={false} />
  </mesh>;
}

function walker(t: number): { z: number; y: number; pose: Pose } {
  const p = progress(t);
  const step = Math.floor(p + 1e-8);
  const phase = p - step;
  const y = heightAt(p);
  const z = p * TREAD + 0.12 * ease((t - HERO_ARRIVAL) / 0.55);
  const settle = ease((t - HERO_ARRIVAL) / 0.7);
  const lean = 0.19 - settle * 0.16;
  const blink = Math.max(0, 1 - Math.abs(t % 3.6 - 2.2) * 22);
  const targets = (sign: number) => {
    const plant = (sign === 1) === (step % 2 === 0);
    const swing = ease(phase);
    const previous = step - 1;
    const next = step + 1;
    const footStep = plant ? step : previous + 2 * swing;
    const footY = plant ? heightAt(step)
      : heightAt(previous) + (heightAt(next) - heightAt(previous)) * swing + 0.21 * Math.sin(Math.PI * swing);
    const atTop = settle * (plant ? 0.12 : 1);
    const ankle = new Vector3(sign * 0.14,
      footY + (SUMMIT_Y - footY) * atTop - y + ANKLE_HEIGHT,
      footStep * TREAD + (SUMMIT_Z + 0.22 - footStep * TREAD) * atTop - z);
    const arm = Math.cos(p * Math.PI) * sign;
    return {
      ankle,
      hand: new Vector3(sign * 0.26, 0.98 + 0.105 * arm * (1 - settle), 0.13 + 0.27 * arm * (1 - settle)),
      kneePole: new Vector3(sign * 0.1, 0.1, 1),
    };
  };
  return { z, y, pose: {
    hip: new Vector3(0, 0.85 + 0.033 * Math.sin(Math.PI * clamp01(phase)), 0),
    lean, left: targets(1), right: targets(-1),
    headYaw: -0.23 * settle, headPitch: -0.17 + 0.11 * settle, blink,
    browAngle: 0.25 * (1 - settle),
  } };
}

function rider(t: number): { z: number; y: number; pose: Pose } {
  const ride = beltProgress(t);
  const y = heightAt(ride);
  const stop = ease((t - TALENT_ARRIVAL) / 0.61);
  const z = ride * TREAD + 0.16 * stop;
  return { z, y, pose: {
    hip: new Vector3(0, 0.88, 0), lean: 0.025,
    left: { ankle: new Vector3(0.13, ANKLE_HEIGHT, 0.055), hand: new Vector3(0.26, 0.94, 0.06) },
    right: { ankle: new Vector3(-0.12, ANKLE_HEIGHT, -0.049), hand: new Vector3(-0.26, 0.94, 0.08) },
    headYaw: -0.47 * ease((t - 11) / 3.7),
    headPitch: 0.01 - 0.15 * ease((t - 14.7) / 2.5),
    blink: Math.max(0, 1 - Math.abs(t % 4.1 - 1.4) * 23),
    browAngle: 0.09,
  } };
}

function Shot({ t }: { t: number }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera;
  const center = (progress(t) + beltProgress(t)) * 0.5;
  const targetY = 1.12 + heightAt(center);
  const targetZ = 0.85 + center * TREAD;
  const reveal = ease(t / 4.4);
  const summit = ease((t - 15) / 5.2);
  camera.position.set(-7.7 + summit * 1.14, targetY + 5.12 - 0.46 * summit,
    targetZ - 6.09 + 3.37 * summit);
  camera.lookAt(0.04, targetY, targetZ);
  camera.zoom = 1.18 - reveal * 0.13 + summit * 0.13;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return null;
}

function Story() {
  const { width, height } = useVideoConfig();
  const t = useCurrentFrame() / ESCALATOR_FPS;
  const hero = walker(t);
  const talent = rider(t);
  const label = t < 4 ? "TWO WAYS UP" : t >= 19.33 ? "EVERY STEP COUNTS" : "";
  return <AbsoluteFill>
    <ThreeCanvas orthographic width={width} height={height}
      camera={{ left: -2.91, right: 2.91, top: 5.173, bottom: -5.173, near: 0.1, far: 67 }}
      gl={{ antialias: false }}>
      <Shot t={t} />
      <color attach="background" args={["#152136"]} />
      <fog attach="fog" args={["#152136", 15, 45]} />
      <ambientLight intensity={0.84} color="#d3e8ff" />
      <directionalLight color="#a6deff" position={[-5, 7, -4]} intensity={2.15} />
      <directionalLight color="#ffc189" position={[4, 4, 10]} intensity={1.4} />
      <pointLight color="#ffd0a4" position={[TALENT_X + 0.9, talent.y + 2.1, talent.z - 1.35]} intensity={24} />
      <Landing />
      <Stairs />
      <Escalator t={t} />
      <FeetShadow foot={[HERO_X, heightAt(Math.floor(progress(t))), hero.z]} t={t} />
      <FeetShadow foot={[TALENT_X, talent.y, talent.z]} t={t} />
      <group position={[HERO_X, hero.y, hero.z]}>
        <Stickman role="hero" pose={hero.pose} seconds={t} knotSide={1} />
      </group>
      <group position={[TALENT_X, talent.y, talent.z]}>
        <Stickman role="rival" pose={talent.pose} seconds={t} knotSide={-1} />
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 47%, transparent 38%, #07101ec2 100%)" }} />
    {label && <div style={{ position: "absolute", top: 245, left: 128, width: 710, padding: "16px 0", textAlign: "center",
      font: "900 48px Arial, sans-serif", letterSpacing: 2, background: "#132031ed", border: "2px solid #c6a373",
      borderRadius: 18, color: label === "TWO WAYS UP" ? "#fff0d1" : TEAL }}>{label}</div>}
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="escalator-vs-stairs-3d" component={Story} width={1080} height={1920}
    fps={ESCALATOR_FPS} durationInFrames={ESCALATOR_FRAMES} />;
}
registerRoot(Root);
