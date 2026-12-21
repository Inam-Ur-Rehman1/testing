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

// S01E10 Parkinson's Timer (Claude Code, Dec 18 2026), the owner's 3:17 PM PKT beat spec.
// Two bright workbench studios, split down the middle, the same 10 bricks in a tray on each bench. FOCUSED (hero, teal
// CF hoodie) snaps a compact brass timer to 45 MIN, then lays all 10 bricks into a clean pyramid with 03:00 to spare.
// DRIFTER (foil, unbranded coral crew neck) dials a giant wall clock to 7 DAYS, then stretches, sorts pencils and
// scrolls his phone while the flip calendar runs DAY 1 -> DAY 5 with 2 bricks laid; at DAY 7, 11:55 PM he slams the
// other eight in crooked, one cracks, and the clock strikes LATE. Act 3 is a bar-graph cutaway (a wide 7-day box 80 %
// fluff vs a tight 45-minute box packed with bricks) and the PARKINSON'S LAW card; Act 4 is the golden pyramid,
// "CUT YOUR DEADLINE IN HALF", and the foil resets his own clock to 45 MIN. Every prop (both trays of 10 bricks, the
// brass timer, the wall clock, the calendar, the brick board, the phone, the pencil cup, the tools) is on screen from
// frame 0. Built on the shared #113 wardrobe (NightActor clothing), kinetic() camera and Explain overlays.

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
const HX = -0.95, FX = 0.8; // hero / foil stand behind their benches (key content inside x 100-880)
const AZ = -0.35; // actors' z at the bench
const WZ = WALL_Z + 0.46; // the foil's z at the wall clock
const DZ = 0.15; // bench centre z
const DESK_Y = F + 0.95; // bench top
const BOARD_Y = F + 2.42; // the hero's brick board / the foil's wall clock
const CLOCK_R = 0.42;
const KNOB_Y = F + 1.86; // the clock's setting dial, under the clock, in the foil's reach
const CAL_Y = F + 3.15; // the foil's flip calendar
// bench-local item spots (x from the bench centre; the foil's bench is mirrored)
const TRAY_X = -0.43, BUILD_X = 0.04, TIMER_X = 0.44, TIMER_Z = 0.1;
const BW = 0.112, BH = 0.056, BD = 0.072; // a brick

// a scene point → camera space (the scene group tilts by TILT about X)
const S = (x: number, y: number, z: number) => ({ x: K * x, y: K * (y * Math.cos(TILT) - z * Math.sin(TILT)) });

// ---------- story ----------
const DIAL_T = 1.5; // the foil's clock reaches 7 DAYS
const SET_T = 2.6; // the hero's brass timer snaps to 45 MIN
const START_T = 13.4; // the hero starts it
const STOP_T = 19.75; // ... and stops it at 03:00
const HERO_LAND = [13.95, 14.65, 15.35, 16.05, 16.75, 17.45, 18.15, 18.6, 19.05, 19.45];
const FOIL_LAND = [6.3, 11.5, 23.55, 23.9, 24.25, 24.6, 24.95, 25.3, 25.65, 26.0];
const CRACK_K = 6, CRACK_T = 27.8; // the cracked brick ("Cracked")
const LATE_T = 28.87; // the clock strikes 12 ("Late")
const RESET_T = 51.2; // the foil dials his clock down to 45 MIN
// the calendar: DAY n from these times
const DAYS: [number, number][] = [[0, 1], [7.55, 2], [8.6, 3], [9.6, 4], [10.38, 5], [17.0, 6], [23.15, 7]];
const dayAt = (t: number) => DAYS.filter(([s]) => t >= s).pop()![1];

function signals(t: number) {
  const golden = q(t, 42.2, 43.6) * (1 - q(t, 54.0, 55.2));
  const heroCount = HERO_LAND.filter((l) => t >= l).length;
  const foilCount = FOIL_LAND.filter((l) => t >= l).length;
  const focus = q(t, START_T, START_T + 0.4) * (1 - q(t, STOP_T + 0.3, STOP_T + 1.0));
  return { golden, heroCount, foilCount, focus };
}

