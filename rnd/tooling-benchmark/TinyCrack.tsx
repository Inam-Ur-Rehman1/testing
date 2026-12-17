import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { Vector3 as V } from "three";
import { NightActor } from "./stickman/NightActor";
import type { Pose } from "./stickman/rig";
import { crateLift } from "./stickman/lift";
import { pushPull } from "./stickman/pushPull";
import { triumphCycle } from "./stickman/triumph";
import { TriumphLights } from "./stickman/TriumphLights";
import { Glow } from "./stickman/NightMaterials";
import { sans } from "../../src/fonts";

// S01E05 The Tiny Crack (Claude Code, Dec 17 2026). Two dam bays with the same
// hairline leak: BRACED (left) cleans, braces and bolts it; COVERED (right)
// snaps a glossy panel over it. Reservoir pressure climbs until the panel pops
// at 40 s and water runs into the right bay's floor channel; the braced bay
// stays dry. One locked orthographic camera; every prop is on screen from
// frame 0 and every moved or broken part stays in shot.

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
function q(t: number, a: number, b: number) {
  const x = u(t, a, b);
  return x * x * (3 - 2 * x);
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const blue = "#55edff",
  gold = "#ffaf36",
  steel = "#5d7088",
  concrete = "#6b7486",
  concreteDark = "#4a5266";

function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  r = 0,
  extra: Partial<{ metal: number; rough: number; emissive: string; glow: number; opacity: number }> = {},
) {
  return (
    <mesh position={[x, y, z]} rotation-z={r}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={color}
        metalness={extra.metal ?? 0.05}
        roughness={extra.rough ?? 0.8}
        emissive={extra.emissive ?? "#000000"}
        emissiveIntensity={extra.glow ?? 0}
        transparent={extra.opacity !== undefined}
        opacity={extra.opacity ?? 1}
      />
    </mesh>
  );
}

// ---------- poses (actor-local metres; +Z forward) ----------
function lerpV(a: V, b: V, k: number) {
  return a.clone().lerp(b, k);
}
function lerpPose(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const side = (x: Pose["left"], y: Pose["left"]) => ({
    hand: lerpV(x.hand, y.hand, k),
    ankle: lerpV(x.ankle, y.ankle, k),
    elbowPole: lerpV(x.elbowPole ?? new V(0.45, -0.5, -1), y.elbowPole ?? new V(0.45, -0.5, -1), k),
    kneePole: lerpV(x.kneePole ?? new V(0.18, 0, 1), y.kneePole ?? new V(0.18, 0, 1), k),
    footYaw: mix(x.footYaw ?? 0, y.footYaw ?? 0, k),
    footPitch: mix(x.footPitch ?? 0, y.footPitch ?? 0, k),
  });
  return {
    hip: lerpV(a.hip, b.hip, k),
    lean: mix(a.lean, b.lean, k),
    left: side(a.left, b.left),
    right: side(a.right, b.right),
    headYaw: mix(a.headYaw ?? 0, b.headYaw ?? 0, k),
    headPitch: mix(a.headPitch ?? 0, b.headPitch ?? 0, k),
    blink: mix(a.blink ?? 0, b.blink ?? 0, k),
    browAngle: mix(a.browAngle ?? 0.2, b.browAngle ?? 0.2, k),
  };
}
const blinkAt = (t: number, seed: number) => Math.pow(Math.max(0, Math.sin(t * 2.3 + seed)), 120);

// Kneeling on the right knee, the left foot planted, one hand at the crack.
function kneel(t: number, reach: V): Pose {
  return {
    hip: new V(0.02, 0.5 + 0.008 * Math.sin(t * 2.2), -0.08),
    lean: 0.36,
    left: {
      ankle: new V(0.17, 0.063, 0.3),
      hand: new V(0.24, 0.52, 0.3),
      kneePole: new V(0.1, 0.3, 1),
    },
    right: {
      ankle: new V(-0.15, 0.07, -0.5),
      hand: reach,
      kneePole: new V(-0.1, -1, 0.4),
      footPitch: 0.9,
      elbowPole: new V(-0.5, -0.6, -0.4),
    },
    headPitch: 0.42,
    headYaw: -0.05 * Math.sin(t * 1.3),
    blink: blinkAt(t, 1),
  };
}

