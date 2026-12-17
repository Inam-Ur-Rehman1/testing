import React, { useEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { CatmullRomCurve3, TubeGeometry, Vector3, type OrthographicCamera } from "three";
import { NightActor } from "../tooling-benchmark/stickman/NightActor";
import { ANKLE_HEIGHT, solve, type Pose } from "../tooling-benchmark/stickman/rig";
import { rise, run, stairClimb } from "../tooling-benchmark/stickman/climb";
import {
  CLIMB_END, CLIMB_START, DROP_ROPE_FPS, DROP_ROPE_FRAMES,
  mix, OPEN_HANDS, pull, ramp, SETTLE,
} from "../../src/templates/race/dropRopeTiming";

type Point = [number, number, number];
type Actor = { x: number; yaw: number; pose: Pose };
const vec = (x: number, y: number, z: number) => new Vector3(x, y, z);
const Y_AXIS = vec(0, 1, 0);
const STAIR_X = -2.94;
const START_YAW = Math.PI / 2;
const STAIRS_YAW = -Math.PI / 2;
const GOLD = "#f6bb6c";
const CYAN = "#72e5e3";
const FIRST_TREAD_APPROACH = 44.7;
const FALL_CATCH = 41.08;

function Block({ p, size, color, emissive = 0 }: {
  p: Point; size: Point; color: string; emissive?: number;
}) {
  return <mesh position={p}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.73} emissive={color} emissiveIntensity={emissive} />
  </mesh>;
}

function Set() {
  return <>
    <Block p={[-0.95, -0.16, 0.85]} size={[22, 0.32, 22]} color="#3b414c" />
    <Block p={[-0.94, 1.85, -2.48]} size={[13.8, 3.7, 0.35]} color="#29384a" />
    {Array.from({ length: 10 }, (_, i) =>
      <Block key={i} p={[-7 + i * 1.35, 1.45, -2.283]} size={[0.065, 2.9, 0.051]} color="#475665" />)}
    <Block p={[0, 0.002, 0.12]} size={[0.04, 0.004, 2.0]} color="#ce9e61" emissive={0.17} />
    <Block p={[4.41, 0.3, -0.95]} size={[0.31, 0.6, 2.0]} color="#4a5560" />
    <Block p={[2.18, 2.4, -2.26]} size={[1.12, 0.07, 0.047]} color="#ffa56b" emissive={0.95} />
    <Block p={[-1.6, 2.4, -2.26]} size={[1.12, 0.07, 0.047]} color="#65d9eb" emissive={0.77} />
    <group position={[STAIR_X, 0, 0]} rotation-y={STAIRS_YAW}>
      {Array.from({ length: 8 }, (_, i) => (
        <React.Fragment key={i}>
          <Block p={[0, (i * rise - 0.22) / 2, i * run]} size={[1.38, i * rise + 0.22, run + 0.003]} color="#6b6762" />
          <Block p={[0, i * rise + 0.002, i * run - 0.112]} size={[1.22, 0.009, 0.028]} color={GOLD} emissive={0.65} />
        </React.Fragment>
      ))}
      <Block p={[0, (7 * rise - 0.22) / 2, 8.85 * run]} size={[1.4, 7 * rise + 0.22, 2.72 * run]} color="#716d63" />
      <Block p={[0, 2.78, 7.9 * run]} size={[1.06, 0.078, 0.18]} color="#ffd189" emissive={0.8} />
      <pointLight position={[0, 2.58, 7.9 * run]} color="#ffd092" intensity={10} />
    </group>
  </>;
}