// the hero's readout: 45:00 until START_T, counting down to 03:00 at STOP_T (compressed time)
function heroTimer(t: number) {
  if (t < SET_T) {
    const m = Math.round(45 * q(t, 2.15, SET_T));
    return `${String(m).padStart(2, "0")}:00`;
  }
  if (t < START_T) return "45:00";
  const s = Math.round(45 * 60 - 42 * 60 * u(t, START_T, STOP_T));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
// the foil's clock readout
function clockText(t: number) {
  if (t < DIAL_T) return `${1 + Math.floor(6 * q(t, 0.35, DIAL_T) + 0.0001)} DAY${t > 0.6 ? "S" : ""}`;
  if (t >= RESET_T && t < 55.45) return "45 MIN";
  if (t >= LATE_T && t < 50.6) return "12:01 AM";
  if (t >= 23.15 && t < 50.6) return "11:55 PM";
  if (t >= 50.6) return "7 DAYS";
  return "7 DAYS";
}
// clock hands (radians from 12 o'clock, clockwise): spinning while days pass, 11:55 at DAY 7, 12:01 at LATE
function clockHands(t: number) {
  let minutes: number;
  if (t < DIAL_T) minutes = 720 * 7 * q(t, 0.35, DIAL_T);
  else if (t < 4.4) minutes = 0;
  else if (t < 23.15) minutes = 900 * (t - 4.4); // days pass
  else if (t < LATE_T) minutes = 11 * 60 + 55 + 4.6 * q(t, 28.6, LATE_T);
  else if (t < RESET_T) minutes = 12 * 60 + 1;
  else minutes = 0;
  if (t >= RESET_T || (t >= 50.6 && t < RESET_T)) minutes = 0;
  const m = ((minutes % 60) / 60) * Math.PI * 2;
  const h = ((minutes % 720) / 720) * Math.PI * 2;
  return { m, h };
}

// brick k's slot in the tray (bench-local) and in the pyramid (4-3-2-1)
function traySlot(k: number) {
  return new V(TRAY_X + ((k % 2) - 0.5) * (BW + 0.01), 0.03 + BH / 2, -0.17 + Math.floor(k / 2) * (BD + 0.012));
}
const ROWS = [4, 3, 2, 1];
function pyramidSlot(k: number) {
  let r = 0, i = k;
  while (i >= ROWS[r]) i -= ROWS[r++];
  return new V(BUILD_X + (i - (ROWS[r] - 1) / 2) * (BW + 0.006), 0.022 + BH / 2 + r * (BH + 0.004), 0.0);
}
// the foil's late bricks go in crooked
function crooked(k: number) {
  if (k < 2) return { dx: 0, dy: 0, rz: 0.06 * (k ? 1 : -1), ry: 0.08 };
  const s = Math.sin(k * 12.9898) * 43758.5453;
  const r = s - Math.floor(s);
  return { dx: (r - 0.5) * 0.04, dy: 0.008 * r, rz: (r - 0.5) * 0.5, ry: (0.5 - r) * 0.45 };
}
function brickAt(k: number, t: number, landAt: number, lift: number) {
  if (t < landAt - lift) return { p: traySlot(k), carry: 0 };
  if (t >= landAt) return { p: pyramidSlot(k), carry: 1 };
  const c = q(t, landAt - lift, landAt);
  const p = traySlot(k).lerp(pyramidSlot(k), c);
  p.y += 0.26 * Math.sin(Math.PI * c);
  return { p, carry: c };
}
const heroLift = (k: number) => Math.min(0.55, (HERO_LAND[k] - (HERO_LAND[k - 1] ?? 13.4)) - 0.08);
const foilLift = (k: number) => (k < 2 ? 0.8 : 0.28);

// ---------- props ----------
function Bench({ x, hero, golden }: { x: number; hero: boolean; golden: number }) {
  const top = hero ? "#eef3f6" : "#f3e9e1";
  const edge = hero ? "#13cfe6" : "#ff8a6a";
  return (
    <group position={[x, DESK_Y, DZ]}>
      {box(0, -0.03, 0, 1.22, 0.06, 0.6, top, 0, { rough: 0.45, emissive: "#ffcf6a", glow: hero ? 0.18 * golden : 0 })}
      {box(0, -0.065, 0.3, 1.22, 0.025, 0.02, edge, 0, { emissive: edge, glow: 0.6 })}
      {box(0, -0.12, -0.27, 1.1, 0.08, 0.03, "#9aa6b2", 0, { metal: 0.5, rough: 0.35 })}
      {[-0.56, 0.56].map((sx) =>
        [-0.24, 0.24].map((sz) => <React.Fragment key={`${sx}${sz}`}>{box(sx, -0.48, sz, 0.04, 0.9, 0.04, "#7d8a96", 0, { metal: 0.5, rough: 0.35 })}</React.Fragment>),
      )}
      {/* a lower shelf */}
      {box(0, -0.72, 0, 1.12, 0.03, 0.5, hero ? "#cdd8e0" : "#dcc9bb")}
    </group>
  );
}

function Tray() {
  return (
    <group>
      {box(TRAY_X, 0.012, 0.0, 0.3, 0.025, 0.47, "#5b6672", 0, { metal: 0.3, rough: 0.5 })}
      {box(TRAY_X - 0.15, 0.035, 0, 0.015, 0.05, 0.47, "#4a5560")}
      {box(TRAY_X + 0.15, 0.035, 0, 0.015, 0.05, 0.47, "#4a5560")}
    </group>
  );
}

function Brick({ p, rz = 0, ry = 0, color, glow = 0, cracked = 0 }: { p: V; rz?: number; ry?: number; color: string; glow?: number; cracked?: number }) {
  const mat = (c: string) => <meshStandardMaterial color={c} roughness={0.75} emissive={glow > 0 ? c : "#000000"} emissiveIntensity={glow} />;
  if (cracked > 0) {
    // two halves pushed apart, a dark split between them
    const g = 0.026 * cracked;
    return (
      <group position={[p.x, p.y, p.z]} rotation-z={rz} rotation-y={ry}>
        <mesh position={[-BW / 4 - g, -0.01 * cracked, 0]} rotation-z={0.32 * cracked}>
          <boxGeometry args={[BW / 2 - 0.004, BH, BD]} />
          {mat("#6e3526")}
        </mesh>
        <mesh position={[BW / 4 + g, -0.012 * cracked, 0]} rotation-z={-0.38 * cracked}>
          <boxGeometry args={[BW / 2 - 0.004, BH, BD]} />
          {mat("#6e3526")}
        </mesh>
      </group>
    );
  }
  return (
    <mesh position={[p.x, p.y, p.z]} rotation-z={rz} rotation-y={ry}>
      <boxGeometry args={[BW, BH, BD]} />
      {mat(color)}
    </mesh>
  );
}

function Bricks({ t, hero, golden }: { t: number; hero: boolean; golden: number }) {
  const lands = hero ? HERO_LAND : FOIL_LAND;
  return (
    <group>
      {range(10).map((k) => {
        const { p } = brickAt(k, t, lands[k], hero ? heroLift(k) : foilLift(k));
        const placed = t >= lands[k];
        const cr = !hero && placed ? crooked(k) : { dx: 0, dy: 0, rz: 0, ry: 0 };
        const tilt = !hero ? q(t, lands[k] - 0.1, lands[k]) : 0;
        const base = k % 2 ? "#c2603f" : "#b5563a";
        const col = hero && placed ? (golden > 0.5 ? "#ffcf4a" : "#d9774f") : base;
        return (
          <Brick key={k} p={new V(p.x + cr.dx * tilt, p.y + cr.dy * tilt, p.z)} rz={cr.rz * tilt} ry={cr.ry * tilt} color={col}
            glow={hero && placed ? 0.18 + 0.55 * golden : 0} cracked={!hero && k === CRACK_K ? q(t, CRACK_T, CRACK_T + 0.15) * (t < 50 ? 1 : 1 - q(t, 54.5, 55.4)) : 0} />
        );
      })}
      {/* the build plate */}
      {box(BUILD_X, 0.011, 0, 0.54, 0.022, 0.13, "#3c4652", 0, { metal: 0.4, rough: 0.4 })}
    </group>
  );
}

// the hero's compact brass timer: a dark readout face, a ridged setting dial on top, a start button
function BrassTimer({ twist, press, lit, done }: { twist: number; press: number; lit: number; done: number }) {
  return (
    <group position={[TIMER_X, 0, TIMER_Z]} rotation-y={-0.25}>
      {box(0, 0.07, 0, 0.24, 0.14, 0.15, "#c9a24a", 0, { metal: 0.85, rough: 0.28, emissive: "#8a6a1a", glow: 0.12 })}
      {box(0, 0.072, 0.077, 0.19, 0.085, 0.004, "#0a1a12", 0, { emissive: done > 0 ? "#36fc9e" : "#ffd27a", glow: 0.3 + 0.9 * lit + 0.9 * done })}
      <group position={[0.03, 0.16, 0]} rotation-y={twist * Math.PI * 1.5}>
        <mesh>
          <cylinderGeometry args={[0.05, 0.054, 0.04, 12]} />
          <meshStandardMaterial color="#e0bb5e" metalness={0.85} roughness={0.25} flatShading />
        </mesh>
        {box(0.035, 0.022, 0, 0.03, 0.008, 0.012, "#1c2533")}
      </group>
      <mesh position={[-0.075, 0.148 - 0.016 * press, 0.02]}>
        <cylinderGeometry args={[0.022, 0.024, 0.022, 16]} />
        <meshStandardMaterial color="#36d17e" emissive="#36d17e" emissiveIntensity={0.25 + 0.8 * press} roughness={0.4} />
      </mesh>
    </group>
  );
}

// the foil's bench clutter: pencil cup, phone, a trowel and a hammer (bench-local, before the mirror)
function Clutter({ t, phoneHeld, sortK }: { t: number; phoneHeld: number; sortK: number }) {
  const trowelK = q(t, 4.7, 5.25);
  const hammerK = q(t, 5.25, 5.8);
  return (
    <group>
      {/* pencil cup */}
      <group position={[0.42, 0, -0.14]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.05, 0.045, 0.14, 16]} />
          <meshStandardMaterial color="#4a5a74" roughness={0.5} />
        </mesh>
        {range(5).map((i) => (
          <mesh key={i} position={[0.02 * Math.cos(i * 1.4), 0.17, 0.02 * Math.sin(i * 1.4)]} rotation-z={0.18 * Math.sin(i * 2.2 + sortK * 9) * (0.4 + sortK)} rotation-x={0.12 * Math.cos(i * 1.7)}>
            <cylinderGeometry args={[0.008, 0.008, 0.17, 6]} />
            <meshStandardMaterial color={["#ffcf4a", "#36a0ff", "#ff6a6a", "#36d17e", "#f4f4f6"][i]} />
          </mesh>
        ))}
      </group>
      {/* phone on the bench (hidden while it is in his hand) */}
      {phoneHeld < 0.5 && box(0.45, 0.008, 0.14, 0.08, 0.012, 0.15, "#10161f", 0.3, { metal: 0.4, rough: 0.3 })}
      {/* trowel and hammer: swapped around while he "gets ready" */}
      <group position={[mix(0.18, 0.3, trowelK), 0.012 + 0.08 * Math.sin(Math.PI * trowelK), mix(-0.2, 0.2, trowelK)]} rotation-y={mix(0.3, -0.6, trowelK)}>
        {box(0, 0, 0, 0.14, 0.008, 0.08, "#b9c4cf", 0, { metal: 0.8, rough: 0.3 })}
        {box(-0.11, 0.015, 0, 0.09, 0.022, 0.022, "#7a4a2a")}
      </group>
      <group position={[mix(0.3, 0.16, hammerK), 0.015 + 0.08 * Math.sin(Math.PI * hammerK), mix(0.2, -0.2, hammerK)]} rotation-y={mix(-0.2, 0.7, hammerK)}>
        {box(0, 0, 0, 0.2, 0.02, 0.025, "#7a4a2a")}
        {box(0.1, 0.012, 0, 0.03, 0.04, 0.07, "#5b6672", 0, { metal: 0.8, rough: 0.3 })}
      </group>
    </group>
  );
}

