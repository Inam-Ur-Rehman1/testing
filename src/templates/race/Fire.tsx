import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { measure, pop, useTick } from "./fx";
import { shoulderOf, solvePose, type P2 } from "./ik";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// fire (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "4 Mindsets: Who Escapes From The Fire?",
// pA3OAR7Aee8, 48.50 s, decoded in full from the Drive copy; Gemini Dec 13 pre-clearance "zero idle", Codex Dec 13 11:34 AM
// brief + Adam draft + metadata; owner standing lock Dec 13 10:27 AM: equal starting rules and an earned win). Original
// CoachFlow art, sound and wording. Four burning office hallways stacked top to bottom — MADNESS · OBSESSION → MANIA →
// OBSESSION · DISCIPLINE · MOTIVATION → PURPOSE — each with the SAME set from frame 0 (brick wall, windows, shelves, desks,
// cabinets, floor fires, sagging ceiling joists, loose planks on the floor at x 660 / 1300 / 1940, the green EXIT door at
// x 2600) and the same five grey office workers running with each runner. Every lane gets the same chance: a beam comes
// down on a worker right next to the runner. What each one does next is the story:
//    0.0   all four mid-stride · 3.0 MOTIVATION slows, 9.0 sits down on a desk, its colour drains
//    3.6   the ceiling caves in ahead of OBSESSION (a wall of debris); it shoves and punches · 10.8 the lane goes dark,
//          11.5 MANIA, 11.6 smashes through · 24.5 out first (1ST) · 25.3 the doorway caves in behind it with a worker
//          inside · 27.0–38.4 it digs at the rubble from outside, nothing gives · 39.0 OBSESSION again, turns away
//    6.2   a beam pins the worker ahead of MADNESS: it leaps right over him · 16.0 a beam knocks MADNESS flat · crawls on,
//          laughing · 37.3 drags itself out (2ND)
//   17.5   a beam pins the worker ahead of DISCIPLINE · 18.6 it stops · 19.8 takes a floor plank · 20.6–22.6 levers the
//          beam off · 23–26.4 helps him up and onto its back · carries him at a steady walk · 43.3 out with him
//          (3RD · 1 SAVED) · sets him down gently
//   14.5   a beam pins the worker next to the seated MOTIVATION · 16.0 its colour comes back · heaves, again and again, the
//          beam won't move · 32.2 PURPOSE (a gold-white flash) · heaves it off · helps him up · 35.8 the ceiling comes down,
//          PURPOSE catches it overhead and holds the way open: N SAVED counts each worker who crosses under it (6 by 46.4)
//   49.15  "SPEED OR PURPOSE?"
// Full 3D (owner rule): the scene is the baked layer drawn by the isolated R&D bench (Fire3D.tsx) from the pose functions
// below; this file keeps the choreography + the flat overlays (lane labels, rank / saved tags, HUD). One locked camera: each
// hallway band tracks its own runner sideways (the source's per-lane follow), no zoom, no cuts. Hero contrast (project rule):
// DISCIPLINE bright off-white with a cyan rim + headband, one calm steady pace; PURPOSE bright warm-white with a gold glow;
// MOTIVATION (before the change), MADNESS and OBSESSION / MANIA dark bodies with harsh coloured rims; workers neutral grey.
// Zero gore: beams, planks, smoke and dust only; every pinned person gets up or is still under the beam, never hurt on screen.
export const END = 51.5;
export const PANEL_TOP = [430, 761, 1092, 1423] as const;
export const PANEL_H = 315, FLOOR = 285, CEIL = 26, S = 0.6;
export const G = (k: number) => PANEL_TOP[k] + FLOOR; // floor line of hallway k (screen y)
export const X_EXIT = 2600, DOOR_H = 236; // the EXIT doorway threshold (world x), the same in every hallway
export const SCREEN_RUN = 440; // where the camera holds a moving runner (screen x, Codex's F0 measure)
export const CAM_MAX = X_EXIT - 600; // the camera stops with the doorway at screen x 600 (the outside stays in frame)
export const PLANKS = [660, 1300, 1940] as const, DESKS = [320, 960, 1600, 2240] as const, FIRES = [560, 1420, 2290] as const;
export const COLORS = ["163, 230, 53", "239, 68, 68", "56, 189, 248", "250, 204, 21"] as const;
export const MANIA_C = "255, 52, 52", PURPOSE_C = "253, 224, 140", GREY_C = "150, 150, 156";
export const BEAT = {
  // P1 MADNESS
  madPin: 6.2, leap: [6.3, 6.85] as [number, number], madHit: [16.0, 16.8] as [number, number], crawl: [17.5, 37.3] as [number, number], madOut: 37.3, madLie: [37.9, 38.6] as [number, number],
  // P2 OBSESSION → MANIA → OBSESSION
  wall: [3.6, 4.0] as [number, number], dark: [10.8, 12.2] as [number, number], mania: 11.5, smash: [11.6, 12.2] as [number, number], obsPin: 14.7,
  maniaOut: 24.5, cavein: [25.3, 25.7] as [number, number], dig: [27.0, 39.0] as [number, number], slump: [39.0, 39.5] as [number, number], obsBack: 40.6, turnAway: [40.8, 41.6] as [number, number],
  // P3 DISCIPLINE
  disPin: 17.5, disStop: 18.6, plank: [19.4, 20.0] as [number, number], lever: [20.6, 22.6] as [number, number], helpUp: [23.6, 25.6] as [number, number],
  onBack: [25.6, 26.4] as [number, number], carry: [26.4, 42.0] as [number, number], disOut: 42.9, setDown: [42.9, 44.3] as [number, number],
  // P4 MOTIVATION → PURPOSE
  slow: [3.0, 8.5] as [number, number], sit: [9.0, 9.8] as [number, number], motPin: 14.5, plea: 15.3, colour: [16.0, 16.4] as [number, number], stand: [16.4, 17.0] as [number, number],
  toBeam: [17.0, 17.8] as [number, number], heave: [18.0, 31.0] as [number, number], despair: [27.6, 29.0] as [number, number], glow: [31.0, 32.2] as [number, number],
  purpose: 32.2, liftOff: [32.4, 33.2] as [number, number], helpW: [33.4, 35.0] as [number, number], waveOn: 35.2, slab: [35.8, 36.2] as [number, number],
  saves: [37.4, 39.2, 40.6, 42.0, 43.6, 46.2] as const, // design targets: each one fully past the slab's far edge
  prompt: 49.15,
};
export const NAMES = [["MADNESS"], ["OBSESSION", "MANIA"], ["DISCIPLINE"], ["MOTIVATION", "PURPOSE"]] as const;
export const PROMPT = "SPEED OR PURPOSE?", BET: [string, string] = ["FIRST OUT,", "OR MOST SAVED?"];

const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
export const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));
type K = [number, number][];
export const kf = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, (t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
};

