import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { noise2D } from "@remotion/noise";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { measure, pop, useTick } from "./fx";
import { shoulderOf, solvePose, type P2 } from "./ik";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// cave (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Who Escapes the Cave?", Ap66pvG1avI,
// 59.693 s; Gemini Dec 13 10:50 AM / 11:26 AM PKT clearance + Codex Dec 13 11:05 AM brief + Codex 11:34 AM decoded-frame
// corrections; owner standing lock Dec 13 10:27 AM: equal starting rules and an earned win). Original CoachFlow art, sound and
// wording. Four stacked cave passages, top to bottom MOTIVATION → DETERMINATION · DISCIPLINE · EGO → OBSESSION · INSTINCT →
// ULTRA INSTINCT, every one with the SAME set from frame 0: rock floor, the same narrow crack at x 430 (it opens into the
// passage below), the same dark exit tunnel at the far right with the same faint line of daylight at its end. One visible
// rule for every lane: an exit lights up when someone reaches it. No boulder, no tool, no shortcut (Codex 11:34: no invented
// "one person can't open it" rule — the teamwork earns the outcome by rescuing the downed partner).
//    0.0   all four mid-stride · 6.3 MOTIVATION trips at the crack, falls, sits · 9.0 gets back up · 12.4 DETERMINATION,
//          keeps walking toward its own exit · EGO charges ahead alone in bursts · 22.45 EGO → OBSESSION (the crown falls)
//   26.6   OBSESSION reaches its exit first: it lights (FOUND THE EXIT) — and it turns round and guards it instead of leaving
//   29.2   a shadow rises ahead of INSTINCT · 31.4 ULTRA INSTINCT · 32.5 it lunges, he leaps it · 33.3 the fight brings the
//          tunnel roof down: rubble seals HIS exit (the consequence of the fight, not a rigged lane)
//   38.2   a shadow rises behind DISCIPLINE (still searching mid-passage) · 39.05 shoves it down · 39.45 DETERMINATION, a few
//          steps from its own exit, hears it, turns back: WENT TO HELP · 41.0 drops through the crack into DISCIPLINE's passage
//   42.3   faces the shadow while DISCIPLINE is down; the shadow recoils and sinks · 44.5 DISCIPLINE is up on its own
//   44.9   they walk to DISCIPLINE's exit together · 47.8 it lights, they walk out: OUT TOGETHER
//   48.6   ULTRA INSTINCT gives up on the rubble: NO EXIT HERE · 51.5 climbs UP through the crack into OBSESSION's passage:
//          LEFT HIS PASSAGE · 55.9 the two clash beside the lit opening (a bright / dark burst, no contact injury) · both still
//          inside, OBSESSION upright beside its exit · 60.5 "WHO WOULD YOU HELP?"
// Full 3D (owner rule): the scene is the baked layer drawn by the isolated R&D bench (Cave3D.tsx) from the pose functions
// below; this file keeps the choreography + the flat overlays (lane labels, status tags, HUD). One fixed 1× wide: no zoom, no
// cuts. Hero contrast (project rule): DISCIPLINE bright off-white with a cyan rim + headband, one calm tempo; DETERMINATION
// (after 12.4 s) bright warm-white with an orange flame rim; every other figure a dark body with a harsh coloured rim; the
// shadow a faceless black silhouette. No injury anywhere: the shadow shoves, DISCIPLINE falls and gets up.
export const END = 62.05;
export const PANEL_TOP = [430, 761, 1092, 1423] as const;
export const PANEL_H = 315, FLOOR = 285, CEIL = 22, S = 0.6;
export const G = (k: number) => PANEL_TOP[k] + FLOOR; // the floor line of passage k (screen y)
export const CRACK_X = 430, CRACK_W = 36; // the floor crack in every passage (x 412–448)
export const MOUTH_X = 830, MOUTH_H = 205; // the exit tunnel: from x 830 rightwards, floor to floor − 205
export const RUBBLE_X = 742; // the left face of the rubble that seals INSTINCT's tunnel after the fight
export const NAMES = [["MOTIVATION", "DETERMINATION"], ["DISCIPLINE", "DISCIPLINE"], ["EGO", "OBSESSION"], ["INSTINCT", "ULTRA INSTINCT"]] as const;
export const COLORS = ["250, 204, 21", "56, 189, 248", "239, 68, 68", "45, 212, 191"] as const; // the start colours
export const COLORS2 = ["251, 146, 60", "56, 189, 248", "236, 72, 153", "226, 232, 240"] as const; // after the change
export const BEAT = {
  trip: 6.3, fallen: 6.75, rise: [9.0, 11.0] as [number, number], ignite: [12.0, 12.4] as [number, number], detWalk: 12.6,
  egoTf: 22.45, crown: [22.5, 23.1] as [number, number], found: 26.6, foundTag: 27.2,
  sh4: [29.2, 29.8] as [number, number], crouch: 29.6, ui: 31.4, lunge: [32.5, 33.0] as [number, number], sh4Gone: [33.0, 33.6] as [number, number],
  collapse: [33.3, 34.1] as [number, number],
  disTurn: 37.6, sh2: [38.2, 38.7] as [number, number], glide: [38.7, 39.0] as [number, number], shove: 39.05, fall: [39.1, 39.6] as [number, number],
  hear: 39.45, help: 39.8, run: [39.7, 40.5] as [number, number], drop: [40.65, 41.3] as [number, number], flare: [42.3, 42.7] as [number, number],
  sh2Gone: [42.8, 43.5] as [number, number], detStep: [43.0, 43.8] as [number, number], disRise: [43.5, 44.5] as [number, number],
  turnOut: [44.5, 44.9] as [number, number], walkOut: [44.9, 47.9] as [number, number], flash: [47.8, 48.2] as [number, number],
  fade: [48.0, 48.6] as [number, number], outTag: 48.2,
  uiPush: [35.8, 48.6] as [number, number], uiBack: [48.6, 49.0] as [number, number], noExit: 49.6, uiTurn: [50.3, 50.7] as [number, number],
  uiWalk: [50.7, 51.5] as [number, number], climb: [51.5, 52.4] as [number, number], leftTag: 52.0, uiFace: [52.4, 52.7] as [number, number],
  approach: [52.7, 54.8] as [number, number], square: [54.8, 55.6] as [number, number], clash: 55.9, recoil: [55.95, 56.6] as [number, number],
  prompt: 60.5,
};
// the three name changes: the label swaps (with a pulse) before Adam says the new name (Codex: never announce a rename early)
export const CHANGE_AT = [BEAT.ignite[1], -1, BEAT.egoTf, BEAT.ui] as const;
export const PROMPT = "WHO WOULD YOU HELP?", BET: [string, string] = ["WHO GETS OUT", "OF THE DARK?"];