function Phone({ at, glow }: { at: V; glow: number }) {
  return (
    <group position={[at.x, at.y, at.z]} rotation-x={-0.9}>
      {box(0, 0, 0, 0.075, 0.14, 0.01, "#10161f", 0, { metal: 0.4, rough: 0.3 })}
      {box(0, 0, 0.006, 0.065, 0.125, 0.002, "#8fd0ff", 0, { emissive: "#8fd0ff", glow: 0.6 + 0.6 * glow })}
    </group>
  );
}

// the hero's wall board: 10 cells that light as bricks land
function Board({ count, golden }: { count: number; golden: number }) {
  return (
    <group position={[HX, BOARD_Y, WALL_Z + 0.06]}>
      {box(0, 0, -0.02, 0.98, 0.78, 0.03, "#17202e", 0, { rough: 0.6 })}
      {box(0, 0.4, 0, 0.98, 0.025, 0.035, "#13cfe6", 0, { emissive: "#13cfe6", glow: 0.7 })}
      {range(10).map((k) => {
        const on = k < count;
        const c = golden > 0.5 ? "#ffcf4a" : "#29e3fa";
        return (
          <mesh key={k} position={[((k % 5) - 2) * 0.17, -0.18 - Math.floor(k / 5) * 0.14, 0.01]}>
            <boxGeometry args={[0.14, 0.1, 0.02]} />
            <meshStandardMaterial color={on ? c : "#2c3a50"} emissive={on ? c : "#000000"} emissiveIntensity={on ? 1.1 : 0} toneMapped={!on} />
          </mesh>
        );
      })}
      <Glow at={[0, 0, 0.05]} color={golden > 0.5 ? "#ffcf4a" : "#29e3fa"} w={1.6} h={1.3} opacity={0.12 * count / 10 + 0.3 * golden} />
    </group>
  );
}

// the foil's giant wall clock, its setting dial below it, and the 45-minute wedge after the reset
function WallClock({ t, knobTurn, wedge, late }: { t: number; knobTurn: number; wedge: number; late: number }) {
  const { m, h } = clockHands(t);
  return (
    <group position={[FX, BOARD_Y, WALL_Z + 0.06]}>
      <mesh position-z={-0.03}>
        <circleGeometry args={[CLOCK_R + 0.08, 56]} />
        <meshStandardMaterial color={late > 0 ? "#5a1a22" : "#2a2f3a"} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh>
        <circleGeometry args={[CLOCK_R, 56]} />
        <meshStandardMaterial color="#f6f1e8" roughness={0.6} emissive={late > 0 ? "#ff3b4a" : "#000000"} emissiveIntensity={0.25 * late} />
      </mesh>
      {wedge > 0 && (
        <mesh position-z={0.004} rotation-z={Math.PI / 2} scale={[-1, 1, 1]}>
          <circleGeometry args={[CLOCK_R * 0.92, 48, 0, 1.5 * Math.PI * wedge]} />
          <meshBasicMaterial color="#29e3fa" transparent opacity={0.45} toneMapped={false} />
        </mesh>
      )}
      {range(12).map((i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * (CLOCK_R - 0.05), Math.cos(a) * (CLOCK_R - 0.05), 0.006]} rotation-z={-a}>
            <boxGeometry args={[i % 3 ? 0.016 : 0.028, i % 3 ? 0.045 : 0.07, 0.006]} />
            <meshBasicMaterial color="#1c2533" />
          </mesh>
        );
      })}
      <group rotation-z={-h} position-z={0.012}>{box(0, 0.11, 0, 0.03, 0.22, 0.008, "#1c2533")}</group>
      <group rotation-z={-m} position-z={0.016}>{box(0, 0.16, 0, 0.02, 0.32, 0.008, late > 0 ? "#ff3b4a" : "#1c2533")}</group>
      <mesh position-z={0.022}>
        <circleGeometry args={[0.03, 20]} />
        <meshBasicMaterial color="#ff5a3a" />
      </mesh>
      {/* the setting dial */}
      {box(0, KNOB_Y - BOARD_Y + 0.17, -0.01, 0.04, 0.2, 0.03, "#2a2f3a")}
      <group position={[0, KNOB_Y - BOARD_Y, 0.03]} rotation-z={-knobTurn * Math.PI * 2}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 14]} />
          <meshStandardMaterial color="#c9ced6" metalness={0.7} roughness={0.3} flatShading />
        </mesh>
        {box(0, 0.045, 0.03, 0.014, 0.05, 0.01, "#ff5a3a")}
      </group>
    </group>
  );
}

// the foil's flip calendar; a page flips over on every new day
function Calendar({ t }: { t: number }) {
  const last = DAYS.filter(([s]) => t >= s).pop()![0];
  const flip = last > 0 ? u(t, last, last + 0.3) : 1;
  return (
    <group position={[FX, CAL_Y, WALL_Z + 0.06]}>
      {box(0, 0, -0.01, 0.5, 0.4, 0.02, "#f8f6f2")}
      {box(0, 0.16, 0.005, 0.5, 0.09, 0.02, "#e8473a")}
      {[-0.12, 0.12].map((x) => <React.Fragment key={x}>{box(x, 0.21, 0.02, 0.025, 0.06, 0.025, "#5b6672", 0, { metal: 0.7 })}</React.Fragment>)}
      {flip < 1 && (
        <group position={[0, 0.2, 0.02]} rotation-x={-Math.PI * flip}>
          {box(0, -0.18, 0, 0.48, 0.36, 0.006, "#ffffff")}
        </group>
      )}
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
      {/* hero side: a shelf with a plant and books above his board */}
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
      {range(3).map((i) => <React.Fragment key={i}>{box(HX + 0.08 + i * 0.07, F + 3.16, WALL_Z + 0.12, 0.05, 0.2, 0.14, ["#13cfe6", "#ffcf4a", "#f4f7fb"][i])}</React.Fragment>)}
      {/* ceiling lamps */}
      {[HX, FX].map((x) => (
        <group key={x}>{box(x, WALL_TOP - 0.18, -0.4, 0.8, 0.05, 0.22, "#f4f7fb", 0, { emissive: "#ffffff", glow: 0.8 })}</group>
      ))}
    </group>
  );
}