// ── pose helpers (the shared IK rig) ───────────────────────────────────────────────────────────────────────────────────
const LEG = (80 + 76) * S;
const pose = (hip: P2, torso: number, hands: P2[], feet: P2[], facing: 1 | -1, head = 0): Pose => solvePose(S, hip, torso, hands, feet, facing, head);
const XREF = 4000;
const distOf = (x: number, dir: number) => (dir > 0 ? x : XREF - x);
// distance-driven gait: each foot stays planted while the body passes over it (no skating)
const feetOf = (x: number, dir: number, g: number, stride: number, lift: number): P2[] => {
  const d = distOf(x, dir);
  return [0, 1].map((i) => {
    const p = d / stride + i * 0.5, n = Math.floor(p), u = p - n;
    const sw = u < 0.5 ? 0 : smooth((u - 0.5) / 0.5);
    const dd = (n + sw) * stride + (0.25 - 0.5 * i) * stride, fx = dir > 0 ? dd : XREF - dd;
    return [fx, g - lift * Math.sin(Math.PI * (u < 0.5 ? 0 : (u - 0.5) / 0.5))];
  });
};
export const runPose = (x: number, dir: 1 | -1, g: number, torso = 12, stride = 104, armSwing = 30, head = 0, lift = 22, bob = 6): Pose => {
  const d = distOf(x, dir), ph = (d / stride) * 2 * Math.PI;
  const hip: P2 = [x, g - LEG + 8 + bob * Math.abs(Math.sin(ph))];
  const sh = shoulderOf(hip, torso, dir, S);
  const hands: P2[] = [[sh[0] + dir * (8 + armSwing * Math.sin(ph)), sh[1] + 56], [sh[0] + dir * (8 - armSwing * Math.sin(ph)), sh[1] + 56]];
  return pose(hip, torso, hands, feetOf(x, dir, g, stride, lift), dir, head);
};
const stand = (x: number, g: number, dir: 1 | -1, torso = 0, head = 0, armsOut = 0): Pose => {
  const hip: P2 = [x, g - LEG + 4];
  const sh = shoulderOf(hip, torso, dir, S);
  return pose(hip, torso, [[sh[0] + dir * (8 + armsOut), sh[1] + 68 - armsOut * 0.6], [sh[0] - dir * (6 + armsOut * 0.5), sh[1] + 68 - armsOut * 0.4]], [[x + dir * 14, g], [x - dir * 12, g]], dir, head);
};
const crouch = (x: number, g: number, dir: 1 | -1, k: number, head = -6): Pose => {
  const hip: P2 = [x, g - LEG + 4 + 40 * k];
  const sh = shoulderOf(hip, 22 * k, dir, S);
  return pose(hip, 22 * k, [[sh[0] + dir * (14 + 30 * k), sh[1] + 50 + 10 * k], [sh[0] + dir * (6 + 16 * k), sh[1] + 58]], [[x + dir * (16 + 12 * k), g], [x - dir * (18 + 14 * k), g]], dir, head);
};
// lying face down (head toward dir), arms forward on the floor
const prone = (x: number, g: number, dir: 1 | -1, reach = 0, kick = 0, head = -30): Pose => {
  const hip: P2 = [x, g - 13];
  const sh = shoulderOf(hip, 86, dir, S);
  return pose(hip, 86, [[sh[0] + dir * (30 + 26 * reach), g - 2], [sh[0] + dir * (16 - 20 * reach), g - 3]], [[x - dir * 88, g - 4 - 18 * Math.max(0, kick)], [x - dir * 92, g - 4 - 18 * Math.max(0, -kick)]], dir, head);
};
// dragging itself forward on its elbows (distance-driven: a hand plants, the body slides past it)
const crawlPose = (x: number, g: number, dir: 1 | -1, laugh = 0): Pose => {
  const STR = 46, d = distOf(x, dir), p = d / STR;
  const hands: P2[] = [0, 1].map((i) => {
    const q = p + i * 0.5, n = Math.floor(q), u = q - n;
    const sw = u < 0.5 ? 0 : smooth((u - 0.5) / 0.5);
    const hx = (n + sw) * STR + 0.9 * STR + 40, fx = dir > 0 ? hx : XREF - hx;
    return [fx, g - 2 - 16 * Math.sin(Math.PI * (u < 0.5 ? 0 : (u - 0.5) / 0.5))];
  });
  const hip: P2 = [x, g - 14 - 3 * Math.abs(Math.sin(p * Math.PI))];
  return pose(hip, 84, hands, [[x - dir * 90, g - 4], [x - dir * 94, g - 8]], dir, -40 + 8 * laugh * Math.sin(p * 9));
};
const flip = (p: Pose): Pose => {
  const l = (v?: [number, number]): [number, number] | undefined => (v ? [-v[0], -v[1]] : v);
  return { ...p, facing: (p.facing === -1 ? 1 : -1), torso: -(p.torso ?? 0), head: -(p.head ?? 0), armF: l(p.armF ?? [8, 16]), armB: l(p.armB ?? [-8, 16]), legF: l(p.legF ?? [3, 0]), legB: l(p.legB ?? [-3, 0]) };
};
export const mixPose = (a0: Pose, b: Pose, k: number): Pose => {
  const a = (a0.facing ?? 1) === (b.facing ?? 1) ? a0 : flip(a0);
  const n = (x?: number, y?: number) => lerp(x ?? 0, y ?? 0, k);
  const l = (x?: [number, number], y?: [number, number]): [number, number] => [n(x?.[0], y?.[0]), n(x?.[1], y?.[1])];
  return { x: n(a.x, b.x), y: n(a.y, b.y), scale: S, facing: b.facing, torso: n(a.torso, b.torso), head: n(a.head, b.head),
    armF: l(a.armF, b.armF), armB: l(a.armB, b.armB), legF: l(a.legF, b.legF), legB: l(a.legB, b.legB) };
};
type Tg = { hip: P2; torso: number; hands: P2[]; feet: P2[]; head?: number };
const lp = (a: P2, b: P2, u: number): P2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const tgPose = (a: Tg, b: Tg, u: number, dir: 1 | -1 = 1): Pose => pose(lp(a.hip, b.hip, u), lerp(a.torso, b.torso, u), [lp(a.hands[0], b.hands[0], u), lp(a.hands[1], b.hands[1], u)], [lp(a.feet[0], b.feet[0], u), lp(a.feet[1], b.feet[1], u)], dir, lerp(a.head ?? 0, b.head ?? 0, u));

export type Fig = { pose: Pose; dim?: number; hide?: boolean; strain?: number; rage?: number; glow?: number; z?: number; grey?: number; laugh?: number };

// ── the falling beams / props (world x, per hallway) ──────────────────────────────────────────────────────────────────
// a beam: a ceiling joist that comes down, [x0, x1] long, falling over [t0, t1] onto a body (rest height above the floor)
export type Beam = { k: number; x: number; len: number; t0: number; t1: number; rest: number; tilt: number; lift?: (t: number) => { dy: number; rot: number; dx?: number; dz?: number } };
const beamLift = {
  dis: (t: number) => { const u = smooth(win(t, BEAT.lever[0] + 0.4, BEAT.lever[1] - 0.3)), back = smooth(win(t, BEAT.lever[1], BEAT.lever[1] + 0.35)); return { dy: 30 * u * (1 - back), rot: 0.22 * u * (1 - back) }; },
  mot: (t: number) => {
    const tries = t > BEAT.heave[0] && t < BEAT.glow[0] ? 6 * Math.max(0, Math.sin(((t - BEAT.heave[0]) / 2.6) * 2 * Math.PI)) * (t > BEAT.despair[0] && t < BEAT.despair[1] ? 0 : 1) : 0;
    const strain = t >= BEAT.glow[0] && t < BEAT.purpose ? 10 * smooth(win(t, BEAT.glow[0], BEAT.purpose)) : 0;
    const off = smooth(win(t, BEAT.liftOff[0], BEAT.liftOff[1]));
    // heaved up and dropped behind, against the wall (out of the way of the exit route)
    return { dy: tries + strain + 110 * Math.sin(Math.PI * off), rot: 0.3 * off, dx: -40 * off, dz: -95 * off };
  },
};
export const BEAMS: Beam[] = [
  { k: 0, x: 1150, len: 150, t0: BEAT.madPin - 0.25, t1: BEAT.madPin, rest: 20, tilt: 0.06 },
  { k: 0, x: 2112, len: 150, t0: BEAT.madHit[0] - 0.2, t1: BEAT.madHit[0] + 0.05, rest: 20, tilt: -0.05 },
  { k: 1, x: 1300, len: 150, t0: BEAT.obsPin - 0.25, t1: BEAT.obsPin, rest: 20, tilt: 0.05 },
  { k: 2, x: 2096, len: 150, t0: BEAT.disPin - 0.25, t1: BEAT.disPin, rest: 20, tilt: 0.05, lift: beamLift.dis },
  { k: 3, x: 1150, len: 150, t0: BEAT.motPin - 0.25, t1: BEAT.motPin, rest: 20, tilt: -0.05, lift: beamLift.mot },
];
// where a beam is (centre x, centre y above the floor, rotation) at time t
export const beamAt = (b: Beam, t: number) => {
  const g = G(b.k);
  const u = win(t, b.t0, b.t1), fall = u * u;
  const y0 = PANEL_TOP[b.k] + CEIL + 10, y1 = g - b.rest;
  const l = b.lift ? b.lift(t) : { dy: 0, rot: 0, dx: 0, dz: 0 };
  return { x: b.x + (l.dx ?? 0), y: lerp(y0, y1, fall) - l.dy, z: l.dz ?? 0, rot: lerp(0, b.tilt, fall) + l.rot, fallen: u >= 1 };
};
// the plank DISCIPLINE levers with (one of the floor planks at x 1940, the same as every hallway's)
export const plankAt = (t: number): { a: P2; b: P2; held: boolean } => {
  const g = G(2), x0 = PLANKS[2];
  const lying = { a: [x0 - 60, g - 4] as P2, b: [x0 + 60, g - 4] as P2 };
  if (t < BEAT.plank[1]) return { ...lying, held: false };
  if (t < BEAT.lever[0]) { // picked up and carried to the beam
    const u = smooth(win(t, BEAT.plank[1], BEAT.lever[0]));
    const a: P2 = [lerp(x0 - 60, 2050, u), g - 4], b: P2 = [lerp(x0 + 60, 1950, u), lerp(g - 4, g - 62, smooth(Math.min(1, u * 1.4)))];
    return { a, b, held: true };
  }
  if (t < BEAT.lever[1] + 0.3) { // the tip under the beam's end, the handle pushed down (pivot on the floor between)
    const u = smooth(win(t, BEAT.lever[0] + 0.4, BEAT.lever[1] - 0.3));
    return { a: [2050, g - 4 - 30 * u], b: [1950, g - 62 + 34 * u], held: true };
  }
  const d = smooth(win(t, BEAT.lever[1] + 0.3, BEAT.lever[1] + 0.8)); // dropped beside the worker
  return { a: [lerp(2050, 2026, d), g - 4], b: [lerp(1950, 1908, d), lerp(g - 28, g - 4, d)], held: false };
};
// the ceiling slab PURPOSE catches and holds (world x centre 1240, P4)
export const SLAB = { x: 1236, w: 250, h: 26 };
export const slabAt = (t: number) => {
  const g = G(3), top = PANEL_TOP[3] + CEIL + 8, hold = g - 206;
  const u = win(t, BEAT.slab[0], BEAT.slab[1]);
  const sag = 4 * Math.sin(t * 5.3) * (t > BEAT.slab[1] ? 1 : 0);
  return { x: SLAB.x, y: t < BEAT.slab[0] ? top : lerp(top, hold, u * u) + sag, rot: t < BEAT.slab[0] ? 0 : lerp(0, -0.1, u), shown: true };
};

