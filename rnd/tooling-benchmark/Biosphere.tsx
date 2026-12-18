import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { Shape, Vector3 as V } from "three";
import { NightActor } from "./stickman/NightActor";
import type { Pose } from "./stickman/rig";
import { triumphCycle } from "./stickman/triumph";
import { Glow } from "./stickman/NightMaterials";
import { kinetic, type Shot } from "./stickman/kinetic";
import { Callout, Keyword, Principle } from "./stickman/Explain";
import { sans } from "../../src/fonts";

// S01E08 Biosphere Stress Wood (Claude Code, Dec 17 2026), Gemini's 5:19 PM beat_spec.
// TESTED (hero, teal CF hoodie) tends a lean sapling on an open, windy ridge; SHELTERED (foil, unbranded
// crew neck) dials his glass dome to 100 % comfort and his tree shoots up twice as tall. The glass comes
// down, the real wind hits: the sheltered tree snaps mid-trunk under its own weight while the wind-tested
// tree bends and springs back. Act 3 cuts through both trunks (stress wood vs a weak core) and names the
// principle (STRESS INOCULATION, Biosphere 2, 1991); Act 4 is the golden-dawn "keep one hard rep" rule.
// Built on the shared #113 wardrobe (NightActor clothing), kinetic() camera and Explain overlays.
// Every prop is on screen from frame 0; the broken top and the lowered glass stay in shot until the loop.

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
function q(t: number, a: number, b: number) {
  const x = u(t, a, b);
  return x * x * (3 - 2 * x);
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const FPS = 60;

function box(
  x: number, y: number, z: number, w: number, h: number, d: number, color: string, r = 0,
  extra: Partial<{ metal: number; rough: number; emissive: string; glow: number; opacity: number }> = {},
) {
  return (
    <mesh position={[x, y, z]} rotation-z={r}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={color}
        metalness={extra.metal ?? 0.05}
        roughness={extra.rough ?? 0.85}
        emissive={extra.emissive ?? "#000000"}
        emissiveIntensity={extra.glow ?? 0}
        transparent={extra.opacity !== undefined}
        opacity={extra.opacity ?? 1}
        depthWrite={extra.opacity === undefined || extra.opacity > 0.6}
      />
    </mesh>
  );
}

// ---------- poses (actor-local metres; +Z forward, +X = the actor's left) ----------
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

function stand(t: number, hands: [V, V], o: Partial<Pose> = {}, stance = 0.18, seed = 2): Pose {
  return {
    hip: new V(0, 0.88 + 0.01 * Math.sin(t * 2.4), 0),
    lean: 0.06,
    left: { ankle: new V(stance, 0.063, 0.05), hand: hands[0] },
    right: { ankle: new V(-stance, 0.063, -0.05), hand: hands[1] },
    headPitch: 0.05,
    headYaw: 0,
    blink: blinkAt(t, seed),
    ...o,
  };
}

// Kneeling on the right knee, packing soil at the tree's base with both hands.
function kneel(t: number): Pose {
  const pat = 0.05 * Math.abs(Math.sin(t * 5));
  return {
    hip: new V(0.02, 0.5 + 0.008 * Math.sin(t * 2.2), -0.08),
    lean: 0.42,
    left: { ankle: new V(0.17, 0.063, 0.3), hand: new V(0.16, 0.2 + pat, 0.52), kneePole: new V(0.1, 0.3, 1), elbowPole: new V(0.6, -0.6, -0.3) },
    right: {
      ankle: new V(-0.15, 0.07, -0.5),
      hand: new V(-0.06, 0.22 + 0.05 * Math.abs(Math.sin(t * 5 + 1.6)), 0.55),
      kneePole: new V(-0.1, -1, 0.4),
      footPitch: 0.9,
      elbowPole: new V(-0.6, -0.6, -0.3),
    },
    headPitch: 0.45,
    headYaw: -0.05 * Math.sin(t * 1.3),
    blink: blinkAt(t, 1),
    browAngle: 0.12,
  };
}

// ---------- layout (scene metres; ortho 193 px / m) ----------
const F = -1.9; // ground level
const TILT = 0.12;
const HERO_X = -1.38, HERO_Z = -0.25;
const HTREE_X = -0.85, HTREE_Z = 0.1;
const FOIL_X = 0.55, FOIL_Z = 0.15;
const FTREE_X = 1.3, FTREE_Z = 0.0;
const DIAL_X = 0.04, DIAL_Z = 0.36, DIAL_Y = 1.12;
const DL = -0.12, DR = 2.22, DWALL = 3.0, DPEAK = 4.15; // glass dome front face
const DMID = (DL + DR) / 2;
const SNAP_T = 25.1;
const HERO_FACE = Math.atan2(HTREE_X - HERO_X, HTREE_Z - HERO_Z); // ≈ 0.96, toward his tree, 3/4 to camera

// a scene point → camera space (the scene group tilts by TILT about X)
const S = (x: number, y: number, z: number) => ({ x, y: y * Math.cos(TILT) - z * Math.sin(TILT) });

// ---------- story signals ----------
function signals(t: number) {
  const storm = q(t, 22.7, 23.7) * (1 - q(t, 40.5, 42.5));
  const golden = q(t, 41.6, 44) * (1 - q(t, 54.2, 55.4));
  const glassDown = q(t, 20.6, 21.9);
  const growF = 0.45 * q(t, 4.6, 10.6) + 0.55 * q(t, 10.7, 12.3);
  const growH = q(t, 4.6, 20.0);
  return { storm, golden, glassDown, growF, growH };
}

// gentle gusts on the ridge, the storm everywhere
function gust(t: number) {
  return 0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1);
}

// ---------- trees ----------
type Seg = { x: number; y: number; a: number };
// a bending trunk as n stacked segments; each turns by bend / n toward +x (wind direction)
function chain(len: number, bend: number, n: number, a0 = 0): Seg[] {
  const out: Seg[] = [{ x: 0, y: 0, a: a0 }];
  let x = 0, y = 0, a = a0;
  for (let i = 0; i < n; i++) {
    a += bend / n;
    x += Math.sin(a) * (len / n);
    y += Math.cos(a) * (len / n);
    out.push({ x, y, a });
  }
  return out;
}