// ---------- camera: shared kinetic() keys (frames at 60 fps; targets in camera space) ----------
const sec = (s: number) => Math.round(s * FPS);
const mid = (a: { x: number; y: number }, b: { x: number; y: number }, dy = 0) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + dy });
const HT = S(HX + TIMER_X, DESK_Y + 0.08, DZ + TIMER_Z);
const HD = S(HX, DESK_Y + 0.25, DZ), FD = S(FX, DESK_Y + 0.25, DZ);
const HB = S(HX + BUILD_X, DESK_Y + 0.12, DZ), FB = S(FX - BUILD_X, DESK_Y + 0.12, DZ);
const HBD = S(HX, BOARD_Y, WALL_Z), FC = S(FX, BOARD_Y, WALL_Z), CAL = S(FX, CAL_Y, WALL_Z);
const FK = S(FX, (BOARD_Y + KNOB_Y) / 2 - 0.1, WALL_Z);
const FCUP = S(FX - 0.42, DESK_Y + 0.12, DZ - 0.14);
const FBODY = S(FX, F + 1.45, AZ), FCHEST = S(FX, F + 1.2, AZ);
const HM = mid(HBD, HD), FM = mid(FC, FD);
const W = { x: -0.08, y: -0.1, zoom: 1.12 }; // the wide split (frame 0, Act 3 and the loop)
const SHOTS: [Shot, ...Shot[]] = [
  { frame: 0, ...W },
  { frame: sec(0.35), x: FK.x, y: FK.y, zoom: 1.9, move: "snap" },
  { frame: sec(1.6), x: FK.x, y: FK.y, zoom: 1.95, move: "push" },
  { frame: sec(1.85), x: HT.x, y: HT.y + 0.1, zoom: 3.0, move: "whip" },
  { frame: sec(3.9), x: HT.x, y: HT.y + 0.1, zoom: 3.06, move: "push" },
  { frame: sec(4.15), x: FM.x, y: FM.y + 0.1, zoom: 1.55, move: "whip" },
  { frame: sec(5.6), x: FM.x, y: FM.y + 0.1, zoom: 1.6, move: "push" },
  { frame: sec(5.85), x: FD.x, y: FD.y + 0.05, zoom: 2.1, move: "push" },
  { frame: sec(6.75), x: FD.x, y: FD.y + 0.05, zoom: 2.14, move: "push" },
  { frame: sec(6.95), x: FBODY.x, y: FBODY.y, zoom: 1.55, move: "snap" },
  { frame: sec(8.0), x: FBODY.x, y: FBODY.y, zoom: 1.58, move: "push" },
  { frame: sec(8.15), x: FCUP.x, y: FCUP.y, zoom: 2.6, move: "snap" },
  { frame: sec(8.95), x: FCUP.x, y: FCUP.y, zoom: 2.64, move: "push" },
  { frame: sec(9.1), x: FCHEST.x, y: FCHEST.y, zoom: 2.2, move: "push" },
  { frame: sec(10.15), x: FCHEST.x, y: FCHEST.y, zoom: 2.24, move: "push" },
  { frame: sec(10.35), x: CAL.x, y: CAL.y, zoom: 2.6, move: "snap" },
  { frame: sec(11.1), x: CAL.x, y: CAL.y, zoom: 2.65, move: "push" },
  { frame: sec(11.3), x: FB.x, y: FB.y, zoom: 2.4, move: "snap" },
  { frame: sec(12.45), x: FB.x, y: FB.y, zoom: 2.44, move: "push" },
  { frame: sec(12.7), x: HM.x + 0.05, y: HM.y, zoom: 1.55, move: "whip" },
  { frame: sec(13.0), x: HM.x + 0.05, y: HM.y, zoom: 1.57, move: "push" },
  { frame: sec(13.15), x: HT.x, y: HT.y + 0.1, zoom: 2.8, move: "snap" },
  { frame: sec(13.7), x: HT.x, y: HT.y + 0.1, zoom: 2.84, move: "push" },
  { frame: sec(13.9), x: HB.x - 0.1, y: HB.y - 0.2, zoom: 1.95, move: "push" },
  { frame: sec(18.9), x: HB.x - 0.1, y: HB.y - 0.2, zoom: 2.1, move: "push" },
  { frame: sec(19.3), x: HB.x, y: HB.y - 0.06, zoom: 2.8, move: "snap" },
  { frame: sec(20.45), x: HB.x, y: HB.y - 0.06, zoom: 2.85, move: "push" },
  { frame: sec(20.65), x: HT.x, y: HT.y + 0.1, zoom: 3.3, move: "snap" },
  { frame: sec(22.55), x: HT.x, y: HT.y + 0.1, zoom: 3.36, move: "push" },
  { frame: sec(22.8), x: FC.x, y: (FC.y + CAL.y) / 2 - 0.08, zoom: 1.9, move: "whip" },
  { frame: sec(24.85), x: FC.x, y: (FC.y + CAL.y) / 2 - 0.08, zoom: 1.95, move: "push" },
  { frame: sec(25.05), x: FBODY.x, y: FBODY.y + 0.12, zoom: 1.62, move: "push" },
  { frame: sec(26.45), x: FBODY.x, y: FBODY.y + 0.12, zoom: 1.66, move: "push" },
  { frame: sec(26.6), x: FB.x, y: FB.y, zoom: 2.3, move: "snap" },
  { frame: sec(27.55), x: FB.x, y: FB.y, zoom: 2.34, move: "push" },
  { frame: sec(27.7), x: FB.x, y: FB.y, zoom: 2.95, move: "snap" },
  { frame: sec(28.55), x: FB.x, y: FB.y, zoom: 3.0, move: "push" },
  { frame: sec(28.7), x: FC.x, y: FC.y, zoom: 2.4, move: "snap" },
  { frame: sec(29.9), x: FC.x, y: FC.y, zoom: 2.44, move: "push" },
  { frame: sec(30.2), ...W, move: "push" },
  { frame: sec(42.0), ...W, zoom: 1.14, move: "push" },
  { frame: sec(42.3), x: HM.x + 0.05, y: HM.y - 0.3, zoom: 1.55, move: "snap" },
  { frame: sec(46.7), x: HM.x + 0.05, y: HM.y - 0.3, zoom: 1.6, move: "push" },
  { frame: sec(47.2), x: HM.x * 0.45, y: -0.45, zoom: 1.3, move: "push" },
  { frame: sec(49.85), x: HM.x * 0.45, y: -0.45, zoom: 1.33, move: "push" },
  { frame: sec(50.15), x: FK.x, y: FK.y - 0.1, zoom: 1.75, move: "whip" },
  { frame: sec(52.0), x: FK.x, y: FK.y - 0.1, zoom: 1.8, move: "push" },
  { frame: sec(52.35), x: -0.08, y: -0.2, zoom: 1.4, move: "whip" },
  { frame: sec(54.4), x: -0.08, y: -0.2, zoom: 1.43, move: "push" },
  { frame: sec(54.85), ...W, move: "whip" },
  { frame: sec(56), ...W },
];
const HITS = [
  { frame: sec(SET_T), frames: 2 as const, pixels: 5 },
  { frame: sec(HERO_LAND[9]), frames: 2 as const, pixels: 5 },
  { frame: sec(26.75), frames: 2 as const, pixels: 9 },
  { frame: sec(LATE_T), frames: 2 as const, pixels: 6 },
  { frame: sec(40.75), frames: 2 as const, pixels: 5 },
  { frame: sec(RESET_T), frames: 2 as const, pixels: 4 },
];
// camera-space point → screen pixels
const toPx = (c: { x: number; y: number; zoom: number }, p: { x: number; y: number }) => ({
  x: 540 + 193 * (c.zoom * p.x + c.x),
  y: 960 - 193 * (c.zoom * p.y + c.y),
});

// ---------- overlays ----------
const PILLS: [number, string][] = [
  [0, "1955 LAW"], [4.5, "TIME EXPANDS"], [18.0, "THE CRUNCH"], [30.0, "THE FILL EFFECT"], [42.0, "USE THIS TODAY"], [52.0, "SET THE BOX"],
];
const CAPTIONS: [number, string][] = [
  [0, "SAME 10 BRICKS"], [1.74, "2 DEADLINES"], [4.4, "7 DAYS"], [7.0, "STRETCH"], [8.19, "SORT"], [9.09, "SCROLL"], [10.38, "DAY 5"],
  [11.65, "2 BRICKS"], [13.0, "45 MINUTES"], [15.85, "NO ROOM TO DRIFT"], [17.68, "BRICK AFTER BRICK"], [19.65, "10 / 10"],
  [20.95, "3 MIN TO SPARE"], [23.15, "DAY 7"], [24.49, "11:55 PM"], [26.75, "CROOKED"], [27.8, "CRACKED"], [28.87, "LATE"], [30.0, ""],
  [50.1, "HE RESETS HIS CLOCK"], [53.0, "WHAT WOULD YOU FINISH?"],
];
const BAD = new Set(["7 DAYS", "DAY 5", "2 BRICKS", "DAY 7", "11:55 PM", "CROOKED", "CRACKED", "LATE"]);
const GOOD = new Set(["10 / 10", "3 MIN TO SPARE"]);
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

// wall / bench labels stay out of the HUD band and the caption band
// (critical text stays above the bottom 470 px: y ≤ 1450, owner's Dec 18 10:19 PM PKT standing lesson)
const vis = (y: number) => (y > 380 && y < 1300 ? 1 : 0);
const label = (size: number, color = "white"): React.CSSProperties => ({
  position: "absolute", textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: size, color,
  WebkitTextStroke: `${Math.max(4, size * 0.14)}px #0b1222`, paintOrder: "stroke fill", textShadow: "0 4px 10px #000a",
});

// an isometric box for the bar-graph cutaway (front-bottom-left corner at x, base; h up)
function Iso({ x, base, w, h, fill, side, top, stroke = "none", sw = 0, dx = 34, dy = -24 }: { x: number; base: number; w: number; h: number; fill: string; side: string; top: string; stroke?: string; sw?: number; dx?: number; dy?: number }) {
  if (h <= 0.5) return null;
  const y = base - h;
  return (
    <g>
      <polygon points={`${x + w},${base} ${x + w},${y} ${x + w + dx},${y + dy} ${x + w + dx},${base + dy}`} fill={side} stroke={stroke} strokeWidth={sw} />
      <polygon points={`${x},${y} ${x + dx},${y + dy} ${x + w + dx},${y + dy} ${x + w},${y}`} fill={top} stroke={stroke} strokeWidth={sw} />
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={sw} />
    </g>
  );
}