// ── P1 MADNESS ───────────────────────────────────────────────────────────────────────────────────────────────────────
const madX: K = [[0, 400], [BEAT.leap[0], 1078], [BEAT.leap[1], 1268], [BEAT.madHit[0], 2112]];
const crawlX: K = [[BEAT.crawl[0], 2150], [BEAT.crawl[1], X_EXIT + 12], [BEAT.madLie[0], X_EXIT + 60]];
const madnessRaw = (t: number): Fig => {
  const g = G(0);
  if (t < BEAT.leap[0] || (t >= BEAT.leap[1] && t < BEAT.madHit[0])) return { pose: runPose(kf(madX, t), 1, g, 16, 112, 36, -10 + 10 * Math.sin(t * 7), 26, 8), laugh: 1, rage: 0.4 };
  if (t < BEAT.leap[1]) { // a laughing leap right over the pinned worker
    const u = win(t, BEAT.leap[0], BEAT.leap[1]), x = kf(madX, t), h = 78 * Math.sin(Math.PI * u), tuck = Math.sin(Math.PI * u);
    const hip: P2 = [x, g - LEG + 8 - h];
    const sh = shoulderOf(hip, 20, 1, S);
    const L = pose(hip, 20, [[sh[0] + 52, sh[1] + 4], [sh[0] + 6, sh[1] - 14]], [[x + 34 * tuck, hip[1] + LEG - 36 * tuck], [x - 40 * tuck, hip[1] + LEG - 30 * tuck]], 1, -20);
    const w = smooth(Math.min(1, u / 0.35, (1 - u) / 0.35)); // arms rise into the leap and come back down, no snap
    return { pose: mixPose(runPose(x, 1, g, 16, 112, 36, -10 + 10 * Math.sin(t * 7), 26, 8), L, w), laugh: 1, rage: 0.4 };
  }
  if (t < BEAT.madHit[1]) { // knocked flat by the beam
    const u = smooth(win(t, BEAT.madHit[0], BEAT.madHit[1]));
    return { pose: mixPose(runPose(2112, 1, g, 16, 112, 36), prone(2150, g, 1, 0.3, 0, -30), u), laugh: 1, rage: 0.4 };
  }
  if (t < BEAT.crawl[0]) { // wriggles out from under it, legs kicking
    return { pose: prone(2150, g, 1, 0.3, Math.sin(t * 22), -36 + 8 * Math.sin(t * 9)), laugh: 1, rage: 0.4 };
  }
  if (t < BEAT.madLie[0]) return { pose: crawlPose(kf(crawlX, t), g, 1, 1), laugh: 1, rage: 0.4 };
  // outside: rolls onto its back and lies there, laughing
  const u = smooth(win(t, BEAT.madLie[0], BEAT.madLie[1]));
  const lie: Tg = { hip: [X_EXIT + 70, g - 16], torso: -70, hands: [[X_EXIT + 150, g - 3], [X_EXIT + 120, g - 40 - 10 * Math.sin(t * 6)]], feet: [[X_EXIT - 10, g - 3], [X_EXIT, g - 24]], head: -10 + 10 * Math.sin(t * 8) };
  const from = crawlPose(X_EXIT + 60, g, 1, 1);
  return { pose: u < 1 ? mixPose(from, tgPose(lie, lie, 0, -1), u) : tgPose(lie, lie, 0, -1), laugh: 1, rage: 0.4 };
};

// ── P2 OBSESSION → MANIA → OBSESSION ─────────────────────────────────────────────────────────────────────────────────
export const WALL = { x0: 846, x1: 960 }; // the debris that caves in ahead of OBSESSION (3.6 s)
export const OBS_STOP = 808;
const maniaX: K = [[BEAT.smash[0], OBS_STOP], [BEAT.smash[1], 900], [BEAT.maniaOut, X_EXIT], [BEAT.maniaOut + 0.5, X_EXIT + 110], [BEAT.maniaOut + 0.8, X_EXIT + 124]];
export const RUBBLE = { x0: X_EXIT - 90, x1: X_EXIT + 10 }; // the doorway caving in behind MANIA (25.3 s)
export const DIG_X = X_EXIT + 46;
const obsessionRaw = (t: number): Fig => {
  const g = G(1);
  const rageNow = clamp(0.35 + 0.6 * win(t, BEAT.wall[1], BEAT.dark[0]));
  if (t < BEAT.wall[0]) return { pose: runPose(kf([[0, 400], [BEAT.wall[0], 788]], t), 1, g, 18, 108, 32, -8), rage: 0.35 };
  if (t < BEAT.wall[1] + 0.2) { // skids to a stop in front of the debris
    const u = smooth(win(t, BEAT.wall[0], BEAT.wall[1] + 0.2));
    return { pose: mixPose(runPose(788, 1, g, 18, 108, 32, -8), stand(OBS_STOP, g, 1, -8, -10, 14), u), rage: 0.4 };
  }
  if (t < BEAT.smash[0]) { // shoves and punches the pile, faster and angrier
    const rate = lerp(2.2, 4.2, win(t, 4.2, 10.8)), ph = (t - 4.2) * rate * Math.PI;
    const hip: P2 = [OBS_STOP - 4 + 6 * Math.sin(ph), g - LEG + 10];
    const sh = shoulderOf(hip, 14, 1, S);
    const a = Math.max(0, Math.sin(ph)), b = Math.max(0, -Math.sin(ph));
    return { pose: pose(hip, 14 + 4 * Math.sin(ph), [[sh[0] + 22 + 30 * a, sh[1] + 20 - 26 * a], [sh[0] + 22 + 30 * b, sh[1] + 26 - 26 * b]], [[hip[0] + 22, g], [hip[0] - 30, g]], 1, -6), rage: rageNow, strain: 0.6 };
  }
  if (t < BEAT.smash[1]) { // MANIA smashes through
    const u = win(t, BEAT.smash[0], BEAT.smash[1]), x = kf(maniaX, t);
    const hip: P2 = [x, g - LEG + 12];
    const sh = shoulderOf(hip, 30, 1, S);
    return { pose: pose(hip, 30, [[sh[0] + 60, sh[1] + 4 - 20 * u], [sh[0] + 50, sh[1] + 12]], [[x + 34, g], [x - 44, g]], 1, -12), rage: 1, strain: 0.4 };
  }
  if (t < BEAT.maniaOut + 0.8) return { pose: runPose(kf(maniaX, t), 1, g, 22, 128, 40, -10, 26, 8), rage: 1 };
  if (t < BEAT.cavein[1] + 0.3) { // hears it cave in behind: turns round
    const u = smooth(win(t, BEAT.cavein[0], BEAT.cavein[1] + 0.3));
    return { pose: mixPose(stand(X_EXIT + 124, g, 1, 4, -4), stand(X_EXIT + 124, g, -1, 6, -10, 10), u), rage: 1 };
  }
  if (t < BEAT.dig[0]) { // walks back to the rubble
    const x = lerp(X_EXIT + 124, DIG_X, smooth(win(t, BEAT.cavein[1] + 0.3, BEAT.dig[0])));
    return { pose: runPose(x, -1, g, 8, 70, 16, -6, 14, 3), rage: 1 };
  }
  if (t < BEAT.slump[0]) { // tears at the rubble: pulls, punches, pulls — nothing gives
    const ph = (t - BEAT.dig[0]) * 3.1 * Math.PI, a = Math.max(0, Math.sin(ph)), b = Math.max(0, -Math.sin(ph));
    const hip: P2 = [DIG_X + 4 * Math.sin(ph), g - LEG + 14];
    const sh = shoulderOf(hip, 18, -1, S);
    return { pose: pose(hip, 18 + 6 * Math.sin(ph), [[sh[0] - 22 - 26 * a, sh[1] + 30 - 30 * a], [sh[0] - 22 - 26 * b, sh[1] + 34 - 30 * b]], [[hip[0] - 22, g], [hip[0] + 30, g]], -1, -4), rage: 1, strain: 0.7 };
  }
  if (t < BEAT.turnAway[0]) { // slumps, head down
    const u = smooth(win(t, BEAT.slump[0], BEAT.slump[1]));
    return { pose: mixPose(stand(DIG_X, g, -1, 18, -4, 20), crouch(DIG_X, g, -1, 0.7, 30), u), rage: lerp(1, 0.6, u) };
  }
  // OBSESSION again: stands, turns its back on the trapped worker and stares ahead
  const u = smooth(win(t, BEAT.turnAway[0], BEAT.turnAway[1]));
  if (t < BEAT.turnAway[1]) return { pose: mixPose(crouch(DIG_X, g, -1, 0.7, 30), stand(DIG_X + 6, g, 1, 4, -6, 18), u), rage: 0.7 };
  const x = kf([[BEAT.turnAway[1], DIG_X + 6], [BEAT.turnAway[1] + 1.2, DIG_X + 70]], t);
  return { pose: t < BEAT.turnAway[1] + 1.2 ? runPose(x, 1, g, 6, 72, 14, -6, 14, 3) : stand(x, g, 1, 8 + 3 * Math.sin(t * 6), -8, 20 + 6 * Math.sin(t * 5)), rage: 0.75, strain: 0.4 };
};