function Trunk({ segs, r0, r1, color }: { segs: Seg[]; r0: number; r1: number; color: string }) {
  return (
    <group>
      {segs.slice(1).map((s, i) => {
        const p = segs[i];
        const len = Math.hypot(s.x - p.x, s.y - p.y);
        const k0 = i / (segs.length - 1), k1 = (i + 1) / (segs.length - 1);
        return (
          <mesh key={i} position={[(s.x + p.x) / 2, (s.y + p.y) / 2, 0]} rotation-z={-Math.atan2(s.x - p.x, s.y - p.y)}>
            <cylinderGeometry args={[mix(r0, r1, k1), mix(r0, r1, k0), len + 0.01, 14]} />
            <meshStandardMaterial color={color} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

function Canopy({ rx, ry, color, light, shake, seed }: { rx: number; ry: number; color: string; light: string; shake: number; seed: number }) {
  const blobs: [number, number, number, number][] = [
    [0, 0, 0, 1], [-0.55, -0.25, 0.1, 0.72], [0.55, -0.2, -0.05, 0.75], [-0.25, 0.42, 0.05, 0.7], [0.3, 0.38, 0.12, 0.66], [0, -0.45, 0.25, 0.6],
  ];
  return (
    <group>
      {blobs.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x * rx + shake * Math.sin(seed + i * 1.7), y * ry + 0.4 * shake * Math.cos(seed * 1.3 + i), z * rx]} scale={[rx * s, ry * s * 0.62, rx * s * 0.8]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 ? light : color} roughness={0.75} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Break({ y, r, flip = 1 }: { y: number; r: number; flip?: 1 | -1 }) {
  // pale splintered break with a soft, hollow-looking centre
  return (
    <group position={[0, y, 0]} scale={[1, flip, 1]}>
      {range(6).map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 0.6, 0.04 + 0.03 * (i % 3), Math.sin(a) * r * 0.6]} rotation-z={0.3 * Math.cos(a)}>
            <coneGeometry args={[r * 0.38, 0.1 + 0.05 * (i % 2), 5]} />
            <meshStandardMaterial color="#f6e7c1" roughness={0.9} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[r * 0.98, r * 0.98, 0.025, 14]} />
        <meshStandardMaterial color="#f1dfb3" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[r * 0.42, r * 0.42, 0.02, 12]} />
        <meshStandardMaterial color="#5b4630" roughness={1} />
      </mesh>
    </group>
  );
}

// ---------- the glass dome (Biosphere-style space frame) ----------
const domeShape = (() => {
  const s = new Shape();
  s.moveTo(DL, 0);
  s.lineTo(DR, 0);
  s.lineTo(DR, DWALL);
  s.lineTo(DMID, DPEAK);
  s.lineTo(DL, DWALL);
  s.lineTo(DL, 0);
  return s;
})();

function Bar({ a, b, z, w = 0.045, color = "#f4f7fb" }: { a: [number, number]; b: [number, number]; z: number; w?: number; color?: string }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation-z={Math.atan2(b[1] - a[1], b[0] - a[0])}>
      <boxGeometry args={[len + w, w, w]} />
      <meshStandardMaterial color={color} emissive="#ffffff" emissiveIntensity={0.35} metalness={0.2} roughness={0.35} />
    </mesh>
  );
}

function Lattice({ z, w, diagonals = true }: { z: number; w: number; diagonals?: boolean }) {
  const cols = 5;
  const xs = range(cols + 1).map((i) => DL + (i / cols) * (DR - DL));
  const rows = [0.75, 1.5, 2.25, DWALL];
  const roofY = (x: number) => DWALL + (DPEAK - DWALL) * (1 - Math.abs(x - DMID) / (DMID - DL));
  const bars: React.ReactNode[] = [];
  xs.forEach((x, i) => bars.push(<Bar key={`v${i}`} a={[x, 0]} b={[x, roofY(x)]} z={z} w={w} />));
  rows.forEach((y, i) => bars.push(<Bar key={`h${i}`} a={[DL, y]} b={[DR, y]} z={z} w={w} />));
  bars.push(<Bar key="rl" a={[DL, DWALL]} b={[DMID, DPEAK]} z={z} w={w} />);
  bars.push(<Bar key="rr" a={[DMID, DPEAK]} b={[DR, DWALL]} z={z} w={w} />);
  // triangulated space-frame diagonals
  if (diagonals) xs.slice(0, -1).forEach((x, i) => {
    const r0 = [0, ...rows];
    r0.slice(0, -1).forEach((y, j) => {
      const flip = (i + j) % 2 ? 1 : 0;
      bars.push(<Bar key={`d${i}-${j}`} a={[x, flip ? y : r0[j + 1]]} b={[xs[i + 1], flip ? r0[j + 1] : y]} z={z} w={w * 0.55} />);
    });
  });
  return <group>{bars}</group>;
}

function Dome({ down, mist, warmth, t }: { down: number; mist: number; warmth: number; t: number }) {
  const sy = 1 - 0.955 * down;
  return (
    <group position={[0, F + 0.2, 0]}>
      {/* the base housing the glass retracts into */}
      {box(DMID, -0.1, -0.1, DR - DL + 0.2, 0.2, 2.2, "#dfe6ee", 0, { metal: 0.3, rough: 0.4 })}
      {box(DMID, -0.04, 1.0, DR - DL + 0.22, 0.09, 0.08, "#9fb0c2", 0, { metal: 0.5, rough: 0.3 })}
      <group scale={[1, sy, 1]}>
        {/* back glass + frame */}
        <mesh position={[0, 0, -1.15]}>
          <shapeGeometry args={[domeShape]} />
          <meshStandardMaterial color="#bfe6ff" transparent opacity={0.28} roughness={0.1} metalness={0.2} depthWrite={false} />
        </mesh>
        <Lattice z={-1.13} w={0.04} />
        {/* front glass + frame */}
        <mesh position={[0, 0, 1.0]}>
          <shapeGeometry args={[domeShape]} />
          <meshStandardMaterial color="#cdeeff" emissive="#bfe9ff" emissiveIntensity={0.15} transparent opacity={0.17} roughness={0.05} metalness={0.3} depthWrite={false} />
        </mesh>
        <Lattice z={1.0} w={0.034} diagonals={false} />
        {/* glint sweeping across the front glass */}
        {box(DL + 0.3 + ((t * 0.35) % 1) * (DR - DL - 0.6), 1.6, 1.03, 0.08, 3.0, 0.005, "#ffffff", 0.5, { emissive: "#ffffff", glow: 0.6, opacity: 0.25 * (1 - down) })}
        {/* misting bar + heater lamp under the roof */}
        {box(DMID, DWALL - 0.15, 0.1, DR - DL - 0.4, 0.06, 0.06, "#9fb0c2", 0, { metal: 0.6, rough: 0.3 })}
        {range(5).map((i) => box(DL + 0.35 + i * 0.41, DWALL - 0.21, 0.1, 0.05, 0.06, 0.05, "#c9d3e0"))}
        {box(DR - 0.3, DWALL - 0.5, -0.95, 0.34, 0.16, 0.12, "#ff9b45", 0, { emissive: "#ff7a1a", glow: 0.6 + 2 * warmth })}
      </group>
      <Glow at={[DR - 0.3, DWALL - 0.5, -0.8]} color="#ffb45a" w={2.2} h={2.2} opacity={(0.25 + 0.45 * warmth) * (1 - down)} />
      {/* mist drifting down from the nozzles */}
      {mist > 0.01 &&
        range(34).map((i) => {
          const life = (t * 0.55 + i * 0.137) % 1;
          const x = DL + 0.35 + (i % 5) * 0.41 + 0.12 * Math.sin(i * 3.1 + t);
          return (
            <mesh key={i} position={[x, DWALL - 0.3 - 2.4 * life, 0.1 + 0.4 * Math.sin(i * 1.9)]}>
              <sphereGeometry args={[0.02 + 0.03 * life, 6, 5]} />
              <meshStandardMaterial color="#e6f7ff" transparent opacity={0.6 * mist * (1 - life)} depthWrite={false} />
            </mesh>
          );
        })}
    </group>
  );
}

function Dial({ k }: { k: number }) {
  const angle = 1.2 - 2.4 * k;
  return (
    <group position={[DIAL_X, F + 0.2, DIAL_Z]}>
      {box(0, DIAL_Y / 2, 0, 0.06, DIAL_Y, 0.06, "#8a98ab", 0, { metal: 0.6, rough: 0.3 })}
      <group position={[0, DIAL_Y, 0.05]}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.17, 0.17, 0.07, 32]} />
          <meshStandardMaterial color="#1b2333" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position-z={0.037}>
          <circleGeometry args={[0.14, 32]} />
          <meshStandardMaterial color="#fff7e6" emissive="#ffd9a0" emissiveIntensity={0.25} />
        </mesh>
        {range(9).map((i) => {
          const a = 1.2 - (2.4 * i) / 8;
          return (
            <mesh key={i} position={[-Math.sin(a) * 0.11, Math.cos(a) * 0.11, 0.04]} rotation-z={a}>
              <boxGeometry args={[0.018, 0.035, 0.004]} />
              <meshBasicMaterial color={i < 3 ? "#6fb7ff" : i < 6 ? "#ffd166" : "#ff8a3a"} toneMapped={false} />
            </mesh>
          );
        })}
        <group position-z={0.045} rotation-z={angle}>
          {box(0, 0.05, 0, 0.014, 0.11, 0.004, "#d8202f")}
        </group>
      </group>
    </group>
  );
}

function Ridge() {
  // open stone ridge (left): a raised slab with rocks and tufts, falling away to the desert
  const rocks: [number, number, number, number][] = [
    [-2.7, 0.05, 0.6, 0.28], [-2.25, 0.02, -0.7, 0.2], [-0.35, 0.02, 0.75, 0.16], [-1.9, 0.0, 0.85, 0.12], [-0.5, 0.03, -0.75, 0.22],
  ];
  return (
    <group>
      {box(-1.65, F - 0.6, 0, 3.3, 1.2, 2.4, "#8d7a68")}
      {box(-1.65, F - 0.02, 0, 3.3, 0.06, 2.4, "#a8957f")}
      {box(-1.65, F - 1.7, 0.9, 3.4, 1.4, 0.8, "#6d5c4f")}
      {rocks.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, F + y + s * 0.4, z]} scale={[s, s * 0.75, s]} rotation-y={i}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 2 ? "#9c8a76" : "#7e6d5e"} flatShading roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Tuft({ x, z, sway }: { x: number; z: number; sway: number }) {
  return (
    <group position={[x, F, z]}>
      {[-1, 0, 1].map((i) => (
        <mesh key={i} position={[i * 0.04 + 0.06 * sway, 0.09, 0]} rotation-z={-0.35 * sway - i * 0.25}>
          <coneGeometry args={[0.025, 0.2, 4]} />
          <meshStandardMaterial color="#9bb85a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Backdrop({ storm, golden }: { storm: number; golden: number }) {
  const mesas: [number, number, number][] = [[-3.6, 1.1, 2.2], [-1.4, 0.7, 1.6], [0.9, 1.3, 2.4], [3.2, 0.85, 1.8]];
  return (
    <group position={[0, 0, -6]}>
      {mesas.map(([x, h, w], i) => box(x, F + h / 2 - 0.2, 0, w, h, 0.4, storm > 0.5 ? (i % 2 ? "#6e5f5c" : "#625553") : i % 2 ? "#c58b62" : "#b07a58"))}
      {box(0, F - 1.6, 0.5, 12, 2.8, 0.4, "#c9a27a")}
      <Glow at={[-2.2, F + 1.0, 0.6]} color="#ffd27a" w={4.5} h={4.5} opacity={0.75 * golden} />
      {/* storm clouds */}
      {storm > 0.01 &&
        range(9).map((i) => (
          <mesh key={i} position={[-3.5 + i * 0.95, 2.3 + 0.35 * Math.sin(i * 1.7), 1]} scale={[0.95, 0.42, 0.4]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#3e4658" transparent opacity={0.9 * storm} />
          </mesh>
        ))}
    </group>
  );
}

function Wind({ t, open, storm, xMax }: { t: number; open: number; storm: number; xMax: number }) {
  const n = 34;
  return (
    <group>
      {range(n).map((i) => {
        const speed = 2.2 + 3.2 * storm + 0.8 * ((i * 0.37) % 1);
        const life = (t * speed * 0.25 + i * 0.161) % 1;
        const x = -3.0 + life * 6.2;
        if (x > xMax) return null;
        const y = F + 0.2 + 4.0 * ((i * 0.618) % 1) + 0.08 * Math.sin(t * 3 + i);
        const len = 0.35 + 0.5 * storm + 0.25 * ((i * 0.29) % 1);
        const op = (0.38 + 0.3 * storm) * Math.sin(Math.PI * life) * (i < n * (0.45 + 0.55 * Math.max(open, storm)) ? 1 : 0);
        return (
          <mesh key={i} position={[x, y, 0.95 + 0.4 * ((i * 0.43) % 1)]}>
            <boxGeometry args={[len, 0.016, 0.004]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={op} depthWrite={false} />
          </mesh>
        );
      })}
      {storm > 0.01 &&
        range(22).map((i) => {
          const life = (t * (0.9 + 0.4 * ((i * 0.53) % 1)) + i * 0.211) % 1;
          const x = -3 + 6 * life;
          const y = F + 0.3 + 3.2 * ((i * 0.377) % 1) + 0.3 * Math.sin(t * 5 + i);
          return (
            <mesh key={`l${i}`} position={[x, y, 1.1]} rotation-z={t * 9 + i}>
              <boxGeometry args={[0.06, 0.03, 0.005]} />
              <meshStandardMaterial color={i % 3 ? "#7aa34a" : "#b58a4a"} transparent opacity={0.85 * storm} />
            </mesh>
          );
        })}
    </group>
  );
}

// ---------- camera: shared kinetic() keys (frames at 60 fps; targets in camera space) ----------
const sec = (s: number) => Math.round(s * FPS);
const HB = S(HTREE_X, F + 0.3, HTREE_Z);
const DIALP = S(DIAL_X, F + 0.2 + DIAL_Y, DIAL_Z);
const SHOTS: [Shot, ...Shot[]] = [
  { frame: 0, x: 0, y: 0, zoom: 1 },
  { frame: sec(1.4), x: 1.0, y: 1.2, zoom: 1.4, move: "push" },
  { frame: sec(5.8), x: -0.05, y: -0.55, zoom: 1.12, move: "push" },
  { frame: sec(6.4), x: DIALP.x + 0.08, y: DIALP.y - 0.12, zoom: 2.5, move: "snap" },
  { frame: sec(10.2), x: DIALP.x + 0.08, y: DIALP.y - 0.12, zoom: 2.58, move: "push" },
  { frame: sec(10.6), x: FTREE_X - 0.2, y: S(0, F + 0.8, 0).y, zoom: 1.7, move: "whip" },
  { frame: sec(12.3), x: FTREE_X - 0.2, y: S(0, F + 2.75, 0).y, zoom: 1.7, move: "push" },
  { frame: sec(12.8), x: -0.35, y: S(0, F + 1.45, 0).y, zoom: 1.32, move: "whip" },
  { frame: sec(14.9), x: -0.35, y: S(0, F + 1.45, 0).y, zoom: 1.38, move: "push" },
  { frame: sec(15.3), x: HTREE_X - 0.15, y: S(0, F + 1.0, 0).y, zoom: 2.0, move: "whip" },
  { frame: sec(17.3), x: HTREE_X - 0.15, y: S(0, F + 1.0, 0).y, zoom: 2.06, move: "push" },
  { frame: sec(18.05), x: HB.x, y: HB.y + 0.15, zoom: 2.8, move: "snap" },
  { frame: sec(20.15), x: HB.x, y: HB.y + 0.15, zoom: 2.86, move: "push" },
  { frame: sec(20.6), x: 0.2, y: -0.25, zoom: 1.05, move: "push" },
  { frame: sec(22.6), x: 0.2, y: -0.25, zoom: 1.08, move: "push" },
  { frame: sec(22.95), x: 0.25, y: -0.5, zoom: 1.24, move: "push" },
  { frame: sec(24.7), x: 0.3, y: -0.5, zoom: 1.28, move: "push" },
  { frame: sec(25.0), x: FTREE_X, y: S(0, F + 2.0, 0).y, zoom: 2.3, move: "snap" },
  { frame: sec(25.35), x: FTREE_X, y: S(0, F + 2.0, 0).y, zoom: 2.34, move: "push" },
  { frame: sec(26.1), x: 1.35, y: -0.55, zoom: 1.3, move: "push" },
  { frame: sec(27.65), x: 1.35, y: -0.55, zoom: 1.33, move: "push" },
  { frame: sec(28.0), x: HTREE_X - 0.1, y: S(0, F + 1.25, 0).y, zoom: 1.8, move: "whip" },
  { frame: sec(30.4), x: HTREE_X - 0.1, y: S(0, F + 1.25, 0).y, zoom: 1.86, move: "push" },
  { frame: sec(30.8), x: FOIL_X + 0.1, y: S(0, F + 1.45, FOIL_Z).y, zoom: 2.4, move: "whip" },
  { frame: sec(31.4), x: FOIL_X + 0.1, y: S(0, F + 1.45, FOIL_Z).y, zoom: 2.45, move: "push" },
  { frame: sec(31.9), x: FTREE_X, y: S(0, F + 2.0, 0).y, zoom: 3.0, move: "snap" },
  { frame: sec(38.0), x: 0, y: 0, zoom: 1, move: "push" },
  { frame: sec(42.0), x: 0, y: 0, zoom: 1, move: "push" },
  { frame: sec(42.5), x: HERO_X + 0.15, y: S(0, F + 1.15, 0).y, zoom: 1.9, move: "snap" },
  { frame: sec(47.0), x: -0.45, y: -0.35, zoom: 1.15, move: "push" },
  { frame: sec(48.9), x: -0.45, y: -0.35, zoom: 1.17, move: "push" },
  { frame: sec(49.4), x: HERO_X + 0.2, y: S(0, F + 1.05, 0).y, zoom: 1.6, move: "push" },
  { frame: sec(51.9), x: HERO_X + 0.2, y: S(0, F + 1.05, 0).y, zoom: 1.64, move: "push" },
  { frame: sec(52.3), x: 0.05, y: S(0, F + 1.2, 0).y, zoom: 1.35, move: "whip" },
  { frame: sec(54.0), x: 0.05, y: S(0, F + 1.2, 0).y, zoom: 1.38, move: "push" },
  { frame: sec(54.75), x: 0, y: 0, zoom: 1, move: "whip" },
  { frame: sec(56), x: 0, y: 0, zoom: 1 },
];
const HITS = [
  { frame: sec(8.4), frames: 2 as const, pixels: 4 },
  { frame: sec(21.9), frames: 3 as const, pixels: 7 },
  { frame: sec(22.9), frames: 3 as const, pixels: 6 },
  { frame: sec(SNAP_T), frames: 4 as const, pixels: 16 },
  { frame: sec(26.05), frames: 4 as const, pixels: 10 },
  { frame: sec(40.4), frames: 2 as const, pixels: 5 },
];
// camera-space point → screen pixels
const toPx = (c: { x: number; y: number; zoom: number }, p: { x: number; y: number }) => ({
  x: 540 + 193 * (c.zoom * p.x + c.x),
  y: 960 - 193 * (c.zoom * p.y + c.y),
});

// ---------- overlays ----------
const PILLS: [number, string][] = [
  [0, "ARIZONA, 1991"], [6.2, "ZERO WIND"], [20.55, "THE SNAP"], [31.6, "STRESS WOOD"], [42.0, "USE THIS TODAY"], [52.3, "BUILD YOUR ROOTS"],
];
const CAPTIONS: [number, string][] = [
  [0, "PERFECT COMFORT"], [4.81, "BROKEN"], [6.44, "NO WIND"], [8.1, "PERFECT WATER"], [9.4, "PERFECT WARMTH"], [10.81, "2× FASTER"],
  [13.01, "OPEN RIDGE"], [15.76, "BEND"], [18.27, "THICKER"], [20.78, "GLASS DOWN"], [23.06, "REAL WIND"], [25.1, "SNAP"],
  [27.96, "BENT BACK"], [31.0, "HOW?!"], [31.75, ""], [42.47, "STOP REMOVING IT"], [46.0, ""], [53.1, "YOUR ONE HARD REP?"],
];
const pick = (list: [number, string][], t: number) => {
  let i = 0;
  while (i < list.length - 1 && t >= list[i + 1][0]) i++;
  return { text: list[i][1], start: list[i][0], since: t - list[i][0] };
};
const pop = (since: number) => 1 + 0.14 * (1 - q(since, 0, 0.22));

// shared Callout (gold ring) turned red for a failure
function RedRing(p: { x: number; y: number; size: number; at: number }) {
  return (
    <div style={{ position: "absolute", inset: 0, filter: "hue-rotate(-52deg) saturate(1.6)" }}>
      <Callout kind="circle" {...p} />
    </div>
  );
}

function Rings({ cx, cy, r, n, ecc, pale, k }: { cx: number; cy: number; r: number; n: number; ecc: number; pale: boolean; k: number }) {
  const shown = Math.max(1, Math.round(n * k));
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 14} fill={pale ? "#8a6a4a" : "#5a3d26"} />
      <circle cx={cx} cy={cy} r={r} fill={pale ? "#f3e4c2" : "#c98f55"} />
      {range(shown).map((i) => {
        const f = (i + 1) / n;
        return (
          <circle key={i} cx={cx + ecc * f * r * 0.35} cy={cy} r={r * f} fill="none" stroke={pale ? "#d8c39a" : "#7a4a26"} strokeWidth={pale ? 2.5 : 4.5} opacity={pale ? 0.7 : 0.95} />
        );
      })}
      {pale ? <circle cx={cx} cy={cy} r={r * 0.32} fill="#6b5236" opacity={0.85 * k} /> : null}
    </g>
  );
}

function CrossSection({ t }: { t: number }) {
  const k = q(t, 31.75, 32.15) * (1 - q(t, 40.15, 40.4));
  if (k <= 0.01) return null;
  const grow = q(t, 32.0, 34.2);
  const growPale = q(t, 34.6, 35.8);
  return (
    <div style={{ position: "absolute", left: 100, top: 470, width: 780, height: 760, opacity: k, transform: `scale(${0.92 + 0.08 * k})`, borderRadius: 36, background: "rgba(10,16,24,0.94)", border: "3px solid rgba(255,255,255,0.18)", fontFamily: sans, color: "white" }}>
      <div style={{ position: "absolute", top: 30, width: "100%", textAlign: "center", fontWeight: 900, fontSize: 52, letterSpacing: 2 }}>INSIDE THE TRUNK</div>
      <svg style={{ position: "absolute", left: 0, top: 110 }} width={780} height={430}>
        <Rings cx={200} cy={215} r={165} n={14} ecc={1} pale={false} k={grow} />
        <Rings cx={580} cy={215} r={165} n={5} ecc={0} pale k={growPale} />
        {/* wind arrows pressing on the hero's trunk */}
        {range(3).map((i) => (
          <path key={i} d={`M${20 + ((t * 120 + i * 40) % 60)} ${130 + i * 80} h40`} stroke="#bfe9ff" strokeWidth={8} strokeLinecap="round" opacity={grow} />
        ))}
      </svg>
      <div style={{ position: "absolute", top: 572, left: 0, width: 390, textAlign: "center", fontWeight: 900, fontSize: 40, color: "#ffd46a", lineHeight: 1.1 }}>
        WIND-TESTED<br /><span style={{ color: "#36fc9e" }}>STRESS WOOD</span>
      </div>
      <div style={{ position: "absolute", top: 572, left: 390, width: 390, textAlign: "center", fontWeight: 900, fontSize: 40, color: "#e7d6b0", lineHeight: 1.1 }}>
        NO WIND<br /><span style={{ color: "#ff5a6a" }}>WEAK CORE</span>
      </div>
      {t > 33.5 && <Callout kind="check" x={330} y={170} size={130} at={sec(33.5)} />}
      {t > 36.0 && <Callout kind="cross" x={710} y={170} size={130} at={sec(36.0)} />}
    </div>
  );
}

function PrincipleCard({ t }: { t: number }) {
  const k = 1 - q(t, 42.05, 42.3);
  if (t < 40.35 || k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1430 }}>
        <Principle at={sec(40.4)}>Stress inoculation</Principle>
      </div>
      <div style={{ position: "absolute", top: 1132, width: "100%", display: "flex", justifyContent: "center", opacity: q(t, 40.7, 41.0) }}>
        <div style={{ background: "#061532f2", borderRadius: 999, padding: "12px 34px", fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 4, color: "#ffce52" }}>BIOSPHERE 2 · ARIZONA, 1991</div>
      </div>
    </div>
  );
}

function RuleCard({ t }: { t: number }) {
  const k = q(t, 46.1, 46.4) * (1 - q(t, 52.0, 52.3));
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 120, width: 840, top: 1300, opacity: k, transform: `scale(${0.88 + 0.12 * q(t, 46.1, 46.35)})`, background: "rgba(8,22,46,0.92)", border: "4px solid #ffca41", borderRadius: 30, padding: "22px 20px", textAlign: "center", fontFamily: sans, fontWeight: 900, color: "white" }}>
      <div style={{ fontSize: 66, lineHeight: 1.04 }}>KEEP ONE<br /><span style={{ color: "#ffce52" }}>HARD REP DAILY</span></div>
    </div>
  );
}