function Cutaway({ t }: { t: number }) {
  const k = q(t, 30.0, 30.4) * (1 - q(t, 40.45, 40.7));
  if (k <= 0.01) return null;
  const BASE = 420, H = 300;
  // left: the wide 7-day box, 2 bricks of work, then fluff to 80 %
  const L = { x: 50, w: 330 };
  const bricksL = q(t, 30.4, 30.75);
  const fluff = 0.8 * H * q(t, 30.75, 32.3);
  // right: the tight 45-minute box, packed with all 10 bricks
  const R = { x: 520, w: 150 };
  const bw = R.w / 2, bh = H / 5, brickH = 0.2 * H;
  const quote = q(t, 36.6, 37.0);
  const tags = ["STRETCH", "SORT", "SCROLL", "WAIT"];
  return (
    <div style={{ position: "absolute", left: 100, top: 460, width: 780, height: 810, opacity: k, transform: `scale(${0.92 + 0.08 * k})`, borderRadius: 36, background: "rgba(10,16,24,0.95)", border: "3px solid rgba(255,255,255,0.18)", fontFamily: sans, color: "white" }}>
      <div style={{ position: "absolute", top: 26, width: "100%", textAlign: "center", fontWeight: 900, fontSize: 48, letterSpacing: 2 }}>WHERE THE TIME GOES</div>
      <svg style={{ position: "absolute", left: 0, top: 96 }} width={780} height={500}>
        <defs>
          <pattern id="fluff" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="18" height="18" fill="#59606d" />
            <rect width="7" height="18" fill="#6b7381" />
          </pattern>
        </defs>
        {/* back of the glass boxes */}
        {[L, R].map((b, i) => <Iso key={i} x={b.x} base={BASE} w={b.w} h={H} fill="rgba(255,255,255,0.04)" side="rgba(255,255,255,0.07)" top="rgba(255,255,255,0.05)" />)}
        {/* left contents */}
        <g opacity={bricksL}>
          {[0, 1].map((i) => <Iso key={i} x={L.x + i * 75} base={BASE} w={73} h={brickH} fill="#c2603f" side="#8a4a35" top="#d9774f" dx={i ? 0 : 0} dy={0} stroke="#0b1222" sw={2} />)}
        </g>
        <Iso x={L.x + (fluff < brickH ? 150 : 0)} base={fluff < brickH ? BASE : BASE - brickH} w={fluff < brickH ? L.w - 150 : L.w} h={fluff < brickH ? fluff : fluff - brickH} fill="url(#fluff)" side="#454b57" top="#7a8290" />
        {fluff >= brickH && <Iso x={L.x + 150} base={BASE} w={L.w - 150} h={brickH} fill="url(#fluff)" side="#454b57" top="#7a8290" />}
        {tags.map((tag, i) => {
          const ty = BASE - 92 - i * 46;
          return ty > BASE - fluff - 10 ? (
            <text key={tag} x={L.x + 70 + (i % 2) * 120} y={ty} fill="#e5e7eb" fontFamily={sans} fontWeight={900} fontSize={26} opacity={0.9}>{tag}</text>
          ) : null;
        })}
        {/* right contents: 10 bricks, packed */}
        {range(10).map((i) => {
          const on = q(t, 33.5 + i * 0.18, 33.62 + i * 0.18);
          return on > 0 ? (
            <g key={i} opacity={on} transform={`translate(0 ${-14 * (1 - on)})`}>
              <Iso x={R.x + (i % 2) * bw} base={BASE - Math.floor(i / 2) * bh} w={bw - 2} h={bh - 2} fill="#ffb21f" side="#c98410" top="#ffd46a" dx={i % 2 ? 34 : 0} dy={i % 2 ? -24 : 0} stroke="#0b1222" sw={2} />
            </g>
          ) : null;
        })}
        {/* the glass fronts */}
        {[L, R].map((b, i) => (
          <g key={`f${i}`}>
            <rect x={b.x} y={BASE - H} width={b.w} height={H} fill="none" stroke="#a9bad2" strokeWidth={4} />
            <polyline points={`${b.x},${BASE - H} ${b.x + 34},${BASE - H - 24} ${b.x + b.w + 34},${BASE - H - 24} ${b.x + b.w + 34},${BASE - 24} ${b.x + b.w},${BASE}`} fill="none" stroke="#a9bad2" strokeWidth={3} opacity={0.7} />
            <line x1={b.x + b.w} y1={BASE - H} x2={b.x + b.w + 34} y2={BASE - H - 24} stroke="#a9bad2" strokeWidth={3} opacity={0.7} />
          </g>
        ))}
        <text x={L.x + L.w / 2} y={BASE + 50} textAnchor="middle" fill="#ff8a7a" fontFamily={sans} fontWeight={900} fontSize={42}>7 DAYS</text>
        <text x={R.x + R.w / 2 + 17} y={BASE + 50} textAnchor="middle" fill="#7dffc4" fontFamily={sans} fontWeight={900} fontSize={42} opacity={q(t, 33.2, 33.5)}>45 MIN</text>
        <text x={L.x + L.w / 2} y={BASE - H - 40} textAnchor="middle" fill="#ff8a7a" fontFamily={sans} fontWeight={900} fontSize={34} opacity={q(t, 32.0, 32.3)}>80% FLUFF</text>
        <text x={R.x + R.w / 2 + 17} y={BASE - H - 40} textAnchor="middle" fill="#7dffc4" fontFamily={sans} fontWeight={900} fontSize={34} opacity={q(t, 35.2, 35.5)}>100% WORK</text>
      </svg>
      <div style={{ position: "absolute", top: 600, left: 0, width: 420, textAlign: "center", fontWeight: 900, fontSize: 36, color: "#e7d6b0", lineHeight: 1.12, opacity: q(t, 31.0, 31.4) }}>
        LOOSE DEADLINE<br /><span style={{ color: "#ff5a6a" }}>= FLUFF</span>
      </div>
      <div style={{ position: "absolute", top: 600, left: 420, width: 360, textAlign: "center", fontWeight: 900, fontSize: 36, color: "#ffd46a", lineHeight: 1.12, opacity: q(t, 34.0, 34.4) }}>
        TIGHT BOX<br /><span style={{ color: "#36fc9e" }}>= FOCUS</span>
      </div>
      <div style={{ position: "absolute", top: 706, width: "100%", textAlign: "center", opacity: quote }}>
        <div style={{ fontWeight: 900, fontSize: 26, letterSpacing: 2, color: "#ffce52" }}>C. NORTHCOTE PARKINSON · 1955</div>
        <div style={{ fontWeight: 900, fontSize: 36, marginTop: 6 }}>WORK EXPANDS TO FILL THE TIME</div>
      </div>
      {t > 32.5 && <Callout kind="cross" x={L.x + L.w + 8} y={96 + BASE - H + 30} size={110} at={sec(32.5)} />}
      {t > 35.6 && <Callout kind="check" x={R.x + R.w + 60} y={96 + BASE - H + 30} size={110} at={sec(35.6)} />}
    </div>
  );
}

function PrincipleCard({ t }: { t: number }) {
  const k = 1 - q(t, 42.0, 42.25);
  if (t < 40.7 || k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <div style={{ position: "absolute", left: 12, top: 0, width: 956, height: 1430 }}>
        <Principle at={sec(40.75)}>Parkinson's Law — 1955</Principle>
      </div>
      <div style={{ position: "absolute", top: 1132, left: 100, width: 780, display: "flex", justifyContent: "center", opacity: q(t, 41.1, 41.4) }}>
        <div style={{ background: "#061532f2", borderRadius: 999, padding: "12px 30px", fontFamily: sans, fontWeight: 900, fontSize: 30, letterSpacing: 2, color: "#ffce52" }}>WORK EXPANDS TO FILL THE TIME</div>
      </div>
    </div>
  );
}