// ── P3 DISCIPLINE (the hero) ───────────────────────────────────────────────────────────────────────────────────────────
const disRunX: K = [[0, 400], [17.6, 1952], [BEAT.disStop, 2008]];
export const DIS_STOP = 2008, PIN3 = 2096;
const carryX: K = [[BEAT.carry[0], 2100], [BEAT.carry[1], X_EXIT], [BEAT.setDown[0], X_EXIT + 96]];
// the carry: DISCIPLINE's hands under the worker's knees, the worker's arms over its shoulders (both contacts on screen)
export const carryPose = (t: number) => {
  const g = G(2), x = kf(carryX, Math.min(t, BEAT.setDown[0]));
  const d = distOf(x, 1), ph = (d / 44) * 2 * Math.PI;
  const hip: P2 = [x, g - LEG + 10 + 3 * Math.abs(Math.sin(ph))];
  const sh = shoulderOf(hip, 20, 1, S);
  const knee: P2 = [hip[0] - 24, hip[1] - 4];
  const dis = pose(hip, 20, [[knee[0] + 6, knee[1] + 6], [knee[0] - 2, knee[1] + 8]], feetOf(x, 1, g, 44, 10), 1, -6);
  const wHip: P2 = [sh[0] - 44, sh[1] + 4]; // high on its back: his head and shoulders show above DISCIPLINE's
  const wSh = shoulderOf(wHip, 40, 1, S);
  const worker = pose(wHip, 40, [[sh[0] + 14, sh[1] + 18], [sh[0] + 6, sh[1] + 22]], [[knee[0] + 26, knee[1] + 30], [knee[0] + 18, knee[1] + 36]], 1, -6);
  return { dis, worker, hands: [knee, [sh[0] + 14, sh[1] + 18]] as P2[], wSh };
};
const disciplineRaw = (t: number): Fig => {
  const g = G(2);
  if (t < 17.6) return { pose: runPose(kf(disRunX, t), 1, g, 8, 96, 22, -4, 18, 5) };
  if (t < BEAT.disStop + 0.4) { const u = smooth(win(t, 17.6, BEAT.disStop + 0.4)); return { pose: mixPose(runPose(kf(disRunX, t), 1, g, 8, 96, 22, -4, 18, 5), crouch(DIS_STOP, g, 1, 0.55, 20), u) }; }
  if (t < BEAT.plank[0]) return { pose: crouch(DIS_STOP, g, 1, 0.55, 20 - 30 * bump(t, 18.9, BEAT.plank[0])) }; // checks him, then looks round for a lever
  if (t < BEAT.plank[1]) { // steps back to the floor plank and picks it up
    const u = smooth(win(t, BEAT.plank[0], BEAT.plank[1]));
    return { pose: mixPose(crouch(DIS_STOP, g, 1, 0.55, -10), crouch(PLANKS[2] + 10, g, 1, 0.8, 10), u) };
  }
  if (t < BEAT.lever[0]) { // carries it to the beam
    const p = plankAt(t), u = smooth(win(t, BEAT.plank[1], BEAT.lever[0])), x = lerp(PLANKS[2] + 10, 1912, u);
    const hip: P2 = [x, g - LEG + 10 + 36 * u];
    return { pose: pose(hip, 14 + 14 * u, [[p.b[0] - 2, p.b[1] - 4], [p.b[0] + 10, p.b[1]]], [[x + 28, g], [x - 34, g]], 1, 4) };
  }
  if (t < BEAT.lever[1] + 0.3) { // kneels and levers: both hands on the handle, pushing it down
    const p = plankAt(t), u = smooth(win(t, BEAT.lever[0] + 0.4, BEAT.lever[1] - 0.3)), hip: P2 = [1912, g - LEG + 46 + 10 * u];
    return { pose: pose(hip, 28 + 8 * u, [[p.b[0] - 2, p.b[1] - 4], [p.b[0] + 10, p.b[1]]], [[1940, g], [1878, g]], 1, 8), strain: 0.2 };
  }
  if (t < BEAT.helpUp[0]) { // gets up off its knee and steps over to him (a real step, the feet planted)
    const u = win(t, BEAT.lever[1] + 0.3, BEAT.helpUp[0]), x = lerp(1912, 2020, smooth(u)), w = smooth(Math.min(1, u / 0.25, (1 - u) / 0.25));
    return { pose: mixPose(crouch(x, g, 1, lerp(0.8, 0.7, u), lerp(8, 10, u)), runPose(x, 1, g, 10, 60, 12, 0, 10, 2), w) };
  }
  if (t < BEAT.onBack[0]) { // helps him up: a hand under his arm
    const u = smooth(win(t, BEAT.helpUp[0], BEAT.helpUp[1]));
    const w = pinnedWorker(2, t), wj = joints(w.pose);
    const hip: P2 = [2020, g - LEG + 4 + 30 * (1 - u)];
    return { pose: pose(hip, 18 * (1 - u) + 6, [[wj.sh[0] - 4, wj.sh[1] + 10], [wj.sh[0] - 12, wj.sh[1] + 18]], [[2034, g], [2000, g]], 1, 10 * (1 - u)) };
  }
  if (t < BEAT.carry[0]) { // steps in front of him and crouches; he climbs on its back
    const u = smooth(win(t, BEAT.onBack[0], BEAT.onBack[1]));
    return { pose: u < 0.6 ? runPose(lerp(2020, 2100, smooth(u / 0.6)), 1, g, 8, 60, 12, 0, 10, 2) : mixPose(stand(2100, g, 1, 10, 0), carryPose(BEAT.carry[0]).dis, smooth((u - 0.6) / 0.4)) };
  }
  if (t < BEAT.setDown[0]) return { pose: carryPose(t).dis };
  if (t < BEAT.setDown[1]) { const u = smooth(win(t, BEAT.setDown[0], BEAT.setDown[1])); return { pose: mixPose(carryPose(BEAT.setDown[0]).dis, crouch(X_EXIT + 96, g, 1, 0.75, 16), u) }; }
  const u = smooth(win(t, BEAT.setDown[1], BEAT.setDown[1] + 0.8)); // stands beside him, a hand on his shoulder
  const hip: P2 = [X_EXIT + 96, g - LEG + 4 + 34 * (1 - u)];
  const sh = shoulderOf(hip, 8, 1, S);
  return { pose: pose(hip, 8 + 16 * (1 - u), [[X_EXIT + 150, g - 76], [sh[0] - 4, sh[1] + 66]], [[X_EXIT + 110, g], [X_EXIT + 84, g]], 1, 12) };
};