function stance(t: number, hero: boolean): Actor {
  const force = pull(t);
  const give = ramp(t, 3, 19.6);
  const calm = ramp(t, 20.2, 37.3);
  const letGo = ramp(t, OPEN_HANDS - 0.16, OPEN_HANDS + 0.19);
  const giveWay = ramp(t, OPEN_HANDS + 0.04, SETTLE);
  const sit = hero ? 0 : giveWay;
  const flat = sit * ramp(t, OPEN_HANDS + 0.19, FALL_CATCH) * (1 - ramp(t, 41.25, 43.15));
  const away = hero ? ramp(t, 42.3, CLIMB_START) : 0;
  const x = hero ? mix(-1.55 + 0.42 * give + 0.19 * force * (1 - letGo), STAIR_X, away)
    : 1.45 + 0.14 * give + 0.11 * force + 0.58 * giveWay;
  const yaw = hero ? mix(START_YAW, STAIRS_YAW, ramp(t, 42.12, 42.85)) : -START_YAW;
  const breath = Math.sin(t * (hero ? 3.4 : 4.4)) * 0.016;
  const walk = hero ? ramp(t, 42.37, 42.65) * (1 - ramp(t, 44.9, CLIMB_START)) : 0;
  const lean = hero ? (-0.28 - 0.11 * force) * (1 - 0.9 * calm) * (1 - letGo) + 0.11 * walk
    : mix(mix(-0.25 - calm * 0.31 - force * 0.09, -0.48, sit), -1.5, flat);
  const gripDepth = hero ? 0.41 + 0.095 * force : 0.47 + 0.06 * force;
  const hip = vec(0, 0.83 + breath + 0.06 * calm * (hero ? 1 : 0) - 0.58 * sit - 0.035 * flat, -0.065 * force);
  const limb = (sign: number) => {
    const cycle = Math.sin((t - 42.4) * Math.PI * 3.2 + (sign === 1 ? 0 : Math.PI));
    const airborne = Math.max(0, cycle) * walk;
    const armOpen = hero ? letGo : 0;
    const skid = hero && sign === 1 ? 0.15 * force * (1 - calm) : 0;
    return {
      hand: vec(sign * mix(0.05, 0.21, armOpen),
        mix(1.06 - 0.05 * force - sit * 0.51, 0.89 + 0.055 * cycle * walk, armOpen),
        mix(gripDepth + (sign > 0 ? 0.02 : -0.115), 0.045 - 0.15 * cycle * walk, armOpen)),
      ankle: vec(sign * (0.14 + 0.05 * sit), ANKLE_HEIGHT + airborne * 0.13,
        sign * 0.17 * (1 - walk) + 0.4 * sit + cycle * 0.23 * walk + skid),
      kneePole: vec(sign * 0.12, 0.05, 1),
      elbowPole: vec(sign * 0.45, -0.5, -1),
    };
  };
  let pose: Pose = {
    hip, lean, left: limb(1), right: limb(-1),
    headPitch: hero ? 0.11 * (1 - calm) + 0.32 * ramp(t, 20, 22) * (1 - ramp(t, 25, 29))
      : -0.04 + 0.19 * sit,
    headYaw: hero ? -0.28 * ramp(t, 53.4, 55.2) : 0.12 * sit,
    blink: Math.max(0, 1 - Math.abs(t % 4.4 - 2.1) * 20),
    browAngle: hero ? 0.28 * (1 - letGo) : 0.32 * (1 - sit),
  };
  if (hero && t >= FIRST_TREAD_APPROACH) {
    const stride = Math.max(0, Math.min(6, 6 * (t - CLIMB_START) / (CLIMB_END - CLIMB_START)));
    const climb = stairClimb(stride, { effort: 0.15 * (1 - ramp(t, 51, CLIMB_END)) }).pose;
    const blend = ramp(t, FIRST_TREAD_APPROACH, CLIMB_START);
    const entryLift = ramp(t, FIRST_TREAD_APPROACH, 45.0);
    climb.headYaw = -0.59 * ramp(t, 53.1, 55.1);
    climb.browAngle = 0.1;
    if (blend < 1) {
      const blendLimb = (start: Pose["left"], end: Pose["left"], lift: number) => {
        const ankle = start.ankle.clone().lerp(end.ankle, blend);
        ankle.y = mix(start.ankle.y, end.ankle.y, lift);
        return { ...end, ankle, hand: start.hand.clone().lerp(end.hand, blend),
          elbowPole: end.elbowPole && start.elbowPole?.clone().lerp(end.elbowPole, blend),
          kneePole: end.kneePole && start.kneePole?.clone().lerp(end.kneePole, blend) };
      };
      pose = { ...pose, hip: pose.hip.clone().lerp(climb.hip, blend), lean: mix(pose.lean, climb.lean, blend),
        headPitch: mix(pose.headPitch ?? 0, climb.headPitch ?? 0, blend),
        browAngle: mix(pose.browAngle ?? 0, climb.browAngle, blend),
        left: blendLimb(pose.left, climb.left, blend), right: blendLimb(pose.right, climb.right, entryLift) };
    } else {
      pose = climb;
    }
  }
  return { x, yaw, pose };
}

function grip(actor: Actor) {
  return solve(actor.pose).sides[1].arm.end.clone().applyAxisAngle(Y_AXIS, actor.yaw).add(vec(actor.x, 0, 0));
}

