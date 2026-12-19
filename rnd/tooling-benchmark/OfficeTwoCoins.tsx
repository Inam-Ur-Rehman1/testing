import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { Vector3 as V } from "three";
import type { Pose } from "./stickman/rig";
import { contrastLooks } from "./stickman/contrast";
import { Glow, paint } from "./stickman/NightMaterials";
import { kinetic, type Shot } from "./stickman/kinetic";
import { Callout, Keyword } from "./stickman/Explain";
import { OfficeActor, handAt, headAt, type Face, type Look } from "./office/OfficeActor";
import { Bag, Beam, Box, Cash, Coin, KeyFob, PhotoFrame, Trophy, range } from "./office/props";
import { sans } from "../../src/fonts";

// EXACT STORY LOCK (owner, Dec 20 2026, 12:03 AM PKT) — the 10-beat office story, same-to-same, on Claude Code's 3D engine.
// A three-tier office: the WORKER types at the front desk and every keystroke sends cash up a conveyor belt to the BOSS
// at the top; the MIDDLE MANAGER in the middle watches and does no work. The Boss tosses the Manager fat stacks; the
// Manager drops two coins on the Worker's desk; the Worker decides to work harder, which only fills the Boss's leather
// bags and the Manager's drawer; seasons and years pass in the window while the Worker ages at the desk; the Manager gets
// a luxury car key, the Worker gets a hollow BEST WORKER trophy and a clap; the old Worker turns the dusty family photo
// around, wipes the glass (his young wife and three kids), and cries. 56 s, 1080×1920, 60 fps, baked by bake-office.sh.