// ── P4 MOTIVATION → PURPOSE ────────────────────────────────────────────────────────────────────────────────────────────
const motRunX: K = [[0, 400], [BEAT.slow[0], 772], [6.0, 900], [BEAT.slow[1], 975], [BEAT.sit[0], 990]];
export const MOT_SIT = 996, PIN4 = 1150, HOLD_X = 1236;
const motivationRaw = (t: number): Fig => {
  const g = G(3);
  const grey = smooth(win(t, BEAT.sit[0] + 0.2, BEAT.sit[1] + 0.6)) * (1 - smooth(win(t, BEAT.colour[0], BEAT.colour[1])));
  if (t < BEAT.slow[0]) return { pose: runPose(kf(motRunX, t), 1, g, 14, 122, 40, -6, 30, 10) };
  if (t < BEAT.sit[0]) { // slows: shorter strides, then hands on knees
    const u = win(t, BEAT.slow[0], BEAT.slow[1]), x = kf(motRunX, t);
    const r = runPose(x, 1, g, lerp(14, 34, u), lerp(122, 56, u), lerp(40, 8, u), lerp(-6, 30, u), lerp(30, 8, u), lerp(10, 2, u));
    return { pose: r, grey: 0, strain: 0.3 * u };
  }
  const SIT: Tg = { hip: [MOT_SIT, g - 60], torso: 26, hands: [[MOT_SIT + 30, g - 46], [MOT_SIT + 20, g - 50]], feet: [[MOT_SIT + 40, g], [MOT_SIT + 28, g]], head: 34 };
  if (t < BEAT.colour[0]) { // sits on the desk edge, slumped, head down
    const u = smooth(win(t, BEAT.sit[0], BEAT.sit[1]));
    if (u < 1) return { pose: mixPose(runPose(990, 1, g, 34, 56, 8, 30, 8, 2), tgPose(SIT, SIT, 0), u), grey };
    const lookUp = smooth(win(t, BEAT.motPin - 0.1, BEAT.plea + 0.3));
    return { pose: tgPose(SIT, { ...SIT, head: lerp(34, -6, lookUp), torso: lerp(26, 12, lookUp) }, lookUp > 0 ? 1 : 0), grey };
  }
  if (t < BEAT.toBeam[0]) { // its colour comes back: stands up
    const u = smooth(win(t, BEAT.colour[1], BEAT.stand[1]));
    return { pose: tgPose({ ...SIT, head: -6, torso: 12 }, { hip: [MOT_SIT + 4, g - LEG + 4], torso: 4, hands: [[MOT_SIT + 18, g - 98], [MOT_SIT - 2, g - 98]], feet: [[MOT_SIT + 18, g], [MOT_SIT - 6, g]], head: -4 }, u), grey };
  }
  if (t < BEAT.heave[0]) { // walks to the beam
    const x = lerp(MOT_SIT + 4, PIN4 - 112, smooth(win(t, BEAT.toBeam[0], BEAT.toBeam[1])));
    return { pose: t < BEAT.toBeam[1] ? runPose(x, 1, g, 6, 64, 14, 0, 12, 3) : crouch(PIN4 - 112, g, 1, smooth(win(t, BEAT.toBeam[1], BEAT.heave[0])) * 0.8, 10) };
  }
  if (t < BEAT.liftOff[0]) { // heaves at the beam's end, again and again; slumps once; tries again, a glow building
    const b = beamAt(BEAMS[4], t), bx = b.x - BEAMS[4].len / 2 + 14, by = b.y;
    const desp = bump(t, BEAT.despair[0], BEAT.despair[1]);
    const cyc = t < BEAT.glow[0] ? Math.max(0, Math.sin(((t - BEAT.heave[0]) / 2.6) * 2 * Math.PI)) : 1;
    const hip: P2 = [PIN4 - 112, g - LEG + 4 + 40 - 26 * cyc + 24 * desp];
    const sh = shoulderOf(hip, 30 - 14 * cyc + 30 * desp, 1, S);
    const hands: P2[] = desp > 0.3 ? [[sh[0] + 20, g - 30], [sh[0] + 10, g - 34]] : [[bx, by + 8], [bx - 10, by + 10]];
    return { pose: pose(hip, 30 - 14 * cyc + 30 * desp, hands, [[PIN4 - 90, g], [PIN4 - 144, g]], 1, -16 * cyc + 40 * desp), strain: 0.5 + 0.5 * cyc * (1 - desp), glow: smooth(win(t, BEAT.glow[0], BEAT.purpose)) };
  }
  if (t < BEAT.helpW[0]) { // PURPOSE heaves it up and off to the side
    const u = smooth(win(t, BEAT.liftOff[0], BEAT.liftOff[1]));
    const hip: P2 = [PIN4 - 112 + 10 * u, g - LEG + 4 + 14 * (1 - u)];
    const sh = shoulderOf(hip, 10 - 14 * u, 1, S);
    return { pose: pose(hip, 10 - 14 * u, [[sh[0] + 20 - 30 * u, sh[1] - 40 * u + 20], [sh[0] + 6 - 30 * u, sh[1] - 36 * u + 24]], [[hip[0] + 22, g], [hip[0] - 30, g]], 1, -20 * u), glow: 1 };
  }
  if (t < BEAT.slab[0]) { // helps him up, then waves him on toward the exit
    const u = smooth(win(t, BEAT.helpW[0], BEAT.helpW[1])), wave = bump(t, BEAT.waveOn - 0.1, BEAT.slab[0]);
    const w = pinnedWorker(3, t), wj = joints(w.pose);
    const hip: P2 = [lerp(PIN4 - 102, PIN4 - 60, u), g - LEG + 4 + 24 * (1 - u)];
    const sh = shoulderOf(hip, 14 * (1 - u), 1, S);
    const h0: P2 = t < BEAT.waveOn - 0.1 ? [wj.sh[0] - 6, wj.sh[1] + 12] : [sh[0] + 50, sh[1] - 30 - 20 * wave];
    const P = pose(hip, 14 * (1 - u), [h0, [sh[0] + 4, sh[1] + 64]], [[hip[0] + 16, g], [hip[0] - 18, g]], 1, -8);
    const k = smooth(win(t, BEAT.helpW[0], BEAT.helpW[0] + 0.45)); // eases out of the lift into the helping hand
    return { pose: k < 1 ? mixPose(motivationRaw(BEAT.helpW[0] - 0.001).pose, P, k) : P, glow: 1 };
  }
  // the ceiling comes down: PURPOSE steps under it and catches it, one knee down, and holds the way open
  const s = slabAt(t), u = smooth(win(t, BEAT.slab[0], BEAT.slab[1] + 0.15));
  const x = lerp(PIN4 - 60, HOLD_X - 34, u);
  const hipY = lerp(g - LEG + 4, g - 62, u) + 2 * Math.sin(t * 5.3);
  const hip: P2 = [x, hipY];
  const hands: P2[] = [[HOLD_X - 20, s.y + 16], [HOLD_X - 52, s.y + 18]];
  return { pose: pose(hip, -4, hands, [[x + 40, g], [x - 34, g - 2]], 1, -18), glow: 1, strain: 0.25 };
};