function Biosphere() {
  const f = useCurrentFrame(),
    time = f / FPS,
    // a white flash covers the reset to frame 0 for the loop
    t = time >= 55.45 ? (56 - time) * 0.15 : time;
  const { storm, golden, glassDown, growF, growH } = signals(t);
  const open = 1; // the ridge is always open to the wind
  const g = gust(t);

  // ---- hero tree: slower, thicker, bends and springs back ----
  const hH = 1.15 + 0.5 * growH;
  const rH = 0.05 + 0.065 * growH;
  const stormBend = 0.95 * q(t, 22.9, 24.6) * (1 - q(t, 28.0, 29.0)) + 0.12 * Math.sin((t - 28.0) * 9) * Math.exp(-Math.max(0, t - 28.5) * 1.6) * u(t, 28.5, 28.6);
  const bendH = (0.1 + 0.12 * g) * (1 - storm) + storm * (0.35 + 0.15 * Math.sin(t * 6)) * 0 + stormBend + 0.06 * storm * Math.sin(t * 7);
  const segsH = chain(hH, Math.max(-0.05, bendH), 8);
  const topH = segsH[segsH.length - 1];

  // ---- foil tree: twice as tall, thin, perfectly still, then snaps ----
  const hF = 1.25 + 2.1 * growF;
  const rF = 0.05 + 0.012 * growF;
  const shudder = q(t, 23.8, SNAP_T) * 0.03 * Math.sin(t * 38);
  const bendF = t < SNAP_T ? 0.18 * q(t, 22.9, 23.9) + shudder : 0.1;
  const brk = 0.55;
  const lowerF = chain(hF * brk, bendF * brk, 4);
  const upperF = chain(hF * (1 - brk), bendF * (1 - brk), 5, lowerF[lowerF.length - 1].a);
  const brkPt = lowerF[lowerF.length - 1];
  const fall = u(t, SNAP_T, SNAP_T + 0.95);
  const fallE = fall * fall;
  const land = SNAP_T + 0.95;
  const bounce = t > land ? 0.05 * Math.sin((t - land) * 14) * Math.exp(-(t - land) * 6) : 0;

  // ---- dial + comfort counter ----
  const dialK = 0.55 + 0.45 * q(t, 6.7, 8.4);
  const mist = q(t, 0, 0.1) * (1 - glassDown) * (0.55 + 0.45 * q(t, 7.9, 8.6));
  const warmth = q(t, 9.2, 9.8) * (1 - glassDown);

  // ---- hero (TESTED) ----
  const trunkHand = (y: number) => new V(0.02, y, 0.52);
  const steady = stand(t, [trunkHand(1.0 + 0.02 * g), new V(-0.24, 0.82, 0.08)], { lean: 0.1 + 0.05 * g, headPitch: 0.08, headYaw: 0.1, browAngle: 0.1 }, 0.24, 2);
  const braced = stand(t, [new V(0.12, 1.42 + 0.03 * Math.sin(t * 8), 0.3), trunkHand(1.02)], { lean: 0.2, headPitch: 0.15, headYaw: -0.15, browAngle: 0.28, hip: new V(0, 0.8, -0.02) }, 0.3, 2);
  const calm = stand(t, [new V(0.24, 0.78, 0.06), new V(-0.24, 0.78, 0.06)], { lean: 0.02, headPitch: -0.04, headYaw: 0, browAngle: 0.05 }, 0.24, 2);
  let heroPose: Pose;
  if (t < 6.0) heroPose = steady;
  else if (t < 6.8) heroPose = lerpPose(steady, kneel(t), q(t, 6.0, 6.8));
  else if (t < 12.4) heroPose = kneel(t);
  else if (t < 13.2) heroPose = lerpPose(kneel(t), steady, q(t, 12.4, 13.2));
  else if (t < 22.7) heroPose = steady;
  else if (t < 31.6) heroPose = lerpPose(steady, braced, q(t, 22.7, 23.3) * (1 - q(t, 29.2, 30.2)));
  else if (t < 44) heroPose = lerpPose(steady, calm, q(t, 41.6, 43.5));
  else if (t < 52) {
    const win = triumphCycle((t - 49.4) / 2.6);
    heroPose = t > 49.4 && t < 52 ? lerpPose(calm, win.pose, q(t, 49.4, 49.8) * (1 - q(t, 51.5, 52))) : calm;
  } else heroPose = lerpPose(calm, steady, q(t, 52.2, 54.8));
  const heroYaw = HERO_FACE - 0.75 * (q(t, 42.3, 43.6) - q(t, 52.2, 54.6));

  // ---- foil (SHELTERED) ----
  const admire = stand(t, [new V(0.2, 0.92, -0.06), new V(-0.2, 0.92, -0.06)], { headPitch: -0.18, headYaw: 0.1, browAngle: 0.42, lean: -0.05 }, 0.16, 5);
  const dialPose = stand(t, [new V(0.24, 0.92, -0.04), new V(-0.02 + 0.02 * Math.sin(t * 6), 1.14, 0.34)], { headPitch: 0.15, browAngle: 0.45, lean: 0.08 }, 0.16, 5);
  const lookUp = stand(t, [new V(0.42, 1.35, 0.15), new V(-0.42, 1.35, 0.15)], { headPitch: -0.55, browAngle: 0.35, lean: -0.08 }, 0.18, 5);
  const laugh = 0.02 * Math.abs(Math.sin(t * 9));
  const mock = stand(t, [new V(0.2, 0.95 + laugh, 0.05), new V(-0.08, 1.38, 0.6)], { headPitch: -0.1 - laugh, headYaw: -0.05, browAngle: 0.5, lean: -0.08, hip: new V(0, 0.88 + laugh, 0) }, 0.17, 5);
  const startled = stand(t, [new V(0.3, 1.25, 0.25), new V(-0.3, 1.25, 0.25)], { headPitch: -0.3, headYaw: 0.4 * Math.sin(t * 2.5), browAngle: -0.2, lean: -0.1 }, 0.24, 5);
  const shocked = stand(t, [new V(0.2, 1.6, 0.1), new V(-0.2, 1.6, 0.1)], { headPitch: -0.15, browAngle: -0.3, lean: -0.12, blink: 0 }, 0.26, 5);
  const slump = stand(t, [new V(0.16, 0.74, 0.04), new V(-0.16, 0.74, 0.04)], { headPitch: 0.32, headYaw: -0.1, browAngle: -0.15, lean: 0.12 }, 0.16, 5);
  let foilPose: Pose;
  if (t < 6.0) foilPose = admire;
  else if (t < 6.7) foilPose = lerpPose(admire, dialPose, q(t, 6.0, 6.7));
  else if (t < 9.6) foilPose = dialPose;
  else if (t < 12.6) foilPose = lerpPose(dialPose, lookUp, q(t, 9.6, 10.4));
  else if (t < 20.7) foilPose = lerpPose(lookUp, mock, q(t, 12.6, 13.2));
  else if (t < SNAP_T) foilPose = lerpPose(mock, startled, q(t, 20.7, 21.3));
  else if (t < 42) foilPose = lerpPose(startled, shocked, q(t, SNAP_T + 0.1, SNAP_T + 0.5));
  else if (t < 52.2) foilPose = lerpPose(shocked, slump, q(t, 42, 43));
  else foilPose = lerpPose(slump, admire, q(t, 52.3, 54.8));
  // walk out of the dome in Act 4 (two steps), back for the loop
  const step = q(t, 44.2, 46.2) * (1 - q(t, 52.3, 54.8));
  if (step > 0 && step < 1) {
    const ph = Math.sin(step * Math.PI * 2);
    foilPose.left.ankle = foilPose.left.ankle.clone().add(new V(0, 0.08 * Math.max(0, ph), 0.12 * ph));
    foilPose.right.ankle = foilPose.right.ankle.clone().add(new V(0, 0.08 * Math.max(0, -ph), -0.12 * ph));
  }
  const foilX = FOIL_X - 0.55 * step - 0.22 * q(t, SNAP_T, SNAP_T + 0.4) * (1 - q(t, 42, 44.2));
  const foilYaw =
    t < 6.0 ? 0.9
      : t < 9.6 ? mix(0.9, -1.0, q(t, 6.0, 6.6))
        : t < 12.6 ? mix(-1.0, 0.55, q(t, 9.6, 10.3))
          : t < 20.7 ? mix(0.55, -1.05, q(t, 12.6, 13.2))
            : t < SNAP_T ? mix(-1.05, 0.35, q(t, 20.7, 21.3))
              : t < 42 ? mix(0.35, 0.45, q(t, SNAP_T, SNAP_T + 0.4))
                : t < 52.2 ? mix(0.45, -1.1, q(t, 43.6, 44.4))
                  : mix(-1.1, 0.9, q(t, 52.3, 54.8));

  // ---- camera ----
  const cam = kinetic(f >= sec(55.45) ? sec(55.45) + (f - sec(55.45)) : f, SHOTS, HITS, 193);
  const breakPx = toPx(cam, S(FTREE_X + brkPt.x, F + 0.2 + brkPt.y, FTREE_Z));
  const baseHPx = toPx(cam, S(HTREE_X, F + 0.35, HTREE_Z));
  const treeHPx = toPx(cam, S(HTREE_X + topH.x * 0.6, F + hH * 0.65, HTREE_Z));
  const dialPx = toPx(cam, S(DIAL_X, F + 0.2 + DIAL_Y, DIAL_Z + 0.05));
  const heroPx = toPx(cam, S(HERO_X, F + 1.0, HERO_Z));

  const pill = pick(PILLS, t);
  const cap = pick(CAPTIONS, t);
  const dim = 0.55 * q(t, 31.75, 32.1) * (1 - q(t, 42.05, 42.35));
  const sky = `linear-gradient(${mix(0, 1, storm) > 0.5 ? "#2c3446" : "#5ea7e6"}, ${storm > 0.5 ? "#59607a" : "#bfe1f5"} 46%, ${storm > 0.5 ? "#4a4a55" : "#f1d2a6"} 62%, #c59a70)`;

  return (
    <AbsoluteFill style={{ background: sky }}>
      <AbsoluteFill style={{ background: "linear-gradient(#202838,#4c5568 55%,#3d3b44)", opacity: 0.9 * storm }} />
      <AbsoluteFill style={{ background: "linear-gradient(#3b5a8c,#f0a95c 50%,#f7cf8a 62%,#8a6a50)", opacity: 0.85 * golden }} />
      <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: 193 }} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={["#fff8ec", "#8a7a6a", 1.75 - 0.6 * storm]} />
        <directionalLight position={[-4, 6, 6]} intensity={2.4 - 1.1 * storm} color={golden > 0.3 ? "#ffd9a0" : "#fff6e6"} />
        <directionalLight position={[3, 3, -4]} intensity={1.0} color="#9fd6ff" />
        <pointLight position={[-1.4, -0.4, 2]} intensity={7 * golden} distance={5} color="#ffc15a" />
        <group scale={cam.zoom} position={[cam.x, cam.y, 0]}>
          <group rotation-x={TILT}>
            <Backdrop storm={storm} golden={golden} />
            <Ridge />
            {/* dome plot: soil bed and ground cover */}
            {box(DMID, F - 0.6, 0, DR - DL + 0.4, 1.2, 2.4, "#6d5a49")}
            {box(DMID, F + 0.03, -0.1, DR - DL, 0.06, 2.0, "#4f3b2c")}
            {range(9).map((i) => (
              <mesh key={i} position={[DL + 0.2 + i * 0.25, F + 0.12, -0.6 + 0.6 * ((i * 0.37) % 1)]} scale={[0.14, 0.09, 0.12]}>
                <icosahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={i % 2 ? "#5fcf5a" : "#4ab04a"} flatShading />
              </mesh>
            ))}
            {[-2.75, -2.3, -1.95, -0.55, -0.35].map((x, i) => (
              <Tuft key={i} x={x} z={0.5 + 0.3 * ((i * 0.41) % 1)} sway={0.4 * g + 1.2 * storm} />
            ))}
            <Dial k={dialK} />
            {/* hero tree with a root flare that thickens as it grows */}
            <group position={[HTREE_X, F, HTREE_Z]}>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * (0.05 + 0.05 * growH), 0.04, 0]} rotation-z={s * 1.1}>
                  <coneGeometry args={[0.03 + 0.03 * growH, 0.22 + 0.14 * growH, 6]} />
                  <meshStandardMaterial color="#5a3d26" roughness={0.95} />
                </mesh>
              ))}
              <mesh position={[0, 0.03, 0]} scale={[1, 0.3, 1]}>
                <sphereGeometry args={[0.24 + 0.08 * growH, 14, 8]} />
                <meshStandardMaterial color="#6b4e37" roughness={1} />
              </mesh>
              <Trunk segs={segsH} r0={rH} r1={rH * 0.45} color="#5d4029" />
              <group position={[topH.x, topH.y + 0.18, 0]} rotation-z={-topH.a * 0.6}>
                <Canopy rx={0.34 + 0.08 * growH} ry={0.5 + 0.1 * growH} color="#2f8a3e" light="#3fa34c" shake={0.02 + 0.05 * g + 0.08 * storm} seed={t * 6} />
              </group>
            </group>
            {/* foil tree: lower trunk stays; the top snaps off, falls toward camera and stays in shot */}
            <group position={[FTREE_X, F + 0.2, FTREE_Z]}>
              <Trunk segs={lowerF} r0={rF} r1={rF * 0.8} color="#8a6a48" />
              {t >= SNAP_T && <Break y={brkPt.y} r={rF * 0.8} />}
              {(() => {
                const pivotY = mix(brkPt.y, 0.12, fallE) + bounce;
                const pivotX = brkPt.x + 0.2 * fallE;
                return (
                  <group position={[pivotX, pivotY, 0.1 * fallE]} rotation-x={1.3 * fallE} rotation-z={-0.62 * fallE}>
                    <group position={[-brkPt.x, -brkPt.y, 0]}>
                      <group position={[brkPt.x, brkPt.y, 0]}>
                        <Trunk segs={upperF.map((s) => ({ ...s, x: s.x - upperF[0].x, y: s.y - upperF[0].y }))} r0={rF * 0.8} r1={rF * 0.35} color="#8a6a48" />
                        {t >= SNAP_T && <Break y={0} r={rF * 0.8} flip={-1} />}
                        {(() => {
                          const top = upperF[upperF.length - 1];
                          return (
                            <group position={[top.x - upperF[0].x, top.y - upperF[0].y + 0.25 + 0.3 * growF, 0]}>
                              <Canopy rx={0.3 + 0.2 * growF} ry={0.45 + 0.55 * growF} color="#59d14f" light="#7ee36a" shake={t < SNAP_T ? 0.03 * storm + shudder : 0} seed={t * 4} />
                            </group>
                          );
                        })()}
                      </group>
                    </group>
                  </group>
                );
              })()}
            </group>
            {/* hero */}
            <group position={[HERO_X, F, HERO_Z]} rotation-y={heroYaw}>
              <NightActor clothing role="hero" look="contrast" pose={heroPose} seconds={t} />
            </group>
            {/* foil */}
            <group position={[foilX, F + 0.2 * (1 - q(t, 44.2, 45.4) * (1 - q(t, 52.3, 54.8))), FOIL_Z]} rotation-y={foilYaw}>
              <NightActor clothing role="rival" look="contrast" pose={foilPose} seconds={t} />
            </group>
            <Dome down={glassDown} mist={mist} warmth={warmth} t={t} />
            <Wind t={t} open={open} storm={storm} xMax={glassDown > 0.6 ? 3 : DL - 0.05} />
            {/* warm dawn rim behind the hero */}
            <Glow at={[HERO_X, F + 1.0, HERO_Z - 0.3]} color="#ffd27a" w={2.4} h={3.0} opacity={0.55 * golden} />
          </group>
        </group>
      </ThreeCanvas>
      {/* comfort counter beside the dial */}
      {t > 6.5 && t < 10.3 && (
        <div style={{ position: "absolute", left: dialPx.x - 340, width: 680, top: dialPx.y + 70 * cam.zoom, textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: 64, color: dialK > 0.98 ? "#ffcf5a" : "#ffffff", WebkitTextStroke: "9px #0b1222", paintOrder: "stroke fill", textShadow: "0 4px 10px #000a", transform: `scale(${pop(t - 8.4)})` }}>
          {`COMFORT ${Math.round(dialK * 100)}%`}
        </div>
      )}
      {t > 7.0 && t < 10.2 && <Callout kind="circle" x={dialPx.x} y={dialPx.y} size={52 * cam.zoom} at={sec(7.0)} />}
      {t > 18.4 && t < 20.4 && <Callout kind="circle" x={baseHPx.x} y={baseHPx.y} size={70 * cam.zoom} at={sec(18.4)} />}
      {t > 25.25 && t < 27.7 && (
        <>
          <RedRing x={breakPx.x} y={breakPx.y} size={60 * cam.zoom} at={sec(25.25)} />
          <Callout kind="cross" x={breakPx.x + 40 * cam.zoom} y={breakPx.y - 40 * cam.zoom} size={36 * cam.zoom} at={sec(25.45)} />
        </>
      )}
      {t > 29.0 && t < 30.75 && (
        <>
          <Callout kind="circle" x={treeHPx.x} y={treeHPx.y} size={115 * cam.zoom} at={sec(29.0)} />
          <Callout kind="check" x={treeHPx.x + 60 * cam.zoom} y={treeHPx.y - 55 * cam.zoom} size={40 * cam.zoom} at={sec(29.2)} />
        </>
      )}
      {t > 46.6 && t < 49.3 && <Callout kind="check" x={heroPx.x + 50 * cam.zoom} y={heroPx.y - 80 * cam.zoom} size={50 * cam.zoom} at={sec(46.6)} />}
      <AbsoluteFill style={{ background: "#08101c", opacity: dim }} />
      <CrossSection t={t} />
      <PrincipleCard t={t} />
      <RuleCard t={t} />
      {/* shared top-centre keyword pill, lowered into the HUD band (y 220-360) */}
      <div style={{ position: "absolute", left: 0, top: 54, width: 1080, height: 400 }}>
        <Keyword key={pill.text} at={pill.start === 0 ? -10 : sec(pill.start)}>{pill.text}</Keyword>
      </div>
      {cap.text && (
        <div style={{ position: "absolute", top: 1480, width: "100%", textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: cap.text.length > 14 ? 76 : 92, color: cap.text === "HOW?!" ? "#ff8a7a" : "white", WebkitTextStroke: "10px #0b1222", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,.7)", transform: `scale(${pop(cap.since)})` }}>
          {cap.text}
        </div>
      )}
      <AbsoluteFill style={{ background: "#f4fbff", opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99) }} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="Biosphere" component={Biosphere} width={1080} height={1920} fps={60} durationInFrames={3360} />);