function stand(t: number, hands: [V, V], o: Partial<Pose> = {}, stance = 0.18): Pose {
  return {
    hip: new V(0, 0.88 + 0.01 * Math.sin(t * 2.4), 0),
    lean: 0.08,
    left: { ankle: new V(stance, 0.063, 0.05), hand: hands[0] },
    right: { ankle: new V(-stance, 0.063, -0.05), hand: hands[1] },
    headPitch: 0.1,
    headYaw: 0,
    blink: blinkAt(t, 2),
    ...o,
  };
}

// Hands on a plate held against the wall at local depth z.
function press(t: number, y: number, z: number, effort: number): Pose {
  const shake = 0.006 * effort * Math.sin(t * 40);
  return {
    hip: new V(0, 0.84 - 0.05 * effort, -0.06),
    lean: 0.22 + 0.12 * effort,
    left: { ankle: new V(0.17, 0.063, 0.2), hand: new V(0.16, y + shake, z), elbowPole: new V(0.6, -1, -0.3) },
    right: { ankle: new V(-0.17, 0.063, -0.24), hand: new V(-0.16, y - shake, z), elbowPole: new V(-0.6, -1, -0.3) },
    headPitch: 0.05 + 0.1 * effort,
    blink: blinkAt(t, 3) + 0.3 * effort,
    browAngle: 0.2 + 0.2 * effort,
  };
}

function sit(t: number): Pose {
  return {
    hip: new V(0, 0.24, -0.25),
    lean: -0.32,
    left: { ankle: new V(0.2, 0.063, 0.55), hand: new V(0.27, 0.08, -0.55), kneePole: new V(0.2, 1, 0.5), footPitch: -0.6 },
    right: { ankle: new V(-0.2, 0.063, 0.48), hand: new V(-0.27, 0.08, -0.55), kneePole: new V(-0.2, 1, 0.5), footPitch: -0.6 },
    headPitch: -0.15 + 0.05 * Math.sin(t * 1.7),
    headYaw: 0.35 * Math.sin(t * 1.4),
    blink: blinkAt(t, 4),
    browAngle: 0.45,
  };
}

// ---------- layout (scene units = metres; ortho zoom 193 px / m) ----------
const FLOOR = -1.62; // walkway level
const WALL_Z = -0.55; // wall front face
const CRACK_X = 0.72; // ±, each bay's crack
const CRACK_LO = -1.35,
  CRACK_HI = -0.35;
const ACTOR_X = 1.32; // ± actor position
const ACTOR_Z = 0.12;
const FACE = 2.32; // hero yaw toward its crack (foil mirrored)
const CREST = 1.95; // top of the dam wall

// jagged crack polyline (shared by both bays, mirrored)
const crackPts = range(9).map((i) => {
  const y = CRACK_LO + (i / 8) * (CRACK_HI - CRACK_LO);
  return [0.07 * Math.sin(i * 2.7) + 0.035 * Math.sin(i * 5.1), y] as [number, number];
});