// ── the workers (grey, the same five in every hallway at frame 0) ──────────────────────────────────────────────────────
export const W0 = [170, 280, 560, 680, 820, 60] as const; // six in every hallway at frame 0
type Worker = { keys: K; z?: number; from?: number; until?: number; run?: number; huddle?: [number, number][] };
const off = X_EXIT + 220; // they leave the frame past the exit
// P4's five (W1..W5 by frame-0 order): they huddle low in the smoke behind MOTIVATION, shuffle up into a line behind PURPOSE
// once it frees the pinned man, then each gets through under the slab it holds (rightmost first) — on screen the whole time
const HUDDLE_AT: [number, number, number, number][] = [[820, 980, 1110, 1], [680, 910, 1050, 2], [560, 840, 990, 3], [280, 770, 930, 4], [60, 700, 870, 5]]; // [F0 x, spot, line, save #]
const LINE_UP: [number, number] = [33.6, 35.0];
export const SLAB_FAR = SLAB.x + SLAB.w / 2; // the held slab's far edge: a save counts only once a body is wholly past it
const CLEAR_X = SLAB_FAR + 70; // hip x when the trailing heel / hand has just cleared SLAB_FAR
const HUDDLE: Worker[] = HUDDLE_AT.map(([x0, spot, line, n], j) => {
  const at = BEAT.saves[n], go = Math.max(at - 3.0, BEAT.slab[1] + 0.2), stop = 3.2 + (spot - x0) / 140, up = LINE_UP[1] + 0.12 * j;
  return { keys: [[0, x0], [stop, spot], [LINE_UP[0] + 0.1 * j, spot], [up, line], [go, line], [at, CLEAR_X], [at + 1.4, CLEAR_X + 300], [at + 1.4 + (off - CLEAR_X - 300) / 230, off]] as K,
    huddle: [[stop + 0.3, LINE_UP[0] + 0.1 * j], [up + 0.3, go]] };
});
// lane-specific evacuation paths (the start is identical; what happens next follows the source)
const CROWD: Worker[][] = [
  // P1: W2 is the one the beam pins at 6.2 (MADNESS leaps him); the others run on out of frame
  [{ keys: [[0, 170], [16, 2500], [17.5, off]] }, { keys: [[0, 280], [14, 2400], [16, off]] }, { keys: [[0, 560], [BEAT.madPin - 0.05, 1150]], until: BEAT.madPin - 0.05 },
    { keys: [[0, 680], [13, 2600], [14.4, off]] }, { keys: [[0, 820], [12, 2600], [13.2, off]] }, { keys: [[0, 60], [16.5, 2500], [18, off]] }],
  // P2: W0 turns back when the ceiling caves in; W1 waits behind OBSESSION, follows MANIA through and is the one trapped at
  // the exit; W2 staggers on through the smoke and is pinned at 14.7; W3 / W4 get out ahead
  [{ keys: [[0, 170], [3.6, 590], [4.4, 600], [6.6, 120]] }, { keys: [[0, 280], [3.6, 690], [4.0, 730], [12.4, 730], [25.0, 2468]] },
    { keys: [[0, 560], [3.6, 1010], [6.0, 1180], [BEAT.obsPin - 0.05, 1300]], until: BEAT.obsPin - 0.05 }, { keys: [[0, 680], [12, 2600], [13.4, off]] }, { keys: [[0, 820], [11, 2600], [12.2, off]] },
    { keys: [[0, 60], [3.6, 470], [4.4, 480], [6.8, 20]] }],
  // P3: W2 runs just ahead of DISCIPLINE (the same pace) until the beam pins him at 17.5
  [{ keys: [[0, 170], [15, 2560], [16.4, off]] }, { keys: [[0, 280], [14, 2500], [15.4, off]] }, { keys: [[0, 560], [BEAT.disPin - 0.05, PIN3]], until: BEAT.disPin - 0.05 },
    { keys: [[0, 680], [12.5, 2600], [13.8, off]] }, { keys: [[0, 820], [11.5, 2600], [12.8, off]] }, { keys: [[0, 60], [15.5, 2560], [16.9, off]] }],
  // P4: W0 limps along behind MOTIVATION and is pinned beside it at 14.5 (save 1); the other five slow in the thick smoke and
  // huddle low behind MOTIVATION (on screen the whole time), then each gets through under the slab PURPOSE holds (saves 2–6)
  [{ keys: [[0, 170], [BEAT.motPin - 0.05, PIN4]], until: BEAT.motPin - 0.05 }, ...HUDDLE],
];
export const crowdAll = (k: number, i: number, t: number): Fig | null => crowdFig(k, i, t); // by identity (index), null once gone
function crowdFig(k: number, i: number, t: number): Fig | null {
  const g = G(k), w = CROWD[k][i];
  if (w.until !== undefined && t >= w.until) return null;
  const x = kf(w.keys, t), x2 = kf(w.keys, t + 0.02), v = (x2 - x) / 0.02;
  if (x > off - 1) return null;
  if (k === 1 && i === 1 && t >= 25.0) return null; // drawn as the trapped worker
  const dir: 1 | -1 = v < -1 ? -1 : 1, moving = Math.abs(v) > 3;
  const under = k === 3 && t > BEAT.slab[1] && Math.abs(x - SLAB.x) < 200; // ducking under the held slab
  let p = moving ? runPose(x, dir, g, under ? 38 : 10, under ? 84 : Math.abs(v) > 90 ? 100 : 72, 26, under ? 20 : -4 + (k === 1 && i === 2 && t > 6 ? 24 : 0), 18, 5) : stand(x, g, dir, 10, -6, 10 + 6 * Math.sin(t * 5 + i));
  if (w.huddle) { // crouched low in the smoke, head down, arm over the head, swaying; eased in and out
    const h = Math.max(...w.huddle.map(([a, b]) => smooth(Math.min(1, win(t, a - 0.5, a), 1 - win(t, b, b + 0.5)))));
    if (h > 0) {
      const sway = 4 * Math.sin(t * 2.1 + i);
      p = mixPose(p, crouch(x + sway * 0.3, g, 1, 0.95, 34 + sway), h);
    }
  }
  return { pose: p, z: w.huddle ? -58 + (i % 2) * 8 : -46 + (i % 2) * 12 };
};
export const crowd = (k: number, t: number): Fig[] => CROWD[k].map((_, i) => crowdFig(k, i, t)).filter((f): f is Fig => !!f);
// the pinned worker of each hallway: under its beam, then (P3 / P4) helped up; P3 rides DISCIPLINE's back; P4 runs off under the slab
export const pinnedWorker = (k: number, t: number): Fig => {
  const g = G(k), b = BEAMS.find((q) => q.k === k && q.t1 === (k === 0 ? BEAT.madPin : k === 1 ? BEAT.obsPin : k === 2 ? BEAT.disPin : BEAT.motPin))!;
  const w = CROWD[k][k === 3 ? 0 : 2];
  if (t < b.t1 - 0.05) return { pose: stand(0, g, 1), hide: true };
  const x0 = kf(w.keys, b.t1 - 0.05);
  const fall = smooth(win(t, b.t1 - 0.05, b.t1 + 0.35));
  const down = prone(x0 + 20, g, 1, 0.4, 0, -20);
  const reach = k === 3 ? bump(t, BEAT.plea - 0.2, BEAT.plea + 1.2) : 0;
  const lying = reach > 0 ? pose([x0 + 20, g - 13], 86, [[x0 + 20 + 90, g - 30 - 50 * reach], [x0 + 20 + 50, g - 3]], [[x0 + 20 - 88, g - 4], [x0 + 20 - 92, g - 4]], 1, -30 - 30 * reach) : down;
  const z = k === 0 ? 0 : -30;
  if (k <= 1 || (k === 2 && t < BEAT.lever[1] - 0.2) || (k === 3 && t < BEAT.liftOff[1] - 0.2)) {
    return { pose: fall < 1 ? mixPose(runPose(x0, 1, g, 10, 90, 26), down, fall) : lying, z };
  }
  if (k === 2) { // slides out, is helped up, rides DISCIPLINE's back, is set down outside and sits
    if (t < BEAT.helpUp[0]) { const u = smooth(win(t, BEAT.lever[1] - 0.2, BEAT.helpUp[0])); return { pose: prone(lerp(x0 + 20, x0 - 10, u), g, 1, 0.4, 0, -20 + 10 * u), z }; }
    if (t < BEAT.onBack[0]) {
      const u = smooth(win(t, BEAT.helpUp[0], BEAT.helpUp[1]));
      const KN: Tg = { hip: [x0 - 10, g - 13], torso: 86, hands: [[x0 + 46, g - 2], [x0 + 32, g - 3]], feet: [[x0 - 98, g - 4], [x0 - 102, g - 4]], head: -10 };
      const UP: Tg = { hip: [x0 - 30, g - LEG + 6], torso: 10, hands: [[x0 - 46, g - 100], [x0 - 20, g - 96]], feet: [[x0 - 18, g], [x0 - 44, g]], head: 6 };
      return { pose: tgPose(KN, UP, u), z };
    }
    if (t < BEAT.carry[0]) { const u = smooth(win(t, BEAT.onBack[0] + 0.3, BEAT.onBack[1])); return { pose: mixPose(stand(x0 - 30, g, 1, 10, 6), carryPose(BEAT.carry[0]).worker, u), z: lerp(-30, -20, u) }; }
    if (t < BEAT.setDown[0]) return { pose: carryPose(t).worker, z: -20 };
    const sitX = X_EXIT + 150;
    const SIT: Tg = { hip: [sitX, g - 20], torso: 14, hands: [[sitX - 14, g - 4], [sitX + 22, g - 30]], feet: [[sitX + 66, g], [sitX + 58, g - 10]], head: 6 };
    const u = smooth(win(t, BEAT.setDown[0], BEAT.setDown[1]));
    return { pose: u < 1 ? mixPose(carryPose(BEAT.setDown[0]).worker, tgPose(SIT, SIT, 0), u) : tgPose(SIT, SIT, 0), z: -20 };
  }
  // k === 3: helped up by PURPOSE, waved on, ducks as the slab comes down, then gets through under it (save #1)
  if (t < BEAT.helpW[0]) return { pose: prone(x0 + 20, g, 1, 0.4, 0, -10), z };
  if (t < BEAT.waveOn) {
    const u = smooth(win(t, BEAT.helpW[0], BEAT.helpW[1]));
    const KN: Tg = { hip: [x0 + 20, g - 13], torso: 86, hands: [[x0 + 76, g - 2], [x0 + 62, g - 3]], feet: [[x0 - 68, g - 4], [x0 - 72, g - 4]], head: -10 };
    const UP: Tg = { hip: [x0 + 30, g - LEG + 6], torso: 8, hands: [[x0 + 44, g - 98], [x0 + 18, g - 96]], feet: [[x0 + 44, g], [x0 + 20, g]], head: 4 };
    return { pose: tgPose(KN, UP, u), z };
  }
  const keys: K = [[BEAT.waveOn, x0 + 30], [BEAT.slab[0], x0 + 66], [BEAT.slab[1] + 0.2, x0 + 70], [BEAT.saves[0], CLEAR_X], [BEAT.saves[0] + 1.4, CLEAR_X + 300], [BEAT.saves[0] + 1.4 + (off - CLEAR_X - 300) / 230, off]];
  const x = kf(keys, t);
  if (x > off - 1) return { pose: stand(0, g, 1), hide: true };
  if (t > BEAT.slab[0] && t < BEAT.slab[1] + 0.2) return { pose: crouch(x, g, 1, 0.7, -20), z: -40 };
  const under = Math.abs(x - SLAB.x) < 170;
  return { pose: runPose(x, 1, g, under ? 38 : 16, under ? 70 : 84, 18, under ? 20 : 0, 12, 3), z: -40 };
};
// the worker trapped behind the caved-in doorway in P2 (W1 of that hallway): waves, then sinks back against the rubble
export const trappedWorker = (t: number): Fig => {
  const g = G(1), x = RUBBLE.x0 - 40;
  if (t < 25.0) return { pose: stand(0, g, 1), hide: true };
  if (t < BEAT.cavein[1]) { const u = smooth(win(t, 25.0, BEAT.cavein[1])); return { pose: mixPose(runPose(kf([[24.9, 2440], [25.0, 2468]], Math.min(t, 25.0)), 1, g, 10, 90, 26), stand(x, g, 1, -10, -20, 20), u), z: -30 }; }
  const wave = t < BEAT.turnAway[1] + 1.5 ? 1 : 0.4;
  const hip: P2 = [x, g - LEG + 4];
  const sh = shoulderOf(hip, -4, 1, S);
  return { pose: pose(hip, -4, [[sh[0] + 16 + 10 * Math.sin(t * 9) * wave, sh[1] - 50 - 8 * Math.sin(t * 9) * wave], [sh[0] + 10, sh[1] + 40]], [[x + 14, g], [x - 12, g]], 1, -16), z: -30 };
};