const RULES: [number, string, string][] = [[42.85, "CUT YOUR DEADLINE", "IN HALF"], [45.35, "SET A", "SMALL BOX"], [47.35, "SQUEEZE OUT", "THE FLUFF"]];
function RuleCard({ t }: { t: number }) {
  const k = q(t, 42.85, 43.15) * (1 - q(t, 49.75, 50.0));
  if (k <= 0.01) return null;
  const r = [...RULES].reverse().find(([s]) => t >= s) ?? RULES[0];
  return (
    <div style={{ position: "absolute", left: 100, width: 740, top: 1262, opacity: k, transform: `scale(${(0.88 + 0.12 * q(t, 42.85, 43.1)) * pop(t - r[0])})`, background: "rgba(8,22,46,0.92)", border: "4px solid #ffca41", borderRadius: 30, padding: "22px 20px", textAlign: "center", fontFamily: sans, fontWeight: 900, color: "white" }}>
      <div style={{ fontSize: 60, lineHeight: 1.06 }}>{r[1]}<br /><span style={{ color: "#ffce52" }}>{r[2]}</span></div>
    </div>
  );
}

// bench-local → world, for the hero's bench and the foil's mirrored bench
const deskW = (x: number, p: V) => new V(x + p.x, DESK_Y + p.y, DZ + p.z);
const deskWF = (p: V) => new V(FX - p.x, DESK_Y + p.y, DZ + p.z);
// world → actor-local (actor at (ax, F, az), turned by yaw about Y)
const local = (ax: number, w: V, az = AZ, yaw = 0) => {
  const dx = w.x - ax, dz = w.z - az;
  return new V(dx * Math.cos(yaw) - dz * Math.sin(yaw), w.y - F, dx * Math.sin(yaw) + dz * Math.cos(yaw));
};

// the foil's path: at the wall clock (facing it) → turns → walks to his bench → back to the wall at the end
function foilPlace(t: number) {
  if (t < 1.6) return { z: WZ, yaw: Math.PI, walk: 0 };
  if (t < 2.0) return { z: WZ, yaw: Math.PI * (1 - q(t, 1.6, 2.0)), walk: 0.4 };
  if (t < 3.6) return { z: mix(WZ, AZ, q(t, 2.0, 3.6)), yaw: 0, walk: 1 };
  if (t < 50.0) return { z: AZ, yaw: 0, walk: 0 };
  if (t < 50.3) return { z: AZ, yaw: Math.PI * q(t, 50.0, 50.3), walk: 0.4 };
  if (t < 50.9) return { z: mix(AZ, WZ, q(t, 50.3, 50.9)), yaw: Math.PI, walk: 1 };
  return { z: WZ, yaw: Math.PI, walk: 0 };
}

