import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { Vector3 as V } from "three";
import { NightActor } from "./stickman/NightActor";
import type { Pose } from "./stickman/rig";
import { triumphCycle } from "./stickman/triumph";
import { Glow } from "./stickman/NightMaterials";
import { kinetic, type Shot } from "./stickman/kinetic";
import { Callout, Keyword, Principle } from "./stickman/Explain";
import { sans } from "../../src/fonts";

// S01E09 The Zeigarnik Start (Claude Code, Dec 18 2026), the owner's 3:17 PM PKT beat spec.
// Two bright desk setups, split down the middle. STARTER (hero, teal CF hoodie) clicks a 2-minute desk timer,
// unrolls the blueprint and lays block 1 of 10 before the ding; his wall ring opens at 10 % ("UNFINISHED") and pulls
// him into steps 2, 3, 4. WAITER (foil, unbranded coral crew neck) paces under a MOTIVATION gauge stuck at 12 % and his
// PROJECT ring stays at 0 %. Act 3 is a head cutaway (closed idle bar vs open glowing ring) and the ZEIGARNIK EFFECT
// card (Berlin, 1927); Act 4 is the golden 100 % reveal, "START FOR 2 MINUTES ONLY", and the foil finally clicks his
// own timer. Every prop (both timers, blueprints, all 20 blocks, both rings, the gauge) is on screen from frame 0.
// Built on the shared #113 wardrobe (NightActor clothing), kinetic() camera and Explain overlays.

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
        roughness={extra.rough ?? 0.8}
        emissive={extra.emissive ?? "#000000"}
        emissiveIntensity={extra.glow ?? 0}
        transparent={extra.opacity !== undefined}
        opacity={extra.opacity ?? 1}
        depthWrite={extra.opacity === undefined || extra.opacity > 0.6}
      />
    </mesh>
  );
}

// ---------- poses (actor-local metres; +Z forward, +X = the actor's left = screen right when facing camera) ----------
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

function stand(t: number, hands: [V, V], o: Partial<Pose> = {}, stance = 0.17, seed = 2): Pose {
  return {
    hip: new V(0, 0.88 + 0.008 * Math.sin(t * 2.4), 0),
    lean: 0.06,
    left: { ankle: new V(stance, 0.063, 0.04), hand: hands[0] },
    right: { ankle: new V(-stance, 0.063, -0.04), hand: hands[1] },
    headPitch: 0.05,
    headYaw: 0,
    blink: blinkAt(t, seed),
    ...o,
  };
}

// ---------- layout (scene metres; ortho 193 px / m) ----------
const K = 1.35; // scene scale: 260 px / m in the wide shot, so both actors read large
const F = -1.6; // floor
const TILT = 0.12;
const WALL_Z = -1.3;
const WALL_TOP = F + 4.0;
const HX = -0.95, FX = 0.8; // hero / foil stand behind their desks (key content inside x 100-880)
const AZ = -0.35; // actors' z
const DZ = 0.15; // desk centre z
const DESK_Y = F + 0.95; // desk top
const RING_Y = F + 2.42, RING_R = 0.42;
const GAUGE_X = FX, GAUGE_Y = F + 3.12;
// desk-local item spots (x from the desk centre)
const TRAY_X = -0.43, BUILD_X = 0.02, TIMER_X = 0.44, TIMER_Z = 0.08;
const BLOCK = 0.085;

// a scene point → camera space (the scene group tilts by TILT about X)
const S = (x: number, y: number, z: number) => ({ x: K * x, y: K * (y * Math.cos(TILT) - z * Math.sin(TILT)) });

// ---------- story ----------
const CLICK_T = 1.3; // hero starts the 2-minute timer
const DING_T = 15.5; // ... and it rings
// hero lays block k (0-based) at LAND[k]; step 1 before the ding, 2-4 on the spoken "two... three... four",
// 5-9 behind the Act 3 cutaway, 10 on the golden reveal
const LAND = [14.45, 23.3, 24.25, 25.25, 31.0, 32.6, 34.2, 35.8, 37.4, 42.75];
const LIFT = 0.75;
const FOIL_CLICK = 50.95;

function signals(t: number) {
  const golden = q(t, 42.2, 43.6) * (1 - q(t, 54.0, 55.2));
  const steps = LAND.filter((l) => t >= l).length;
  // the ring fills 0.3 s after each landing
  const fill = LAND.reduce((s, l) => s + 0.1 * q(t, l, l + 0.35), 0);
  const unroll = q(t, 10.75, 11.55);
  const foilStart = q(t, FOIL_CLICK, FOIL_CLICK + 0.4) * (1 - q(t, 53.5, 54.8));
  return { golden, steps, fill, unroll, foilStart };
}