// ── continuity: a phase change in any figure never pops ─────────────────────────────────────────────────────────────
const CUT_BLEND = 0.18, CUT_STEP = 1 / 120, CUT_PX = 16;
const jointsOf = (p: Pose) => { const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; };
const cutsOf = (raw: (t: number) => Fig) => {
  const cuts: number[] = [];
  let prev: number[][] | null = null, last = 0;
  for (let i = 0; i * CUT_STEP <= END; i++) {
    const t = i * CUT_STEP, fig = raw(t);
    if (fig.hide) { prev = null; continue; }
    const cur = jointsOf(fig.pose);
    const m = prev ? Math.max(...cur.map((q, n) => Math.hypot(q[0] - prev![n][0], q[1] - prev![n][1]))) : 0;
    if (m > CUT_PX && m > 3 * last) cuts.push(t - CUT_STEP);
    prev = cur; last = m;
  }
  return cuts;
};
const continuous = (raw: (t: number) => Fig) => {
  let cuts: number[] | null = null;
  return (t: number): Fig => {
    cuts ??= cutsOf(raw);
    const fig = raw(t);
    if (fig.hide) return fig;
    let b = -1;
    for (const c of cuts) if (c <= t && t < c + CUT_BLEND) b = c;
    if (b < 0) return fig;
    const before = raw(b - 0.002);
    if (before.hide) return fig;
    return { ...fig, pose: mixPose(before.pose, fig.pose, smooth((t - b) / CUT_BLEND)) };
  };
};
export const madness = continuous(madnessRaw), obsession = continuous(obsessionRaw), discipline = continuous(disciplineRaw), motivation = continuous(motivationRaw);
export const FIGS = [madness, obsession, discipline, motivation] as const;
export const PINNED = [0, 1, 2, 3].map((k) => continuous((t) => pinnedWorker(k, t)));
export const TRAPPED = continuous(trappedWorker);

// ── the per-hallway camera: follows its runner sideways (box-filtered over 0.6 s, so starts and stops ease) ─────────────
const leadX = (k: number, t: number) => joints(FIGS[k](t).pose).hip[0];
const camTarget = (k: number, t: number) => clamp(leadX(k, Math.max(0, t)) - SCREEN_RUN, 0, CAM_MAX);
const camCache = new Map<string, number>();
export const camX = (k: number, t: number) => {
  const key = `${k}:${Math.round(t * 600)}`;
  const hit = camCache.get(key);
  if (hit !== undefined) return hit;
  let s = 0;
  for (let i = 0; i < 12; i++) s += camTarget(k, t - (i * 0.6) / 11);
  const v = s / 12;
  if (camCache.size > 40000) camCache.clear();
  camCache.set(key, v);
  return v;
};

// ── names, colours, tags ───────────────────────────────────────────────────────────────────────────────────────────────
export const labelOf = (k: number, t: number) => (k === 1 ? (t >= BEAT.mania && t < BEAT.obsBack ? "MANIA" : "OBSESSION") : k === 3 ? (t >= BEAT.purpose ? "PURPOSE" : "MOTIVATION") : NAMES[k][0]);
export const CHANGES: [number, number][] = [[1, BEAT.mania], [3, BEAT.purpose], [1, BEAT.obsBack]];
export const laneColour = (k: number, t: number) => {
  if (k === 1) return t >= BEAT.mania && t < BEAT.obsBack ? MANIA_C : COLORS[1];
  if (k === 3) {
    if (t >= BEAT.purpose) return PURPOSE_C;
    const grey = smooth(win(t, BEAT.sit[0] + 0.2, BEAT.sit[1] + 0.6)) * (1 - smooth(win(t, BEAT.colour[0], BEAT.colour[1])));
    const a = COLORS[3].split(",").map(Number), b = GREY_C.split(",").map(Number);
    return a.map((v, i) => Math.round(lerp(v, b[i], grey))).join(", ");
  }
  return COLORS[k];
};
// PURPOSE's six, by identity: the pinned man + the five P4 workers (stable indexes into crowd(3, t) before anyone leaves)
const trailX = (f: Fig) => { const j = joints(f.pose); return Math.min(j.head[0], j.sh[0], j.hip[0], j.aF.e[0], j.aF.h[0], j.aB.e[0], j.aB.h[0], j.lF.k[0], j.lF.ft[0], j.lB.k[0], j.lB.ft[0]) - 8; };
let saveCache: number[] | null = null;
/** the frame each of the six is wholly past the slab's far edge: the counter, its ring and its click all use these */
export const saveTimes = (): number[] => (saveCache ??= (() => {
  const out: number[] = [], done = new Set<number>();
  for (let f = Math.round(BEAT.slab[1] * 60); f <= Math.round(END * 60) && done.size < 6; f++) {
    const t = f / 60;
    [PINNED[3](t), ...[1, 2, 3, 4, 5].map((i) => crowdFig(3, i, t))].forEach((q, id) => {
      if (!done.has(id) && q && !q.hide && trailX(q) >= SLAB_FAR) { done.add(id); out.push(f / 60); }
    });
  }
  return out.sort((a, b) => a - b);
})());
export const savedAt = (t: number) => saveTimes().filter((s) => t >= s - 1e-9).length;
// the tag beside each label: the finish rank (on crossing) or the running saved count — never one combined scoreboard
export const tagOf = (k: number, t: number): string | undefined => {
  if (k === 0 && t >= BEAT.madOut + 0.1) return "2ND";
  if (k === 1 && t >= BEAT.maniaOut + 0.1) return "1ST";
  if (k === 2 && t >= BEAT.disOut + 0.1) return "3RD · 1 SAVED";
  if (k === 3 && savedAt(t) > 0) return `${savedAt(t)} SAVED`;
  return undefined;
};
const tagStart = (k: number, t: number) => (k === 0 ? BEAT.madOut + 0.1 : k === 1 ? BEAT.maniaOut + 0.1 : k === 2 ? BEAT.disOut + 0.1 : saveTimes()[Math.max(0, savedAt(t) - 1)]);