const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
export const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));
type K = [number, number][];
const kf = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, (t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
};

// ── the exits: identical in every passage; one lights up only when someone reaches it ─────────────────────────────────────
export const exitLight = (k: number, t: number) =>
  k === 1 ? smooth(win(t, BEAT.flash[0], BEAT.flash[1])) : k === 2 ? 0.75 * smooth(win(t, BEAT.found, BEAT.found + 0.8)) : 0;
// the rubble that the fight in passage 4 brings down over its own tunnel (0 = still in the roof, 1 = settled)
export const rubbleOf = (t: number) => smooth(win(t, BEAT.collapse[0], BEAT.collapse[1]));

// ── pose helpers (the shared IK rig) ───────────────────────────────────────────────────────────────────────────────────
const LEG = (80 + 76) * S; // thigh + shin
const pose = (hip: P2, torso: number, hands: P2[], feet: P2[], facing: 1 | -1, head = 0): Pose => solvePose(S, hip, torso, hands, feet, facing, head);
// distance-driven walk: no skating — each foot is planted while the body passes over it, then swings one stride ahead; a
// planted foot never lands in the crack (it plants on the nearer lip instead)
const STRIDE = 70;
const offCrack = (fx: number) => (Math.abs(fx - CRACK_X) < CRACK_W / 2 + 8 ? CRACK_X + Math.sign(fx - CRACK_X || 1) * (CRACK_W / 2 + 8) : fx);
const XREF = 2000; // leftward walks measure their stride phase from x 2000, so a planted foot never slides
const distOf = (x: number, dir: number) => (dir > 0 ? x : XREF - x);
const feetOf = (x: number, dir: number, g: number, stride = STRIDE, lift = 14): P2[] => {
  const d = distOf(x, dir);
  return [0, 1].map((i) => {
    const p = d / stride + i * 0.5, n = Math.floor(p), u = p - n;
    const sw = u < 0.5 ? 0 : smooth((u - 0.5) / 0.5);
    const dd = (n + sw) * stride + (0.25 - 0.5 * i) * stride, fx = dir > 0 ? dd : XREF - dd;
    return [u < 0.5 ? offCrack(fx) : fx, g - lift * Math.sin(Math.PI * (u < 0.5 ? 0 : (u - 0.5) / 0.5))];
  });
};
export const walkPose = (x: number, dir: 1 | -1, g: number, torso = 6, stride = STRIDE, armSwing = 18, head = 0): Pose => {
  const d = distOf(x, dir), ph = (d / stride) * 2 * Math.PI;
  const hip: P2 = [x, g - LEG + 6 + 3 * Math.abs(Math.sin(ph))];
  const sh = shoulderOf(hip, torso, dir, S);
  const hands: P2[] = [[sh[0] + dir * armSwing * Math.sin(ph), sh[1] + 66], [sh[0] - dir * armSwing * Math.sin(ph), sh[1] + 66]];
  return pose(hip, torso, hands, feetOf(x, dir, g, stride), dir, head);
};
const stand = (x: number, g: number, dir: 1 | -1, torso = 0, head = 0, armsOut = 0): Pose => {
  const hip: P2 = [x, g - LEG + 4];
  const sh = shoulderOf(hip, torso, dir, S);
  return pose(hip, torso, [[sh[0] + dir * (8 + armsOut), sh[1] + 68 - armsOut * 0.6], [sh[0] - dir * (6 + armsOut * 0.5), sh[1] + 68 - armsOut * 0.4]], [[x + dir * 14, g], [x - dir * 12, g]], dir, head);
};
// both palms on a rock face at x `face` (INSTINCT on its rubble); `heave` 0–1 drives the shove (hip forward, torso lower)
const PUSH_HIP = 668;
export const handOnFace = (k: number, dy: number, dx = 0): P2 => [RUBBLE_X + dx, G(k) - dy];
const pushTg = (k: number, t: number, heave: number, trem = 0, hipX = PUSH_HIP, low = 0) => {
  const g = G(k), j = trem ? (a: number) => trem * Math.sin(t * 47 + a) : () => 0;
  const give = 2 * heave; // the rubble gives a hair under a shove, then settles back: it never clears
  const hip: P2 = [hipX + 10 * heave + j(1), g - LEG + 16 + 10 * heave + 26 * low];
  const hands: P2[] = [handOnFace(k, 112 - 34 * low + j(2), give), handOnFace(k, 92 - 34 * low + j(3), give)];
  return { hip, torso: 34 + 14 * heave + 16 * low + j(4), hands, feet: [[hip[0] - 8, g], [hip[0] - 52 - 10 * heave, g]] as P2[], head: -10 };
};
const pushPose = (k: number, t: number, heave: number, trem = 0, hipX = PUSH_HIP, low = 0): Pose => {
  const a = pushTg(k, t, heave, trem, hipX, low);
  return pose(a.hip, a.torso, a.hands, a.feet, 1, a.head);
};
const crouch = (x: number, g: number, dir: 1 | -1, k: number, head = -6): Pose => {
  const hip: P2 = [x, g - LEG + 4 + 34 * k];
  const sh = shoulderOf(hip, 18 * k, dir, S);
  return pose(hip, 18 * k, [[sh[0] + dir * (14 + 26 * k), sh[1] + 50 - 20 * k], [sh[0] + dir * (4 + 10 * k), sh[1] + 58]], [[x + dir * (16 + 14 * k), g], [x - dir * (18 + 16 * k), g]], dir, head);
};
// kneels to check the floor ahead with one palm (k 0 → 1 → 0 over the window)
const kneelCheck = (x: number, g: number, dir: 1 | -1, k: number): Pose =>
  pose([x, g - LEG + 4 + 44 * k], 20 + 30 * k, [[x + dir * (30 + 28 * k), lerp(g - 70, g - 3, k)], [x + dir * 16, lerp(g - 64, g - 30, k)]], [[x + dir * 26, g], [x - dir * 30, g]], dir, 16 * k);