// timer readout (2:00 → 0:00 over CLICK_T..DING_T, compressed time)
function timerText(t: number, start: number, end: number) {
  if (t < start) return "02:00";
  const s = Math.max(0, Math.ceil(120 * (1 - (t - start) / (end - start))));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// block k's slot in the tray (desk-local) and in the tower
function traySlot(k: number) {
  return new V(TRAY_X + ((k % 3) - 1) * 0.095, 0.03 + BLOCK / 2, -0.15 + Math.floor(k / 3) * 0.095);
}
function towerSlot(k: number) {
  // a 5 × 2 wall, bottom row first, so the build never hides the hero's chest
  return new V(BUILD_X + ((k % 5) - 2) * (BLOCK + 0.008), 0.02 + BLOCK / 2 + Math.floor(k / 5) * (BLOCK + 0.006), 0.0);
}
// where block k is at time t (desk-local), and how far through its carry it is
function blockAt(k: number, t: number, landAt: number | null) {
  if (landAt === null || t < landAt - LIFT) return { p: traySlot(k), carry: 0 };
  if (t >= landAt) return { p: towerSlot(k), carry: 1 };
  const c = q(t, landAt - LIFT, landAt);
  const p = traySlot(k).lerp(towerSlot(k), c);
  p.y += 0.28 * Math.sin(Math.PI * c);
  return { p, carry: c };
}

// ---------- props ----------
function Desk({ x, hero, golden }: { x: number; hero: boolean; golden: number }) {
  const top = hero ? "#f3f6f8" : "#f6efe9";
  const edge = hero ? "#13cfe6" : "#ff8a6a";
  return (
    <group position={[x, DESK_Y, DZ]}>
      {box(0, -0.03, 0, 1.22, 0.06, 0.6, top, 0, { rough: 0.45, emissive: "#ffcf6a", glow: hero ? 0.18 * golden : 0 })}
      {box(0, -0.065, 0.3, 1.22, 0.025, 0.02, edge, 0, { emissive: edge, glow: 0.6 })}
      {box(0, -0.12, -0.27, 1.1, 0.08, 0.03, "#9aa6b2", 0, { metal: 0.5, rough: 0.35 })}
      {[-0.56, 0.56].map((sx) =>
        [-0.24, 0.24].map((sz) => <React.Fragment key={`${sx}${sz}`}>{box(sx, -0.48, sz, 0.04, 0.9, 0.04, "#7d8a96", 0, { metal: 0.5, rough: 0.35 })}</React.Fragment>),
      )}
    </group>
  );
}

function Blueprint({ unroll }: { unroll: number }) {
  const w = 0.78, d = 0.42, x0 = BUILD_X - 0.36;
  const k = 0.12 + 0.88 * unroll;
  return (
    <group position={[0, 0.004, 0.02]}>
      <mesh position={[x0 + (w * k) / 2, 0, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[w * k, d]} />
        <meshStandardMaterial color="#1f63c4" roughness={0.7} emissive="#1f63c4" emissiveIntensity={0.15} />
      </mesh>
      {/* grid lines */}
      {range(7).map((i) => {
        const gx = x0 + 0.05 + i * 0.11;
        return gx < x0 + w * k - 0.02 ? (
          <mesh key={i} position={[gx, 0.002, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.006, d - 0.04]} />
            <meshBasicMaterial color="#cfe6ff" transparent opacity={0.8} />
          </mesh>
        ) : null;
      })}
      {range(4).map((i) => (
        <mesh key={`h${i}`} position={[x0 + (w * k) / 2, 0.002, -d / 2 + 0.06 + i * 0.1]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[Math.max(0.01, w * k - 0.04), 0.006]} />
          <meshBasicMaterial color="#cfe6ff" transparent opacity={0.8} />
        </mesh>
      ))}
      {/* the roll */}
      <mesh position={[x0 + w * k, 0.03, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.032, 0.032, d + 0.02, 16]} />
        <meshStandardMaterial color="#2a73d6" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Tray() {
  return (
    <group>
      {box(TRAY_X, 0.012, 0.0, 0.32, 0.025, 0.44, "#5b6672", 0, { metal: 0.3, rough: 0.5 })}
      {box(TRAY_X - 0.16, 0.035, 0, 0.015, 0.05, 0.44, "#4a5560")}
      {box(TRAY_X + 0.16, 0.035, 0, 0.015, 0.05, 0.44, "#4a5560")}
    </group>
  );
}

function Blocks({ t, lands, hero, golden }: { t: number; lands: (number | null)[]; hero: boolean; golden: number }) {
  return (
    <group>
      {range(10).map((k) => {
        const { p } = blockAt(k, t, lands[k]);
        const placed = lands[k] !== null && t >= (lands[k] as number);
        const col = placed ? (golden > 0.5 ? "#ffcf4a" : hero ? "#29d3ea" : "#ff9a7a") : k % 2 ? "#a9b7c4" : "#c3ced8";
        return (
          <mesh key={k} position={[p.x, p.y, p.z]}>
            <boxGeometry args={[BLOCK, BLOCK, BLOCK]} />
            <meshStandardMaterial color={col} roughness={0.45} emissive={placed ? col : "#000000"} emissiveIntensity={placed ? 0.25 + 0.5 * golden : 0} />
          </mesh>
        );
      })}
      {/* base plate of the build */}
      {box(BUILD_X, 0.01, 0, 0.5, 0.02, 0.14, "#3c4652", 0, { metal: 0.4, rough: 0.4 })}
    </group>
  );
}

function Timer({ press, lit, ring }: { press: number; lit: number; ring: number }) {
  return (
    <group position={[TIMER_X, 0, TIMER_Z]} rotation-y={-0.25}>
      {box(0, 0.075, 0, 0.26, 0.15, 0.17, "#1c2533", 0, { metal: 0.5, rough: 0.35 })}
      {/* screen */}
      {box(0, 0.078, 0.087, 0.21, 0.09, 0.004, "#0a1a12", 0, { emissive: ring > 0 ? "#ffd84a" : "#36fc9e", glow: 0.35 + 0.9 * lit + 1.2 * ring })}
      {/* the big button on top */}
      <mesh position={[0, 0.165 - 0.025 * press, 0]}>
        <cylinderGeometry args={[0.042, 0.046, 0.035, 20]} />
        <meshStandardMaterial color="#ff3b4a" emissive="#ff3b4a" emissiveIntensity={0.25 + 0.6 * press} roughness={0.4} />
      </mesh>
      {box(-0.095, 0.157, 0.03, 0.035, 0.015, 0.035, "#c9d3de")}
    </group>
  );
}

// the wall PROJECT ring: a dim full track + a glowing arc that grows clockwise from 12 o'clock
function Ring({ x, p, color, track, pulse, golden }: { x: number; p: number; color: string; track: string; pulse: number; golden: number }) {
  const arc = Math.max(0.0001, Math.min(1, p)) * Math.PI * 2;
  const c = golden > 0.5 ? "#ffcf4a" : color;
  const endA = Math.PI / 2 - arc;
  return (
    <group position={[x, RING_Y, WALL_Z + 0.06]}>
      <mesh position-z={-0.03}>
        <circleGeometry args={[RING_R + 0.12, 48]} />
        <meshStandardMaterial color="#17202e" roughness={0.6} />
      </mesh>
      <mesh>
        <torusGeometry args={[RING_R, 0.045, 12, 96]} />
        <meshStandardMaterial color={track} roughness={0.6} />
      </mesh>
      {p > 0.002 && (
        <mesh rotation-z={-Math.PI / 2} scale={[-1, 1, 1]}>
          <torusGeometry args={[RING_R, 0.062, 14, 96, arc]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9 + 0.8 * pulse} roughness={0.3} toneMapped={false} />
        </mesh>
      )}
      {/* the open end: a pulsing bead where the loop is still open */}
      {p > 0.002 && p < 0.999 && (
        <mesh position={[Math.cos(endA) * RING_R, Math.sin(endA) * RING_R, 0.02]} scale={1 + 0.35 * pulse}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshStandardMaterial color="#ffffff" emissive={c} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      )}
      <Glow at={[0, 0, 0.05]} color={c} w={1.9} h={1.9} opacity={p > 0.002 ? 0.25 + 0.3 * pulse + 0.3 * golden : 0} />
    </group>
  );
}

function Gauge({ t, x }: { t: number; x: number }) {
  // MOTIVATION gauge: a half dial whose needle trembles at 12 % and never climbs
  const k = 0.12 + 0.012 * Math.sin(t * 7.3) + 0.008 * Math.sin(t * 13.1);
  const a = Math.PI * (1 - k);
  return (
    <group position={[x, GAUGE_Y, WALL_Z + 0.06]}>
      <mesh position-z={-0.02}>
        <circleGeometry args={[0.36, 40, 0, Math.PI]} />
        <meshStandardMaterial color="#17202e" roughness={0.6} />
      </mesh>
      {range(10).map((i) => {
        const aa = Math.PI * (1 - (i + 0.5) / 10);
        return (
          <mesh key={i} position={[Math.cos(aa) * 0.27, Math.sin(aa) * 0.27, 0]} rotation-z={aa - Math.PI / 2}>
            <boxGeometry args={[0.07, 0.035, 0.01]} />
            <meshBasicMaterial color={i < 2 ? "#ff3b4a" : i < 6 ? "#ffcf4a" : "#36fc9e"} toneMapped={false} />
          </mesh>
        );
      })}
      <group rotation-z={a - Math.PI / 2} position-z={0.02}>
        {box(0, 0.12, 0, 0.022, 0.24, 0.01, "#ffffff")}
      </group>
      <mesh position-z={0.03}>
        <circleGeometry args={[0.035, 20]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Room() {
  return (
    <group>
      {/* back walls: cool studio (hero, left) | warm studio (foil, right) */}
      {box(-1.2, F + WALL_TOP / 2 - F / 2, WALL_Z - 0.05, 2.4, WALL_TOP - F, 0.1, "#e3edf3", 0, { rough: 0.9 })}
      {box(1.2, F + WALL_TOP / 2 - F / 2, WALL_Z - 0.05, 2.4, WALL_TOP - F, 0.1, "#f2e2d8", 0, { rough: 0.9 })}
      {/* the split */}
      {box(0, (WALL_TOP + F) / 2, WALL_Z + 0.3, 0.08, WALL_TOP - F, 0.7, "#0d1626", 0, { rough: 0.6 })}
      {/* floor + the stage front down to the bottom of the frame */}
      {box(-1.2, F - 0.05, -0.05, 2.4, 0.1, 2.5, "#c7d3db", 0, { rough: 0.7 })}
      {box(1.2, F - 0.05, -0.05, 2.4, 0.1, 2.5, "#d9c1ae", 0, { rough: 0.7 })}
      {box(-1.2, F - 1.8, 1.15, 2.4, 3.5, 0.1, "#9fb0bd", 0, { rough: 0.8 })}
      {box(1.2, F - 1.8, 1.15, 2.4, 3.5, 0.1, "#b99c88", 0, { rough: 0.8 })}
      {box(0, F - 1.8, 1.22, 0.08, 3.5, 0.06, "#0d1626")}
      {box(-1.2, F + 0.06, WALL_Z + 0.01, 2.4, 0.12, 0.02, "#b7c6d0")}
      {box(1.2, F + 0.06, WALL_Z + 0.01, 2.4, 0.12, 0.02, "#d8bba8")}
      {/* hero side: a shelf with a plant and books above his ring */}
      {box(HX, F + 3.05, WALL_Z + 0.12, 0.62, 0.04, 0.22, "#8a6a4a")}
      <mesh position={[HX - 0.12, F + 3.16, WALL_Z + 0.12]}>
        <cylinderGeometry args={[0.07, 0.06, 0.16, 16]} />
        <meshStandardMaterial color="#e8eef2" roughness={0.5} />
      </mesh>
      {range(5).map((i) => (
        <mesh key={i} position={[HX - 0.12 + 0.05 * Math.cos(i * 1.3), F + 3.32 + 0.04 * (i % 2), WALL_Z + 0.12 + 0.05 * Math.sin(i * 1.3)]} scale={[0.07, 0.11, 0.07]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 2 ? "#3fa34c" : "#2f8a3e"} flatShading />
        </mesh>
      ))}
      {range(3).map((i) => box(HX + 0.08 + i * 0.07, F + 3.16, WALL_Z + 0.12, 0.05, 0.2, 0.14, ["#13cfe6", "#ffcf4a", "#f4f7fb"][i]))}
      {/* ceiling lamps */}
      {[HX, FX].map((x) => (
        <group key={x}>{box(x, WALL_TOP - 0.18, -0.4, 0.8, 0.05, 0.22, "#f4f7fb", 0, { emissive: "#ffffff", glow: 0.8 })}</group>
      ))}
    </group>
  );
}

// ---------- camera: shared kinetic() keys (frames at 60 fps; targets in camera space) ----------
const sec = (s: number) => Math.round(s * FPS);
const ringC = (x: number) => S(x, RING_Y, WALL_Z);
const deskC = (x: number) => S(x, DESK_Y + 0.25, DZ);
const HT = S(HX + TIMER_X, DESK_Y + 0.08, DZ + TIMER_Z), FT = S(FX - TIMER_X, DESK_Y + 0.08, DZ + TIMER_Z);
const HR = ringC(HX), FR = ringC(FX), HD = deskC(HX), FD = deskC(FX);
const GA = S(GAUGE_X, GAUGE_Y, WALL_Z);
const HB = S(HX + BUILD_X, DESK_Y + 0.15, DZ);
const mid = (a: { x: number; y: number }, b: { x: number; y: number }, dy = 0) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + dy });
const HM = mid(HR, HD), FM = mid(FR, FD), FG = mid(GA, FD);
const W = { x: -0.08, y: -0.1, zoom: 1.12 }; // the wide split (frame 0, Act 3 and the loop)
const SHOTS: [Shot, ...Shot[]] = [
  { frame: 0, ...W },
  { frame: sec(0.9), x: HM.x * 0.3, y: -0.2, zoom: 1.3, move: "push" },
  { frame: sec(1.15), x: HT.x, y: HT.y + 0.1, zoom: 3.0, move: "snap" },
  { frame: sec(2.75), x: HT.x, y: HT.y + 0.1, zoom: 3.06, move: "push" },
  { frame: sec(3.05), x: FM.x, y: FM.y + 0.15, zoom: 1.6, move: "whip" },
  { frame: sec(4.3), x: FM.x, y: FM.y + 0.15, zoom: 1.64, move: "push" },
  { frame: sec(4.6), x: FG.x, y: FG.y, zoom: 1.35, move: "push" },
  { frame: sec(6.75), x: FG.x, y: FG.y, zoom: 1.38, move: "push" },
  { frame: sec(7.0), x: FR.x, y: FR.y, zoom: 2.3, move: "snap" },
  { frame: sec(8.85), x: FR.x, y: FR.y, zoom: 2.36, move: "push" },
  { frame: sec(9.1), x: GA.x, y: GA.y - 0.02, zoom: 2.7, move: "snap" },
  { frame: sec(10.4), x: GA.x, y: GA.y - 0.02, zoom: 2.75, move: "push" },
  { frame: sec(10.7), x: HD.x + 0.1, y: HD.y + 0.05, zoom: 1.75, move: "whip" },
  { frame: sec(11.75), x: HD.x + 0.1, y: HD.y + 0.05, zoom: 1.79, move: "push" },
  { frame: sec(11.95), x: HT.x, y: HT.y + 0.1, zoom: 3.1, move: "snap" },
  { frame: sec(13.25), x: HT.x, y: HT.y + 0.1, zoom: 3.15, move: "push" },
  { frame: sec(13.5), x: HB.x - 0.1, y: HB.y - 0.28, zoom: 2.0, move: "push" },
  { frame: sec(15.1), x: HB.x - 0.1, y: HB.y - 0.28, zoom: 2.04, move: "push" },
  { frame: sec(15.35), x: HT.x, y: HT.y + 0.1, zoom: 3.3, move: "snap" },
  { frame: sec(16.4), x: HT.x, y: HT.y + 0.1, zoom: 3.36, move: "push" },
  { frame: sec(16.65), x: HB.x - 0.1, y: HB.y - 0.26, zoom: 2.1, move: "push" },
  { frame: sec(18.05), x: HB.x - 0.1, y: HB.y - 0.26, zoom: 2.13, move: "push" },
  { frame: sec(18.35), x: HR.x, y: HR.y, zoom: 2.6, move: "snap" },
  { frame: sec(21.0), x: HR.x, y: HR.y - 0.03, zoom: 2.68, move: "push" },
  { frame: sec(21.5), x: HM.x + 0.05, y: HM.y, zoom: 1.5, move: "push" },
  { frame: sec(26.15), x: HM.x + 0.05, y: HM.y, zoom: 1.54, move: "push" },
  { frame: sec(26.45), x: FM.x, y: FM.y + 0.1, zoom: 1.75, move: "whip" },
  { frame: sec(29.6), x: FM.x, y: FM.y + 0.1, zoom: 1.8, move: "push" },
  { frame: sec(30.2), ...W, move: "push" },
  { frame: sec(42.0), ...W, zoom: 1.14, move: "push" },
  { frame: sec(42.3), x: HM.x + 0.05, y: HM.y - 0.3, zoom: 1.55, move: "snap" },
  { frame: sec(46.7), x: HM.x + 0.05, y: HM.y - 0.3, zoom: 1.6, move: "push" },
  { frame: sec(47.2), x: HM.x * 0.45, y: -0.45, zoom: 1.3, move: "push" },
  { frame: sec(50.2), x: HM.x * 0.45, y: -0.45, zoom: 1.33, move: "push" },
  { frame: sec(50.55), x: FT.x + 0.15, y: FD.y + 0.3, zoom: 1.9, move: "whip" },
  { frame: sec(52.0), x: FT.x + 0.15, y: FD.y + 0.3, zoom: 1.94, move: "push" },
  { frame: sec(52.35), x: -0.08, y: -0.2, zoom: 1.4, move: "whip" },
  { frame: sec(54.4), x: -0.08, y: -0.2, zoom: 1.43, move: "push" },
  { frame: sec(54.85), ...W, move: "whip" },
  { frame: sec(56), ...W },
];
const HITS = [
  { frame: sec(CLICK_T), frames: 2 as const, pixels: 5 },
  { frame: sec(DING_T), frames: 2 as const, pixels: 5 },
  { frame: sec(26.6), frames: 2 as const, pixels: 9 },
  { frame: sec(40.1), frames: 2 as const, pixels: 5 },
  { frame: sec(LAND[9]), frames: 3 as const, pixels: 6 },
  { frame: sec(FOIL_CLICK), frames: 2 as const, pixels: 4 },
];
// camera-space point → screen pixels
const toPx = (c: { x: number; y: number; zoom: number }, p: { x: number; y: number }) => ({
  x: 540 + 193 * (c.zoom * p.x + c.x),
  y: 960 - 193 * (c.zoom * p.y + c.y),
});

// ---------- overlays ----------
const PILLS: [number, string][] = [
  [0, "BERLIN, 1927"], [4.5, "MOTIVATION vs 2 MIN"], [18.0, "OPEN LOOP"], [30.0, "BRAIN TENSION"], [42.0, "USE THIS TODAY"], [52.0, "OPEN THE LOOP"],
];
const CAPTIONS: [number, string][] = [
  [0, "2 MINUTES"], [4.55, "WAITING TO FEEL READY"], [6.9, "0% STARTED"], [10.95, "SETS A TIMER"], [13.49, "JUST STEP ONE"], [15.5, "DING!"],
  [18.4, "10% = UNFINISHED"], [21.4, "STEP 2… 3… 4"], [26.5, "STILL AT ZERO"], [30.0, ""], [42.3, "DON'T WAIT"], [44.7, ""],
  [50.6, "HE FINALLY STARTS"], [53.0, "WHAT WILL YOU OPEN?"],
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

// wall / timer labels stay out of the HUD band and the caption band
// (critical text stays above the bottom 470 px: y ≤ 1450, owner's Dec 18 10:19 PM PKT standing lesson)
const vis = (y: number) => (y > 380 && y < 1300 ? 1 : 0);
const label = (size: number, color = "white"): React.CSSProperties => ({
  
  position: "absolute", textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: size, color,
  WebkitTextStroke: `${Math.max(4, size * 0.14)}px #0b1222`, paintOrder: "stroke fill", textShadow: "0 4px 10px #000a",
});

// a stylised head in profile with a thought inside it
function Head({ cx, cy, children }: { cx: number; cy: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <path d="M-95 70 C-125 10 -120 -95 -20 -120 C70 -140 130 -70 120 0 C118 25 140 40 132 52 C124 60 118 62 116 74 C114 92 100 104 76 102 L60 100 L58 140 L-70 140 L-74 100 C-84 92 -90 82 -95 70 Z"
        fill="#1a2740" stroke="#6f87a8" strokeWidth={5} />
      {children}
    </g>
  );
}

function Cutaway({ t }: { t: number }) {
  const k = q(t, 30.0, 30.4) * (1 - q(t, 39.75, 40.0));
  if (k <= 0.01) return null;
  const closedK = q(t, 30.4, 31.2);
  const openK = q(t, 33.4, 34.2);
  const stuck = q(t, 36.6, 37.2);
  const arc = 0.72 * openK; // open ring, 72 % drawn
  const pulse = 0.5 + 0.5 * Math.sin(t * 6);
  const R = 62;
  const circ = 2 * Math.PI * R;
  return (
    <div style={{ position: "absolute", left: 100, top: 470, width: 780, height: 760, opacity: k, transform: `scale(${0.92 + 0.08 * k})`, borderRadius: 36, background: "rgba(10,16,24,0.95)", border: "3px solid rgba(255,255,255,0.18)", fontFamily: sans, color: "white" }}>
      <div style={{ position: "absolute", top: 28, width: "100%", textAlign: "center", fontWeight: 900, fontSize: 50, letterSpacing: 2 }}>INSIDE YOUR BRAIN</div>
      <svg style={{ position: "absolute", left: 0, top: 110 }} width={780} height={400}>
        {/* left: never started = a closed, idle bar */}
        <g opacity={closedK}>
          <Head cx={200} cy={200}>
            <rect x={-62} y={-26} width={124} height={34} rx={17} fill="#2c3a50" stroke="#8a9bb4" strokeWidth={4} />
            <text x={0} y={60} textAnchor="middle" fill="#c3ced8" fontFamily={sans} fontWeight={900} fontSize={34}>0%</text>
          </Head>
        </g>
        {/* right: started = an open glowing ring pulling to close */}
        <g opacity={openK}>
          <Head cx={580} cy={200}>
            <circle cx={0} cy={-20} r={R} fill="none" stroke="#2c3a50" strokeWidth={14} />
            <circle cx={0} cy={-20} r={R} fill="none" stroke="#29e3fa" strokeWidth={14 + 4 * pulse * stuck} strokeLinecap="round"
              strokeDasharray={`${arc * circ} ${circ}`} transform="rotate(-90 0 -20)" style={{ filter: `drop-shadow(0 0 ${10 + 14 * pulse}px #29e3fa)` }} />
            {/* the pull: arrows chasing round into the gap */}
            {range(3).map((i) => {
              const a = -Math.PI / 2 + 2 * Math.PI * (0.76 + 0.07 * i + 0.05 * ((t * 1.5) % 1));
              return <circle key={i} cx={Math.cos(a) * R} cy={-20 + Math.sin(a) * R} r={7} fill="#ffffff" opacity={openK * (0.4 + 0.6 * pulse)} />;
            })}
          </Head>
        </g>
      </svg>
      <div style={{ position: "absolute", top: 530, left: 0, width: 390, textAlign: "center", fontWeight: 900, fontSize: 38, color: "#e7d6b0", lineHeight: 1.12, opacity: closedK }}>
        NOT STARTED<br /><span style={{ color: "#ff5a6a" }}>0% = ZERO PULL</span>
      </div>
      <div style={{ position: "absolute", top: 530, left: 390, width: 390, textAlign: "center", fontWeight: 900, fontSize: 38, color: "#ffd46a", lineHeight: 1.12, opacity: openK }}>
        STARTED<br /><span style={{ color: "#36fc9e" }}>BRAIN PULLS<br />TO FINISH</span>
      </div>
      {t > 32.0 && <Callout kind="cross" x={330} y={200} size={120} at={sec(32.0)} />}
      {t > 35.0 && <Callout kind="check" x={710} y={200} size={120} at={sec(35.0)} />}
    </div>
  );
}

function PrincipleCard({ t }: { t: number }) {
  const k = 1 - q(t, 42.0, 42.25);
  if (t < 39.85 || k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <div style={{ position: "absolute", left: 12, top: 0, width: 956, height: 1430 }}>
        <Principle at={sec(39.9)}>The Zeigarnik effect</Principle>
      </div>
      <div style={{ position: "absolute", top: 1132, left: 100, width: 780, display: "flex", justifyContent: "center", opacity: q(t, 40.3, 40.6) }}>
        <div style={{ background: "#061532f2", borderRadius: 999, padding: "12px 30px", fontFamily: sans, fontWeight: 900, fontSize: 34, letterSpacing: 3, color: "#ffce52" }}>BLUMA ZEIGARNIK · BERLIN, 1927</div>
      </div>
    </div>
  );
}

function RuleCard({ t }: { t: number }) {
  const k = q(t, 44.7, 45.0) * (1 - q(t, 50.3, 50.55));
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 100, width: 740, top: 1255, opacity: k, transform: `scale(${0.88 + 0.12 * q(t, 44.7, 44.95)})`, background: "rgba(8,22,46,0.92)", border: "4px solid #ffca41", borderRadius: 30, padding: "22px 20px", textAlign: "center", fontFamily: sans, fontWeight: 900, color: "white" }}>
      <div style={{ fontSize: 66, lineHeight: 1.04 }}>START FOR<br /><span style={{ color: "#ffce52" }}>2 MINUTES ONLY</span></div>
    </div>
  );
}

// world point of a desk-local point on a desk at x
const deskW = (x: number, p: V) => new V(x + p.x, DESK_Y + p.y, DZ + p.z);
// the foil's desk is mirrored (timer on the inner side, tray on the outer side)
const deskWF = (p: V) => new V(FX - p.x, DESK_Y + p.y, DZ + p.z);
// world → actor-local (actor at (ax, F, AZ), yaw 0)
const local = (ax: number, w: V) => new V(w.x - ax, w.y - F, w.z - AZ);

function Zeigarnik() {
  const f = useCurrentFrame(),
    time = f / FPS,
    // a white flash covers the reset to frame 0 for the loop
    t = time >= 55.45 ? (56 - time) * 0.15 : time;
  const { golden, fill, unroll, foilStart } = signals(t);
  const heroLands = LAND as (number | null)[];
  const foilLands = range(10).map(() => null) as (number | null)[];
  const pulse = 0.5 + 0.5 * Math.sin(t * 5.5);
  const open = fill > 0.001 && fill < 0.999 ? 1 : 0;

  // ---- hero (STARTER) ----
  const bw = (p: V) => local(HX, deskW(HX, p));
  const restR = bw(new V(BUILD_X - 0.12, 0.06, 0.14));
  const restL = bw(new V(BUILD_X + 0.16, 0.06, 0.14));
  const work = stand(t, [restL, restR], { lean: 0.2, headPitch: 0.38, headYaw: 0.02, browAngle: 0.08 }, 0.17, 2);
  const timerTop = bw(new V(TIMER_X, 0.18, TIMER_Z));
  let heroPose: Pose = work;
  // click the timer with the left hand (1.0-1.6 s)
  const clickK = q(t, 0.75, 1.15) * (1 - q(t, 1.55, 2.0));
  const press = q(t, 1.15, CLICK_T) * (1 - q(t, CLICK_T + 0.1, CLICK_T + 0.35));
  if (clickK > 0) {
    const tip = timerTop.clone().add(new V(0, 0.04 - 0.03 * press, 0));
    heroPose = lerpPose(work, { ...work, left: { ...work.left, hand: tip }, headYaw: 0.35, headPitch: 0.45 }, clickK);
  }
  // unroll the blueprint, both hands sweeping right (10.75-11.55)
  const ur = q(t, 10.55, 10.8) * (1 - q(t, 11.55, 11.8));
  if (ur > 0) {
    const sweep = bw(new V(BUILD_X - 0.36 + 0.78 * (0.12 + 0.88 * unroll), 0.05, 0.02));
    heroPose = lerpPose(heroPose, { ...work, left: { ...work.left, hand: sweep.clone().add(new V(0, 0, 0.08)) }, right: { ...work.right, hand: sweep.clone().add(new V(-0.04, 0, -0.06)) }, headYaw: 0.1, headPitch: 0.5 }, ur);
  }
  // carry each block with the right hand
  for (const [k, l] of LAND.entries()) {
    const ck = q(t, l - LIFT - 0.3, l - LIFT) * (1 - q(t, l + 0.05, l + 0.35));
    if (ck <= 0) continue;
    const bp = blockAt(k, t, l).p;
    const grip = bw(bp.clone().add(new V(-0.03, 0.05, 0.03)));
    heroPose = lerpPose(heroPose, { ...heroPose, right: { ...heroPose.right, hand: grip }, headYaw: -0.1 + 0.2 * q(t, l - LIFT, l), headPitch: 0.42 }, ck);
  }
  // Act 4: stands tall beside the finished build, then a calm triumph, then back to work for the loop
  const proud = stand(t, [new V(0.24, 0.84, 0.06), new V(-0.24, 0.84, 0.06)], { lean: 0.0, headPitch: -0.06, headYaw: 0.05, browAngle: 0.05 }, 0.2, 2);
  const proudK = q(t, 43.0, 43.8) * (1 - q(t, 52.4, 54.6));
  if (proudK > 0) heroPose = lerpPose(heroPose, proud, proudK);
  if (t > 47.3 && t < 50.2) {
    const win = triumphCycle((t - 47.3) / 2.9);
    heroPose = lerpPose(heroPose, win.pose, q(t, 47.3, 47.7) * (1 - q(t, 49.7, 50.2)));
  }

  // ---- foil (WAITER) ----
  const stare = stand(t, [new V(0.2, 0.86, 0.02), new V(-0.2, 0.86, 0.02)], { lean: -0.02, headPitch: -0.5, headYaw: -0.05, browAngle: 0.45, blink: 0 }, 0.17, 5);
  const arms = (o: Partial<Pose>) => stand(t, [new V(-0.1, 1.2, 0.2), new V(0.1, 1.17, 0.22)], { lean: -0.02, ...o }, 0.17, 5);
  const pace = arms({ headPitch: -0.28, headYaw: 0.5, browAngle: 0.4, left: { ankle: new V(0.17, 0.063, 0.04), hand: new V(-0.1, 1.2, 0.2), elbowPole: new V(0.8, -0.3, 0.4) }, right: { ankle: new V(-0.17, 0.063, -0.04), hand: new V(0.1, 1.17, 0.22), elbowPole: new V(-0.8, -0.3, 0.4) } });
  const slump = stand(t, [new V(0.17, 0.74, 0.06), new V(-0.17, 0.74, 0.06)], { headPitch: 0.36, headYaw: -0.1, browAngle: -0.15, lean: 0.12, hip: new V(0, 0.86, 0) }, 0.16, 5);
  const glance = stand(t, [new V(0.17, 0.78, 0.06), new V(-0.17, 0.78, 0.06)], { headPitch: -0.2, headYaw: -0.75, browAngle: 0.4, lean: 0.02 }, 0.17, 5);
  const fbw = (p: V) => local(FX, deskWF(p));
  const fClick = stand(t, [new V(0.2, 0.86, 0.1), fbw(new V(TIMER_X, 0.18 + 0.04 - 0.03 * q(t, FOIL_CLICK - 0.15, FOIL_CLICK), TIMER_Z))], { lean: 0.2, headPitch: 0.42, headYaw: -0.3, browAngle: 0.25 }, 0.17, 5);
  let foilPose: Pose;
  if (t < 4.4) foilPose = stare;
  else if (t < 12.0) foilPose = lerpPose(stare, pace, q(t, 4.4, 5.0));
  else if (t < 26.3) foilPose = lerpPose(pace, glance, q(t, 22.0, 22.6) * (1 - q(t, 24.9, 25.5)));
  else if (t < 30.0) foilPose = lerpPose(pace, slump, q(t, 26.3, 26.8));
  else if (t < 42.0) foilPose = slump;
  else if (t < 50.3) foilPose = lerpPose(slump, glance, q(t, 43.2, 43.9));
  else if (t < 52.2) foilPose = lerpPose(glance, fClick, q(t, 50.3, 50.75));
  else foilPose = lerpPose(fClick, stare, q(t, 52.2, 54.6));
  // pacing: a slow walk left and right behind the desk with a step cycle (5.0-26.3 s)
  const paceK = q(t, 4.6, 5.2) * (1 - q(t, 21.8, 22.3) + q(t, 25.0, 25.5)) * (1 - q(t, 26.2, 26.6));
  const ph = t * 2.2;
  const foilDX = paceK * 0.32 * Math.sin(ph * 0.5);
  if (paceK > 0.01) {
    const s = Math.sin(ph * 2) * paceK;
    foilPose = { ...foilPose, left: { ...foilPose.left, ankle: foilPose.left.ankle.clone().add(new V(0, 0.06 * Math.max(0, s), 0.1 * s)) }, right: { ...foilPose.right, ankle: foilPose.right.ankle.clone().add(new V(0, 0.06 * Math.max(0, -s), -0.1 * s)) } };
  }
  const foilYaw = paceK * 0.35 * Math.cos(ph * 0.5);

  // ---- camera ----
  const cam = kinetic(f >= sec(55.45) ? sec(55.45) + (f - sec(55.45)) : f, SHOTS, HITS, 193);
  const px = (w: V) => toPx(cam, S(w.x, w.y, w.z));
  const hTimer = px(deskW(HX, new V(TIMER_X, 0.07, TIMER_Z + 0.08)));
  const fTimer = px(deskWF(new V(TIMER_X, 0.07, TIMER_Z + 0.08)));
  const hRing = px(new V(HX, RING_Y, WALL_Z));
  const fRing = px(new V(FX, RING_Y, WALL_Z));
  const gauge = px(new V(GAUGE_X, GAUGE_Y, WALL_Z));
  const tower = (k: number) => px(deskW(HX, towerSlot(k)));
  const z = cam.zoom;

  // ring particles: the open loop pulls the hero back to the desk (18.3-26 s)
  const pullK = q(t, 18.4, 18.9) * (1 - q(t, 25.6, 26.2));
  const endA = Math.PI / 2 - Math.min(1, fill) * Math.PI * 2;
  const ringEnd = new V(HX + Math.cos(endA) * RING_R, RING_Y + Math.sin(endA) * RING_R, WALL_Z + 0.1);
  const handW = deskW(HX, new V(BUILD_X, 0.12, 0.05));

  const pill = pick(PILLS, t);
  const cap = pick(CAPTIONS, t);
  const dim = 0.55 * q(t, 30.0, 30.35) * (1 - q(t, 42.0, 42.3));
  const pct = (p: number) => `${Math.round(Math.min(1, p) * 100)}%`;
  const showHeroTimer = t < 17.0 || t > 52.3;
  const heroTimerText = t < DING_T ? timerText(t, CLICK_T, DING_T) : "00:00";
  const ringing = t >= DING_T && t < 16.6 ? 1 : 0;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#0b1424, #16243a 30%, #1d2d45)" }}>
      <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: 193 }} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={["#ffffff", "#9aa6b2", 1.9]} />
        <directionalLight position={[-3, 5, 7]} intensity={2.2} color={golden > 0.3 ? "#ffdca0" : "#ffffff"} />
        <directionalLight position={[3, 3, 5]} intensity={0.8} color="#ffe3cf" />
        <pointLight position={[HX, DESK_Y + 0.8, 0.8]} intensity={6 * golden} distance={4} color="#ffc15a" />
        <group scale={cam.zoom} position={[cam.x, cam.y, 0]}>
          <group scale={K}>
          <group rotation-x={TILT}>
            <Room />
            <Ring x={HX} p={fill} color="#29e3fa" track="#3a4a5e" pulse={pulse * open} golden={golden} />
            <Ring x={FX} p={0.012 * foilStart} color="#29e3fa" track={foilStart > 0.5 ? "#2f6f86" : "#3a4a5e"} pulse={0} golden={0} />
            <Gauge t={t} x={GAUGE_X} />
            {/* hero (behind his desk) */}
            <group position={[HX, F, AZ]}>
              <NightActor clothing role="hero" look="contrast" pose={heroPose} seconds={t} />
            </group>
            <group position={[FX + foilDX, F, AZ]} rotation-y={foilYaw}>
              <NightActor clothing role="rival" look="contrast" pose={foilPose} seconds={t} />
            </group>
            <Desk x={HX} hero golden={golden} />
            <Desk x={FX} hero={false} golden={0} />
            <group position={[HX, DESK_Y, DZ]}>
              <Blueprint unroll={unroll} />
              <Tray />
              <Blocks t={t} lands={heroLands} hero golden={golden} />
              <Timer press={press} lit={t >= CLICK_T && t < DING_T ? 1 : 0} ring={ringing * (0.5 + 0.5 * Math.sin(t * 40))} />
            </group>
            <group position={[FX, DESK_Y, DZ]} scale={[-1, 1, 1]}>
              <Blueprint unroll={0} />
              <Tray />
              <Blocks t={t} lands={foilLands} hero={false} golden={0} />
              <Timer press={q(t, FOIL_CLICK - 0.15, FOIL_CLICK) * (1 - q(t, FOIL_CLICK + 0.1, FOIL_CLICK + 0.35))} lit={foilStart} ring={0} />
            </group>
            {/* the pull from the open end of the ring to the hero's hands */}
            {pullK > 0.01 &&
              range(14).map((i) => {
                const life = (t * 0.9 + i / 14) % 1;
                const p = ringEnd.clone().lerp(handW, life);
                p.z += 0.25 * Math.sin(Math.PI * life);
                return (
                  <mesh key={i} position={[p.x + 0.05 * Math.sin(i * 2.1 + t * 3), p.y, p.z]} scale={1 - 0.5 * life}>
                    <sphereGeometry args={[0.03, 10, 8]} />
                    <meshStandardMaterial color="#bff7ff" emissive="#29e3fa" emissiveIntensity={1.4} transparent opacity={pullK * Math.sin(Math.PI * life)} toneMapped={false} />
                  </mesh>
                );
              })}
            <Glow at={[HX, F + 1.4, AZ - 0.4]} color="#ffd27a" w={3.0} h={3.4} opacity={0.5 * golden} />
          </group>
          </group>
        </group>
      </ThreeCanvas>
      {/* golden wash on the hero's studio in Act 4 */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 28% 52%, #ffcf6a 0%, #ffb34a33 38%, transparent 62%)", mixBlendMode: "screen", opacity: 0.45 * golden }} />
      {/* wall labels: PROJECT % inside each ring, MOTIVATION on the gauge */}
      <div style={{ ...label(54 * z, golden > 0.5 ? "#ffcf4a" : fill > 0 ? "#bff7ff" : "#ffffff"), left: hRing.x - 300, width: 600, top: hRing.y - 34 * z, opacity: vis(hRing.y - 34 * z), transform: `scale(${pop(t - (LAND.find((l) => t >= l && t < l + 0.4) ?? -9))})` }}>{pct(fill)}</div>
      <div style={{ ...label((t > 18.6 && t < 21.2 ? 32 : 26) * z, t > 18.6 && t < 21.2 ? "#ffd46a" : "white"), left: hRing.x - 300, width: 600, top: hRing.y + 136 * z, opacity: vis(hRing.y + 136 * z), transform: `scale(${pop(t - 18.6)})` }}>{t > 18.6 && t < 21.2 ? "UNFINISHED" : "PROJECT"}</div>
      <div style={{ ...label(54 * z, foilStart > 0.5 ? "#bff7ff" : "#ff8a7a"), left: fRing.x - 300, width: 600, top: fRing.y - 34 * z, opacity: vis(fRing.y - 34 * z) }}>0%</div>
      <div style={{ ...label(26 * z), left: fRing.x - 300, width: 600, top: fRing.y + 138 * z, opacity: vis(fRing.y + 138 * z) }}>PROJECT</div>
      <div style={{ ...label(24 * z), left: gauge.x - 300, width: 600, top: gauge.y + 12 * z, opacity: vis(gauge.y + 12 * z) }}>MOTIVATION <span style={{ color: "#ff6a6a" }}>12%</span></div>
      {/* timer readouts */}
      {showHeroTimer && (
        <div style={{ ...label(26 * z, ringing ? "#ffd84a" : t >= CLICK_T ? "#7dffc4" : "#ffffff"), left: hTimer.x - 200, width: 400, top: hTimer.y - 66 * z, opacity: vis(hTimer.y - 66 * z), transform: `scale(${pop(t - (t >= DING_T ? DING_T : CLICK_T))})` }}>
          {ringing ? "DING!" : heroTimerText}
        </div>
      )}
      {t > 50.4 && t < 53.5 && (
        <div style={{ ...label(26 * z, foilStart > 0.5 ? "#7dffc4" : "#ffffff"), left: fTimer.x - 200, width: 400, top: fTimer.y - 66 * z, opacity: vis(fTimer.y - 66 * z), transform: `scale(${pop(t - FOIL_CLICK)})` }}>02:00</div>
      )}
      {/* callouts */}
      {t > CLICK_T && t < 2.8 && <Callout kind="circle" x={hTimer.x} y={hTimer.y - 20 * z} size={120 * z} at={sec(CLICK_T)} />}
      {t > 7.15 && t < 8.8 && <Callout kind="circle" x={fRing.x} y={fRing.y} size={150 * z} at={sec(7.15)} />}
      {t > 9.25 && t < 10.5 && <RedRing x={gauge.x} y={gauge.y - 40 * z} size={110 * z} at={sec(9.25)} />}
      {t > 16.7 && t < 18.1 && (
        <>
          <Callout kind="circle" x={tower(0).x} y={tower(0).y} size={70 * z} at={sec(16.7)} />
          <Callout kind="check" x={tower(0).x + 40 * z} y={tower(0).y - 45 * z} size={34 * z} at={sec(16.85)} />
        </>
      )}
      {t > 18.6 && t < 21.0 && <Callout kind="circle" x={hRing.x} y={hRing.y} size={150 * z} at={sec(18.6)} />}
      {[1, 2, 3].map((k) =>
        t > LAND[k] && t < LAND[k] + 0.95 ? <Callout key={k} kind="check" x={tower(k).x + 32 * z} y={tower(k).y - 30 * z} size={30 * z} at={sec(LAND[k])} /> : null,
      )}
      {t > 26.6 && t < 29.6 && (
        <>
          <RedRing x={fRing.x} y={fRing.y} size={150 * z} at={sec(26.6)} />
          <Callout kind="cross" x={fRing.x + 70 * z} y={fRing.y - 60 * z} size={48 * z} at={sec(26.8)} />
        </>
      )}
      {t > 43.0 && t < 46.6 && (
        <>
          <Callout kind="circle" x={hRing.x} y={hRing.y} size={150 * z} at={sec(43.0)} />
          <Callout kind="check" x={hRing.x + 70 * z} y={hRing.y - 60 * z} size={48 * z} at={sec(43.2)} />
        </>
      )}
      {t > FOIL_CLICK && t < 52.2 && <Callout kind="check" x={fTimer.x + 50 * z} y={fTimer.y - 60 * z} size={36 * z} at={sec(FOIL_CLICK + 0.1)} />}
      <AbsoluteFill style={{ background: "#08101c", opacity: dim }} />
      <Cutaway t={t} />
      <PrincipleCard t={t} />
      <RuleCard t={t} />
      {/* shared top-centre keyword pill, lowered into the HUD band (y 220-360) */}
      {/* centred on the x 100-880 column; long pills scale down to stay inside it */}
      <div style={{ position: "absolute", left: 100, top: 54, width: 780, height: 400, transform: `scale(${Math.min(1, 14.5 / pill.text.length)})`, transformOrigin: "50% 205px" }}>
        <Keyword key={pill.text} at={pill.start === 0 ? -10 : sec(pill.start)}>{pill.text}</Keyword>
      </div>
      {cap.text && (
        <div style={{ position: "absolute", top: 1325, left: 100, width: 780, textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: Math.min(92, 1220 / cap.text.length), color: cap.text === "DING!" ? "#ffd84a" : cap.text === "STILL AT ZERO" ? "#ff8a7a" : "white", WebkitTextStroke: "10px #0b1222", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,.7)", transform: `scale(${pop(cap.since)})` }}>
          {cap.text}
        </div>
      )}
      <AbsoluteFill style={{ background: "#f4fbff", opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99) }} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="Zeigarnik" component={Zeigarnik} width={1080} height={1920} fps={60} durationInFrames={3360} />);