// ── flat overlays: lane frames, labels + tags, the HUD ─────────────────────────────────────────────────────────────────
const LABEL = 30;
const Label: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const top = PANEL_TOP[k], name = labelOf(k, t), c = laneColour(k, t);
  const change = CHANGES.filter(([kk]) => kk === k).map(([, at]) => at).find((at) => t >= at - 0.05 && t < at + 0.6);
  const pulse = change !== undefined ? bump(t, change - 0.05, change + 0.6) : 0;
  const hero = k === 2 || (k === 3 && t >= BEAT.purpose);
  const w = measure(name, LABEL) + 30, x = 110, y = top + 10, s = 1 + 0.14 * pulse;
  const tag = tagOf(k, t);
  const tw = tag ? measure(tag, 26) + 26 : 0, tx = x + w + 12, age = tag ? (t - tagStart(k, t)) * TICK : 0, ts = 0.82 + 0.18 * Math.min(1, pop(age));
  return (
    <g fontFamily={sans} fontWeight={800}>
      <g transform={`translate(${P1(x)} ${P1(y + 21)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-x)} ${P1(-(y + 21))})`}>
        <rect x={x} y={y} width={P1(w)} height={42} rx={12} fill="rgba(5,6,10,0.84)" stroke={`rgba(${c},0.92)`} strokeWidth={hero ? 3.5 : 2.5}
          style={pulse > 0.05 || hero ? { filter: `drop-shadow(0 0 ${P1(5 + 10 * pulse)}px rgba(${c},0.9))` } : undefined} />
        <text x={P1(x + w / 2)} y={y + 31} textAnchor="middle" fontSize={LABEL} fill={`rgb(${c})`} letterSpacing={1.5}>{name}</text>
      </g>
      {tag && (
        <g transform={`translate(${P1(tx + tw / 2)} ${y + 21}) scale(${P1(ts * 1000) / 1000})`}>
          <rect x={P1(-tw / 2)} y={-19} width={P1(tw)} height={38} rx={10} fill="rgba(5,6,10,0.88)" stroke={`rgb(${k === 3 || k === 2 ? "250, 204, 21" : "226, 232, 240"})`} strokeWidth={3} />
          <text x={0} y={9} textAnchor="middle" fontSize={26} fill={`rgb(${k === 3 || k === 2 ? "250, 204, 21" : "226, 232, 240"})`} letterSpacing={1}>{tag}</text>
        </g>
      )}
    </g>
  );
};
const Frames: React.FC = () => (
  <g>{PANEL_TOP.map((y) => <rect key={y} x={14} y={y + 1} width={1052} height={PANEL_H - 2} rx={4} fill="none" stroke="#7A5A3A" strokeWidth={3} opacity={0.9} />)}</g>
);
export const SCENE_3D = "race/fire-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f);
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <Frames />
        {[0, 1, 2, 3].map((k) => <Label key={k} k={k} t={t} />)}
        <Hud t={t} />
      </svg>
    </>
  );
};

// ── the HUD (Zone A, y 220–360, x 100–880): the 2-line bet, then the one-line prompt ─────────────────────────────────────
const fit = (text: string, size: number, min: number, w = 760) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  if (t >= BEAT.prompt) {
    const age = (t - BEAT.prompt) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 64, 44);
    return (
      <g fontFamily={sans} fontWeight={800}>
        <rect x={110} y={226} width={780} height={120} rx={24} fill="rgba(4,5,8,0.82)" stroke="rgba(251,146,60,0.9)" strokeWidth={3} />
        <text x={490} y={308} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
          transform={`translate(490 286) scale(${P1(s * 1000) / 1000}) translate(-490 -286)`} style={shadow}>{PROMPT}</text>
      </g>
    );
  }
  const s0 = fit(BET[0], 60, 40), s1 = fit(BET[1], 60, 40);
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={110} y={222} width={780} height={134} rx={22} fill="rgba(4,5,8,0.72)" />
      <text x={490} y={282} textAnchor="middle" fontSize={s0} fill="#F4F4F6" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" style={shadow} letterSpacing={1}>{BET[0]}</text>
      <text x={490} y={342} textAnchor="middle" fontSize={s1} fill="#FB923C" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" style={shadow} letterSpacing={1}>{BET[1]}</text>
    </g>
  );
};

// the Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.06, 3.46], [3.86, 6.16], [6.47, 8.64], [8.95, 11.27], [11.58, 13.7], [14.55, 16.72], [17.03, 18.78], [19.09, 21.41], [21.72, 23.91], [24.55, 26.17], [26.48, 28.49], [28.8, 30.92], [32.25, 34.26], [34.57, 37.05], [37.36, 38.9], [39.21, 40.93], [41.24, 43.15], [43.46, 46.23], [46.54, 48.66], [49.1, 50.98]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const fire: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("deep-hit", 0.0, 0.3),
    q("crash", BEAT.wall[1], 0.4), q("deep-hit", BEAT.wall[1], 0.3), // the ceiling caves in ahead of OBSESSION
    q("crash", BEAT.madPin, 0.32), q("air-whoosh", BEAT.leap[0], 0.28), q("tap", BEAT.leap[1], 0.22), // beam · MADNESS leaps
    q("soft-pop", BEAT.sit[1], 0.18), // MOTIVATION sits, grey
    q("sub-drop", BEAT.dark[0], 0.35), q("chime", BEAT.mania, 0.28), q("crash", BEAT.smash[0] + 0.15, 0.45), // MANIA
    q("crash", BEAT.motPin, 0.32), q("crash", BEAT.obsPin, 0.26), // beams in P4 / P2
    q("chime", BEAT.colour[0], 0.22), // MOTIVATION's colour comes back
    q("crash", BEAT.madHit[0] + 0.05, 0.38), q("deep-hit", BEAT.madHit[0] + 0.05, 0.28), // MADNESS knocked flat
    q("crash", BEAT.disPin, 0.34), q("clank", BEAT.plank[1], 0.25), q("clank", BEAT.lever[0] + 0.4, 0.28), q("rep", BEAT.lever[1] - 0.3, 0.25), // lever
    q("chime", BEAT.maniaOut + 0.1, 0.3), q("crash", BEAT.cavein[0], 0.45), q("deep-hit", BEAT.cavein[0], 0.32), // MANIA out · the doorway caves in
    q("whoosh", BEAT.onBack[1], 0.2),
    q("tap", 29.2, 0.15), q("tap", 33.0, 0.15), q("tap", 36.1, 0.15), // MANIA tearing at the rubble
    q("air-whoosh", BEAT.glow[0], 0.3), q("sub-drop", BEAT.purpose - 0.05, 0.4), q("chime", BEAT.purpose, 0.35), q("crash", BEAT.liftOff[1], 0.35), // PURPOSE
    q("crash", BEAT.slab[1], 0.45), q("deep-hit", BEAT.slab[1], 0.35), // the slab caught
    q("chime", BEAT.madOut + 0.1, 0.26), // MADNESS out
    ...saveTimes().map((s) => q("soft-pop", s, 0.24)), // each one through under the slab
    q("sub-drop", BEAT.obsBack, 0.3),
    q("chime", BEAT.disOut + 0.1, 0.32), // DISCIPLINE out with him
    q("soft-pop", BEAT.prompt, 0.25),
  ],
};