function Crack({ side, open, wet }: { side: 1 | -1; open: number; wet: number }) {
  return (
    <group position={[side * CRACK_X, 0, WALL_Z + 0.006]}>
      {crackPts.slice(1).map(([x, y], i) => {
        const [px, py] = crackPts[i];
        const len = Math.hypot(x - px, y - py);
        const ang = Math.atan2(x - px, y - py);
        return (
          <mesh key={i} position={[(x + px) / 2 * side, (y + py) / 2, 0]} rotation-z={-ang * side}>
            <boxGeometry args={[0.034 + 0.05 * open, len + 0.012, 0.01]} />
            <meshBasicMaterial color="#0b0f18" />
          </mesh>
        );
      })}
      {/* trickle: thin wet streak from the crack to the walkway */}
      <mesh position={[side * 0.03, (CRACK_LO + FLOOR) / 2 + 0.2, 0.004]}>
        <boxGeometry args={[0.03 + 0.03 * wet, CRACK_LO - FLOOR + 0.4, 0.004]} />
        <meshStandardMaterial color="#7fd8ff" transparent opacity={0.35 + 0.45 * wet} emissive="#3aa8ff" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

// Steel brace plate (vertical) or cross-bar (horizontal) with four bolts.
function Brace({ horizontal, bolts }: { horizontal?: boolean; bolts: number }) {
  const w = horizontal ? 0.62 : 0.2,
    h = horizontal ? 0.16 : 1.0;
  const holes: [number, number][] = horizontal
    ? [[-0.25, 0], [0.25, 0], [-0.1, 0], [0.1, 0]]
    : [[0, 0.42], [0, -0.42], [0, 0.16], [0, -0.16]];
  return (
    <group>
      {box(0, 0, 0, w, h, 0.035, steel, 0, { metal: 0.7, rough: 0.35 })}
      {box(0, 0, 0.019, w * 0.86, 0.018, 0.004, blue, 0, { emissive: blue, glow: 0.6 })}
      {holes.map(([x, y], i) => (
        <group key={i} position={[x, y, 0.022]} scale={i < bolts ? 1 : 0.001}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.034, 0.034, 0.03, 6]} />
            <meshStandardMaterial color="#c9d3e0" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Glossy gold cover panel.
function Panel({ bow, shine }: { bow: number; shine: number }) {
  return (
    <group scale={[1, 1, 1 + 6 * bow]}>
      {box(0, 0, 0, 0.5, 1.16, 0.03, "#f2b544", 0, { metal: 0.85, rough: 0.18, emissive: gold, glow: 0.18 })}
      {box(-0.12 + 0.24 * shine, 0.1, 0.017, 0.05, 1.0, 0.003, "#fff4c8", 0.35, { emissive: "#fff4c8", glow: 0.9 })}
      {[-1, 1].map((s) => (
        <group key={s}>
          {box(s * 0.2, 0.5, 0.018, 0.035, 0.035, 0.006, "#8a5a1e")}
          {box(s * 0.2, -0.5, 0.018, 0.035, 0.035, 0.006, "#8a5a1e")}
        </group>
      ))}
    </group>
  );
}

function Gauge({ p, warn }: { p: number; warn: number }) {
  const angle = 1.25 - 2.5 * p; // needle: left (green) → right (red)
  return (
    <group position={[0, CREST + 0.38, WALL_Z + 0.25]}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.42, 0.42, 0.08, 40]} />
        <meshStandardMaterial color="#1b2333" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position-z={0.042}>
        <circleGeometry args={[0.36, 40]} />
        <meshStandardMaterial color="#e8edf2" />
      </mesh>
      {range(13).map((i) => {
        const a = 1.25 - (2.5 * i) / 12;
        const c = i < 6 ? "#3fdc7a" : i < 10 ? "#ffb02e" : "#ff3d4f";
        return (
          <mesh key={i} position={[-Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.046]} rotation-z={a}>
            <boxGeometry args={[0.045, 0.09, 0.004]} />
            <meshBasicMaterial color={c} toneMapped={false} />
          </mesh>
        );
      })}
      <group position-z={0.05} rotation-z={angle}>
        {box(0, 0.13, 0, 0.026, 0.28, 0.006, "#d8202f")}
      </group>
      <mesh position-z={0.055}>
        <circleGeometry args={[0.04, 20]} />
        <meshBasicMaterial color="#202533" />
      </mesh>
      <Glow at={[0, 0, 0.07]} color="#ff3d4f" w={1.1} h={1.1} opacity={0.55 * warn} />
    </group>
  );
}

function Water({ k, t }: { k: number; t: number }) {
  // k: 0 → nothing, 1 → full burst. A sheet jets from the right crack,
  // arcs into the floor channel and spreads across the right bay walkway.
  if (k <= 0) return null;
  const jet = q(k, 0, 0.15);
  const pool = q(k, 0.05, 0.6);
  return (
    <group>
      {range(72).map((i) => {
        // separate droplets burst out along the whole crack: full force for ~2 s, then the pressure vents to a trickle
        const strength = jet * (1 - 0.75 * q(k, 0.15, 0.35));
        const s = (i * 0.618 + t * 2.2) % 1;
        const y0 = FLOOR + 0.35 + 0.75 * ((i * 0.377) % 1);
        const vx = (0.7 + 0.65 * ((i * 0.53) % 1)) * (0.3 + 0.7 * strength);
        const vy = 0.15 + 0.35 * ((i * 0.71) % 1) * strength;
        const x = CRACK_X + 0.05 + vx * s * 1.4;
        const y = y0 + vy * s - (y0 - FLOOR + 0.25) * s * s;
        if (y < FLOOR + 0.03) return null;
        return (
          <mesh key={i} position={[x, y, 0.05 + 0.25 * s * ((i * 0.29) % 1)]}>
            <sphereGeometry args={[(0.028 + 0.032 * ((i * 0.41) % 1)) * (0.6 + 0.4 * strength), 10, 8]} />
            <meshStandardMaterial color={i % 3 ? "#bdf1ff" : "#6fd0ff"} transparent opacity={0.9 * jet * (1 - 0.45 * s)} emissive="#59c2ff" emissiveIntensity={0.5} />
          </mesh>
        );
      })}
      {range(18).map((i) => {
        // white spray mist hugging the crack line
        const life = (t * 3.1 + i * 0.29) % 1;
        const strength = jet * (1 - 0.8 * q(k, 0.15, 0.35));
        const y = FLOOR + 0.3 + 0.95 * ((i * 0.43) % 1);
        return (
          <mesh key={`m${i}`} position={[CRACK_X + 0.06 + 0.22 * life * strength, y + 0.05 * Math.sin(i + t * 9), 0.08]}>
            <sphereGeometry args={[0.03 + 0.05 * life * strength, 8, 6]} />
            <meshStandardMaterial color="#eafaff" transparent opacity={0.55 * strength * (1 - life)} />
          </mesh>
        );
      })}
      {/* pool on the right bay walkway and in the channel */}
      {box(1.05, FLOOR + 0.02 + 0.03 * pool, 0.05, 1.9 * pool + 0.01, 0.05, 1.25, "#4fb8f0", 0, { opacity: 0.7, emissive: "#3aa0e8", glow: 0.3, rough: 0.1 })}
      {box(1.05, FLOOR - 0.12, 0.86, 1.86, 0.2 * pool + 0.01, 0.3, "#5ac4ff", 0, { opacity: 0.8, emissive: "#3aa0e8", glow: 0.35, rough: 0.1 })}
      {range(26).map((i) => {
        const life = (t * 1.3 + i * 0.173) % 1;
        const x = CRACK_X + 0.85 + (Math.sin(i * 7.3) * 0.45) * life;
        const y = FLOOR + 0.05 + 1.1 * life - 1.6 * life * life;
        const z = 0.1 + 0.9 * life * Math.abs(Math.cos(i));
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.025 + 0.015 * (i % 3), 8, 6]} />
            <meshStandardMaterial color="#c9f2ff" transparent opacity={0.75 * jet * (1 - life)} />
          </mesh>
        );
      })}
    </group>
  );
}