// feels along the passage wall at head height, looking up and around
const feelWall = (x: number, g: number, dir: 1 | -1, u: number): Pose => {
  const hip: P2 = [x, g - LEG + 4];
  const sh = shoulderOf(hip, -2, dir, S);
  return pose(hip, -2, [[sh[0] + dir * lerp(40, 64, Math.sin(Math.PI * u)), sh[1] - 40 - 24 * Math.sin(2 * Math.PI * u)], [sh[0] - dir * 4, sh[1] + 64]], [[x + dir * 14, g], [x - dir * 14, g]], dir, -30 + 20 * Math.sin(2 * Math.PI * u));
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

// a blend through the IK targets (hip, lean, hands, feet), so feet stay on the floor and knees never dip through it
type Tg = { hip: P2; torso: number; hands: P2[]; feet: P2[]; head?: number };
const lp = (a: P2, b: P2, u: number): P2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const tgPose = (a: Tg, b: Tg, u: number, dir: 1 | -1 = 1): Pose => pose(lp(a.hip, b.hip, u), lerp(a.torso, b.torso, u), [lp(a.hands[0], b.hands[0], u), lp(a.hands[1], b.hands[1], u)], [lp(a.feet[0], b.feet[0], u), lp(a.feet[1], b.feet[1], u)], dir, lerp(a.head ?? 0, b.head ?? 0, u));

export type Fig = { pose: Pose; dim?: number; hide?: boolean; strain?: number; rage?: number; flame?: number; ground?: number; z?: number; lane?: number };

// ── P1 MOTIVATION → DETERMINATION ───────────────────────────────────────────────────────────────────────────────────────
const motX: K = [[0, 140], [BEAT.trip, 418]];
// DETERMINATION keeps moving toward its own exit — short checks on the way — and is a few steps short of it at 39.45
const detX: K = [[BEAT.detWalk, 500], [17.0, 580], [19.4, 580], [24.0, 650], [26.4, 650], [31.5, 720], [33.8, 720], [BEAT.hear, 768]];
const detStopped = (t: number) => (t > 17.0 && t < 19.4) || (t > 24.0 && t < 26.4) || (t > 31.5 && t < 33.8);
const DET_STOP = 768;
const motivationRaw = (t: number): Fig => {
  const g = G(0);
  if (t < BEAT.trip) return { pose: walkPose(kf(motX, t), 1, g, 8, 74, 22), ground: g };
  if (t < BEAT.fallen) { // the foot catches the crack's lip: pitches forward over it onto hands and knees
    const u = smooth(win(t, BEAT.trip, BEAT.fallen));
    const hip: P2 = [lerp(418, 500, u), lerp(g - LEG + 6, g - 50, u)];
    const sh = shoulderOf(hip, lerp(10, 74, u), 1, S);
    const hands: P2[] = [[lerp(sh[0] + 30, 552, u), lerp(sh[1] + 40, g, u)], [lerp(sh[0] + 20, 538, u), lerp(sh[1] + 50, g, u)]];
    return { pose: pose(hip, lerp(10, 74, u), hands, [[lerp(452, 470, u), g - 2], [lerp(400, 458, u), g - 6 * (1 - u)]], 1, -10), ground: g };
  }
  // fall → sit → kneel → stand, blended through IK targets (feet and hands stay on the floor)
  const KN: Tg = { hip: [500, g - 50], torso: 74, hands: [[552, g], [538, g]], feet: [[470, g - 2], [458, g]], head: -10 };
  const SIT: Tg = { hip: [495, g - 22], torso: 34, hands: [[540, g - 2], [530, g - 2]], feet: [[547, g], [539, g]], head: 30 };
  const KNEEL: Tg = { hip: [500, g - 52], torso: 20, hands: [[540, g - 62], [528, g - 2]], feet: [[532, g], [478, g]], head: -6 };
  const UP: Tg = { hip: [500, g - LEG + 4], torso: 4, hands: [[512, g - 98], [494, g - 98]], feet: [[514, g], [488, g]], head: -4 };
  if (t < BEAT.rise[0]) { // sits back on the far lip, head down
    const u = smooth(win(t, BEAT.fallen, 7.3));
    return { pose: tgPose(KN, { ...SIT, head: 30 + 4 * Math.sin(t * 2) * u }, u), ground: g, dim: 0.75 };
  }
  if (t < BEAT.rise[1]) { // pushes up: sit → one knee → stands
    const u = win(t, BEAT.rise[0], BEAT.rise[1]);
    const p = u < 0.45 ? tgPose({ ...SIT, head: 30 + 4 * Math.sin(BEAT.rise[0] * 2) }, KNEEL, smooth(u / 0.45)) : mixPose(tgPose(KNEEL, UP, smooth((u - 0.45) / 0.55)), stand(500, g, 1, 4, -4), smooth((u - 0.45) / 0.55) ** 3);
    return { pose: p, ground: g, dim: lerp(0.75, 1, u) };
  }
  if (t < BEAT.detWalk) { // dusts off, stands tall as the flame catches
    const k = smooth(win(t, BEAT.ignite[0], BEAT.ignite[1]));
    const dust = t < BEAT.ignite[0] ? 10 * Math.sin((t - BEAT.rise[1]) * 18) : 0;
    const p = stand(500, g, 1, 2 - 6 * k, -4 - 6 * k, 10 + dust + 18 * k);
    return { pose: p, ground: g, flame: k };
  }
  if (t < BEAT.hear) { // keeps moving toward its own exit, stopping to check the dark ahead (looks up / around)
    const x = kf(detX, t);
    if (detStopped(t)) {
      const s = t < 19.4 ? [17.0, 19.4] : t < 26.4 ? [24.0, 26.4] : [31.5, 33.8];
      return { pose: feelWall(x, g, 1, win(t, s[0], s[1])), ground: g, flame: 1 };
    }
    return { pose: walkPose(x, 1, g, 6, 70, 16), ground: g, flame: 1 };
  }
  if (t < BEAT.run[0]) { // hears DISCIPLINE fall below: stops short of its own exit, looks down and back
    const u = smooth(win(t, BEAT.hear, BEAT.run[0]));
    return { pose: mixPose(stand(DET_STOP, g, 1, 0, -4), flip(stand(DET_STOP - 4, g, 1, 10, 40)), u), ground: g, flame: 1 };
  }
  if (t < BEAT.drop[0]) { // turns its back on its own exit and runs back to the crack
    const x = lerp(DET_STOP - 4, CRACK_X + 26, smooth(win(t, BEAT.run[0], BEAT.run[1])));
    if (t < BEAT.run[1]) return { pose: walkPose(x, -1, g, 18, 104, 34), ground: g, flame: 1 };
    const c = smooth(win(t, BEAT.run[1], BEAT.drop[0]));
    return { pose: crouch(CRACK_X + 26, g, -1, 0.6 * c, 30), ground: g, flame: 1 };
  }
  if (t < BEAT.drop[1]) { // drops through the crack into the passage below, feet first, arms up
    const u = win(t, BEAT.drop[0], BEAT.drop[1]), x = lerp(CRACK_X + 26, CRACK_X, smooth(Math.min(1, u * 2.5)));
    const hipY = lerp(g - LEG + 30, G(1) - LEG + 8, u * u);
    const sh = shoulderOf([x, hipY], 0, -1, S);
    return { pose: pose([x, hipY], 0, [[x - 8, sh[1] - 40 + 50 * u], [x + 8, sh[1] - 36 + 50 * u]], [[x - 8, hipY + LEG - 2], [x + 8, hipY + LEG]], -1, 0), flame: 1 };
  }
  return determinationInP2(t);
};
// DETERMINATION in DISCIPLINE's passage: lands, faces the shadow down, stands by while DISCIPLINE gets up, walks out with it
const DET_BY = 556; // where it stands beside DISCIPLINE
const determinationInP2 = (t: number): Fig => {
  const g = G(1), dir = 1 as const, z = -24;
  if (t < BEAT.flare[0]) { const c = 1 - smooth(win(t, BEAT.drop[1], BEAT.flare[0])); return { pose: crouch(CRACK_X, g, dir, c), ground: g, flame: 1, z }; }
  if (t < BEAT.detStep[0]) { // faces the shadow: stands tall, arms thrown forward, the flame flaring
    const u = smooth(win(t, BEAT.flare[0], BEAT.flare[1]));
    const hip: P2 = [CRACK_X + 10 * u, g - LEG + 4];
    const sh = shoulderOf(hip, -6 * u, dir, S);
    return { pose: pose(hip, -6 * u, [[sh[0] + 30 + 50 * u, sh[1] + 40 - 50 * u], [sh[0] + 20 + 44 * u, sh[1] + 50 - 40 * u]], [[hip[0] + 20, g], [hip[0] - 20, g]], dir, -8 * u), ground: g, flame: 1 + 1.2 * bump(t, BEAT.flare[0], 43.1), z };
  }
  if (t < BEAT.turnOut[1]) { // steps up beside DISCIPLINE and stands by, watching it get up
    const wp = walkPose(lerp(CRACK_X + 10, DET_BY, smooth(win(t, BEAT.detStep[0], BEAT.detStep[1]))), dir, g, 6, 70, 14, 10);
    const b = smooth(win(t, BEAT.detStep[0], BEAT.detStep[0] + 0.3));
    if (t < BEAT.detStep[1]) return { pose: b < 1 ? mixPose(determinationInP2(BEAT.detStep[0] - 0.001).pose, wp, b) : wp, ground: g, flame: 1, z };
    const s = smooth(win(t, BEAT.detStep[1], BEAT.detStep[1] + 0.3));
    return { pose: mixPose(wp, stand(DET_BY, g, 1, 4, 16 - 22 * win(t, BEAT.disRise[0], BEAT.disRise[1]), 6), s), ground: g, flame: 1, z };
  }
  const x = kf([[BEAT.walkOut[0], DET_BY], [BEAT.walkOut[1], 830], [BEAT.fade[1], 900]], t);
  return { pose: walkPose(x, dir, g, 4, 72, 18), ground: g, flame: 1, z, dim: 1 - smooth(win(t, BEAT.fade[0], BEAT.fade[1])), hide: t >= BEAT.fade[1] };
};

// ── P2 DISCIPLINE (the hero) ────────────────────────────────────────────────────────────────────────────────────────────
const DIS_X = 600; // where it is searching when the shadow comes
const disX: K = [[0, 180], [14.0, 560]];
const DIS_LIE = 662; // where it lies after the shove (hip x)
// the search (14.0 → 37.6), mid-passage: hand along the wall, kneels to check the floor, walks on a little, feels higher,
// walks back to re-check — never idle, never a tool, the same dark passage as everyone's
const disSearch = (t: number): Pose => {
  const g = G(1);
  const seg = (a: number, b: number) => t >= a && t < b;
  if (seg(14.0, 16.5)) return feelWall(560, g, 1, win(t, 14.0, 16.5));
  if (seg(16.5, 18.8)) return kneelCheck(560, g, 1, bump(t, 16.5, 18.8));
  if (seg(18.8, 20.4)) return walkPose(lerp(560, 640, smooth(win(t, 18.8, 20.4))), 1, g, 4, 64, 12, -10);
  if (seg(20.4, 23.2)) return feelWall(640, g, 1, win(t, 20.4, 23.2));
  if (seg(23.2, 25.0)) return walkPose(lerp(640, 530, smooth(win(t, 23.2, 25.0))), -1, g, 4, 64, 12, -16);
  if (seg(25.0, 27.4)) return kneelCheck(530, g, -1, bump(t, 25.0, 27.4));
  if (seg(27.4, 29.4)) return walkPose(lerp(530, DIS_X, smooth(win(t, 27.4, 29.4))), 1, g, 4, 64, 12, -6);
  if (seg(29.4, 32.6)) return feelWall(DIS_X, g, 1, win(t, 29.4, 32.6));
  if (seg(32.6, 34.8)) return kneelCheck(DIS_X, g, 1, bump(t, 32.6, 34.8));
  return feelWall(DIS_X, g, 1, win(t, 34.8, BEAT.disTurn));
};
const disciplineRaw = (t: number): Fig => {
  const g = G(1);
  if (t < 14.0) return { pose: walkPose(kf(disX, t), 1, g, 4, 66, 14), ground: g };
  if (t < BEAT.disTurn) return { pose: disSearch(t), ground: g };
  if (t < BEAT.shove) { // turns round, scanning back down the passage
    const u = smooth(win(t, BEAT.disTurn, 38.2));
    return { pose: mixPose(disSearch(BEAT.disTurn - 0.001), stand(DIS_X + 10, g, -1, 0, -6), u), ground: g };
  }
  if (t < BEAT.fall[1]) { // shoved: staggers back and falls on its back
    const u = smooth(win(t, BEAT.shove, BEAT.fall[1]));
    const st = stand(DIS_X + 10, g, -1, -14, 10, 30);
    const lie = liePose(u);
    return { pose: u < 0.35 ? mixPose(stand(DIS_X + 10, g, -1, 0, -6), st, u / 0.35) : mixPose(st, lie, (u - 0.35) / 0.65), ground: g };
  }
  if (t < BEAT.disRise[0]) return { pose: liePose(1, t), ground: g };
  if (t < BEAT.turnOut[0]) { // gets up on its own: lying → sitting (palms on the floor) → standing
    const u = smooth(win(t, BEAT.disRise[0], BEAT.disRise[1]));
    const lie = lieTg(1, BEAT.disRise[0]);
    const sit: Tg = { hip: [DIS_LIE - 10, g - 22], torso: -40, hands: [[DIS_LIE + 22, g - 3], [DIS_LIE + 34, g - 3]], feet: [[DIS_LIE - 64, g], [DIS_LIE - 50, g]], head: -10 };
    const st: Tg = { hip: [DIS_LIE - 20, g - LEG + 4], torso: -6, hands: [[DIS_LIE - 14, g - LEG + 64], [DIS_LIE - 30, g - LEG + 66]], feet: [[DIS_LIE - 34, g], [DIS_LIE - 8, g]], head: -4 };
    return { pose: u < 0.5 ? tgPose(lie, sit, u / 0.5, -1) : tgPose(sit, st, (u - 0.5) / 0.5, -1), ground: g };
  }
  if (t < BEAT.walkOut[0]) { // turns round to the exit, beside DETERMINATION
    const u = smooth(win(t, BEAT.turnOut[0], BEAT.turnOut[1]));
    return { pose: mixPose(stand(DIS_LIE - 20, g, -1, -6, -4), stand(DIS_LIE - 20, g, 1, 0, -4), u), ground: g, z: 24 * u };
  }
  const x = kf([[BEAT.walkOut[0], DIS_LIE - 20], [BEAT.walkOut[1], 880], [BEAT.fade[1], 950]], t);
  return { pose: walkPose(x, 1, g, 4, 72, 16), ground: g, z: 24, dim: 1 - smooth(win(t, BEAT.fade[0], BEAT.fade[1])), hide: t >= BEAT.fade[1] };
};
// lying on its back, head to the right, arms at its sides
const lieTg = (u: number, t = 0): Tg => {
  const g = G(1), hip: P2 = [lerp(DIS_X + 10, DIS_LIE, u), lerp(g - LEG + 4, g - 20, u)];
  const torso = lerp(-14, -84, u); // facing left, leaning back (negative torso → head goes right)
  const sh = shoulderOf(hip, torso, -1, S);
  return { hip, torso, hands: [[sh[0] - 6, g - 4], [sh[0] + 10, g - 2]], feet: [[hip[0] - 66, g], [hip[0] - 56, g - 10 - 14 * u]], head: lerp(0, 22, u) + 5 * Math.sin(t * 1.3) };
};
const liePose = (u: number, t = 0): Pose => { const a = lieTg(u, t); return pose(a.hip, a.torso, a.hands, a.feet, -1, a.head); };

// ── P3 EGO → OBSESSION ──────────────────────────────────────────────────────────────────────────────────────────────────
// EGO charges ahead alone in bursts (stops, fists clenched, then charges again); OBSESSION presses on to its exit first
const egoX: K = [[0, 200], [5.75, 520], [7.2, 520], [8.4, 575], [11.4, 575], [12.6, 630], [18.4, 630], [19.6, 690], [BEAT.egoTf, 690], [23.3, 690], [BEAT.found - 0.2, 770]];
const egoMoving = (t: number) => t < 5.75 || (t > 7.2 && t < 8.4) || (t > 11.4 && t < 12.6) || (t > 18.4 && t < 19.6) || (t > 23.3 && t < BEAT.found - 0.2);
export const OBS_X = 770; // where OBSESSION stands guard, just in front of its lit exit
const obsessionRaw = (t: number): Fig => {
  const g = G(2), tf = smooth(win(t, BEAT.egoTf, BEAT.egoTf + 0.4));
  if (t < BEAT.found) {
    const x = kf(egoX, t);
    if (egoMoving(t)) return { pose: walkPose(x, 1, g, t < 5.75 ? 10 : 24, t < 5.75 ? 92 : 84, 26, -10), ground: g, rage: 0.3 + 0.6 * tf, strain: 0.2 + 0.4 * tf };
    // between charges: heaving, fists clenched, glaring ahead
    return { pose: stand(x, g, 1, 14 + 4 * Math.sin(t * 9), -8, 16 + 6 * Math.sin(t * 7)), ground: g, rage: 0.35 + 0.6 * tf, strain: 0.3 + 0.5 * tf };
  }
  if (t < BEAT.foundTag + 0.6) { // the exit lights in front of it: it stares in, then turns round to face back down the passage
    const u = smooth(win(t, BEAT.foundTag, BEAT.foundTag + 0.6));
    return { pose: mixPose(stand(OBS_X, g, 1, 2, -14, 10), stand(OBS_X, g, -1, -4, -6, 30), u), ground: g, rage: 0.9, strain: 0.4 };
  }
  if (t < BEAT.square[0]) { // guards its exit instead of leaving: arms out, pacing a half-step, trembling
    const x = OBS_X + 10 * Math.sin((t - BEAT.foundTag) * 1.3);
    return { pose: stand(x, g, -1, -4 + 3 * Math.sin(t * 5), -6, 30 + 6 * Math.sin(t * 6)), ground: g, rage: 1, strain: 0.5 };
  }
  return { pose: clashPose(OBS_X, g, -1, t), ground: g, rage: 1, strain: 0.6 };
};
// squaring up to the other, the lunge at the clash, then knocked back a step — upright (no contact injury)
const clashPose = (x0: number, g: number, dir: 1 | -1, t: number): Pose => {
  const sq = smooth(win(t, BEAT.square[0], BEAT.square[1]));
  const lunge = bump(t, BEAT.clash - 0.3, BEAT.clash + 0.1), back = smooth(win(t, BEAT.recoil[0], BEAT.recoil[1]));
  const x = x0 + dir * (26 * lunge - 26 * back);
  const hip: P2 = [x, g - LEG + 4 + 18 * sq - 8 * back];
  const torso = 14 * sq + 14 * lunge - 18 * back;
  const sh = shoulderOf(hip, torso, dir, S);
  const reach = 40 * sq + 50 * lunge;
  return pose(hip, torso, [[sh[0] + dir * (14 + reach), sh[1] + 40 - 40 * lunge], [sh[0] + dir * (6 + reach * 0.8), sh[1] + 50 - 30 * lunge]], [[x + dir * 24, g], [x - dir * 30, g]], dir, -6);
};
export const CROWN_REST: P2 = [640, G(2) - 9]; // where EGO's crown comes to rest on the floor

// ── P4 INSTINCT → ULTRA INSTINCT ────────────────────────────────────────────────────────────────────────────────────────
const instX: K = [[0, 150], [2.0, 205], [3.4, 205], [9.0, 396], [9.8, 396], [10.6, 470], [16.0, 560], [18.0, 560], [20.0, 590]];
export const SH4_X = 712;
export const UI_MEET = 616; // where ULTRA INSTINCT squares up to OBSESSION in passage 3
const instinctRaw = (t: number): Fig => {
  const g = G(3);
  if (t < 20.0) {
    const x = kf(instX, t), moving = !((t > 2.0 && t < 3.4) || (t > 9.0 && t < 9.8) || (t > 16.0 && t < 18.0));
    const look = t > 2.0 && t < 3.4 ? 40 * Math.sin(Math.PI * win(t, 2.0, 3.4) * 2) : t > 9.0 && t < 9.8 ? 30 * bump(t, 9.0, 9.8) : t > 16 && t < 18 ? -30 * Math.sin(Math.PI * win(t, 16, 18)) : 0;
    return { pose: moving ? walkPose(x, 1, g, 2, 60, 10, look) : stand(x, g, 1, 4, look), ground: g, lane: 3 };
  }
  if (t < BEAT.sh4[0]) { // waits low, a palm on the floor, listening (head turning)
    const k = smooth(win(t, 20.0, 21.0)) * (1 - smooth(win(t, 28.4, BEAT.sh4[0])));
    return { pose: crouch(590, g, 1, 0.6 * k, -10 + 24 * noise2D("cvinst", 1, t * 0.6)), ground: g, lane: 3 };
  }
  if (t < BEAT.lunge[0]) { // spots it: drops into a ready crouch facing it (the flash at 31.4)
    const k = smooth(win(t, BEAT.crouch, BEAT.crouch + 0.4));
    return { pose: crouch(590, g, 1, 0.7 * k, -4), ground: g, lane: 3 };
  }
  if (t < 33.3) { // the shadow lunges: he leaps straight up and it passes under him
    const u = win(t, BEAT.lunge[0], 33.2), h = 120 * Math.sin(Math.PI * Math.min(1, u));
    const hip: P2 = [590, g - LEG + 4 - h + 24 * (1 - Math.min(1, u * 4))];
    const tuck = Math.sin(Math.PI * Math.min(1, u));
    return { pose: pose(hip, 6, [[hip[0] + 30, hip[1] - 70], [hip[0] - 20, hip[1] - 60]], [[hip[0] + 30 * tuck, hip[1] + LEG - 40 * tuck], [hip[0] - 26 * tuck, hip[1] + LEG - 46 * tuck]], 1, -16), ground: t > 33.2 ? g : undefined, lane: 3 };
  }
  if (t < 34.2) { const k = 1 - smooth(win(t, 33.3, 34.2)); return { pose: crouch(590, g, 1, 0.5 * k, -20 * bump(t, 33.3, 34.2)), ground: g, lane: 3 }; }
  if (t < BEAT.uiPush[0]) return { pose: walkPose(lerp(590, PUSH_HIP, smooth(win(t, 34.2, BEAT.uiPush[0]))), 1, g, 2, 62, 10), ground: g, lane: 3 };
  if (t < BEAT.uiBack[0]) { // tries to clear the rubble alone — calm, even shoves: it never shifts
    const heave = Math.max(0, Math.sin(2 * Math.PI * 0.8 * (t - BEAT.uiPush[0])));
    return { pose: pushPose(3, t, heave * 0.8, 0, PUSH_HIP), ground: g, lane: 3 };
  }
  if (t < BEAT.uiTurn[0]) { // steps back and looks up and around the sealed tunnel: no way through here
    const u = smooth(win(t, BEAT.uiBack[0], BEAT.uiBack[1]));
    const look = -34 * Math.sin(Math.PI * win(t, 49.0, 49.8)) + 30 * Math.sin(Math.PI * win(t, 49.8, BEAT.uiTurn[0]));
    return { pose: mixPose(pushPose(3, BEAT.uiBack[0], 0), stand(PUSH_HIP - 40, g, 1, 0, look, 6), u), ground: g, lane: 3 };
  }
  if (t < BEAT.uiWalk[0]) { const u = smooth(win(t, BEAT.uiTurn[0], BEAT.uiTurn[1])); return { pose: mixPose(stand(PUSH_HIP - 40, g, 1, 0, 0), stand(PUSH_HIP - 44, g, -1, 0, 0), u), ground: g, lane: 3 }; }
  if (t < BEAT.climb[0]) return { pose: walkPose(lerp(PUSH_HIP - 44, CRACK_X + 26, smooth(win(t, BEAT.uiWalk[0], BEAT.uiWalk[1]))), -1, g, 4, 80, 14), ground: g, lane: 3 };
  if (t < BEAT.climb[1]) { // reaches up into the crack in the roof and pulls itself up into the passage above
    const u = win(t, BEAT.climb[0], BEAT.climb[1]), g3 = G(2);
    const pull = smooth(Math.max(0, (u - 0.2) / 0.8));
    const x = lerp(CRACK_X + 26, CRACK_X, smooth(Math.min(1, u * 3)));
    const hipY = lerp(g - LEG + 4, g3 - LEG + 4, pull);
    const grip = lerp(g - LEG - 150, g3 + 6, pull); // hands on the crack's upper lip, then on the floor above
    const reach = smooth(Math.min(1, u * 4));
    const hands: P2[] = [[x + 8, lerp(hipY - 70, grip, reach)], [x + 22, lerp(hipY - 64, grip + 4, reach)]];
    const feet: P2[] = u < 0.2 ? [[x + 10, g], [x - 10, g]] : [[x + 6, hipY + LEG - 10 * Math.sin(Math.PI * pull)], [x - 6, hipY + LEG - 30 * Math.sin(Math.PI * pull)]];
    return { pose: pose([x, hipY], 6 * (1 - pull), hands, feet, -1, -20 * (1 - pull)), lane: 2 };
  }
  const g3 = G(2);
  if (t < BEAT.approach[0]) { const u = smooth(win(t, BEAT.uiFace[0], BEAT.uiFace[1])); return { pose: mixPose(stand(CRACK_X, g3, -1, 0, -6), stand(CRACK_X + 4, g3, 1, 0, -6), u), ground: g3, lane: 2 }; }
  if (t < BEAT.square[0]) return { pose: walkPose(lerp(CRACK_X + 4, UI_MEET, smooth(win(t, BEAT.approach[0], BEAT.approach[1]))), 1, g3, 4, 66, 12), ground: g3, lane: 2 };
  return { pose: clashPose(UI_MEET, g3, 1, t), ground: g3, lane: 2 };
};

// ── the shadows (the same threat in every passage it appears in): rise out of the floor, loom, dissolve ─────────────────
export type Shadow = { pose: Pose; op: number; smoke: number; hide: boolean };
export const shadowOf = (k: 1 | 3, t: number): Shadow => {
  const g = G(k);
  if (k === 3) {
    if (t < BEAT.sh4[0] || t > BEAT.sh4Gone[1]) return { pose: stand(SH4_X, g, -1), op: 0, smoke: 0, hide: true };
    const rise = smooth(win(t, BEAT.sh4[0], BEAT.sh4[1]));
    if (t < BEAT.lunge[0]) { const p = stand(SH4_X, g, -1, 10, 8, 20 + 10 * Math.sin(t * 5)); return { pose: { ...p, y: p.y + (1 - rise) * 210 }, op: rise, smoke: 1, hide: false }; }
    const u = win(t, BEAT.lunge[0], BEAT.lunge[1]), x = lerp(SH4_X, 470, smooth(u));
    const gone = smooth(win(t, BEAT.sh4Gone[0], BEAT.sh4Gone[1]));
    const hip: P2 = [x, g - LEG + 24];
    return { pose: pose(hip, 48, [[x - 110, g - 120], [x - 100, g - 104]], [[x + 30, g], [x + 70, g]], -1, -10), op: 1 - gone, smoke: 1, hide: false };
  }
  if (t < BEAT.sh2[0] || t > BEAT.sh2Gone[1]) return { pose: stand(CRACK_X, g, 1), op: 0, smoke: 0, hide: true };
  const rise = smooth(win(t, BEAT.sh2[0], BEAT.sh2[1]));
  if (t < BEAT.glide[0]) { const p = stand(CRACK_X + 40, g, 1, 10, 8, 16); return { pose: { ...p, y: p.y + (1 - rise) * 210 }, op: rise, smoke: 1, hide: false }; }
  const SX = SHADOW_X;
  if (t < BEAT.fall[0] + 0.15) { // glides in and shoves: both arms at DISCIPLINE's chest
    const u = smooth(win(t, BEAT.glide[0], BEAT.shove + 0.05)), x = lerp(CRACK_X + 40, SX, u);
    const hip: P2 = [x, g - LEG + 10];
    const sh = shoulderOf(hip, 20, 1, S);
    const reach = bump(t, BEAT.shove - 0.12, BEAT.fall[0] + 0.15);
    return { pose: pose(hip, 20 + 10 * reach, [[sh[0] + 40 + 40 * reach, sh[1] + 10], [sh[0] + 34 + 36 * reach, sh[1] + 22]], [[x + 16, g], [x - 22, g]], 1, -6), op: 1, smoke: 1, hide: false };
  }
  // looms over DISCIPLINE, then turns on DETERMINATION as it faces it, recoils and sinks away
  const turn = smooth(win(t, BEAT.drop[1], BEAT.flare[0]));
  const recoil = smooth(win(t, BEAT.flare[0], BEAT.sh2Gone[0]));
  const gone = smooth(win(t, BEAT.sh2Gone[0], BEAT.sh2Gone[1]));
  const loom = stand(SX, g, 1, 24, 18, 26 + 8 * Math.sin(t * 4));
  const face = stand(SX + 30 * recoil, g, -1, -24 * recoil, -20 * recoil, 30 * recoil);
  const p = turn < 0.02 ? loom : mixPose(loom, face, turn);
  return { pose: { ...p, y: p.y + 140 * gone * gone }, op: 1 - gone, smoke: 1, hide: false };
};
export const SHADOW_X = 540; // where the shadow stands over DISCIPLINE

// ── continuity: a phase change in any figure never pops (the same blend as Crushing Room) ─────────────────────────────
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
export const motivation = continuous(motivationRaw), discipline = continuous(disciplineRaw), obsession = continuous(obsessionRaw), instinct = continuous(instinctRaw);
export const FIGS = [motivation, discipline, obsession, instinct] as const;
export const CUTS = () => ({ motivation: cutsOf(motivationRaw), discipline: cutsOf(disciplineRaw), obsession: cutsOf(obsessionRaw), instinct: cutsOf(instinctRaw) });

// the change of each lane (0 → 1) and its colour
export const changeK = (k: number, t: number) => (k === 1 ? 0 : smooth(win(t, CHANGE_AT[k] - (k === 0 ? 0.4 : 0.3), CHANGE_AT[k])));
const mixC = (a: string, b: string, k: number) => { const x = a.split(",").map(Number), y = b.split(",").map(Number); return x.map((v, i) => Math.round(lerp(v, y[i], k))).join(", "); };
export const laneColour = (k: number, t: number) => mixC(COLORS[k], COLORS2[k], changeK(k, t));
// the label text: the new name from the moment the change completes (a 0.35 s pulse around the swap)
export const labelOf = (k: number, t: number) => (k !== 1 && t >= CHANGE_AT[k] ? NAMES[k][1] : NAMES[k][0]);
// the status tags (top-right of a passage), with the time they appear
export const STATUS: { k: number; text: string; at: number; color: string }[] = [
  { k: 2, text: "FOUND THE EXIT", at: BEAT.foundTag, color: "236, 72, 153" },
  { k: 0, text: "WENT TO HELP", at: BEAT.help, color: "251, 146, 60" },
  { k: 1, text: "OUT TOGETHER", at: BEAT.outTag, color: "250, 204, 21" },
  { k: 3, text: "NO EXIT HERE", at: BEAT.noExit, color: "226, 232, 240" },
  { k: 3, text: "LEFT HIS PASSAGE", at: BEAT.leftTag, color: "226, 232, 240" },
];
export const statusAt = (k: number, t: number) => [...STATUS].reverse().find((s) => s.k === k && t >= s.at);

// ── flat overlays: the passage frames, lane labels, status tags, the HUD ─────────────────────────────────────────────────
const LABEL = 30;
const Label: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const top = PANEL_TOP[k], name = labelOf(k, t), c = laneColour(k, t);
  const pulse = k === 1 ? 0 : bump(t, CHANGE_AT[k] - 0.05, CHANGE_AT[k] + 0.6);
  const w = measure(name, LABEL) + 30, x = 110, y = top + 10, s = 1 + 0.14 * pulse;
  return (
    <g fontFamily={sans} fontWeight={800} transform={`translate(${P1(x)} ${P1(y + 21)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-x)} ${P1(-(y + 21))})`}>
      <rect x={x} y={y} width={P1(w)} height={42} rx={12} fill="rgba(5,6,10,0.82)" stroke={`rgba(${c},0.9)`} strokeWidth={k === 1 || (k === 0 && t >= CHANGE_AT[0]) ? 3.5 : 2.5}
        style={pulse > 0.05 || k === 1 ? { filter: `drop-shadow(0 0 ${P1(5 + 10 * pulse)}px rgba(${c},0.9))` } : undefined} />
      <text x={P1(x + w / 2)} y={y + 31} textAnchor="middle" fontSize={LABEL} fill={`rgb(${c})`} letterSpacing={1.5}>{name}</text>
    </g>
  );
};
const Status: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const s = statusAt(k, t);
  if (!s) return null;
  const age = (t - s.at) * TICK, sc = 0.82 + 0.18 * Math.min(1, pop(age)), w = measure(s.text, 26) + 28, x1 = 870, y = PANEL_TOP[k] + 12;
  return (
    <g fontFamily={sans} fontWeight={800} transform={`translate(${P1(x1 - w / 2)} ${y + 19}) scale(${P1(sc * 1000) / 1000})`}>
      <rect x={P1(-w / 2)} y={-19} width={P1(w)} height={38} rx={10} fill="rgba(5,6,10,0.88)" stroke={`rgb(${s.color})`} strokeWidth={3} />
      <text x={0} y={9} textAnchor="middle" fontSize={26} fill={`rgb(${s.color})`} letterSpacing={1}>{s.text}</text>
    </g>
  );
};
const Frames: React.FC = () => (
  <g>{PANEL_TOP.map((y) => <rect key={y} x={14} y={y + 1} width={1052} height={PANEL_H - 2} rx={4} fill="none" stroke="#B08D57" strokeWidth={3} opacity={0.85} />)}</g>
);
export const SCENE_3D = "race/cave-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f);
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <Frames />
        {[0, 1, 2, 3].map((k) => <Label key={k} k={k} t={t} />)}
        {[0, 1, 2, 3].map((k) => <Status key={k} k={k} t={t} />)}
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
        <rect x={110} y={226} width={780} height={120} rx={24} fill="rgba(4,5,8,0.8)" stroke="rgba(56,189,248,0.85)" strokeWidth={3} />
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
      <text x={490} y={342} textAnchor="middle" fontSize={s1} fill="#38BDF8" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" style={shadow} letterSpacing={1}>{BET[1]}</text>
    </g>
  );
};

