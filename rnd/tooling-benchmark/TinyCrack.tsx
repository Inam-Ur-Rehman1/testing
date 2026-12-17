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
import { Garment } from "./stickman/Garment";
import { solve } from "./stickman/rig";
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
// stays dry. Every prop is on screen from frame 0 and every moved or broken
// part stays in shot. v2 (owner directives Dec 17, 5:01-5:14 PM PKT): a camera
// move on every beat with macro snap-zooms and impact shake, CF hoodie / ribbed
// sweater garments, keyword pills, proof marks, a cross-section reveal and the
// PRESENT BIAS card; the camera returns to the frame-0 wide shot for the loop.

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
  concrete = "#7f899c",
  concreteDark = "#58617a";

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
function Panel({ bow, shine, see = 1 }: { bow: number; shine: number; see?: number }) {
  return (
    <group scale={[1, 1, 1 + 6 * bow]}>
      {box(0, 0, 0, 0.5, 1.16, 0.03, "#f2b544", 0, { metal: 0.85, rough: 0.18, emissive: gold, glow: 0.18, opacity: see })}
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


// ---------- camera (owner directive Dec 17, 5:01 PM: a move on every beat, macro snap-zooms, impact shake) ----------
// S(): where a scene point lands in camera space before the camera move (mirrors the scene group transform)
const S = (x: number, y: number, z: number) => ({ x: 1.18 * x - 0.2, y: 1.18 * (y * Math.cos(0.1) - z * Math.sin(0.1)) - 0.78 });
const HC = S(-CRACK_X, FLOOR + 0.62, WALL_Z + 0.03);
const FC = S(CRACK_X, FLOOR + 0.62, WALL_Z + 0.03);
const GAUGE = S(0, CREST + 0.38, WALL_Z + 0.25);
// [time, zoom, target x, target y]; a zoomed target sits just below centre, the wide shot is frame 0 exactly
const KEYS: [number, number, number, number][] = [
  [0, 1, 0, 0], [4.3, 1.12, -0.2, -0.9],
  [4.75, 1.75, 1.25, -1.75], [8.45, 1.8, 1.25, -1.75],
  [8.85, 1.6, -1.5, -1.75], [12.95, 1.66, -1.5, -1.75],
  [13.3, 2.5, HC.x, HC.y], [16.85, 2.55, HC.x, HC.y],
  [17.25, 1.25, -0.2, -1.5], [20.45, 1.32, 0.1, -1.5],
  [20.85, 1.85, FC.x, FC.y + 0.05], [24.0, 1.9, FC.x, FC.y + 0.05],
  [24.35, 2.3, HC.x, HC.y + 0.05], [26.95, 2.35, HC.x, HC.y + 0.05],
  [27.35, 2.2, GAUGE.x, GAUGE.y - 0.25], [30.45, 2.3, GAUGE.x, GAUGE.y - 0.25],
  [30.85, 1.12, -0.2, -0.6], [33.95, 1.2, -0.2, -0.6],
  [34.3, 2.1, FC.x, FC.y + 0.05], [36.25, 2.15, FC.x, FC.y + 0.05],
  [36.65, 1.5, 1.05, -1.6], [39.85, 1.68, 1.05, -1.6],
  [40.05, 1.35, 0.95, -1.6], [42.0, 1.38, 0.95, -1.6],
  [42.0, 1.7, -1.35, -1.7], [43.6, 1.75, -1.35, -1.7],
  [43.95, 1, 0, 0], [48.95, 1, 0, 0],
  [49.3, 1.5, -1.35, -1.5], [51.4, 1.6, -1.35, -1.5],
  [51.8, 1.3, 0.8, -1.6], [53.7, 1.32, 0.8, -1.6],
  [54.5, 1, 0, 0], [56, 1, 0, 0],
];
const focus = ([, z, x, y]: [number, number, number, number]) => (z <= 1.001 && x === 0 && y === 0 ? { z, x: 0, y: 0 } : { z, x, y: y + 0.4 / z });
// screen-pixel impulses (time, px): every brace press and bolt, the panel slap, the burst
const HITS: [number, number][] = [
  [6.2, 5], [12.2, 6], [22.6, 6], [40, 14], [40.45, 7], [40.85, 5],
  ...[0, 1, 2, 3].map((n): [number, number] => [13.4 + n * 1.4, 4]),
  ...[0, 1, 2, 3].map((n): [number, number] => [23.6 + n * 0.8, 4]),
];
function camera(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const a = focus(KEYS[i]), b = focus(KEYS[i + 1]);
  const k = q(t, KEYS[i][0], KEYS[i + 1][0]);
  let sx = 0, sy = 0;
  for (const [at, px] of HITS) {
    const d = t - at;
    if (d < 0 || d > 0.07) continue;
    const fall = 1 - d / 0.07;
    sx += (px / 193) * fall * Math.sin(at * 13 + d * 95);
    sy += (px / 193) * 0.75 * fall * Math.cos(at * 7 + d * 110);
  }
  return { z: mix(a.z, b.z, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), sx, sy };
}
// a camera-space point → screen pixels
const toPx = (c: ReturnType<typeof camera>, p: { x: number; y: number }) => ({
  x: 540 + 193 * (c.z * (p.x - c.x) + c.sx),
  y: 960 - 193 * (c.z * (p.y - c.y) + c.sy),
});

function Sweat({ head, t, k }: { head: V; t: number; k: number }) {
  return (
    <group position={head}>
      {[0, 1, 2].map((i) => {
        const life = (t * 1.4 + i / 3) % 1;
        const side = i % 2 ? 1 : -1;
        return (
          <mesh key={i} position={[side * (0.2 + 0.03 * life), 0.06 - 0.32 * life * life, 0.06]} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[0.024, 10, 8]} />
            <meshStandardMaterial color="#c8f3ff" transparent opacity={0.9 * k * (1 - life)} emissive="#7fd8ff" emissiveIntensity={0.5} />
          </mesh>
        );
      })}
    </group>
  );
}

const PILLS: [number, string][] = [
  [0, "SAME START"], [5, "FIX OR HIDE"], [20.8, "STILL THERE"], [27.2, "THE PRESSURE"], [34.2, "TOO LATE"],
  [40, "THE RESULT"], [43.95, "WHY?"], [49.1, "YOUR LIFE"], [53.5, "WHAT ARE YOU IGNORING?"],
];
const CAPTIONS: [number, string][] = [
  [0, "SAME CRACK"], [3.43, "FIX IT"], [6.0, "COVER IT"], [8.02, "LOOKS NEW"], [11.01, "WASTE?"], [13.74, "BOLTED"],
  [17.12, "SLOW. UGLY."], [20.89, "NOT FIXED"], [24.27, "SECOND BRACE"], [27.2, "RISING"], [30.6, "SHORTCUTS"],
  [34.2, "NOW?"], [36.3, "TOO LATE"], [40.0, "BURST"], [41.85, "BONE DRY"], [43.95, ""], [49.1, "FIX IT EARLY"],
  [51.2, "OR PAY"], [53.5, ""],
];
const pick = (list: [number, string][], t: number) => {
  let i = 0;
  while (i < list.length - 1 && t >= list[i + 1][0]) i++;
  return { text: list[i][1], since: t - list[i][0] };
};
const pop = (since: number) => 1 + 0.14 * (1 - q(since, 0, 0.22));

function Mark({ at, r, kind, k }: { at: { x: number; y: number }; r: number; kind: "x" | "check"; k: number }) {
  if (k <= 0.01) return null;
  const color = kind === "x" ? "#ff3b4f" : "#3fe07a";
  const sc = 0.7 + 0.3 * q(k, 0, 0.6);
  return (
    <svg style={{ position: "absolute", left: at.x - r - 70, top: at.y - r - 70, opacity: k, transform: `scale(${sc})`, transformOrigin: "center" }} width={2 * r + 140} height={2 * r + 140}>
      <circle cx={r + 70} cy={r + 70} r={r} fill="none" stroke={color} strokeWidth={10} strokeDasharray={kind === "x" ? "26 14" : undefined} style={{ filter: "drop-shadow(0 0 10px rgba(0,0,0,.6))" }} />
      <g transform={`translate(${2 * r + 70 - 18}, 52)`}>
        <circle r={44} fill={color} stroke="#0b1222" strokeWidth={5} />
        {kind === "x" ? (
          <path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke="white" strokeWidth={11} strokeLinecap="round" />
        ) : (
          <path d="M-20 0 L-6 15 L21 -16" stroke="white" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  );
}

// Act 3 mechanism reveal: a side cut through both walls
function CrossSection({ t }: { t: number }) {
  const k = q(t, 43.95, 44.3) * (1 - q(t, 46.55, 46.76));
  if (k <= 0.01) return null;
  const flow = (t * 140) % 60;
  const push = q(t, 44.7, 45.5);
  const cut = (x: number, braced: boolean) => (
    <g transform={`translate(${x},0)`}>
      <rect x={0} y={60} width={120} height={360} fill="#2f8fe0" opacity={0.85} />
      {[0, 1, 2].map((i) => <path key={i} d={`M10 ${130 + i * 110} h95`} stroke="#bfe9ff" strokeWidth={8} strokeDasharray="30 30" strokeDashoffset={-flow} markerEnd="url(#arrow)" />)}
      <rect x={120} y={40} width={110} height={400} fill="#8a93a6" />
      <path d="M120 230 l22 -10 l18 16 l20 -12 l22 18 l28 -8" stroke="#0b0f18" strokeWidth={12} fill="none" />
      <path d="M120 230 h110" stroke="#5cc8ff" strokeWidth={6} strokeDasharray="14 10" strokeDashoffset={-flow} />
      {braced ? (
        <g>
          <rect x={232} y={120} width={22} height={220} fill="#5d7088" stroke="#c9d3e0" strokeWidth={3} />
          {[150, 200, 260, 310].map((y) => <rect key={y} x={250} y={y - 9} width={18} height={18} fill="#c9d3e0" />)}
        </g>
      ) : (
        <g transform={`translate(${232 + 60 * push},${150 + 40 * push}) rotate(${50 * push})`}>
          <rect x={0} y={0} width={14} height={170} fill="#f2b544" />
          {push > 0.05 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={-20 + 30 * i * push} cy={80 + 10 * Math.sin(i * 2 + t * 9)} r={8} fill="#7fd8ff" />)}
        </g>
      )}
      <text x={175} y={490} textAnchor="middle" fill="white" fontSize={40} fontWeight={900} fontFamily={sans}>{braced ? "BRACED" : "COVERED"}</text>
      <g transform="translate(300,80)">
        <circle r={34} fill={braced ? "#3fe07a" : "#ff3b4f"} stroke="#0b1222" strokeWidth={4} />
        {braced ? <path d="M-15 0 L-4 12 L16 -12" stroke="white" strokeWidth={9} fill="none" strokeLinecap="round" /> : <path d="M-13 -13 L13 13 M13 -13 L-13 13" stroke="white" strokeWidth={9} strokeLinecap="round" />}
      </g>
    </g>
  );
  return (
    <div style={{ position: "absolute", left: 100, top: 500, width: 780, height: 700, opacity: k, transform: `scale(${0.92 + 0.08 * k})`, borderRadius: 36, background: "rgba(7,13,27,0.93)", border: "3px solid rgba(255,255,255,0.18)" }}>
      <div style={{ position: "absolute", top: 34, width: "100%", textAlign: "center", color: "white", fontFamily: sans, fontWeight: 900, fontSize: 52, letterSpacing: 2 }}>WHY ONE BROKE</div>
      <svg style={{ position: "absolute", left: 10, top: 110 }} width={760} height={560}>
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#bfe9ff" /></marker>
        </defs>
        {cut(20, true)}
        {cut(400, false)}
      </svg>
    </div>
  );
}

function PrincipleCard({ t }: { t: number }) {
  const k = q(t, 46.76, 47.0) * (1 - q(t, 48.85, 49.1));
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 100, top: 640, width: 780, height: 420, opacity: k, transform: `scale(${0.85 + 0.15 * k})`, borderRadius: 36, background: "rgba(7,13,27,0.94)", border: "4px solid #ffc849", textAlign: "center", fontFamily: sans, color: "white" }}>
      <div style={{ marginTop: 60, fontSize: 34, fontWeight: 800, letterSpacing: 8, color: "#55edff" }}>THE PSYCHOLOGY</div>
      <div style={{ marginTop: 18, fontSize: 100, fontWeight: 900, color: "#ffc849", letterSpacing: 1, whiteSpace: "nowrap" }}>PRESENT BIAS</div>
      <div style={{ marginTop: 22, fontSize: 38, fontWeight: 800, whiteSpace: "nowrap" }}>QUICK FIX NOW. BIG BILL LATER.</div>
    </div>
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
    const win = triumphCycle((t - 48.9) / 3);
    heroPose = t > 48.9 && t < 51.9 ? lerpPose(calm, win.pose, q(t, 48.9, 49.4) * (1 - q(t, 51.4, 51.9))) : calm;
  } else {
    const calm = stand(t, [new V(0.3, 0.78, 0.05), new V(-0.3, 0.78, 0.05)], {}, 0.26);
    heroPose = lerpPose(calm, kneel(t, reachCrack), q(t, 52.6, 55));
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
  const xray = 1 - 0.7 * (q(t, 21.2, 21.8) - q(t, 23.6, 24.1));
  const sweat = q(t, 34.4, 35) * (1 - q(t, 40.2, 40.6));
  const cam = camera(time);

  const zoom = 1.18;
  const pill = pick(PILLS, t);
  const cap = pick(CAPTIONS, t);
  const dim = 0.5 * (q(t, 43.95, 44.3) * (1 - q(t, 48.85, 49.1)));
  const hc = toPx(cam, HC), fc = toPx(cam, FC), gz = toPx(cam, GAUGE);

  // world position of an actor-local point (yaw about Y, then actor offset)
  const heroBase = new V(-ACTOR_X, FLOOR, ACTOR_Z);
  const foilBase = new V(ACTOR_X, FLOOR, ACTOR_Z);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#35598a,#7d9fc4 48%,#26324a)" }}>
      <AbsoluteFill style={{ background: "linear-gradient(#3a1d12,#7a3d1a 55%,#1e1210)", opacity: 0.55 * warn }} />
      <AbsoluteFill style={{ background: "linear-gradient(#2e4a7a,#e7a85a 55%,#3a2a24)", opacity: 0.75 * golden }} />
      <ThreeCanvas
        orthographic
        width={1080}
        height={1920}
        camera={{ position: [0, 0, 14], zoom: 193 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#f2f7ff", "#5b6582", 1.7 - 0.35 * warn]} />
        <directionalLight position={[-3, 6, 6]} intensity={2.3} color="#eef4ff" />
        <directionalLight position={[3, 3, -4]} intensity={1.4} color={blue} />
        <pointLight position={[0.2, 1.5, 1.8]} intensity={5 * amberPulse} distance={6} color="#ff8a2a" />
        <pointLight position={[-1.3, 0.6, 1.6]} intensity={7 * golden} distance={4.5} color="#ffc15a" />
        <group scale={cam.z} position={[-cam.x * cam.z + cam.sx, -cam.y * cam.z + cam.sy, 0]}>
        <group scale={zoom} position={[-0.2, -0.78, 0]} rotation-x={0.1}>
          {/* dam wall: two bays split by a centre pillar */}
          {box(0, (CREST + FLOOR) / 2 - 0.4, WALL_Z - 0.3, 9, CREST - FLOOR + 0.8, 0.6, concrete)}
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
          {box(0, FLOOR - 0.06, -0.05, 9, 0.12, 1.1, "#8a93a6")}
          {[-1.05, 1.05].map((x) => box(x, FLOOR - 0.2, 0.86, 1.9, 0.24, 0.32, "#2a3040"))}
          {box(0, FLOOR - 2.2, 0.6, 9, 3.9, 0.9, "#3a4152")}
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
                  <Panel bow={bow} shine={u(t % 6, 0, 2)} see={xray} />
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
            <Garment pose={heroPose} kind="hoodie" color="#2a3a52" trim="#19e6ff" />
          </group>
          {/* foil, pushed back by the surge */}
          <group position={[ACTOR_X + 0.25 * knock, FLOOR, ACTOR_Z + 0.35 * knock]} rotation-y={foilYaw}>
            <NightActor role="rival" look="contrast" brand={false} pose={foilPose} seconds={t} />
            <Garment pose={foilPose} kind="sweater" color="#9a4f24" trim="#5e2c12" />
            {sweat > 0.01 && <Sweat head={solve(foilPose).head} t={t} k={sweat} />}
          </group>
          {golden > 0.01 && (
            <group position={[-1.05, FLOOR, 0.75]} scale={0.85}>
              <TriumphLights phase={0.45} />
            </group>
          )}
          {/* hero bay stays dry: a faint dry sheen on the walkway */}
          <Glow at={[-1.05, FLOOR + 0.02, 0.2]} color="#ffd27a" w={2.2} h={0.6} opacity={0.35 * golden} />
        </group>
        </group>
      </ThreeCanvas>
      {/* Act 2 proof marks */}
      <Mark at={fc} r={75 * cam.z} kind="x" k={q(t, 21.3, 21.6) * (1 - q(t, 23.7, 24))} />
      <Mark at={hc} r={60 * cam.z} kind="check" k={q(t, 19.0, 19.25) * (1 - q(t, 20.3, 20.5))} />
      <Mark at={hc} r={60 * cam.z} kind="check" k={q(t, 26.2, 26.45) * (1 - q(t, 26.8, 26.95))} />
      <Mark at={fc} r={90 * cam.z} kind="x" k={q(t, 40.6, 40.85) * (1 - q(t, 41.75, 41.95))} />
      <Mark at={hc} r={70 * cam.z} kind="check" k={q(t, 42.2, 42.45) * (1 - q(t, 43.6, 43.9))} />
      {/* pressure counter under the gauge */}
      {t > 27.3 && t < 34 && (
        <div style={{ position: "absolute", left: gz.x - 350, width: 700, top: gz.y + 100 * cam.z, textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: 56, color: pressure > 0.75 ? "#ff6a4f" : "#ffffff", WebkitTextStroke: "8px #0b1222", paintOrder: "stroke fill", textShadow: "0 4px 10px #000a" }}>
          {`PRESSURE ${Math.round(pressure * 100)}%`}
        </div>
      )}
      <AbsoluteFill style={{ background: "#050a16", opacity: dim }} />
      <CrossSection t={t} />
      <PrincipleCard t={t} />
      {/* top-centre keyword pill */}
      <div style={{ position: "absolute", top: 228, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `scale(${pop(pill.since)})`, background: "rgba(8,14,28,0.86)", border: "3px solid rgba(255,255,255,0.22)", borderRadius: 999, padding: "14px 40px", fontFamily: sans, fontWeight: 900, fontSize: pill.text.length > 14 ? 44 : 52, color: "white", letterSpacing: 2 }}>
          {pill.text}
        </div>
      </div>
      {/* 1–2 word lower-third caption */}
      {cap.text && (
        <div style={{ position: "absolute", top: 1490, width: "100%", textAlign: "center", fontFamily: sans, fontWeight: 900, fontSize: 92, color: "white", WebkitTextStroke: "10px #0b1222", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,.7)", transform: `scale(${pop(cap.since)})` }}>
          {cap.text}
        </div>
      )}
      <AbsoluteFill style={{ background: "#eaf4ff", opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99) }} />
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="TinyCrack" component={TinyCrack} width={1080} height={1920} fps={60} durationInFrames={3360} />
));