function Rope({ left, right, t }: { left: Vector3; right: Vector3; t: number }) {
  const shape = useMemo(() => {
    const released = ramp(t, OPEN_HANDS + 0.02, OPEN_HANDS + 0.57);
    const end = left.clone();
    end.x += released * 0.72;
    end.y = mix(end.y, 0.036, released);
    end.z -= released * 0.24;
    const sag = mix(0.045 - pull(t) * 0.03, 0.29, released);
    const track = Array.from({ length: 7 }, (_, i) => {
      const u = i / 6;
      const p = end.clone().lerp(right, u);
      p.y = Math.max(0.041, p.y - Math.sin(u * Math.PI) * sag);
      p.z += released * Math.sin(u * Math.PI * 3) * 0.13;
      return p;
    });
    const wrap = ramp(t, 27.3, 29.0) * (1 - ramp(t, 40.14, 40.92));
    // The short free end winds around the gripping wrist, then unwinds as the line goes slack.
    for (let i = 1; i <= 12; i++) {
      const u = i / 12;
      const turn = u * Math.PI * 2 * wrap;
      track.push(right.clone().add(vec(u * 0.19, 0.11 * wrap * Math.sin(turn) - 0.09 * u * (1 - wrap),
        0.11 * wrap * (Math.cos(turn) - 1))));
    }
    return new TubeGeometry(new CatmullRomCurve3(track), 46, 0.036, 7, false);
  }, [left, right, t]);
  useEffect(() => () => shape.dispose(), [shape]);
  return <mesh geometry={shape}>
    <meshStandardMaterial color="#d9b180" roughness={0.93} />
  </mesh>;
}

function Eyes({ t }: { t: number }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera;
  const follow = ramp(t, 41.4, 52.9);
  const gripStudy = ramp(t, 19.6, 21.3) * (1 - ramp(t, 25.3, 27.6));
  const leverage = ramp(t, 26.6, 29.4) * (1 - ramp(t, 32, 34.4));
  const hands = ramp(t, 33.5, 37.3) * (1 - ramp(t, 39.65, 40.64));
  const pullback = ramp(t, 52.2, 55.9);
  const centerX = mix(0.01, -3.31, follow) + 2.05 * pullback - 0.58 * gripStudy + 0.57 * leverage - 0.59 * hands;
  const centerY = 1.32 + 0.39 * follow - 0.18 * gripStudy - hands * 0.2;
  camera.position.set(centerX + mix(1.65, 0.08, ramp(t, 0, 13)) - follow * 0.95 + 2.57 * leverage,
    centerY + 3.30 - 1.85 * leverage - hands * 0.91, 9.8);
  camera.lookAt(centerX, centerY, 0);
  camera.zoom = 1 + 0.37 * gripStudy + 0.15 * leverage + 0.72 * hands + 0.09 * follow - 0.37 * pullback;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return null;
}

function Scene() {
  const { width, height } = useVideoConfig();
  const t = useCurrentFrame() / DROP_ROPE_FPS;
  const hero = stance(t, true);
  const rival = stance(t, false);
  const releasedAt = stance(Math.min(t, OPEN_HANDS), true);
  const label = t < 3.8 ? "DROP THE ROPE" : t >= 52.8 ? "CHOOSE WHERE YOU STAND" : "";
  return <AbsoluteFill>
    <ThreeCanvas orthographic width={width} height={height}
      camera={{ left: -3.28, right: 3.28, top: 5.8311, bottom: -5.8311, near: 0.1, far: 70 }}
      gl={{ antialias: false }}>
      <Eyes t={t} />
      <color attach="background" args={["#101a2c"]} />
      <fog attach="fog" args={["#101a2c", 15, 41]} />
      <ambientLight color="#cbdaec" intensity={0.86} />
      <directionalLight position={[-5, 6, 6]} color="#8edeff" intensity={2.36} />
      <directionalLight position={[4, 4, -4]} color="#ffb770" intensity={2.12} />
      <Set />
      <Rope left={grip(releasedAt)} right={grip(rival)} t={t} />
      <group position-x={hero.x} rotation-y={hero.yaw}>
        <NightActor pose={hero.pose} role="hero" seconds={t} hands={t < OPEN_HANDS ? "fist" : "open"} />
      </group>
      <group position-x={rival.x} rotation-y={rival.yaw}>
        <NightActor pose={rival.pose} role="rival" seconds={t} hands="fist" />
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, transparent 39%, #050b16ac 100%)" }} />
    {label && <div style={{ position: "absolute", top: 240, left: 132, width: 735, textAlign: "center",
      padding: "18px 0", color: t < 5 ? "#fff0d2" : CYAN, background: "#131e32ec",
      border: "2px solid #d3a46a", borderRadius: 16, font: "900 43px Arial, sans-serif", letterSpacing: 2 }}>{label}</div>}
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="cg-drop-the-rope-3d" component={Scene} width={1080} height={1920}
    fps={DROP_ROPE_FPS} durationInFrames={DROP_ROPE_FRAMES} />;
}
registerRoot(Root);