const FPS = 60;
const DUR = 56;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
function q(t: number, a: number, b: number) {
  const x = u(t, a, b);
  return x * x * (3 - 2 * x);
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const sec = (s: number) => Math.round(s * FPS);

// ---------- world (metres; y up, +z toward the camera) ----------
const TILT = 0.12;
const WX = -0.2, WZ = 0.0; // the Worker's hip
const D1 = { x0: -0.95, x1: 0.55, z0: 0.32, z1: 0.92, top: 0.74 };
const KB = new V(-0.2, 0.755, 0.47);
const MON = new V(0.45, 0.74, 0.66);
const P0 = new V(0.72, 0.9, 0.42), P1 = new V(1.07, 3.0, -1.78); // the belt: out of the monitor's back, up to the Boss
const COIN_A = new V(-0.57, D1.top + 0.0055, 0.53), COIN_B = new V(-0.47, D1.top + 0.0055, 0.6);
const TROPHY_DESK = new V(-0.73, D1.top, 0.42);
const FRAME_HOME = new V(-0.8, D1.top + 0.062, 0.68);

const T2 = 1.0; // the Manager's tier
const MS = new V(-0.05, T2, -1.2);
const D2 = { x0: -0.75, x1: 0.3, z0: -0.95, z1: -0.45, top: T2 + 0.74 };
const CAB = { x0: 0.33, x1: 0.6, z0: -1.35, z1: -0.95, top: T2 + 0.6 };

const T3 = 2.0; // the Boss's tier
const BS = new V(0.35, T3, -2.5);
const BSC = 1.15;
const D3 = { x0: -0.55, x1: 1.15, z0: -2.15, z1: -1.7, top: T3 + 0.78 };
const PILE = new V(0.84, D3.top, -2.0);
const BAG_A = new V(0.57, D3.top, -1.77), BAG_B = new V(-0.14, D3.top, -1.95), BAG_C = new V(1.45, T3, -2.0);
const KEY_HOME = new V(0.12, D3.top + 0.012, -1.76);
const TROPHY_HOME = new V(-0.42, D3.top, -2.0);
const M7 = new V(-0.66, T3, -2.45); // where the Manager stands for the key
const C = new V(-1.15, 0, 0.52); // beside the Worker's desk
const WALL_Z = -3.25;
const WIN = { x0: -2.45, x1: -1.5, y0: 0.35, y1: 5.1 };

// a world point → camera space (orbit ψ about the Worker, then the room tilt)
const PIV = new V(WX, 0, 0.2);
function S(p: V, psi = 0) {
  const dx = p.x - PIV.x, dz = p.z - PIV.z;
  const c = Math.cos(psi), s = Math.sin(psi);
  const x = PIV.x + c * dx + s * dz;
  const z = PIV.z - s * dx + c * dz;
  return { x, y: p.y * Math.cos(TILT) - z * Math.sin(TILT) };
}

// ---------- poses ----------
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
const blinkAt = (t: number, seed: number) => Math.pow(Math.max(0, Math.sin(t * 2.1 + seed)), 140);
function seated(t: number, lh: V, rh: V, o: Partial<Pose> = {}, seed = 1): Pose {
  return {
    hip: new V(0, 0.5 + 0.004 * Math.sin(t * 2.2 + seed), 0),
    lean: 0.12,
    left: { ankle: new V(0.15, 0.063, 0.46), hand: lh, kneePole: new V(0.1, 1, 1) },
    right: { ankle: new V(-0.15, 0.063, 0.46), hand: rh, kneePole: new V(-0.1, 1, 1) },
    headPitch: 0.05,
    headYaw: 0,
    blink: blinkAt(t, seed),
    ...o,
  };
}
function standing(t: number, lh: V, rh: V, o: Partial<Pose> = {}, seed = 2): Pose {
  return {
    hip: new V(0, 0.88 + 0.006 * Math.sin(t * 2.4 + seed), 0),
    lean: 0.04,
    left: { ankle: new V(0.12, 0.063, 0.03), hand: lh },
    right: { ankle: new V(-0.12, 0.063, -0.03), hand: rh },
    headPitch: 0.05,
    headYaw: 0,
    blink: blinkAt(t, seed),
    ...o,
  };
}
const HANG_L = new V(0.21, 0.6, 0.02), HANG_R = new V(-0.21, 0.6, 0.02);
const BACK_L = new V(0.07, 0.82, -0.2), BACK_R = new V(-0.07, 0.82, -0.2); // hands clasped behind the back
function walking(t: number, phase: number, o: Partial<Pose> = {}, behind = false, seed = 2): Pose {
  const s = Math.sin(phase), c = Math.cos(phase);
  const p = standing(t, behind ? BACK_L : HANG_L.clone().add(new V(0, 0.02 * Math.abs(s), -0.14 * s)), behind ? BACK_R : HANG_R.clone().add(new V(0, 0.02 * Math.abs(s), 0.14 * s)), o, seed);
  p.hip = new V(0, 0.875 + 0.018 * Math.abs(c), 0);
  p.lean = 0.07;
  p.left = { ...p.left, ankle: new V(0.11, 0.063 + 0.07 * Math.max(0, s), 0.2 * s), elbowPole: behind ? new V(0.3, 0.2, -1) : undefined };
  p.right = { ...p.right, ankle: new V(-0.11, 0.063 + 0.07 * Math.max(0, -s), -0.2 * s), elbowPole: behind ? new V(-0.3, 0.2, -1) : undefined };
  return p;
}

// actor-local ↔ world
type Place = { at: V; yaw: number; s: number };
const toLocal = (pl: Place, w: V) => w.clone().sub(pl.at).applyAxisAngle(new V(0, 1, 0), -pl.yaw).multiplyScalar(1 / pl.s);
const toWorld = (pl: Place, l: V) => l.clone().multiplyScalar(pl.s).applyAxisAngle(new V(0, 1, 0), pl.yaw).add(pl.at);
const arr = (p: V): [number, number, number] => [p.x, p.y, p.z];

// a walk along a polyline (floor points), eased at both ends; returns place + step phase
function along(pts: V[], k: number) {
  const lens = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = total * k;
  let i = 0;
  while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
  const p = pts[i].clone().lerp(pts[i + 1], lens[i] ? d / lens[i] : 0);
  // heading from a short look-ahead / look-behind, so corners turn smoothly
  const ahead = (dd: number) => {
    let r = total * k + dd;
    r = Math.min(total - 1e-4, Math.max(1e-4, r));
    let j = 0;
    while (j < lens.length - 1 && r > lens[j]) r -= lens[j++];
    return pts[j].clone().lerp(pts[j + 1], lens[j] ? r / lens[j] : 0);
  };
  const dir = ahead(0.12).sub(ahead(-0.12));
  return { p, yaw: Math.atan2(dir.x, dir.z), dist: total * k, total };
}
function walk(t: number, t0: number, t1: number, pts: V[]) {
  const k = q(t, t0, t1);
  const a = along(pts, k);
  return { ...a, phase: (a.dist / 0.52) * Math.PI };
}
function angLerp(a: number, b: number, k: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * k;
}

// ---------- the cash on the belt (deterministic: spawn times from the typing rate) ----------
const RIDE = 2.4;
function rate(t: number) {
  if (t < 12.75) return 1.7;
  if (t < 19.3) return 0;
  if (t < 21.5) return 3.4;
  if (t < 27.5) return 4.6;
  if (t < 47.0) return 3.0;
  return 0;
}
const SPAWNS: number[] = (() => {
  const out: number[] = [];
  let s = -RIDE - 0.2;
  while (s < DUR) {
    const r = rate(s);
    if (r > 0) {
      out.push(s);
      s += 1 / r;
    } else s += 1 / 60;
  }
  return out;
})();
const big = (s: number) => (s >= 21.5 && s < 27.5 ? 1.45 : 1);
const BELT_DIR = P1.clone().sub(P0).normalize();
const BELT_LEN = P1.distanceTo(P0);
const BELT_UP = new V(0, 1, 0).sub(BELT_DIR.clone().multiplyScalar(BELT_DIR.y)).normalize();
const arrived = (t: number) => SPAWNS.filter((s) => s + RIDE <= t && s + RIDE > 0).length;
// stacks the Boss takes off the pile (into the toss, the bags)
function taken(t: number) {
  let n = 0;
  if (t >= 6.45) n += 3;
  n += Math.floor(clamp((t - 22.6) / 1.4) * 8);
  if (t >= 24.05) n += 3;
  n += Math.floor(clamp((t - 25.0) / 2.0) * 12);
  return n;
}
const pileCount = (t: number) => Math.max(4, Math.min(36, 12 + arrived(t) - taken(t)));
function pileSlot(i: number) {
  const layer = Math.floor(i / 9), k = i % 9;
  return new V(PILE.x + ((k % 3) - 1) * 0.16, PILE.y + 0.024 + layer * 0.047, PILE.z + (Math.floor(k / 3) - 1) * 0.085);
}

// ---------- story signals ----------
const TYPE_STOP = 12.75, TYPE_FAST = 19.1, TYPE_END = 47.0;
const age = (t: number) => q(t, 28.0, 35.5);
const dust = (t: number) => 0.4 + 0.55 * q(t, 28.0, 35.5);
const PSI = (t: number) => -0.38 * (q(t, 27.25, 28.1) - q(t, 35.7, 36.45));
const INSERT0 = 49.6, INSERT1 = 52.3;
const WIPE0 = 50.15, WIPE1 = 51.35;

// ---------- the Worker ----------
const workerPlace: Place = { at: new V(WX, 0, WZ), yaw: 0, s: 1 };
function workerState(t: number) {
  const L = (w: V) => toLocal(workerPlace, w);
  const keyL = L(KB.clone().add(new V(0.1, 0.035, 0))), keyR = L(KB.clone().add(new V(-0.1, 0.035, 0)));
  const fast = t >= TYPE_FAST && t < TYPE_END ? 1 : 0;
  const typing = t < TYPE_STOP || (t >= TYPE_FAST && t < TYPE_END) ? 1 : 0;
  const f = fast ? 7.5 : 4.2;
  const bobL = typing * 0.02 * Math.max(0, Math.sin(t * f * Math.PI * 2));
  const bobR = typing * 0.02 * Math.max(0, Math.sin(t * f * Math.PI * 2 + Math.PI * 0.9));
  const jitter = typing * 0.012 * Math.sin(t * f * 1.7);
  const a = age(t);
  const hunch = 0.16 + 0.12 * q(t, 19.2, 20.2) + 0.1 * a - 0.08 * q(t, 47.0, 47.8);
  const hands: [V, V] = [
    keyL.clone().add(new V(jitter, bobL + (typing ? 0 : 0.02), 0)),
    keyR.clone().add(new V(-jitter, bobR + (typing ? 0 : 0.02), 0)),
  ];
  // head: monitor (screen right) while typing; down to the coins / trophy / photo at the story beats
  let headYaw = 0.32, headPitch = 0.12 + 0.08 * a;
  const toCoins = q(t, 13.0, 13.5) * (1 - q(t, 17.7, 18.3));
  headYaw = mix(headYaw, -0.42, toCoins);
  headPitch = mix(headPitch, 0.5, toCoins);
  // determination: the head lifts, square to the screen
  headPitch = mix(headPitch, 0.02, q(t, 17.9, 18.5) * (1 - q(t, 19.2, 19.8)));
  // a glance up at the Manager's claps
  const glance = q(t, 44.0, 44.4) * (1 - q(t, 45.3, 45.8));
  headYaw = mix(headYaw, -0.75, glance);
  headPitch = mix(headPitch, -0.05, glance);
  // Beat 9: trophy, coins, then the photo
  headYaw = mix(headYaw, -0.5, q(t, 47.0, 47.4));
  headPitch = mix(headPitch, 0.42, q(t, 47.0, 47.4));
  headYaw = mix(headYaw, -0.36, q(t, 47.7, 48.1));
  headPitch = mix(headPitch, 0.58, q(t, 47.7, 48.1));
  headYaw = mix(headYaw, -0.05, q(t, 48.9, 49.4));
  headPitch = mix(headPitch, 0.5, q(t, 48.9, 49.4));

  // Beat 9: the right hand reaches for the frame, both hands bring it to the chest and turn it
  const frameW = FRAME_HOME.clone();
  const reach = q(t, 48.3, 48.72);
  const lift = q(t, 48.72, 49.1);
  const chest = L(new V(WX - 0.02, 0.86, 0.38));
  const holdLow = q(t, 51.9, 52.6);
  const hold = chest.clone().add(new V(0, -0.04 * holdLow, 0.02 * holdLow));
  let rh = hands[1], lh = hands[0];
  if (t >= 47.0) {
    // hands rest on the desk edge once he stops typing
    const rest = q(t, 47.0, 47.6);
    lh = lerpV(hands[0], keyL.clone().add(new V(0.06, -0.01, -0.06)), rest);
    rh = lerpV(hands[1], keyR.clone().add(new V(-0.06, -0.01, -0.06)), rest);
  }
  const grip = L(frameW.clone().add(new V(0.01, 0.0, -0.06)));
  rh = lerpV(rh, grip, reach);
  rh = lerpV(rh, hold.clone().add(new V(-0.085, -0.02, 0.02)), lift);
  lh = lerpV(lh, hold.clone().add(new V(0.085, -0.02, 0.02)), q(t, 48.85, 49.25));
  const pose = seated(t, lh, rh, { lean: hunch, headYaw, headPitch }, 3);
  pose.left.elbowPole = new V(0.6, -0.4, -0.6);
  pose.right.elbowPole = new V(-0.6, -0.4, -0.6);
  pose.hip = pose.hip.clone().add(new V(0, -0.02 * a, -0.02 * a));

  // face
  const sad = q(t, 13.1, 13.8) * (1 - q(t, 17.9, 18.3));
  const grit = q(t, 17.9, 18.3) * (1 - q(t, 27.5, 31.0));
  const late = q(t, 47.0, 48.0);
  const end = q(t, 52.3, 53.0);
  const face: Face = {
    mood: mix(mix(mix(0.15, -0.65, sad), -0.25, grit), -0.55, Math.max(late, a * 0.6)) - 0.35 * end,
    brow: mix(mix(mix(mix(0.1, -0.85, sad), 0.95, grit), -0.25, a * (1 - grit)), -0.8, late) - 0.2 * end,
    eyeOpen: mix(1, 0.8, sad) * (1 - 0.15 * late),
    age: a,
    well: q(t, 52.6, 53.6),
    tears: t >= 53.55 ? t - 53.55 : -1,
  };

  // the frame: home (photo turned away from him, toward the window), then in his hands
  let frame = { p: frameW, yaw: -Math.PI / 2, pitch: 0 };
  if (t >= 48.72) {
    const handW = toWorld(workerPlace, lerpV(grip, hold, lift)).add(new V(0.06 * lift, 0.04 * lift, 0));
    frame = {
      p: handW,
      yaw: -Math.PI / 2 - (Math.PI / 2) * q(t, 49.0, 49.55),
      pitch: -0.25 * q(t, 49.0, 49.55) - 0.5 * holdLow,
    };
  }
  return { pose, face, frame };
}

// ---------- the Middle Manager ----------
const M_SEAT: Place = { at: MS.clone(), yaw: 0, s: 1 };
const PATH_DOWN = [MS.clone(), new V(-0.9, T2, -1.2), new V(-1.25, T2, -0.72), new V(-1.25, T2, -0.36), new V(-1.25, 0, 0.3), C.clone()];
const PATH_UP3 = [MS.clone(), new V(-0.9, T2, -1.2), new V(-1.25, T2, -0.95), new V(-1.25, T3, -1.62), new V(-1.25, T3, -2.45), M7.clone()];
const PATH_DOWN3 = [M7.clone(), new V(-1.25, T3, -2.45), new V(-1.25, T3, -1.62), new V(-1.25, T2, -0.95), new V(-1.25, T2, -0.36), new V(-1.25, 0, 0.3), C.clone()];
const PATH_BACK = [C.clone(), new V(-1.25, 0, 0.3), new V(-1.25, T2, -0.36), new V(-1.25, T2, -0.72), new V(-0.9, T2, -1.2), MS.clone()];

function managerState(t: number, bossHandL: V) {
  let place: Place = { ...M_SEAT };
  const deskHands: [V, V] = [new V(0.16, 0.76, 0.42), new V(-0.16, 0.76, 0.42)];
  // Beat 1: leaning in, eyes on the money going up the belt (screen right)
  let pose = seated(t, deskHands[0], deskHands[1], { lean: 0.26, headYaw: 0.55 + 0.12 * Math.sin(t * 1.3), headPitch: -0.12 + 0.05 * Math.sin(t * 2.1) }, 5);
  let face: Face = { mood: 0.85, brow: 0.3 };
  let walkPhase = 0;
  const L = (w: V) => toLocal(place, w);

  // Beat 2: catch the stacks (7.5-8.0), turn to the cabinet, stuff them in (8.6-9.8), slam it (10.2)
  const catchK = q(t, 7.35, 7.85) * (1 - q(t, 8.35, 8.7));
  const catchL = new V(0.12, 0.98, 0.36), catchR = new V(-0.12, 0.98, 0.36);
  pose = lerpPose(pose, seated(t, catchL, catchR, { lean: 0.2, headYaw: 0.25, headPitch: -0.35 }, 5), catchK);
  const drawerIn = L(new V((CAB.x0 + CAB.x1) / 2, CAB.top - 0.06, CAB.z1 + 0.2));
  const toCab = q(t, 8.35, 8.75) * (1 - q(t, 10.2, 10.5)) + q(t, 24.85, 25.05) * (1 - q(t, 25.45, 25.8));
  const stuff = Math.abs(Math.sin((t - 8.9) * 7)) * 0.04;
  pose = lerpPose(pose, seated(t, drawerIn.clone().add(new V(0, stuff, 0)), drawerIn.clone().add(new V(-0.1, 0.05 + stuff, -0.05)), { lean: 0.32, headYaw: 0.75, headPitch: 0.45 }, 5), toCab);
  // Beat 5: catch the big bundle (24.4-24.85)
  const catch2 = q(t, 24.35, 24.75) * (1 - q(t, 24.85, 25.05));
  pose = lerpPose(pose, seated(t, catchL, catchR, { lean: 0.2, headYaw: 0.2, headPitch: -0.4 }, 5), catch2);
  if (t > 6.0 && t < 11.0) face = { mood: 1, brow: -0.15 };
  if (t > 21.5 && t < 27.5) face = { mood: 1, brow: 0.2 };

  // Beat 3: down the steps with two coins (10.5-12.65), drop them (12.7-12.98), stroll back, hands behind (14.0-16.6)
  const stand1 = q(t, 10.25, 10.5) * (1 - q(t, 16.6, 16.9));
  if (t >= 10.25 && t < 16.9) {
    if (t < 10.5) {
      pose = lerpPose(pose, standing(t, HANG_L, HANG_R), stand1);
    } else if (t < 12.65) {
      const w = walk(t, 10.5, 12.65, PATH_DOWN);
      place = { at: w.p, yaw: w.yaw, s: 1 };
      walkPhase = w.phase;
      pose = walking(t, walkPhase, { headYaw: 0.15 });
      // the coins ride in his right hand
      pose.right.hand = new V(-0.2, 0.75, 0.2);
    } else if (t < 14.0) {
      place = { at: C.clone(), yaw: angLerp(Math.PI / 2 + 0.2, Math.PI / 2, q(t, 12.55, 12.75)), s: 1 };
      const drop = L(COIN_A.clone().add(new V(0.02, 0.2, 0.02)));
      const out = q(t, 12.55, 12.72) * (1 - q(t, 13.1, 13.5));
      pose = standing(t, HANG_L, lerpV(HANG_R, drop, out), { lean: 0.3 * out, headYaw: -0.1, headPitch: 0.3 * out });
    } else {
      const w = walk(t, 14.0, 16.6, PATH_BACK);
      const turn = q(t, 14.0, 14.3);
      place = { at: w.p, yaw: angLerp(Math.PI / 2, w.yaw, turn), s: 1 };
      pose = walking(t, w.phase, { headYaw: 0.1 }, true);
      if (t > 16.4) {
        place = { at: w.p, yaw: angLerp(w.yaw, 0, q(t, 16.4, 16.6)), s: 1 };
      }
    }
    if (t >= 16.6) {
      place = { ...M_SEAT };
      pose = lerpPose(standing(t, BACK_L, BACK_R), seated(t, deskHands[0], deskHands[1], { lean: 0.05 }, 5), q(t, 16.6, 16.9));
    }
    face = { mood: 0.75, brow: 0.45 };
  }
  // Beat 4: smug, leaning back, hands behind his head
  if (t >= 16.9 && t < 21.5) {
    const k = q(t, 17.0, 17.6);
    pose = lerpPose(pose, seated(t, new V(0.12, 1.42, -0.1), new V(-0.12, 1.42, -0.1), { lean: -0.12, headYaw: 0.2, headPitch: -0.08 }, 5), k);
    pose.left.elbowPole = new V(1, 0.6, 0);
    pose.right.elbowPole = new V(-1, 0.6, 0);
    face = { mood: 0.8, brow: 0.35 };
  }
  // Beat 6 → 7: up the side steps to the Boss's tier (33.8-36.4), facing the Boss
  if (t >= 33.55 && t < 40.6) {
    if (t < 33.8) pose = lerpPose(pose, standing(t, HANG_L, HANG_R), q(t, 33.55, 33.8));
    else if (t < 36.4) {
      const w = walk(t, 33.8, 36.4, PATH_UP3);
      place = { at: w.p, yaw: w.yaw, s: 1 };
      pose = walking(t, w.phase, { headYaw: 0 });
    } else {
      place = { at: M7.clone(), yaw: Math.PI / 2, s: 1 };
      // reach for the key (37.95-38.3), then turn to camera and admire it (38.5-40.2), clip it on (40.2-40.55)
      const take = q(t, 37.85, 38.25);
      const reachPt = L(bossHandL);
      const admire = q(t, 38.4, 38.75);
      const clip = q(t, 40.15, 40.5);
      place.yaw = angLerp(Math.PI / 2, 0.25, admire);
      const admireHand = new V(-0.06, 1.38, 0.3);
      const beltPt = new V(-0.14, 0.86, 0.1);
      let rh = lerpV(HANG_R, reachPt, take * (1 - admire));
      if (admire > 0) rh = lerpV(rh, admireHand, admire);
      rh = lerpV(rh, beltPt, clip);
      pose = standing(t, HANG_L, rh, { headYaw: mix(-0.2, -0.25, admire), headPitch: mix(-0.25, 0.3, admire) * (1 - clip) + 0.2 * clip, lean: 0.05 });
      face = { mood: mix(0.8, 1, admire), brow: mix(0.2, -0.25, admire) };
    }
  }
  // Beat 8: picks up the trophy (40.6), down both stairs to the Worker (40.75-43.15), sets it down, claps, leaves
  if (t >= 40.55 && t < 48.5) {
    if (t < 40.75) {
      place = { at: M7.clone(), yaw: 0.25, s: 1 };
      const pick = L(TROPHY_HOME.clone().add(new V(0, 0.1, 0)));
      pose = standing(t, HANG_L, lerpV(new V(-0.14, 0.86, 0.1), pick, q(t, 40.55, 40.72)), { lean: 0.2, headPitch: 0.3 });
    } else if (t < 43.15) {
      const w = walk(t, 40.75, 43.15, PATH_DOWN3);
      place = { at: w.p, yaw: w.yaw, s: 1 };
      pose = walking(t, w.phase, { headYaw: 0.05 });
      pose.right.hand = new V(-0.17, 0.82, 0.22);
    } else if (t < 45.45) {
      place = { at: C.clone(), yaw: angLerp(Math.PI / 2 + 0.25, Math.PI / 2 - 0.15, q(t, 43.0, 43.3)), s: 1 };
      const set = L(TROPHY_DESK.clone().add(new V(0, 0.1, 0)));
      const out = q(t, 43.0, 43.15) * (1 - q(t, 43.4, 43.8));
      const clapK = q(t, 43.85, 44.1);
      const open = Math.abs(Math.cos((t - 44.2) * Math.PI / 0.4));
      const ch = new V(0.02 + 0.09 * open, 1.24, 0.3);
      const clapping = t >= 44.0 && t < 45.25 ? 1 : 0;
      const lhC = new V(ch.x, ch.y, ch.z), rhC = new V(-ch.x, ch.y, ch.z);
      pose = standing(t, lerpV(HANG_L, lhC, clapK * clapping + (1 - clapping) * 0), lerpV(lerpV(new V(-0.17, 0.82, 0.22), set, out), rhC, clapK * clapping), {
        lean: 0.33 * out + 0.02,
        headYaw: -0.15,
        headPitch: 0.35 * out + 0.12,
      });
      if (t >= 45.25) pose = lerpPose(pose, standing(t, BACK_L, BACK_R, { headYaw: -0.2 }), q(t, 45.25, 45.45));
      face = { mood: 0.9, brow: 0.45 };
    } else {
      const w = walk(t, 45.45, 48.2, PATH_BACK);
      place = { at: w.p, yaw: angLerp(Math.PI / 2, w.yaw, q(t, 45.45, 45.75)), s: 1 };
      pose = walking(t, w.phase, { headYaw: 0.1 }, true);
      if (t >= 48.2) {
        place = { ...M_SEAT };
        pose = seated(t, deskHands[0], deskHands[1], { lean: 0.05 }, 5);
      }
      face = { mood: 0.8, brow: 0.4 };
    }
  }
  if (t >= 48.5) {
    place = { ...M_SEAT };
    pose = seated(t, deskHands[0], deskHands[1], { lean: -0.05, headYaw: 0.25 }, 5);
    face = { mood: 0.8, brow: 0.35 };
  }
  return { place, pose, face };
}

// ---------- the Boss ----------
const B_SEAT: Place = { at: BS.clone(), yaw: 0, s: BSC };
function bossState(t: number) {
  let place: Place = { ...B_SEAT };
  const L = (w: V) => toLocal(place, w);
  const rub = 0.035 * Math.sin(t * 9);
  const rubL = new V(0.05 + rub, 0.86, 0.4), rubR = new V(-0.05 + rub, 0.86, 0.4);
  let pose = seated(t, rubL, rubR, { lean: 0.15, headYaw: 0.35, headPitch: 0.22 }, 7);
  let face: Face = { mood: 0.9, brow: 0.35 };
  const pileTop = L(PILE.clone().add(new V(-0.05, 0.12, 0.02)));
  // Beat 2: grab two fat stacks (6.25-6.45), wind up, toss to the Manager (7.2)
  const grab = q(t, 6.1, 6.4) * (1 - q(t, 6.5, 6.95));
  const wind = q(t, 6.5, 6.95) * (1 - q(t, 7.0, 7.22));
  const throwK = q(t, 7.0, 7.22) * (1 - q(t, 7.4, 7.9));
  const windup = new V(0.3, 1.25, 0.05), release = new V(-0.12, 0.98, 0.55);
  let lh = lerpV(rubL, pileTop, grab);
  lh = lerpV(lh, windup, wind);
  lh = lerpV(lh, release, throwK);
  // Beat 5: stuffing the bag (22.6-24.0), grabbing and tossing the big bundle (24.0-24.35)
  const stuffing = t >= 22.55 && t < 24.0 ? 1 : 0;
  const bagMouth = L(BAG_A.clone().add(new V(0, 0.42, 0)));
  if (stuffing) {
    const c = 0.5 - 0.5 * Math.cos((t - 22.55) * Math.PI * 2 / 0.7);
    lh = lerpV(pileTop, bagMouth, c);
  }
  const g2 = q(t, 23.85, 24.05) * (1 - q(t, 24.1, 24.25));
  const w2 = q(t, 24.1, 24.25) * (1 - q(t, 24.25, 24.4));
  const t2 = q(t, 24.25, 24.4) * (1 - q(t, 24.6, 25.0));
  lh = lerpV(lh, pileTop, g2 * (1 - stuffing));
  lh = lerpV(lh, windup, w2);
  lh = lerpV(lh, release, t2);
  const rh = stuffing ? lerpV(rubR, L(BAG_A.clone().add(new V(-0.12, 0.3, 0))), q(t, 22.55, 22.8)) : rubR;
  pose = seated(t, lh, rh, { lean: 0.15 + 0.15 * Math.max(grab, stuffing, g2), headYaw: 0.35 - 0.6 * Math.max(throwK, t2), headPitch: 0.22 + 0.15 * Math.max(throwK, t2) }, 7);
  // Beat 7: stands, claps warmly (36.6-37.45), picks the key fob up (37.5), hands it over (37.85-38.3)
  if (t >= 36.0 && t < 40.4) {
    const up = q(t, 36.0, 36.45) * (1 - q(t, 39.9, 40.4));
    const open = Math.abs(Math.cos((t - 36.65) * Math.PI / 0.27));
    const clapping = t >= 36.55 && t < 37.5 ? 1 : 0;
    const ch = new V(0.02 + 0.1 * open, 1.3, 0.32);
    const keyGrab = q(t, 37.45, 37.65) * (1 - q(t, 37.65, 37.85));
    const give = q(t, 37.75, 38.15) * (1 - q(t, 38.6, 39.2));
    place = { at: BS.clone().add(new V(0, 0, 0.12 * up)), yaw: -0.85 * q(t, 37.55, 37.95) * (1 - q(t, 39.0, 39.6)), s: BSC };
    const L2 = (w: V) => toLocal(place, w);
    const handOver = L2(new V(-0.2, T3 + 1.2, -2.42));
    let l2 = lerpV(rubL, new V(ch.x, ch.y, ch.z), clapping);
    let r2 = lerpV(rubR, new V(-ch.x, ch.y, ch.z), clapping);
    l2 = lerpV(l2, L2(KEY_HOME.clone().add(new V(0, 0.03, 0))), keyGrab);
    r2 = lerpV(r2, L2(KEY_HOME.clone().add(new V(0, 0.03, 0))), keyGrab);
    r2 = lerpV(r2, handOver, give);
    const sit = seated(t, l2, r2, { lean: 0.15, headYaw: -0.2, headPitch: 0.15 }, 7);
    const st = standing(t, l2, r2, { lean: 0.1, headYaw: -0.35, headPitch: 0.15 }, 7);
    pose = lerpPose(sit, st, up);
    face = { mood: 1, brow: 0.2 };
  }
  return { place, pose, face };
}

// ---------- the city window and its seasons ----------
type Season = { top: [number, number, number]; bottom: [number, number, number]; sun: number; sunY: number; sunC: [number, number, number]; rain: number; snow: number; lights: number };
const SEASONS: Season[] = [
  { top: [0.36, 0.69, 1.0], bottom: [0.82, 0.92, 1.0], sun: 1, sunY: 0.85, sunC: [1, 0.95, 0.7], rain: 0, snow: 0, lights: 0.0 }, // bright afternoon
  { top: [0.13, 0.15, 0.28], bottom: [0.5, 0.33, 0.4], sun: 0, sunY: 0.3, sunC: [1, 0.6, 0.4], rain: 1, snow: 0, lights: 0.85 }, // pouring rain at dusk
  { top: [0.55, 0.62, 0.7], bottom: [0.86, 0.9, 0.94], sun: 0.15, sunY: 0.6, sunC: [1, 1, 1], rain: 0, snow: 1, lights: 0.35 }, // winter snow
  { top: [0.95, 0.5, 0.38], bottom: [1.0, 0.8, 0.52], sun: 1, sunY: 0.18, sunC: [1, 0.7, 0.35], rain: 0, snow: 0, lights: 0.45 }, // sunrise / sunset
];
const mixS = (a: Season, b: Season, k: number): Season => ({
  top: [0, 1, 2].map((i) => mix(a.top[i], b.top[i], k)) as Season["top"],
  bottom: [0, 1, 2].map((i) => mix(a.bottom[i], b.bottom[i], k)) as Season["bottom"],
  sun: mix(a.sun, b.sun, k), sunY: mix(a.sunY, b.sunY, k),
  sunC: [0, 1, 2].map((i) => mix(a.sunC[i], b.sunC[i], k)) as Season["sunC"],
  rain: mix(a.rain, b.rain, k), snow: mix(a.snow, b.snow, k), lights: mix(a.lights, b.lights, k),
});
const STEP = 0.56;
function seasonAt(t: number): Season {
  if (t < 27.7) return SEASONS[0];
  const after = SEASONS[3];
  const f = (Math.min(t, 36.2) - 27.7) / STEP;
  const i = Math.floor(f), frac = f - i;
  const a = SEASONS[(i + 0) % 4], b = SEASONS[(i + 1) % 4];
  const s = mixS(a, b, q(frac, 0.55, 1));
  if (t < 36.2) return s;
  return mixS(s, after, q(t, 36.2, 36.8));
}
const rgb = (c: [number, number, number]) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
const seq = (seed: number) => () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
const RAIN = (() => { const r = seq(11); return range(46).map(() => ({ x: r(), y: r(), l: 0.1 + 0.1 * r() })); })();
const SNOW = (() => { const r = seq(23); return range(56).map(() => ({ x: r(), y: r(), s: 0.6 + 0.8 * r(), w: r() * 6 })); })();
let grad: ReturnType<typeof paint> | null = null;
const gradMap = () => grad ?? (grad = paint(4, 256, (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256); }));
let skyline: ReturnType<typeof paint> | null = null;
let skyLights: ReturnType<typeof paint> | null = null;
function skylineMaps() {
  if (!skyline) {
    const r = seq(5);
    const blds = range(9).map((i) => ({ x: i * 58 + r() * 20 - 10, w: 50 + r() * 34, h: 220 + r() * 520 }));
    skyline = paint(512, 1024, (ctx) => {
      for (const b of blds) {
        ctx.fillStyle = "#1d2636";
        ctx.fillRect(b.x, 1024 - b.h, b.w, b.h);
        ctx.fillStyle = "#121a27";
        ctx.fillRect(b.x + b.w * 0.78, 1024 - b.h, b.w * 0.22, b.h);
      }
    });
    skyLights = paint(512, 1024, (ctx) => {
      const rr = seq(9);
      for (const b of blds)
        for (let y = 1024 - b.h + 14; y < 1010; y += 22)
          for (let x = b.x + 6; x < b.x + b.w * 0.74 - 6; x += 14)
            if (rr() < 0.55) { ctx.fillStyle = "#ffd27a"; ctx.fillRect(x, y, 7, 10); }
    });
  }
  return { skyline: skyline!, lights: skyLights! };
}
function CityWindow({ t }: { t: number }) {
  const s = seasonAt(t);
  const w = WIN.x1 - WIN.x0, h = WIN.y1 - WIN.y0, cx = (WIN.x0 + WIN.x1) / 2, cy = (WIN.y0 + WIN.y1) / 2;
  const z = WALL_Z + 0.06;
  const maps = skylineMaps();
  return (
    <group>
      <mesh position={[cx, cy, z]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={rgb(s.bottom)} toneMapped={false} />
      </mesh>
      <mesh position={[cx, cy, z + 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={rgb(s.top)} alphaMap={gradMap()} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {s.sun > 0.02 && <Glow at={[cx + 0.15, WIN.y0 + h * s.sunY, z + 0.004]} color={rgb(s.sunC)} w={0.7} h={0.7} opacity={0.9 * s.sun} />}
      {s.sun > 0.02 && (
        <mesh position={[cx + 0.15, WIN.y0 + h * s.sunY, z + 0.005]}>
          <circleGeometry args={[0.11, 32]} />
          <meshBasicMaterial color={rgb(s.sunC)} transparent opacity={s.sun} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[cx, WIN.y0 + h * 0.4, z + 0.008]}>
        <planeGeometry args={[w, h * 0.8]} />
        <meshBasicMaterial map={maps.skyline} transparent toneMapped={false} depthWrite={false} color={s.snow > 0.5 ? "#c8d2de" : "#ffffff"} />
      </mesh>
      <mesh position={[cx, WIN.y0 + h * 0.4, z + 0.01]}>
        <planeGeometry args={[w, h * 0.8]} />
        <meshBasicMaterial map={maps.lights} transparent opacity={s.lights} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* rain */}
      {s.rain > 0.02 &&
        RAIN.map((d, i) => {
          const y = WIN.y0 + (((d.y - t * 2.2) % 1) + 1) % 1 * h;
          return <Box key={i} p={[WIN.x0 + d.x * w, y, z + 0.02]} s={[0.006, d.l * 2.4, 0.002]} r={[0, 0, 0.15]} color="#c9d8ff" emissive="#9fb6ff" glow={0.5} opacity={0.7 * s.rain} />;
        })}
      {/* snow */}
      {s.snow > 0.02 &&
        SNOW.map((d, i) => {
          const y = WIN.y0 + (((d.y - t * 0.35 * d.s) % 1) + 1) % 1 * h;
          return (
            <mesh key={i} position={[WIN.x0 + ((d.x + 0.03 * Math.sin(t * 2 + d.w)) % 1) * w, y, z + 0.02]}>
              <circleGeometry args={[0.014 * d.s, 10]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={s.snow} toneMapped={false} />
            </mesh>
          );
        })}
      {/* frame and mullions */}
      {[WIN.x0, WIN.x1].map((x) => <Box key={x} p={[x, cy, z + 0.04]} s={[0.07, h + 0.07, 0.06]} color="#cfd6de" rough={0.4} metal={0.3} />)}
      {[WIN.y0, WIN.y1].map((y) => <Box key={y} p={[cx, y, z + 0.04]} s={[w + 0.07, 0.07, 0.06]} color="#cfd6de" rough={0.4} metal={0.3} />)}
      <Box p={[cx, cy, z + 0.035]} s={[0.035, h, 0.04]} color="#cfd6de" rough={0.4} metal={0.3} />
      {[0.25, 0.5, 0.75].map((k) => <Box key={k} p={[cx, WIN.y0 + h * k, z + 0.035]} s={[w, 0.03, 0.04]} color="#cfd6de" rough={0.4} metal={0.3} />)}
      {/* snow on the sills */}
      {s.snow > 0.05 && [0.25, 0.5, 0.75].map((k) => <Box key={k} p={[cx, WIN.y0 + h * k + 0.025, z + 0.045]} s={[w, 0.03 * s.snow, 0.03]} color="#ffffff" emissive="#ffffff" glow={0.3} />)}
    </group>
  );
}

// ---------- the room ----------
function Desk({ d, color, edge, drawer = 0 }: { d: { x0: number; x1: number; z0: number; z1: number; top: number }; color: string; edge: string; drawer?: number }) {
  const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, w = d.x1 - d.x0, dep = d.z1 - d.z0;
  const base = d.top - 0.74;
  void drawer;
  return (
    <group>
      <Box p={[cx, d.top - 0.025, cz]} s={[w, 0.05, dep]} color={color} rough={0.55} />
      <Box p={[cx, d.top - 0.056, d.z1 + 0.002]} s={[w, 0.012, 0.012]} color={edge} emissive={edge} glow={0.4} />
      {/* front panel (hides the legs, as at a real office desk) + side legs */}
      <Box p={[cx, base + 0.38, d.z1 - 0.03]} s={[w - 0.04, 0.68, 0.025]} color={color} rough={0.75} />
      <Box p={[cx, base + 0.2, d.z1 - 0.015]} s={[w - 0.04, 0.012, 0.012]} color={edge} emissive={edge} glow={0.15} />
      {[d.x0 + 0.04, d.x1 - 0.04].map((x) => <Box key={x} p={[x, base + 0.36, cz]} s={[0.05, 0.72, dep - 0.04]} color={color} rough={0.7} />)}
    </group>
  );
}
function Chair({ at, back = 0.55, color = "#2b313c", s = 1 }: { at: [number, number, number]; back?: number; color?: string; s?: number }) {
  return (
    <group position={at} scale={s}>
      <Box p={[0, 0.44, 0]} s={[0.46, 0.07, 0.42]} color={color} rough={0.6} />
      <Box p={[0, 0.48 + back / 2, -0.22]} s={[0.46, back, 0.07]} color={color} rough={0.6} />
      <Box p={[0, 0.22, 0]} s={[0.05, 0.4, 0.05]} color="#59606b" metal={0.6} rough={0.3} />
      <Box p={[0, 0.03, 0]} s={[0.42, 0.03, 0.06]} color="#59606b" metal={0.6} rough={0.3} />
      <Box p={[0, 0.03, 0]} s={[0.06, 0.03, 0.42]} color="#59606b" metal={0.6} rough={0.3} />
    </group>
  );
}
function Room() {
  return (
    <group>
      {/* back wall, with warm wood panelling on the Boss's tier */}
      <Box p={[0, 2.6, WALL_Z - 0.05]} s={[8, 6.4, 0.1]} color="#2c3646" rough={0.95} />
      <Box p={[0.55, T3 + 1.6, WALL_Z + 0.01]} s={[3.4, 3.2, 0.02]} color="#4a2d22" rough={0.7} />
      {range(6).map((i) => <Box key={i} p={[-1.05 + i * 0.64, T3 + 1.6, WALL_Z + 0.025]} s={[0.025, 3.2, 0.02]} color="#6b4330" rough={0.6} />)}
      {/* floors and platforms */}
      <Box p={[0.2, -0.05, 1.0]} s={[6, 0.1, 2.8]} color="#5c544e" rough={0.85} />
      <Box p={[0.2, -2.2, 2.4]} s={[6, 4.3, 0.1]} color="#2a2522" rough={0.9} />
      <Box p={[0.4, T2 / 2, -0.95]} s={[3.8, T2, 1.2]} color="#3f4a5c" rough={0.85} />
      <Box p={[0.4, T2 - 0.01, -0.95]} s={[3.8, 0.02, 1.2]} color="#566377" rough={0.85} />
      <Box p={[0.4, T2 - 0.03, -0.35]} s={[3.8, 0.03, 0.03]} color="#8fa2bb" emissive="#8fa2bb" glow={0.3} />
      <Box p={[0.4, T3 / 2, -2.45]} s={[3.8, T3, 1.7]} color="#3a3340" rough={0.85} />
      <Box p={[0.4, T3 - 0.01, -2.45]} s={[3.8, 0.02, 1.7]} color="#6a2530" rough={0.8} />
      <Box p={[0.4, T3 - 0.03, -1.6]} s={[3.8, 0.03, 0.03]} color="#e1b04a" emissive="#e1b04a" glow={0.5} />
      {/* stairs on the left: floor → Manager tier, Manager tier → Boss tier */}
      {range(4).map((i) => <Box key={`a${i}`} p={[-1.25, (i + 0.5) * 0.25 - 0.125 + 0.0, 0.3 - i * 0.165 - 0.08]} s={[0.42, 0.25 * (i + 1), 0.165]} color="#4b5568" rough={0.8} />)}
      {range(4).map((i) => <Box key={`b${i}`} p={[-1.25, T2 + 0.125 * (i + 1) - 0.0, -0.95 - i * 0.165 - 0.08]} s={[0.42, 0.25 * (i + 1), 0.165]} color="#474052" rough={0.8} />)}
      {/* ceiling light strips */}
      {[-0.4, 1.4].map((x) => <Box key={x} p={[x, 5.2, -1.2]} s={[1.2, 0.05, 0.2]} color="#f4f7fb" emissive="#ffffff" glow={0.9} />)}
    </group>
  );
}

// the Worker's computer: keyboard, a monitor turned toward him (cash comes out of its back onto the belt)
function Computer({ t }: { t: number }) {
  const typing = t < TYPE_STOP || (t >= TYPE_FAST && t < TYPE_END);
  return (
    <group>
      <Box p={[KB.x, KB.y, KB.z]} s={[0.42, 0.022, 0.13]} color="#20252e" rough={0.5} />
      {range(3).map((r) =>
        range(10).map((c) => {
          const press = typing && Math.sin(t * 31 + r * 7 + c * 13) > 0.85 ? -0.004 : 0;
          return <Box key={`${r}${c}`} p={[KB.x - 0.18 + c * 0.04, KB.y + 0.014 + press, KB.z - 0.04 + r * 0.04]} s={[0.032, 0.008, 0.032]} color="#d9dee6" rough={0.5} />;
        }),
      )}
      <group position={arr(MON)} rotation-y={-2.25}>
        <Box p={[0, 0.06, 0]} s={[0.04, 0.12, 0.04]} color="#3a3f48" metal={0.5} rough={0.4} />
        <Box p={[0, 0.005, 0]} s={[0.18, 0.01, 0.12]} color="#3a3f48" metal={0.5} rough={0.4} />
        <Box p={[0, 0.3, 0]} s={[0.5, 0.32, 0.035]} color="#1b1f26" rough={0.4} />
        <mesh position={[0, 0.3, 0.019]}>
          <planeGeometry args={[0.46, 0.28]} />
          <meshBasicMaterial color="#9fd8ff" toneMapped={false} />
        </mesh>
        {/* the cash slot on the back */}
        <Box p={[0, 0.3, -0.021]} s={[0.2, 0.06, 0.01]} color="#0b0d10" />
      </group>
    </group>
  );
}

function Belt({ t, psi }: { t: number; psi: number }) {
  void psi;
  const cleats = range(26).map((i) => ((i / 26 + (t / RIDE) * 1) % 1 + 1) % 1);
  const side = new V(BELT_DIR.z, 0, -BELT_DIR.x).normalize();
  const legs = [0.16, 0.45, 0.78].map((k) => P0.clone().add(BELT_DIR.clone().multiplyScalar(BELT_LEN * k)));
  const floorAt = (p: V) => (p.z < -1.6 ? T3 : p.z < -0.35 ? T2 : 0);
  return (
    <group>
      <Beam a={P0} b={P1} w={0.26} d={0.04} color="#1e232b" metal={0.2} rough={0.7} up={BELT_UP} />
      {[-1, 1].map((s) => (
        <Beam key={s} a={P0.clone().add(side.clone().multiplyScalar(0.15 * s)).add(BELT_UP.clone().multiplyScalar(0.03))} b={P1.clone().add(side.clone().multiplyScalar(0.15 * s)).add(BELT_UP.clone().multiplyScalar(0.03))} w={0.025} d={0.07} color="#9aa6b5" metal={0.7} rough={0.3} up={BELT_UP} />
      ))}
      {cleats.map((k, i) => {
        const p = P0.clone().add(BELT_DIR.clone().multiplyScalar(BELT_LEN * k)).add(BELT_UP.clone().multiplyScalar(0.03));
        return <Beam key={i} a={p.clone().add(side.clone().multiplyScalar(-0.12))} b={p.clone().add(side.clone().multiplyScalar(0.12))} w={0.012} d={0.02} color="#3b4350" metal={0.3} rough={0.6} up={BELT_UP} />;
      })}
      {legs.map((p, i) => (
        <Beam key={i} a={p.clone().add(new V(0, -0.02, 0))} b={new V(p.x, floorAt(p), p.z)} w={0.035} d={0.035} color="#6d7785" metal={0.6} rough={0.4} />
      ))}
      {/* the money riding up */}
      {SPAWNS.filter((s) => s <= t && s + RIDE > t).map((s) => {
        const k = (t - s) / RIDE;
        const p = P0.clone().add(BELT_DIR.clone().multiplyScalar(BELT_LEN * k)).add(BELT_UP.clone().multiplyScalar(0.06 * big(s)));
        const pop = q(k, 0, 0.05);
        return <Cash key={s} at={p} scale={big(s) * (0.4 + 0.6 * pop)} yaw={Math.atan2(BELT_DIR.x, BELT_DIR.z) + 0.15 * Math.sin(s * 9)} roll={-Math.asin(BELT_DIR.y) * 0.35} />;
      })}
    </group>
  );
}

// ---------- camera ----------
const W = { x: -0.05, y: 1.45, zoom: 1.1 };
const cs = (p: V, psi = 0) => S(p, psi);
const WH = cs(new V(0.22, 0.8, 0.45));
const BELTM = cs(P0.clone().lerp(P1, 0.5));
const BOSS = cs(new V(0.45, 3.15, -2.2));
const MGR = cs(new V(0.0, 2.05, -1.0));
const CABV = cs(new V(0.3, 1.85, -0.9));
const COINS = cs(new V(-0.52, 0.8, 0.56));
const WFACE = cs(new V(WX, 1.2, 0.05));
const SIDE = cs(new V(WX - 0.32, 1.32, 0.1), -0.38);
const KEYV = cs(new V(-0.62, 3.35, -2.2));
const TROPHYV = cs(new V(-0.62, 0.86, 0.48));
const mid = (a: { x: number; y: number }, b: { x: number; y: number }, dy = 0) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + dy });
const BM = mid(BOSS, MGR);
const SHOTS: [Shot, ...Shot[]] = [
  { frame: 0, ...W },
  { frame: sec(1.05), ...W, zoom: 1.16, move: "push" },
  { frame: sec(1.3), x: WH.x, y: WH.y + 0.05, zoom: 2.5, move: "snap" },
  { frame: sec(2.6), x: WH.x, y: WH.y + 0.05, zoom: 2.55, move: "push" },
  { frame: sec(3.3), x: BELTM.x, y: BELTM.y, zoom: 1.75, move: "push" },
  { frame: sec(4.15), x: BOSS.x + 0.2, y: BOSS.y - 0.25, zoom: 1.95, move: "push" },
  { frame: sec(4.35), x: BOSS.x + 0.2, y: BOSS.y - 0.25, zoom: 1.97, move: "push" },
  { frame: sec(4.6), x: MGR.x, y: MGR.y, zoom: 2.2, move: "whip" },
  { frame: sec(5.8), x: MGR.x, y: MGR.y, zoom: 2.25, move: "push" },
  { frame: sec(6.05), x: BOSS.x + 0.1, y: BOSS.y - 0.15, zoom: 2.05, move: "snap" },
  { frame: sec(6.95), x: BOSS.x + 0.1, y: BOSS.y - 0.15, zoom: 2.08, move: "push" },
  { frame: sec(7.2), x: BM.x + 0.1, y: BM.y, zoom: 1.5, move: "push" },
  { frame: sec(8.35), x: BM.x + 0.1, y: BM.y, zoom: 1.53, move: "push" },
  { frame: sec(8.6), x: CABV.x, y: CABV.y, zoom: 2.3, move: "snap" },
  { frame: sec(10.2), x: CABV.x, y: CABV.y, zoom: 2.35, move: "push" },
  { frame: sec(10.45), x: -0.45, y: 1.35, zoom: 1.4, move: "whip" },
  { frame: sec(12.55), x: -0.5, y: 1.15, zoom: 1.5, move: "push" },
  { frame: sec(12.8), x: COINS.x, y: COINS.y, zoom: 3.0, move: "snap" },
  { frame: sec(13.75), x: COINS.x, y: COINS.y, zoom: 3.05, move: "push" },
  { frame: sec(14.0), x: -0.55, y: 1.3, zoom: 1.45, move: "push" },
  { frame: sec(15.85), x: -0.5, y: 1.35, zoom: 1.48, move: "push" },
  { frame: sec(16.05), x: WFACE.x - 0.12, y: WFACE.y - 0.16, zoom: 3.9, move: "snap" },
  { frame: sec(17.8), x: WFACE.x - 0.12, y: WFACE.y - 0.16, zoom: 4.05, move: "push" },
  { frame: sec(17.95), x: WFACE.x, y: WFACE.y - 0.03, zoom: 5.0, move: "snap" },
  { frame: sec(19.1), x: WFACE.x, y: WFACE.y - 0.03, zoom: 5.1, move: "push" },
  { frame: sec(19.35), x: WH.x, y: WH.y + 0.05, zoom: 2.6, move: "snap" },
  { frame: sec(21.3), x: WH.x, y: WH.y + 0.05, zoom: 2.66, move: "push" },
  { frame: sec(21.55), ...W, zoom: 1.08, move: "push" },
  { frame: sec(22.5), ...W, zoom: 1.1, move: "push" },
  { frame: sec(22.7), x: BOSS.x + 0.15, y: BOSS.y - 0.25, zoom: 2.05, move: "snap" },
  { frame: sec(24.0), x: BOSS.x + 0.15, y: BOSS.y - 0.25, zoom: 2.08, move: "push" },
  { frame: sec(24.3), x: BM.x + 0.1, y: BM.y, zoom: 1.5, move: "push" },
  { frame: sec(25.45), x: BM.x + 0.1, y: BM.y, zoom: 1.53, move: "push" },
  { frame: sec(25.7), x: COINS.x, y: COINS.y, zoom: 3.0, move: "snap" },
  { frame: sec(27.2), x: COINS.x, y: COINS.y, zoom: 3.05, move: "push" },
  { frame: sec(28.1), x: SIDE.x, y: SIDE.y, zoom: 3.0, move: "push" },
  { frame: sec(35.6), x: SIDE.x + 0.05, y: SIDE.y - 0.05, zoom: 3.35, move: "push" },
  { frame: sec(36.5), x: KEYV.x + 0.35, y: KEYV.y - 0.05, zoom: 1.9, move: "whip" },
  { frame: sec(38.45), x: KEYV.x + 0.35, y: KEYV.y - 0.05, zoom: 1.95, move: "push" },
  { frame: sec(38.7), x: KEYV.x + 0.05, y: KEYV.y + 0.1, zoom: 3.6, move: "snap" },
  { frame: sec(40.15), x: KEYV.x + 0.05, y: KEYV.y + 0.1, zoom: 3.7, move: "push" },
  { frame: sec(40.5), x: -0.7, y: 2.55, zoom: 1.6, move: "push" },
  { frame: sec(41.4), x: -0.75, y: 1.9, zoom: 1.45, move: "push" },
  { frame: sec(43.0), x: -0.65, y: 1.25, zoom: 1.6, move: "push" },
  { frame: sec(43.25), x: TROPHYV.x, y: TROPHYV.y, zoom: 3.0, move: "snap" },
  { frame: sec(43.95), x: TROPHYV.x, y: TROPHYV.y, zoom: 3.05, move: "push" },
  { frame: sec(44.2), x: -0.6, y: 1.32, zoom: 1.85, move: "push" },
  { frame: sec(46.8), x: -0.55, y: 1.3, zoom: 1.9, move: "push" },
  { frame: sec(47.05), x: WFACE.x - 0.18, y: WFACE.y - 0.2, zoom: 3.3, move: "snap" },
  { frame: sec(48.25), x: WFACE.x - 0.18, y: WFACE.y - 0.2, zoom: 3.38, move: "push" },
  { frame: sec(49.55), x: WFACE.x - 0.1, y: WFACE.y - 0.2, zoom: 3.6, move: "push" },
  { frame: sec(52.3), x: WFACE.x, y: WFACE.y - 0.1, zoom: 5.0, move: "snap" },
  { frame: sec(56), x: WFACE.x, y: WFACE.y - 0.08, zoom: 5.6, move: "push" },
];
const HITS = [
  { frame: sec(10.2), frames: 2 as const, pixels: 4 },
  { frame: sec(12.85), frames: 2 as const, pixels: 3 },
  { frame: sec(17.95), frames: 2 as const, pixels: 5 },
  { frame: sec(43.15), frames: 2 as const, pixels: 3 },
];
const toPx = (c: { x: number; y: number; zoom: number }, p: { x: number; y: number }) => ({
  x: 540 + 193 * (c.zoom * p.x + c.x),
  y: 960 - 193 * (c.zoom * p.y + c.y),
});

// ---------- overlays ----------
const PILLS: [number, string][] = [
  [0, "HIS WORK"], [6.0, "THE BOSS PAYS"], [11.0, "HIS SHARE"], [16.0, "WORK HARDER"], [21.5, "THEY GET RICHER"],
  [27.5, "YEAR"], [36.5, "HIS BONUS"], [41.5, "BEST WORKER?"], [47.0, "WHAT HE MISSED"], [52.3, ""],
];
const CAPTIONS: [number, string][] = [
  [0, "EVERY KEY HE PRESSED"], [1.55, "MADE THEM RICHER"], [4.4, ""], [6.3, "THE BOSS PAYS"], [8.0, "THE MANAGER"], [10.5, ""],
  [11.85, "HIS SHARE?"], [12.8, "TWO COINS"], [14.6, ""], [17.85, "SO HE WORKED HARDER"], [20.6, ""], [21.85, "IT ONLY FILLED"], [22.9, "THEIR BAGS"],
  [25.6, "STILL TWO COINS"], [27.4, ""], [27.95, "SEASONS PASSED"], [29.6, "THEN YEARS"], [31.5, ""], [36.9, "THE MANAGER GOT"], [38.1, "A LUXURY CAR"], [40.3, ""],
  [42.55, "HE GOT A TROPHY"], [44.15, "AND A CLAP"], [45.6, ""], [47.55, "THEN HE TURNED"], [48.65, "THE PHOTO AROUND"], [50.0, ""], [50.55, "HIS WIFE"], [51.35, "HIS THREE KIDS"],
  [52.4, ""], [53.25, "ALL THE YEARS"], [54.2, "HE MISSED"],
];
const pick = (list: [number, string][], t: number) => {
  let i = 0;
  while (i < list.length - 1 && t >= list[i + 1][0]) i++;
  return { text: list[i][1], start: list[i][0], since: t - list[i][0] };
};
const pop = (since: number) => 1 + 0.14 * (1 - q(since, 0, 0.22));

// ---------- looks ----------
const WORKER: Look = {
  body: contrastLooks.hero.body, face: contrastLooks.hero.face, eye: "#7ff6ff", brow: "#3a2618", mouth: "#bff8ff",
  shirt: "#4c9be0", sleeve: "#4c9be0", longSleeves: false, pants: "#3b4252", shoe: "#2a2420", hair: "#3d2616",
};
const MANAGER: Look = {
  body: contrastLooks.rival.body, face: contrastLooks.rival.face, eye: "#ff5a58", brow: "#ff836e", mouth: "#ff8f7a",
  shirt: "#eef1f5", vest: "#b8862b", tie: "#c3202c", sleeve: "#eef1f5", longSleeves: true, pants: "#2c2f38", shoe: "#1a1410", hair: "#141016",
};
const BOSSL: Look = {
  body: contrastLooks.rival.body, face: contrastLooks.rival.face, eye: "#ff3b3b", brow: "#ff836e", mouth: "#ff8f7a",
  shirt: "#f2f4f7", jacket: "#151a24", tie: "#7d0f1e", sleeve: "#151a24", longSleeves: true, pants: "#151a24", shoe: "#0b0b0d", hair: "#1b1b1f",
};

// ---------- the POV insert: the dusty glass wiped clean ----------
function Insert({ t }: { t: number }) {
  const k = t >= INSERT0 && t < INSERT1 ? 1 : 0;
  if (!k) return null;
  const wipe = q(t, WIPE0, WIPE1);
  const push = 1 + 0.06 * u(t, INSERT0, INSERT1);
  // the frame is scaled ×21: photo area ≈ 3.0 × 2.2 units
  const SC = 21;
  const iw = 0.17 * (1 - 0.18) * SC; // inner width
  const left = -iw / 2;
  const enter = q(t, INSERT0 + 0.15, WIPE0);
  const leave = q(t, WIPE1, WIPE1 + 0.5);
  const hx = mix(mix(2.6, left + 0.12, enter), left + iw + 0.12, wipe) + 2.4 * leave;
  const hy = 0.3 + 0.22 * Math.sin(wipe * Math.PI * 3) - 2.8 * leave + (1 - enter) * -2.2;
  const wristA = new V(hx + 0.62, hy - 0.95, 0.6);
  const elbow = new V(hx + 1.55, hy - 3.7, 0.6);
  const ivory = contrastLooks.hero.body;
  return (
    <group position={[0, 0, 11]} scale={push}>
      <mesh position={[0, 0, -0.6]}>
        <planeGeometry args={[12, 20]} />
        <meshBasicMaterial color="#2b2119" toneMapped={false} />
      </mesh>
      <Glow at={[0, 0.3, -0.5]} color="#ffcf8a" w={8} h={8} opacity={0.35} />
      <group position={[0, 0.25, 0]} scale={SC}>
        <PhotoFrame dust={0.97} wipe={wipe} />
      </group>
      {/* his other hand holds the frame's left edge */}
      <mesh position={[-1.88, -0.2, 0.4]} rotation-z={-0.3} scale={[0.16, 0.36, 0.14]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#efe7dc" roughness={0.6} />
      </mesh>
      {/* the wiping hand: forearm from below, rolled blue sleeve, palm + four fingers */}
      <group>
        <mesh position={[(elbow.x + wristA.x) / 2, (elbow.y + wristA.y) / 2, 0.5]} rotation-z={Math.atan2(wristA.x - elbow.x, -(wristA.y - elbow.y))}>
          <cylinderGeometry args={[0.27, 0.36, elbow.distanceTo(wristA), 24]} />
          <meshStandardMaterial color="#efe7dc" roughness={0.6} />
        </mesh>
        <mesh position={[elbow.x - 0.05, elbow.y + 0.25, 0.55]} rotation-z={Math.atan2(wristA.x - elbow.x, -(wristA.y - elbow.y))}>
          <cylinderGeometry args={[0.46, 0.5, 1.2, 24]} />
          <meshStandardMaterial color="#4c9be0" roughness={0.8} />
        </mesh>
        <mesh position={[hx + 0.38, hy - 0.5, 0.62]} rotation-z={0.45} scale={[0.42, 0.56, 0.2]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#f1e9de" roughness={0.6} />
        </mesh>
        {range(4).map((i) => (
          <mesh key={i} position={[hx + 0.05 + i * 0.24 - 0.2, hy + 0.15 - Math.abs(i - 1.5) * 0.08, 0.66]} rotation-z={0.38 - i * 0.06}>
            <capsuleGeometry args={[0.09, 0.42, 6, 12]} />
            <meshStandardMaterial color="#f1e9de" roughness={0.6} />
          </mesh>
        ))}
        {/* age lines on the back of the hand */}
        {range(3).map((i) => <Box key={i} p={[hx + 0.35 + i * 0.12, hy - 0.5 + i * 0.05, 0.85]} s={[0.25, 0.012, 0.01]} r={[0, 0, 0.5]} color="#b9aea0" />)}
        <Glow at={[hx, hy, 0.7]} color={ivory.left} w={0.01} h={0.01} opacity={0} />
      </group>
    </group>
  );
}

function OfficeTwoCoins() {
  const f = useCurrentFrame();
  const t = f / FPS;
  const psi = PSI(t);
  const cam = kinetic(f, SHOTS, HITS, 193);
  const z = cam.zoom;
  const px = (w: V) => toPx(cam, S(w, psi));

  const W8 = workerState(t);
  const B = bossState(t);
  const bossHandL = handAt(B.pose, 1, arr(B.place.at), B.place.yaw, B.place.s);
  const M = managerState(t, bossHandL);
  const mHandR = handAt(M.pose, 1, arr(M.place.at), M.place.yaw, M.place.s);
  const mHandL = handAt(M.pose, 0, arr(M.place.at), M.place.yaw, M.place.s);
  const bHandL = handAt(B.pose, 0, arr(B.place.at), B.place.yaw, B.place.s);
  const mHands = mHandL.clone().lerp(mHandR, 0.5);

  // the drawer (the Manager's side cabinet): open 8.6-10.15 and 24.4-25.6
  const drawer = q(t, 8.55, 8.85) * (1 - q(t, 9.95, 10.2)) + q(t, 24.3, 24.6) * (1 - q(t, 25.35, 25.65));
  const drawerStacks = (t >= 9.55 ? 2 : 0) + (t >= 25.2 ? 1 : 0) + 3;

  // the tossed stacks
  const flying: React.ReactNode[] = [];
  const arc = (a: V, b: V, k: number, h: number) => a.clone().lerp(b, k).add(new V(0, h * Math.sin(Math.PI * k), 0));
  if (t >= 6.45 && t < 9.55) {
    const toss = q(t, 7.2, 7.95);
    const catchAt = mHands.clone().add(new V(0, 0.04, 0.03));
    const inDrawer = new V((CAB.x0 + CAB.x1) / 2, CAB.top - 0.05, CAB.z1 + 0.18);
    [0, 1].map((i) => {
      let p: V;
      if (t < 7.2) p = bHandL.clone().add(new V(0, 0.03 + i * 0.05, 0));
      else if (t < 7.95) p = arc(bHandL.clone().add(new V(0, 0.03 + i * 0.05, 0)), catchAt.clone().add(new V(0, i * 0.06, 0)), toss, 0.3);
      else if (t < 9.0) p = (t < 8.6 ? catchAt : mHandL).clone().add(new V(0, 0.02 + i * 0.06, 0));
      else p = mHandL.clone().lerp(inDrawer, q(t, 9.0 + i * 0.25, 9.3 + i * 0.25)).add(new V(0, 0.02, 0));
      flying.push(<Cash key={`s${i}`} at={p} scale={1.5} yaw={0.4 + i * 0.3 + 3 * (t < 7.95 && t >= 7.2 ? toss : 0)} />);
    });
  }
  if (t >= 24.05 && t < 25.25) {
    const toss = q(t, 24.35, 24.85);
    const catchAt = mHands.clone().add(new V(0, 0.05, 0.03));
    const inDrawer = new V((CAB.x0 + CAB.x1) / 2, CAB.top - 0.05, CAB.z1 + 0.18);
    let p: V;
    if (t < 24.35) p = bHandL.clone().add(new V(0, 0.04, 0));
    else if (t < 24.85) p = arc(bHandL.clone().add(new V(0, 0.04, 0)), catchAt, toss, 0.35);
    else p = catchAt.clone().lerp(inDrawer, q(t, 24.95, 25.2));
    flying.push(<Cash key="big" at={p} scale={1.9} yaw={0.3 + 4 * toss} />);
  }
  // stuffing handfuls into bag A
  if (t >= 22.55 && t < 24.0) {
    const c = 0.5 - 0.5 * Math.cos((t - 22.55) * Math.PI * 2 / 0.7);
    flying.push(<Cash key="h" at={bHandL.clone().add(new V(0, 0.03, 0))} scale={1.1} yaw={0.3} opacity={c < 0.92 ? 1 : 0.0} />);
  }

  // coins: in his hand on the way down, dropped at 12.72, land at 12.85 / 12.98 with a little bounce
  const coins: React.ReactNode[] = [];
  if (t >= 10.3) {
    [COIN_A, COIN_B].forEach((rest, i) => {
      const drop = 12.72 + i * 0.06;
      const land = 12.85 + i * 0.13;
      let p: V, tilt = 0.4;
      if (t < drop) {
        p = mHandR.clone().add(new V(0.01 * i, -0.025, 0.02 * i));
        tilt = 1.2;
      } else if (t < land) {
        const k = u(t, drop, land);
        const from = toWorld(M.place, toLocal(M.place, mHandR)).add(new V(0.01 * i, -0.025, 0));
        p = from.clone().lerp(rest, k);
        p.y = mix(from.y, rest.y, k * k);
        tilt = 1.2 * (1 - k);
      } else {
        const b = u(t, land, land + 0.12);
        p = rest.clone().add(new V(0, 0.018 * Math.sin(Math.PI * b), 0));
        tilt = 0.25 * (1 - b) * Math.sin(b * 12);
      }
      coins.push(<Coin key={i} at={p} tilt={tilt} spin={i} />);
    });
  }

  // the key: on the Boss's desk, in his hand (37.6), in the Manager's hand (38.3), clipped to the belt (40.5)
  let keyP: V = KEY_HOME.clone(), keyYaw = 0.4, keyPitch = 0;
  if (t >= 37.6 && t < 38.28) keyP = handAt(B.pose, 1, arr(B.place.at), B.place.yaw, B.place.s).add(new V(0, -0.01, 0));
  else if (t >= 38.28 && t < 40.5) {
    keyP = mHandR.clone().add(new V(0, 0.035, 0.02));
    keyPitch = -0.9 * q(t, 38.4, 38.8);
    keyYaw = 0.3;
  } else if (t >= 40.5) {
    keyP = toWorld(M.place, new V(-0.14, 0.86 - 0.04, 0.12));
    keyYaw = M.place.yaw;
    keyPitch = -1.3 + 0.15 * Math.sin(t * 9);
  }
  // the trophy: on the Boss's desk corner, in the Manager's hand (40.7), on the Worker's desk (43.15)
  let trophyP = TROPHY_HOME.clone(), trophyYaw = 0;
  if (t >= 40.7 && t < 43.15) {
    trophyP = mHandR.clone().add(new V(0, -0.1, 0));
    trophyYaw = M.place.yaw;
  } else if (t >= 43.15) {
    trophyP = TROPHY_DESK.clone();
    trophyYaw = 0.2;
  }
  const bagFill = [0.12 + 0.88 * q(t, 22.6, 24.0), 0.12 + 0.88 * q(t, 25.0, 26.3), 0.12 + 0.88 * q(t, 25.6, 27.0)];
  const season = seasonAt(t);
  const golden = 0.65 + 0.35 * Math.sin(t * 1.5) ** 2;

  // overlay positions
  const coinPx = px(COIN_A.clone().lerp(COIN_B, 0.5));
  const keyPx = px(keyP);
  const trophyPx = px(TROPHY_DESK.clone().add(new V(0, 0.12, 0)));
  const year = 1 + Math.floor(29 * q(t, 27.8, 35.6));
  const pill = pick(PILLS, t);
  const pillText = pill.text === "YEAR" ? `YEAR ${year}` : pill.text;
  const cap = pick(CAPTIONS, t);
  const insert = t >= INSERT0 && t < INSERT1;

  return (
    <AbsoluteFill style={{ background: "#141a24" }}>
      <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: 193 }} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={["#e6edff", "#3b3a46", 1.7]} />
        <directionalLight position={[-3, 6, 7]} intensity={1.9} color="#fff4e6" />
        <directionalLight position={[3, 3, 5]} intensity={0.7} color="#dfe9ff" />
        <pointLight position={[0.35, T3 + 2.2, -1.4]} intensity={9 * golden} distance={4} color="#ffc15a" />
        <pointLight position={[WX, 2.2, 1.4]} intensity={2.6} distance={3.5} color="#cfe8ff" />
        <pointLight position={[-1.9, 2.4, -2.4]} intensity={3.5} distance={3.2} color={rgb(season.bottom)} />
        <group scale={cam.zoom} position={[cam.x, cam.y, 0]}>
          <group rotation-x={TILT}>
            <group position={arr(PIV)}>
              <group rotation-y={psi}>
                <group position={[-PIV.x, -PIV.y, -PIV.z]}>
                  <Room />
                  <CityWindow t={t} />
                  {/* the Boss's tier */}
                  <Chair at={[BS.x, T3, BS.z - 0.35]} back={0.95} color="#4a1d22" s={1.15} />
                  <Desk d={D3} color="#5a3420" edge="#e1b04a" />
                  <group position={arr(B.place.at)} rotation-y={B.place.yaw} scale={B.place.s}>
                    <OfficeActor pose={B.pose} look={BOSSL} face={B.face} kind="boss" />
                  </group>
                  {range(pileCount(t)).map((i) => <Cash key={i} at={pileSlot(i)} yaw={0.05 * Math.sin(i * 3.1)} />)}
                  <Bag at={arr(BAG_A)} fill={bagFill[0]} />
                  <Bag at={arr(BAG_B)} fill={bagFill[1]} />
                  <Bag at={arr(BAG_C)} fill={bagFill[2]} scale={1.35} />
                  <Glow at={[0.35, T3 + 1.3, -2.3]} color="#ffc15a" w={2.6} h={2.2} opacity={0.22 * golden} />
                  {/* the Manager's tier */}
                  <Chair at={[MS.x, T2, MS.z - 0.32]} back={0.62} color="#3b2f22" />
                  <Desk d={D2} color="#7a6a58" edge="#c98d2c" />
                  {/* the side cabinet and its drawer */}
                  <Box p={[(CAB.x0 + CAB.x1) / 2, (T2 + CAB.top) / 2, (CAB.z0 + CAB.z1) / 2]} s={[CAB.x1 - CAB.x0, CAB.top - T2, CAB.z1 - CAB.z0]} color="#6c5c4a" rough={0.7} />
                  <group position={[(CAB.x0 + CAB.x1) / 2, CAB.top - 0.1, CAB.z1 - 0.18 + 0.32 * drawer]}>
                    <Box p={[0, -0.06, 0]} s={[0.24, 0.02, 0.36]} color="#4e4032" />
                    <Box p={[0, 0, 0.18]} s={[0.27, 0.15, 0.025]} color="#85735d" rough={0.6} />
                    <Box p={[0, 0.0, 0.195]} s={[0.08, 0.018, 0.02]} color="#d8b24a" metal={0.8} rough={0.3} />
                    {[-1, 1].map((s) => <Box key={s} p={[s * 0.12, -0.02, 0]} s={[0.015, 0.1, 0.36]} color="#4e4032" />)}
                    {drawer > 0.05 && range(drawerStacks).map((i) => <Cash key={i} at={[((i % 2) - 0.5) * 0.1, -0.03 + Math.floor(i / 2) * 0.03, -0.1 + (i % 3) * 0.06]} yaw={0.1 * i} />)}
                  </group>
                  <group position={arr(M.place.at)} rotation-y={M.place.yaw} scale={M.place.s}>
                    <OfficeActor pose={M.pose} look={MANAGER} face={M.face} kind="slick" />
                  </group>
                  {/* the Worker's tier */}
                  <Chair at={[WX, 0, WZ - 0.3]} back={0.55} color="#33404f" />
                  <group position={arr(workerPlace.at)}>
                    <OfficeActor pose={W8.pose} look={WORKER} face={W8.face} kind="worker" />
                  </group>
                  <Desk d={D1} color="#d9d2c4" edge="#58b9ff" />
                  <Computer t={t} />
                  <Belt t={t} psi={psi} />
                  {coins}
                  {flying}
                  <KeyFob at={keyP} yaw={keyYaw} pitch={keyPitch} scale={t >= 38.28 && t < 40.5 ? 1.25 : 1} />
                  {t >= 38.75 && t < 40.2 && <Glow at={[keyP.x + 0.02, keyP.y + 0.03, keyP.z + 0.05]} color="#ffffff" w={0.12 + 0.05 * Math.sin(t * 14)} h={0.12 + 0.05 * Math.sin(t * 14)} opacity={0.9} />}
                  <Trophy at={trophyP} yaw={trophyYaw} />
                  <group position={arr(W8.frame.p)} rotation={[W8.frame.pitch, W8.frame.yaw, 0, "YXZ"]}>
                    <PhotoFrame dust={dust(t)} />
                  </group>
                  {/* the Boss's lamp */}
                  <group position={[1.0, D3.top, -2.05]}>
                    <Box p={[0, 0.2, 0]} s={[0.02, 0.4, 0.02]} color="#c79a3a" metal={0.8} rough={0.3} />
                    <mesh position={[-0.06, 0.4, 0]} rotation-z={0.5}>
                      <coneGeometry args={[0.09, 0.12, 20, 1, true]} />
                      <meshStandardMaterial color="#1f5c3a" side={2} emissive="#ffcf6a" emissiveIntensity={0.3} />
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
        <Insert t={t} />
      </ThreeCanvas>
      {/* callouts */}
      {!insert && t > 12.95 && t < 13.8 && <Callout kind="circle" x={coinPx.x} y={coinPx.y} size={150 * z / 3} at={sec(12.95)} />}
      {!insert && t > 25.8 && t < 27.2 && <Callout kind="circle" x={coinPx.x} y={coinPx.y} size={150 * z / 3} at={sec(25.8)} />}
      {!insert && t > 38.8 && t < 40.1 && <Callout kind="circle" x={keyPx.x} y={keyPx.y} size={170} at={sec(38.8)} />}
      {!insert && t > 43.35 && t < 44.1 && <Callout kind="circle" x={trophyPx.x} y={trophyPx.y} size={190} at={sec(43.35)} />}
      {/* shared top-centre keyword pill in the HUD band (y 220-360) */}
      {pillText && (
        <div style={{ position: "absolute", left: 100, top: 54, width: 780, height: 400, transform: `scale(${Math.min(1, 14.5 / pillText.length)})`, transformOrigin: "50% 205px" }}>
          <Keyword key={pill.text} at={pill.start === 0 ? -10 : sec(pill.start)}>{pillText}</Keyword>
        </div>
      )}
      {cap.text && (
        <div style={{ position: "absolute", top: 1325, left: 100, width: 780, textAlign: "center", whiteSpace: "nowrap", fontFamily: sans, fontWeight: 900, fontSize: Math.min(92, 1220 / cap.text.length), color: /TWO COINS|HE MISSED|ALL THE YEARS/.test(cap.text) ? "#ffd84a" : "white", WebkitTextStroke: "10px #0b1222", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,.7)", transform: `scale(${pop(cap.since)})` }}>
          {cap.text}
        </div>
      )}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="OfficeTwoCoins" component={OfficeTwoCoins} width={1080} height={1920} fps={60} durationInFrames={DUR * FPS} />);