function TinyCrack() {
  const f = useCurrentFrame(),
    time = f / 60,
    t = time >= 55.45 ? (56 - time) * 0.15 : time;

  // ---- story signals ----
  const pressure = 0.18 + 0.42 * q(t, 20, 34) + 0.4 * q(t, 34, 40) - 0.62 * q(t, 40.2, 43);
  const warn = q(t, 27, 30) * (1 - q(t, 40, 41.5));
  const amberPulse = warn * (0.5 + 0.5 * Math.sin(t * 7));
  const golden = q(t, 41, 44) * (1 - q(t, 52, 55));
  const burst = u(t, 40, 52) * (1 - q(t, 52, 55));
  const popped = t >= 40;

  // ---- hero (BRACED, left bay) ----
  const reachCrack = new V(0.02 + 0.03 * Math.sin(t * 3), 0.42 + 0.05 * Math.sin(t * 1.7), 0.6);
  const WALL_D = 0.7; // local forward distance from hero to the wall
  const plateY = 0.66; // local height of the brace centre (crack centre)
  let heroPose: Pose;
  let carried: { y: number; z: number; h: boolean } | null = null;
  const wipe = (k: number) =>
    stand(t, [new V(0.1, 1.05, 0.2), new V(-0.02 + 0.1 * Math.sin(t * 7), 0.6 + 0.2 * Math.sin(t * 3.5), 0.6)], {
      lean: 0.28,
      headPitch: 0.35,
    });
  const liftPose = (phase: number) => crateLift(phase, { effort: 0.8 });
  if (t < 4.6) heroPose = kneel(t, reachCrack);
  else if (t < 5.6) heroPose = lerpPose(kneel(t, reachCrack), wipe(t), q(t, 4.6, 5.6));
  else if (t < 9) heroPose = wipe(t);
  else if (t < 12) {
    const m = liftPose(0.45 * q(t, 9.3, 11.6));
    heroPose = lerpPose(wipe(t), m.pose, q(t, 9, 9.6));
    carried = { y: m.base.y + 0.3, z: m.base.z, h: false };
  } else if (t < 13) {
    const m = liftPose(0.45);
    const k = q(t, 12, 13);
    const p = press(t, mix(m.base.y + 0.3, plateY, k), mix(m.base.z, WALL_D, k), 0.3);
    heroPose = lerpPose(m.pose, p, k);
    carried = { y: mix(m.base.y + 0.3, plateY, k), z: mix(m.base.z, WALL_D, k), h: false };
  } else if (t < 19.2) {
    const p = press(t, plateY, WALL_D, 0.5);
    // the right hand ratchets each bolt in turn
    const bolt = Math.min(3, Math.floor((t - 13.4) / 1.4));
    const by = [0.42, -0.42, 0.16, -0.16][Math.max(0, bolt)];
    p.right.hand = new V(-0.02 + 0.04 * Math.sin(t * 14), plateY + by, WALL_D - 0.05);
    heroPose = p;
  } else if (t < 20.2) {
    heroPose = lerpPose(press(t, plateY, WALL_D, 0.3), stand(t, [new V(0.25, 0.8, 0.15), new V(-0.25, 0.8, 0.15)]), q(t, 19.2, 20.2));
  } else if (t < 22.6) {
    const m = liftPose(0.45 * q(t, 20.4, 22.3));
    heroPose = lerpPose(stand(t, [new V(0.25, 0.8, 0.15), new V(-0.25, 0.8, 0.15)]), m.pose, q(t, 20.2, 20.7));
    carried = { y: m.base.y + 0.3, z: m.base.z, h: true };
  } else if (t < 23.4) {
    const m = liftPose(0.45);
    const k = q(t, 22.6, 23.4);
    heroPose = lerpPose(m.pose, press(t, plateY, WALL_D - 0.04, 0.3), k);
    carried = { y: mix(m.base.y + 0.3, plateY, k), z: mix(m.base.z, WALL_D - 0.04, k), h: true };
  } else if (t < 27) {
    const p = press(t, plateY, WALL_D - 0.04, 0.45);
    p.right.hand = new V(-0.02 + 0.04 * Math.sin(t * 14), plateY, WALL_D - 0.09);
    heroPose = p;
  } else if (t < 34) {
    const check = stand(t, [new V(0.24, 0.85, 0.12), new V(-0.05, 0.95 + 0.2 * q(t, 29, 30) - 0.2 * q(t, 31, 32), 0.3 + 0.35 * q(t, 29, 30) - 0.35 * q(t, 31, 32))], {
      headPitch: 0.25,
      headYaw: 0.25 * Math.sin(t * 0.9),
    });
    heroPose = lerpPose(press(t, plateY, WALL_D - 0.04, 0.2), check, q(t, 27, 28));
  } else if (t < 41) {
    const planted = stand(t, [new V(0.3, 0.78, 0.05), new V(-0.3, 0.78, 0.05)], { headPitch: 0.05, lean: 0.03 }, 0.26);
    heroPose = lerpPose(stand(t, [new V(0.24, 0.85, 0.12), new V(-0.05, 0.95, 0.3)]), planted, q(t, 34, 35));
  } else if (t < 52) {
    const calm = stand(t, [new V(0.3, 0.78, 0.05), new V(-0.3, 0.78, 0.05)], { headPitch: 0.02, lean: 0.02 }, 0.26);
    const win = triumphCycle((t - 44.5) / 4);
    heroPose = t > 44.5 && t < 48.5 ? lerpPose(calm, win.pose, q(t, 44.5, 45) * (1 - q(t, 48, 48.5))) : calm;
  } else {
    const calm = stand(t, [new V(0.3, 0.78, 0.05), new V(-0.3, 0.78, 0.05)], {}, 0.26);
    heroPose = lerpPose(calm, kneel(t, reachCrack), q(t, 52.4, 55));
  }
  // hero turns toward the camera for the payoff, then back for the loop
  const heroYaw = FACE - 1.75 * (q(t, 40.5, 42.5) - q(t, 52, 54.5));

  // braces installed on the wall
  const brace1 = t >= 13 ? Math.min(4, Math.max(0, Math.floor((t - 13.4) / 1.4) + 1)) : 0;
  const brace2 = t >= 23.4 ? Math.min(4, Math.max(0, Math.floor((t - 23.6) / 0.8) + 1)) : 0;

  // ---- foil (COVERED, right bay) ----
  let foilPose: Pose;
  let panelInHand = t < 6.2;
  const shrug = q(t, 1.6, 2.2) - q(t, 3.2, 3.8);
  const holdPanel = (s: number) =>
    stand(t, [new V(0.24, 0.72 + 0.25 * s, 0.12), new V(-0.24, 0.72 + 0.25 * s, 0.12)], {
      headPitch: -0.1 * s,
      headYaw: 0.25 * s,
    });
  const mock = stand(t, [new V(0.24, 0.9, 0.15), new V(-0.32, 1.22 + 0.15 * Math.sin(t * 6), 0.5)], {
    headPitch: -0.12,
    headYaw: -0.2,
    lean: -0.04,
  });
  const crossed = stand(t, [new V(-0.1, 1.13, 0.2), new V(0.1, 1.08, 0.22)], {
    headPitch: -0.1,
    headYaw: 0.25 * Math.sin(t * 0.7),
    lean: -0.06,
  });
  const panic = pushPull(t * 1.7, { effort: 1 });
  const lockedPress = press(t, 0.62, WALL_D, 1);
  if (t < 5) foilPose = holdPanel(shrug);
  else if (t < 6.2) foilPose = lerpPose(holdPanel(0), lockedPress, q(t, 5, 6.2));
  else if (t < 8.6) {
    // wipe hands
    const w = Math.sin(t * 10) * 0.05;
    foilPose = lerpPose(lockedPress, stand(t, [new V(0.05 + w, 0.92, 0.25), new V(-0.05 + w, 0.9, 0.25)], { headPitch: 0.2 }), q(t, 6.2, 6.9));
  } else if (t < 20) foilPose = lerpPose(stand(t, [new V(0.05, 0.92, 0.25), new V(-0.05, 0.9, 0.25)]), mock, q(t, 8.6, 9.3));
  else if (t < 34.6) foilPose = lerpPose(mock, crossed, q(t, 20, 21));
  else if (t < 40.1) foilPose = lerpPose(crossed, panic.pose, q(t, 34.6, 35.4));
  else if (t < 52) foilPose = lerpPose(panic.pose, sit(t), q(t, 40.1, 41.1));
  else foilPose = lerpPose(sit(t), holdPanel(0), q(t, 52.4, 55));
  panelInHand = t < 6.2 && t < 5.6;
  // foil turns from his wall toward the hero to mock, back to his panel to panic, is pushed back by the water
  const foilYaw =
    -FACE + 1.35 * (q(t, 8.6, 9.6) - q(t, 34.3, 34.9)) + 0.9 * q(t, 20, 21) * (1 - q(t, 34.3, 34.9)) + 0.6 * q(t, 40.1, 41) * (1 - q(t, 52, 54));
  const knock = q(t, 40.05, 41.1) * (1 - q(t, 52.4, 55));

  // panel state
  const bow = q(t, 27, 34) * 0.012 * (1 + 0.5 * Math.sin(t * 22)) + q(t, 34, 40) * 0.02 * (1 + Math.sin(t * 31));
  const rattle = (q(t, 27, 40) * 0.012) * Math.sin(t * 47);
  const fly = u(t, 40, 41.3);

  const zoom = 1.18;
  const caption =
    t < 5
      ? "SAME TINY CRACK"
      : t < 20
        ? "FIX IT OR HIDE IT?"
        : t < 27
          ? "STILL THERE"
          : t < 34
            ? "PRESSURE RISING"
            : t < 40
              ? "TOO LATE TO PATCH"
              : t < 44
                ? ""
                : t < 52
                  ? "BRACED. BONE DRY."
                  : "WHAT ARE YOU IGNORING?";

  // world position of an actor-local point (yaw about Y, then actor offset)
  const heroBase = new V(-ACTOR_X, FLOOR, ACTOR_Z);
  const foilBase = new V(ACTOR_X, FLOOR, ACTOR_Z);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#13203a,#2c3b57 52%,#121726)" }}>
      <AbsoluteFill style={{ background: "linear-gradient(#3a1d12,#7a3d1a 55%,#1e1210)", opacity: 0.55 * warn }} />
      <AbsoluteFill style={{ background: "linear-gradient(#2e4a7a,#e7a85a 55%,#3a2a24)", opacity: 0.75 * golden }} />
      <ThreeCanvas
        orthographic
        width={1080}
        height={1920}
        camera={{ position: [0, 0, 14], zoom: 193 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#e6f0ff", "#4b5470", 1.35 - 0.3 * warn]} />
        <directionalLight position={[-3, 6, 6]} intensity={1.9} color="#d8e7ff" />
        <directionalLight position={[3, 3, -4]} intensity={1.4} color={blue} />
        <pointLight position={[0.2, 1.5, 1.8]} intensity={5 * amberPulse} distance={6} color="#ff8a2a" />
        <pointLight position={[-1.3, 0.6, 1.6]} intensity={7 * golden} distance={4.5} color="#ffc15a" />
        <group scale={zoom} position={[-0.2, -0.78, 0]} rotation-x={0.1}>
          {/* dam wall: two bays split by a centre pillar */}
          {box(0, (CREST + FLOOR) / 2 - 0.4, WALL_Z - 0.3, 4.6, CREST - FLOOR + 0.8, 0.6, concrete)}
          {range(7).map((i) => box(0, FLOOR + 0.55 * (i + 1), WALL_Z + 0.003, 4.4, 0.012, 0.004, concreteDark))}
          {[-2.05, 2.05].map((x) => box(x, (CREST + FLOOR) / 2, WALL_Z + 0.12, 0.3, CREST - FLOOR + 0.1, 0.36, "#59637a"))}
          {box(0, (CREST + FLOOR) / 2, WALL_Z + 0.16, 0.34, CREST - FLOOR + 0.1, 0.44, "#59637a")}
          {/* crest walkway + rail */}
          {box(0, CREST + 0.05, WALL_Z - 0.1, 4.7, 0.12, 0.9, "#7e889b")}
          {range(12).map((i) => box(-2.2 + i * 0.4, CREST + 0.3, WALL_Z + 0.3, 0.035, 0.4, 0.035, steel))}
          {box(0, CREST + 0.5, WALL_Z + 0.3, 4.5, 0.04, 0.04, steel)}
          {/* reservoir sight glass on the centre pillar */}
          {box(0, 0.1, WALL_Z + 0.39, 0.16, 3.0, 0.03, "#1b2333")}
          {box(0, -1.4 + 1.5 * pressure, WALL_Z + 0.41, 0.1, 3.0 * pressure, 0.02, warn > 0.3 ? "#ff8a5a" : "#5cc8ff", 0, { emissive: warn > 0.3 ? "#ff5a3a" : "#3aa8ff", glow: 0.6 })}
          <Gauge p={pressure} warn={amberPulse} />
          {/* warning lamps on both outer pillars */}
          {[-2.05, 2.05].map((x) => (
            <group key={x}>
              {box(x, CREST - 0.25, WALL_Z + 0.32, 0.16, 0.16, 0.06, amberPulse > 0.3 ? "#ff9b2e" : "#3a3f4e", 0, { emissive: "#ff7a1a", glow: 2 * amberPulse })}
              <Glow at={[x, CREST - 0.25, WALL_Z + 0.4]} color="#ff8a2a" w={0.9} h={0.9} opacity={0.6 * amberPulse} />
            </group>
          ))}
          {/* walkway, floor channel and base */}
          {box(0, FLOOR - 0.06, -0.05, 4.7, 0.12, 1.1, "#8a93a6")}
          {[-1.05, 1.05].map((x) => box(x, FLOOR - 0.2, 0.86, 1.9, 0.24, 0.32, "#2a3040"))}
          {box(0, FLOOR - 0.75, 0.6, 4.7, 1.0, 0.9, "#3a4152")}
          {/* tool stand in the hero's bay: both braces wait here from frame 0 */}
          {box(-ACTOR_X - 0.05, FLOOR + 0.07, ACTOR_Z + 0.45, 0.7, 0.14, 0.35, "#2b3548")}
          <Crack side={-1} open={0} wet={t < 13 ? 1 : 0} />
          <Crack side={1} open={0.4 * q(t, 20, 40)} wet={1} />
          {/* hero braces: on the stand → carried → bolted on the wall */}
          {(() => {
            const wallPos = (y: number) => new V(-CRACK_X, FLOOR + y, WALL_Z + 0.03);
            const els: React.ReactNode[] = [];
            const placed1 = t >= 13;
            const placed2 = t >= 23.4;
            const carryWorld = (c: { y: number; z: number }) => {
              const local = new V(0, c.y, c.z).applyAxisAngle(new V(0, 1, 0), FACE);
              return heroBase.clone().add(local);
            };
            // brace 1 (vertical)
            const b1 = placed1
              ? wallPos(plateY)
              : carried && !carried.h
                ? carryWorld(carried)
                : new V(-ACTOR_X - 0.18, FLOOR + 0.2, ACTOR_Z + 0.45);
            els.push(
              <group key="b1" position={b1} rotation-z={placed1 || (carried && !carried.h) ? 0 : Math.PI / 2}>
                <Brace bolts={placed1 ? brace1 : 0} />
              </group>,
            );
            const b2 = placed2
              ? wallPos(plateY)
              : carried && carried.h
                ? carryWorld(carried)
                : new V(-ACTOR_X + 0.12, FLOOR + 0.17, ACTOR_Z + 0.48);
            els.push(
              <group key="b2" position={[b2.x, b2.y, b2.z + (placed2 ? 0.04 : 0)]}>
                <Brace horizontal bolts={placed2 ? brace2 : 0} />
              </group>,
            );
            return els;
          })()}
          {/* the gold panel: in the foil's hands → on his wall → blown off into the channel */}
          {(() => {
            const onWall = new V(CRACK_X, FLOOR + 0.62, WALL_Z + 0.03);
            if (t < 6.2) {
              const k = q(t, 5, 6.2);
              const inHand = foilBase.clone().add(new V(0, 0.72 + 0.25 * shrug + 0.1, 0.28).applyAxisAngle(new V(0, 1, 0), -FACE));
              const p = inHand.lerp(onWall, k);
              return (
                <group position={p} rotation-y={(1 - k) * 0.6}>
                  <Panel bow={0} shine={u(t, 0, 3)} />
                </group>
              );
            }
            if (!popped)
              return (
                <group position={[onWall.x + rattle, onWall.y, onWall.z]}>
                  <Panel bow={bow} shine={u(t % 6, 0, 2)} />
                </group>
              );
            // fly forward, tumble, land flat in the floor channel (and stay there)
            const x = onWall.x + 0.35 * fly;
            const y = mix(onWall.y, FLOOR - 0.06, fly * fly) + 0.6 * Math.sin(Math.PI * fly) * (1 - fly);
            const z = mix(onWall.z, 0.86, fly);
            return (
              <group position={[x, y, z]} rotation-x={-Math.PI / 2 * q(fly, 0, 1)} rotation-z={1.4 * fly}>
                <Panel bow={0} shine={0} />
              </group>
            );
          })()}
          <Water k={burst} t={t} />
          {/* hero */}
          <group position={heroBase} rotation-y={heroYaw}>
            <NightActor role="hero" look="contrast" pose={heroPose} seconds={t} />
          </group>
          {/* foil, pushed back by the surge */}
          <group position={[ACTOR_X + 0.25 * knock, FLOOR, ACTOR_Z + 0.35 * knock]} rotation-y={foilYaw}>
            <NightActor role="rival" look="contrast" pose={foilPose} seconds={t} />
          </group>
          {golden > 0.01 && (
            <group position={[-1.05, FLOOR, 0.75]} scale={0.85}>
              <TriumphLights phase={0.45} />
            </group>
          )}
          {/* hero bay stays dry: a faint dry sheen on the walkway */}
          <Glow at={[-1.05, FLOOR + 0.02, 0.2]} color="#ffd27a" w={2.2} h={0.6} opacity={0.35 * golden} />
        </group>
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 236,
          width: "100%",
          textAlign: "center",
          fontFamily: sans,
          fontWeight: 900,
          fontSize: caption.length > 18 ? 64 : 80,
          color: "white",
          textShadow: "0 6px 12px #0b1530",
          letterSpacing: 1,
        }}
      >
        {caption}
      </div>
      <AbsoluteFill style={{ background: "#eaf4ff", opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99) }} />
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="TinyCrack" component={TinyCrack} width={1080} height={1920} fps={60} durationInFrames={3360} />
));