// the twenty Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.15, 2.15], [2.45, 4.97], [6.5, 8.26], [9.2, 10.54], [12.7, 14.35], [15.0, 17.01], [18.4, 20.37], [22.7, 24.82], [25.5, 27.38], [29.6, 31.56], [31.9, 33.24], [35.1, 37.41], [39.2, 43.14], [43.45, 45.2], [45.5, 47.4], [48.3, 49.65], [49.95, 52.55], [52.85, 55.79], [56.1, 60.24], [60.54, 61.53]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const cave: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("tap", 4.3, 0.18), // EGO hops the crack
    q("crash", BEAT.trip + 0.35, 0.32), q("soft-pop", BEAT.fallen, 0.2), // MOTIVATION falls
    q("air-whoosh", BEAT.ignite[0], 0.3), q("chime", BEAT.ignite[1], 0.28), // the flame catches → DETERMINATION
    q("whoosh", 7.2, 0.18), q("whoosh", 11.4, 0.18), q("whoosh", 18.4, 0.18), // EGO's charges
    q("sub-drop", BEAT.egoTf, 0.32), q("tap", BEAT.crown[1], 0.25), // OBSESSION · the crown hits the floor
    q("chime", BEAT.found, 0.3), q("soft-pop", BEAT.foundTag, 0.2), // its exit lights · FOUND THE EXIT
    q("sub-drop", BEAT.sh4[0], 0.35), q("whoosh", BEAT.sh4[0] + 0.1, 0.25), // the shadow rises in P4
    q("chime", BEAT.ui, 0.3), q("air-whoosh", BEAT.lunge[0], 0.35), q("whoosh", BEAT.sh4Gone[0], 0.25), // ULTRA INSTINCT · lunge · gone
    q("crash", BEAT.collapse[0] + 0.1, 0.4), q("thunder", BEAT.collapse[0] + 0.15, 0.3), q("deep-hit", BEAT.collapse[1] - 0.1, 0.3), // the tunnel roof comes down
    q("sub-drop", BEAT.sh2[0], 0.35), q("whoosh", BEAT.glide[0], 0.25), // the shadow rises behind DISCIPLINE
    q("crash", BEAT.fall[1], 0.4), q("deep-hit", BEAT.fall[1], 0.3), // DISCIPLINE hits the floor
    q("whoosh", BEAT.run[0], 0.25), q("air-whoosh", BEAT.drop[0], 0.3), q("tap", BEAT.drop[1], 0.3), // run · drop · land
    q("air-whoosh", BEAT.flare[0], 0.4), q("chime", BEAT.flare[1], 0.25), q("whoosh", BEAT.sh2Gone[0], 0.25), // faces it · it sinks away
    q("chime", BEAT.flash[0], 0.35), q("chime", BEAT.outTag, 0.25), // their exit lights · OUT TOGETHER
    q("clank", 40.0, 0.2), q("clank", 44.0, 0.2), // ULTRA INSTINCT shoving the rubble
    q("soft-pop", BEAT.noExit, 0.2), q("whoosh", BEAT.climb[0], 0.22), q("tap", BEAT.climb[1], 0.25), // NO EXIT HERE · climbs up
    q("air-whoosh", BEAT.clash - 0.3, 0.35), q("crash", BEAT.clash, 0.42), q("deep-hit", BEAT.clash, 0.3), // the clash
    q("soft-pop", BEAT.prompt, 0.25),
  ],
};