function Parkinson() {
  const f = useCurrentFrame(),
    time = f / FPS,
    // a white flash covers the reset to frame 0 for the loop
    t = time >= 55.45 ? (56 - time) * 0.15 : time;
  const { golden, heroCount, focus } = signals(t);

  // ---- hero (FOCUSED) ----
  const bw = (p: V) => local(HX, deskW(HX, p));
  const restR = bw(new V(BUILD_X - 0.14, 0.06, 0.14));
  const restL = bw(new V(BUILD_X + 0.16, 0.06, 0.14));
  const work = stand(t, [restL, restR], { lean: 0.2, headPitch: 0.38, headYaw: 0.02, browAngle: 0.08 }, 0.17, 2);
  const dialTop = bw(new V(TIMER_X + 0.03, 0.2, TIMER_Z));
  const button = bw(new V(TIMER_X - 0.075, 0.17, TIMER_Z + 0.02));
  let heroPose: Pose = work;
  // twist the brass dial to 45 MIN with the left hand (0.5-3.1 s)
  const dialK = q(t, 0.5, 1.4) * (1 - q(t, 2.75, 3.2));
  const twist = q(t, 2.15, SET_T) * (t < 20 ? 1 : 1 - q(t, 52.4, 54.6));
  if (dialK > 0) {
    const tip = dialTop.clone().add(new V(0.02 * Math.cos(twist * 4), 0, 0.02 * Math.sin(twist * 4)));
    heroPose = lerpPose(work, { ...work, left: { ...work.left, hand: tip }, headYaw: 0.35, headPitch: 0.45 }, dialK);
  }
  // press start (13.1-13.8) and stop (19.5-20.2) with the left hand
  const pressStart = q(t, START_T - 0.12, START_T) * (1 - q(t, START_T + 0.05, START_T + 0.2));
  const pressStop = q(t, STOP_T - 0.12, STOP_T) * (1 - q(t, STOP_T + 0.05, STOP_T + 0.2));
  const pressK = Math.max(q(t, 13.05, 13.3) * (1 - q(t, 13.5, 13.85)), q(t, 19.5, 19.68) * (1 - q(t, 19.85, 20.2)));
  if (pressK > 0) {
    const tip = button.clone().add(new V(0, 0.04 - 0.025 * Math.max(pressStart, pressStop), 0));
    heroPose = lerpPose(heroPose, { ...heroPose, left: { ...heroPose.left, hand: tip }, headYaw: 0.3, headPitch: 0.45 }, pressK);
  }
  // lay each brick with the right hand
  for (const [k, l] of HERO_LAND.entries()) {
    const lift = heroLift(k);
    const ck = q(t, l - lift - 0.18, l - lift) * (1 - q(t, l + 0.03, l + 0.2));
    if (ck <= 0) continue;
    const bp = brickAt(k, t, l, lift).p;
    const grip = bw(bp.clone().add(new V(-0.03, BH / 2 + 0.02, 0.03)));
    heroPose = lerpPose(heroPose, { ...heroPose, right: { ...heroPose.right, hand: grip }, headYaw: -0.1 + 0.2 * q(t, l - lift, l), headPitch: 0.42 }, ck);
  }
  // from 20.2: stands tall beside his finished pyramid; a calm triumph in Act 4; back to work for the loop
  const proud = stand(t, [new V(0.24, 0.84, 0.06), new V(-0.24, 0.84, 0.06)], { lean: 0.0, headPitch: -0.06, headYaw: 0.05, browAngle: 0.05 }, 0.2, 2);
  const proudK = q(t, 20.2, 21.0) * (1 - q(t, 52.4, 54.6));
  if (proudK > 0) heroPose = lerpPose(heroPose, proud, proudK);
  if (t > 47.3 && t < 50.2) {
    const win = triumphCycle((t - 47.3) / 2.9);
    heroPose = lerpPose(heroPose, win.pose, q(t, 47.3, 47.7) * (1 - q(t, 49.7, 50.2)));
  }

  // ---- foil (DRIFTER) ----
  const place = foilPlace(t);
  const fl = (w: V) => local(FX, w, place.z, place.yaw);
  const fbw = (p: V) => fl(deskWF(p));
  const knobW = new V(FX, KNOB_Y, WALL_Z + 0.12);
  const atWall = stand(t, [new V(0.2, 0.86, 0.04), fl(knobW).add(new V(0, 0, -0.04))], { lean: 0.02, headPitch: -0.45, headYaw: 0, browAngle: 0.3 }, 0.17, 5);
  const idle = stand(t, [fbw(new V(-0.1, 0.04, 0.2)), fbw(new V(0.3, 0.04, 0.2))], { lean: 0.12, headPitch: 0.2, headYaw: -0.1, browAngle: 0.35 }, 0.17, 5);
  const walkPose = stand(t, [new V(0.2, 0.84, 0.02), new V(-0.2, 0.84, 0.02)], { lean: 0.04, headPitch: 0.05, browAngle: 0.35 }, 0.17, 5);
  let foilPose: Pose;
  if (t < 1.6) foilPose = atWall;
  else if (t < 3.6) foilPose = lerpPose(atWall, walkPose, q(t, 1.6, 2.0));
  else foilPose = lerpPose(walkPose, idle, q(t, 3.4, 3.9));
  // swap the trowel and the hammer around (4.6-5.9), right hand
  const toolK = q(t, 4.5, 4.75) * (1 - q(t, 5.8, 6.05));
  if (toolK > 0) {
    const tk = t < 5.25 ? q(t, 4.7, 5.25) : q(t, 5.25, 5.8);
    const a = t < 5.25 ? new V(0.18, 0.03, -0.2) : new V(0.3, 0.035, 0.2);
    const b = t < 5.25 ? new V(0.3, 0.03, 0.2) : new V(0.16, 0.035, -0.2);
    const p = a.clone().lerp(b, tk);
    p.y += 0.08 * Math.sin(Math.PI * tk) + 0.02;
    foilPose = lerpPose(foilPose, { ...foilPose, right: { ...foilPose.right, hand: fbw(p) }, headPitch: 0.45, headYaw: -0.25 }, toolK);
  }
  // a big lazy stretch (6.9-8.1)
  const stretchK = q(t, 6.85, 7.25) * (1 - q(t, 7.8, 8.15));
  if (stretchK > 0) {
    const sway = 0.04 * Math.sin((t - 7) * 5);
    foilPose = lerpPose(foilPose, { ...foilPose, left: { ...foilPose.left, hand: new V(0.16 + sway, 1.98, -0.02) }, right: { ...foilPose.right, hand: new V(-0.16 + sway, 1.98, -0.02) }, lean: -0.12, headPitch: -0.35, blink: 1, browAngle: -0.1 }, stretchK);
  }
  // sort the pencils (8.15-9.0), right hand at the cup
  const sortK = q(t, 8.1, 8.3) * (1 - q(t, 8.85, 9.05));
  if (sortK > 0) {
    const cup = fbw(new V(0.42 + 0.02 * Math.sin(t * 14), 0.2, -0.14));
    foilPose = lerpPose(foilPose, { ...foilPose, right: { ...foilPose.right, hand: cup }, headPitch: 0.5, headYaw: -0.3 }, sortK);
  }
  // scroll the phone (9.0-23.2), right hand at the chest, head down
  const phoneHeld = q(t, 9.0, 9.2) * (1 - q(t, 23.2, 23.35));
  const phoneHand = new V(-0.06, 1.16 + 0.01 * Math.sin(t * 3), 0.3);
  if (phoneHeld > 0) {
    foilPose = lerpPose(foilPose, { ...foilPose, right: { ...foilPose.right, hand: phoneHand }, left: { ...foilPose.left, hand: new V(0.2, 0.84, 0.04) }, headPitch: 0.62, headYaw: -0.12, browAngle: 0.1, lean: 0.06 }, phoneHeld);
  }
  // DAY 7, 11:55 PM: panic (23.2-26.3), every brick slammed in with the left hand
  const panic = q(t, 23.15, 23.4) * (1 - q(t, 26.2, 26.5));
  if (panic > 0) foilPose = lerpPose(foilPose, { ...foilPose, lean: 0.26, headPitch: 0.5 + 0.06 * Math.sin(t * 23), headYaw: 0.1 * Math.sin(t * 17), browAngle: 0.5 }, panic);
  for (const [k, l] of FOIL_LAND.entries()) {
    const lift = foilLift(k);
    const ck = q(t, l - lift - (k < 2 ? 0.25 : 0.05), l - lift) * (1 - q(t, l + 0.02, l + (k < 2 ? 0.3 : 0.06)));
    if (ck <= 0) continue;
    const bp = brickAt(k, t, l, lift).p;
    const grip = fbw(bp.clone().add(new V(0.03, BH / 2 + 0.02, 0.03)));
    foilPose = lerpPose(foilPose, { ...foilPose, left: { ...foilPose.left, hand: grip } }, ck);
  }
  // crooked, cracked, late: he stares at the mess, then hands on his head at the stroke of twelve
  const stare = stand(t, [fbw(new V(-0.1, 0.04, 0.2)), fbw(new V(0.3, 0.04, 0.2))], { lean: 0.18, headPitch: 0.4, browAngle: 0.5 }, 0.17, 5);
  const despair = stand(t, [new V(0.13, 1.68, 0.08), new V(-0.13, 1.68, 0.08)], { lean: -0.04, headPitch: -0.2, browAngle: 0.55, blink: 0 }, 0.17, 5);
  const slump = stand(t, [new V(0.17, 0.74, 0.06), new V(-0.17, 0.74, 0.06)], { headPitch: 0.36, headYaw: -0.1, browAngle: -0.15, lean: 0.12, hip: new V(0, 0.86, 0) }, 0.16, 5);
  const glance = stand(t, [new V(0.17, 0.78, 0.06), new V(-0.17, 0.78, 0.06)], { headPitch: -0.2, headYaw: -0.75, browAngle: 0.4, lean: 0.02 }, 0.17, 5);
  if (t >= 26.2 && t < 50.0) {
    foilPose = lerpPose(foilPose, stare, q(t, 26.2, 26.5));
    foilPose = lerpPose(foilPose, despair, q(t, LATE_T - 0.05, LATE_T + 0.25) * (1 - q(t, 30.3, 31.0)));
    foilPose = lerpPose(foilPose, slump, q(t, 30.3, 31.0));
    foilPose = lerpPose(foilPose, glance, q(t, 43.2, 43.9));
  }
  // back to the wall: walk, then dial the clock down to 45 MIN (50.0-51.3) and hold until the loop
  if (t >= 50.0) {
    foilPose = lerpPose(glance, walkPose, q(t, 50.0, 50.3));
    foilPose = lerpPose(foilPose, atWall, q(t, 50.7, 51.0));
  }
  if (place.walk > 0.01) {
    const s = Math.sin(t * 9) * place.walk;
    foilPose = { ...foilPose, left: { ...foilPose.left, ankle: foilPose.left.ankle.clone().add(new V(0, 0.06 * Math.max(0, s), 0.1 * s)) }, right: { ...foilPose.right, ankle: foilPose.right.ankle.clone().add(new V(0, 0.06 * Math.max(0, -s), -0.1 * s)) } };
  }
  const knobTurn = t < 20 ? 2 * q(t, 0.35, DIAL_T) : 2 - 1.5 * q(t, 50.9, RESET_T);
  const wedge = t > 50 ? q(t, RESET_T - 0.25, RESET_T) : 0;
  const late = t >= LATE_T && t < 50.6 ? 1 : 0;
  // the phone follows his hand (actor-local → world, facing the camera)
  const phoneW = new V(FX + phoneHand.x - 0.01, F + phoneHand.y + 0.05, AZ + phoneHand.z + 0.04);

  // ---- camera ----
  const cam = kinetic(f, SHOTS, HITS, 193);
  const px = (w: V) => toPx(cam, S(w.x, w.y, w.z));
  const hTimer = px(deskW(HX, new V(TIMER_X, 0.07, TIMER_Z + 0.08)));
  const board = px(new V(HX, BOARD_Y + 0.1, WALL_Z));
  const boardLow = px(new V(HX, BOARD_Y - 0.47, WALL_Z));
  const clock = px(new V(FX, BOARD_Y, WALL_Z));
  const clockLow = px(new V(FX, BOARD_Y - 0.1, WALL_Z + 0.05));
  const cal = px(new V(FX, CAL_Y - 0.05, WALL_Z + 0.08));
  const hBuild = px(deskW(HX, new V(BUILD_X, 0.12, 0)));
  const fBuild = px(deskWF(new V(BUILD_X, 0.12, 0)));
  const fTwo = px(deskWF(new V(BUILD_X - 0.12, 0.06, 0)));
  const fCrack = px(deskWF(pyramidSlot(CRACK_K)));
  const z = cam.zoom;

  const pill = pick(PILLS, t);
  const cap = pick(CAPTIONS, t);
  const dim = 0.55 * q(t, 30.0, 30.35) * (1 - q(t, 42.0, 42.3));
  const done = t >= STOP_T && t < 52.4 ? 1 : 0;
  const heroTimerColor = done ? "#7dffc4" : t >= START_T ? "#ffd27a" : t >= SET_T ? "#ffffff" : "#c3ced8";
  const dayN = dayAt(t);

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
            <Board count={heroCount} golden={golden} />
            <WallClock t={t} knobTurn={knobTurn} wedge={wedge} late={late} />
            <Calendar t={t} />
            {/* hero (behind his bench) */}
            <group position={[HX, F, AZ]}>
              <NightActor clothing role="hero" look="contrast" pose={heroPose} seconds={t} />
            </group>
            <group position={[FX, F, place.z]} rotation-y={place.yaw}>
              <NightActor clothing role="rival" look="contrast" pose={foilPose} seconds={t} />
            </group>
            {phoneHeld > 0.5 && <Phone at={phoneW} glow={0.5 + 0.5 * Math.sin(t * 6)} />}
            <Bench x={HX} hero golden={golden} />
            <Bench x={FX} hero={false} golden={0} />
            <group position={[HX, DESK_Y, DZ]}>
              <Tray />
              <Bricks t={t} hero golden={golden} />
              <BrassTimer twist={twist} press={Math.max(pressStart, pressStop)} lit={t >= START_T && t < STOP_T ? 1 : 0} done={done} />
            </group>
            <group position={[FX, DESK_Y, DZ]} scale={[-1, 1, 1]}>
              <Tray />
              <Bricks t={t} hero={false} golden={0} />
              <Clutter t={t} phoneHeld={phoneHeld} sortK={sortK} />
            </group>
            {/* locked in: a steady cyan glow behind the hero while the timer runs */}
            <Glow at={[HX, F + 1.3, AZ - 0.4]} color="#29e3fa" w={2.2} h={2.8} opacity={0.35 * focus} />
            <Glow at={[HX, F + 1.4, AZ - 0.4]} color="#ffd27a" w={3.0} h={3.4} opacity={0.5 * golden} />
            {/* the late hour: a red wash behind the foil */}
            <Glow at={[FX, F + 1.4, AZ - 0.5]} color="#ff3b4a" w={2.6} h={3.0} opacity={0.4 * late * (1 - q(t, 41.5, 42.5))} />
          </group>
          </group>
        </group>
      </ThreeCanvas>
      {/* golden wash on the hero's studio in Act 4 */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 28% 52%, #ffcf6a 0%, #ffb34a33 38%, transparent 62%)", mixBlendMode: "screen", opacity: 0.45 * golden }} />
      {/* wall labels: n/10 BRICKS on the hero's board, the foil's clock readout and calendar day */}
      <div style={{ ...label(58 * z, golden > 0.5 ? "#ffcf4a" : heroCount > 0 ? "#bff7ff" : "#ffffff"), left: board.x - 300, width: 600, top: board.y - 36 * z, opacity: vis(board.y - 36 * z), transform: `scale(${pop(t - (HERO_LAND.find((l) => t >= l && t < l + 0.3) ?? -9))})` }}>{heroCount}/10</div>
      <div style={{ ...label(26 * z), left: boardLow.x - 300, width: 600, top: boardLow.y, opacity: vis(boardLow.y) }}>BRICKS</div>
      <div style={{ ...label(30 * z, late ? "#ff6a6a" : t >= RESET_T && t < 55.45 ? "#7dffc4" : "#ffffff"), left: clockLow.x - 300, width: 600, top: clockLow.y, opacity: vis(clockLow.y), transform: `scale(${pop(t - (t >= RESET_T ? RESET_T : t >= LATE_T ? LATE_T : t >= 23.15 ? 23.15 : DIAL_T))})` }}>{clockText(t)}</div>
      {late > 0 && <div style={{ ...label(34 * z, "#ff3b4a"), left: clock.x - 300, width: 600, top: clock.y - 88 * z, opacity: vis(clock.y - 88 * z), transform: `scale(${pop(t - LATE_T)})` }}>LATE</div>}
      <div style={{ position: "absolute", left: cal.x - 200, width: 400, top: cal.y - 18 * z, textAlign: "center", fontFamily: sans, fontWeight: 900, fontSize: 30 * z, color: dayN >= 5 ? "#d8262f" : "#1c2533", opacity: vis(cal.y), transform: `scale(${pop(t - DAYS.filter(([s]) => t >= s).pop()![0])})` }}>DAY {dayN}</div>
      {/* the hero's brass timer readout */}
      <div style={{ ...label(26 * z, heroTimerColor), left: hTimer.x - 200, width: 400, top: hTimer.y - 70 * z, opacity: vis(hTimer.y - 70 * z), transform: `scale(${pop(t - (t >= STOP_T ? STOP_T : t >= START_T ? START_T : SET_T))})` }}>{heroTimer(t)}</div>
      {/* callouts */}
      {t > SET_T && t < 3.95 && <Callout kind="circle" x={hTimer.x} y={hTimer.y - 20 * z} size={120 * z} at={sec(SET_T)} />}
      {t > 10.45 && t < 11.25 && <RedRing x={cal.x} y={cal.y} size={120 * z} at={sec(10.45)} />}
      {t > 11.7 && t < 12.6 && (
        <>
          <RedRing x={fTwo.x} y={fTwo.y} size={100 * z} at={sec(11.7)} />
          <Callout kind="cross" x={fTwo.x + 50 * z} y={fTwo.y - 45 * z} size={34 * z} at={sec(11.85)} />
        </>
      )}
      {t > 19.6 && t < 20.6 && (
        <>
          <Callout kind="circle" x={hBuild.x} y={hBuild.y - 10 * z} size={110 * z} at={sec(19.6)} />
          <Callout kind="check" x={hBuild.x + 55 * z} y={hBuild.y - 60 * z} size={40 * z} at={sec(19.7)} />
        </>
      )}
      {t > 20.8 && t < 22.75 && (
        <>
          <Callout kind="circle" x={hTimer.x} y={hTimer.y - 20 * z} size={120 * z} at={sec(20.8)} />
          <Callout kind="check" x={hTimer.x + 60 * z} y={hTimer.y - 70 * z} size={36 * z} at={sec(21.0)} />
        </>
      )}
      {t > 26.75 && t < 28.65 && (
        <>
          <RedRing x={fBuild.x} y={fBuild.y - 5 * z} size={120 * z} at={sec(26.75)} />
          <Callout kind="cross" x={fBuild.x + 60 * z} y={fBuild.y - 60 * z} size={44 * z} at={sec(26.85)} />
        </>
      )}
      {t > CRACK_T && t < 28.7 && <RedRing x={fCrack.x} y={fCrack.y} size={44 * z} at={sec(CRACK_T)} />}
      {t > LATE_T && t < 29.95 && <RedRing x={clock.x} y={clock.y} size={140 * z} at={sec(LATE_T)} />}
      {t > 42.6 && t < 46.6 && (
        <>
          <Callout kind="circle" x={hBuild.x} y={hBuild.y - 10 * z} size={110 * z} at={sec(42.6)} />
          <Callout kind="check" x={hBuild.x + 55 * z} y={hBuild.y - 60 * z} size={40 * z} at={sec(42.8)} />
        </>
      )}
      {t > RESET_T && t < 52.3 && <Callout kind="check" x={clock.x + 60 * z} y={clock.y - 70 * z} size={40 * z} at={sec(RESET_T + 0.05)} />}
      <AbsoluteFill style={{ background: "#08101c", opacity: dim }} />
      <Cutaway t={t} />
      <PrincipleCard t={t} />
      <RuleCard t={t} />
      {/* shared top-centre keyword pill, lowered into the HUD band (y 220-360), centred on the x 100-880 column */}
      <div style={{ position: "absolute", left: 100, top: 54, width: 780, height: 400, transform: `scale(${Math.min(1, 14.5 / pill.text.length)})`, transformOrigin: "50% 205px" }}>
        <Keyword key={pill.text} at={pill.start === 0 ? -10 : sec(pill.start)}>{pill.text}</Keyword>
      </div>
      {cap.text && (
        <div style={{ position: "absolute", top: 1325, left: 100, width: 780, textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: Math.min(92, 1220 / cap.text.length), color: BAD.has(cap.text) ? "#ff8a7a" : GOOD.has(cap.text) ? "#7dffc4" : cap.text === "45 MINUTES" ? "#ffd46a" : "white", WebkitTextStroke: "10px #0b1222", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,.7)", transform: `scale(${pop(cap.since)})` }}>
          {cap.text}
        </div>
      )}
      <AbsoluteFill style={{ background: "#f4fbff", opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99) }} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="Parkinson" component={Parkinson} width={1080} height={1920} fps={60} durationInFrames={3360} />);
