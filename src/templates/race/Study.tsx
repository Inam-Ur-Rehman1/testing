import React, { useContext } from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { CamContext, measure, pop, useTick } from "./fx";
import { STAGE_MID, TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// study-haters (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "4 mindsets, Study with haters",
// vWl3W1dCtuc, 47.600 s at 60 fps; Gemini Dec 13 10:50 AM PKT clearance; Codex Dec 13 11:05 AM measured brief + VO script; the
// owner's Dec 13 10:27 AM standing lock: equal starting rules and an earned win; original CoachFlow art, sound and wording).
// Four stacked study lanes, top → bottom MOTIVATION · DISCIPLINE · OBSESSION · ANGER (→ EGO at 34 s). Every lane starts with
// the SAME desk, chair, open book + pencil, 9-book TO-READ pile and the SAME 5-person crowd throwing on the SAME schedule:
//    0–4    all four writing; every crowd throws insult cards / paper balls at every desk (cards stay where they land)
//    4.6    ANGER stands up and turns on the crowd (yells, fists; 7.2 picks a card off the floor and throws it back)
//    7.6    MOTIVATION twists round on its chair to watch the crowd and stops writing
//   10.7    a card hits DISCIPLINE's back (the same throw the other lanes get): it flinches, glances back, returns to the page
//   every finished DISCIPLINE book is closed and set on the floor stack beside its chair; from 5 books on, the cards hit the
//           stack and drop at its foot instead of its back (cause → effect on mute)
//   18.6   OBSESSION walls itself in with its own books (crooked, unfinished) and keeps writing, trembling
//   11.9   MOTIVATION gets up and walks off frame-right in front of the crowd with one back-row figure (empty chair by 14.4,
//           untouched pile) · F at 22.9
//   24.8   DISCIPLINE places its 10th (last) book · A+ 25.3 · OBSESSION's identical A+ 28.3 · ANGER's D 31.2
//   33.95  ANGER → EGO (pill, colour, crown, chest out) · 35.0–39.6 EGO flings its own books at the crowd; they pile up at the
//           crowd's feet, unread · 45.7 "WHO KEPT THE FOCUS?"
// Full 3D: the scene is the baked layer drawn by the isolated R&D bench (Study3D.tsx) from the skeletons / props below; this
// file keeps the choreography + flat overlays (HUD, name pills, grade cards, the prompt). Hero contrast (project rule):
// DISCIPLINE bright off-white with a cyan rim + headband and one even tempo; the others dark with coloured rims; the crowd dim.
export const END = 47.6; // 2,856 frames (reference 47.600 s)
export const FPS = 60;
export type V3 = [number, number, number];
export const FLOORS: readonly number[] = [688, 966, 1244, 1522]; // lane floor lines (screen y); each lane is 278 px tall
export const LANE_H = 278;
export const laneTop = (i: number) => FLOORS[i] - 258;
export const NAMES = ["MOTIVATION", "DISCIPLINE", "OBSESSION", "ANGER"] as const;
export const EGO_NAME = "EGO";
export const COLORS = ["250, 204, 21", "56, 189, 248", "192, 132, 252", "239, 68, 68"] as const;
export const EGO_COLOR = "249, 115, 22";
export const EGO_AT = 33.95; // the pill switches here; first stable EGO frame by 34.0 (Codex: EGO already visible at 34 s)
export const BET = ["WHO STUDIES THROUGH", "THE NOISE?"] as const;
export const PROMPT = "WHO KEPT THE FOCUS?", PROMPT_AT = 45.7;
// rig (screen px at z = 0)
export const L = { head: 15, neck: 25, torso: 60, upper: 42, fore: 40, thigh: 44, shin: 43, shZ: 12, hipZ: 9 };
const REACH = L.upper + L.fore;
// the set (identical in every lane): desk on the left, chair, the student seated facing left with its back to the crowd
export const DESK = { x0: 112, x1: 252, top: 72 }; // top surface at floor − 72
export const PILE_X = 142, OPEN_X = 200, BOOK = { w: 50, h: 12, d: 34 };
export const CHAIR = { x: 290, seat: 46, back: 318 };
export const HIP_X = 270;
export const STACK_X = 350; // DISCIPLINE's finished-book stack (floor, right of the chair back)
// 8 per lane like the source (Codex 11:34): a bright front row (even j) and a faded back row (odd j)
export const CROWD_X = [570, 610, 650, 690, 730, 770, 810, 850] as const, CROWD_Z = [-8, -50, -8, -50, -8, -50, -8, -50] as const;
export const PILE_N = 9; // + the open book = 10 books per desk
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const rnd = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ── DISCIPLINE's rhythm: one even tempo, 10 books, each closed and set on the stack ───────────────────────────────────────
export const DIS_DONE = [2.2, 4.6, 7.0, 9.4, 13.2, 15.6, 18.0, 20.3, 22.6, 24.8]; // the moment each book lands on the stack
export const HIT_AT = 10.74; // the card that hits DISCIPLINE's back (lane 1's throw k = 9)
export const PLACE = 0.85; // close (0.2) → twist + place (0.5) → back (0.15), ending on DIS_DONE
export const stackN = (t: number) => DIS_DONE.filter((d) => d <= t).length;
export const GRADES: { i: number; at: number; mark: string }[] = [
  { i: 0, at: 22.9, mark: "F" },
  { i: 1, at: 25.3, mark: "A+" }, // Codex 11:34: DISCIPLINE and OBSESSION earn the same A+, clear by 25.5 / 28.5 s
  { i: 2, at: 28.3, mark: "A+" },
  { i: 3, at: 31.2, mark: "D" },
];
// OBSESSION's wall: 6 of its pile's books go crooked onto the desk's near end, between its face and the room (18.6–21.0)
export const OBS_WALL = [18.6, 19.0, 19.4, 19.8, 20.2, 20.6]; // the moment each book reaches the wall (− 0.06 s grab… + 0.2 s)
// EGO flings its 9 pile books + the open book at the crowd (one per 0.46 s from 35.0)
export const EGO_FLING = Array.from({ length: 10 }, (_, m) => 35.0 + 0.46 * m);
export const EGO_WALK: [number, number] = [34.05, 34.68]; // EGO steps to the front of its desk
export const ANGER_UP: [number, number] = [4.6, 5.3];
export const MOT_TURN: [number, number] = [7.6, 8.1];
export const MOT_UP: [number, number] = [11.9, 12.4]; // Codex 11:34: two figures leave frame-right in the top lane at ~12 s
export const MOT_OUT: [number, number] = [12.4, 14.4];
export const LEAVER = { lane: 0, j: 7, at: [12.6, 14.4] as [number, number] }; // the back-row figure that walks off at the same time
export const egoK = (t: number) => smooth(win(t, 33.6, EGO_AT));

// ── the skeleton ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Body = { head: V3; nk: V3; shN: V3; shF: V3; elN: V3; elF: V3; haN: V3; haF: V3; hip: V3; hiN: V3; hiF: V3; knN: V3; knF: V3; ftN: V3; ftF: V3; face: number; alpha: number; trem: number };
const ik3 = (a: V3, c: V3, l1: number, l2: number, hint: V3): V3 => {
  const d = sub(c, a), dl = Math.max(1e-3, len(d)), dist = clamp(dl, Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999);
  const u: V3 = [d[0] / dl, d[1] / dl, d[2] / dl];
  const hd = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2];
  let w: V3 = [hint[0] - hd * u[0], hint[1] - hd * u[1], hint[2] - hd * u[2]];
  const wl = len(w) || 1; w = [w[0] / wl, w[1] / wl, w[2] / wl];
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [a[0] + u[0] * x + w[0] * y, a[1] + u[1] * x + w[1] * y, a[2] + u[2] * x + w[2] * y];
};
// a hand never stretches past the arm: targets beyond reach stop at 99 % of it along the same line
export const reachOf = (sh: V3, h: V3, r = REACH): V3 => { const d = sub(h, sh), l = len(d); return l <= r * 0.99 ? h : add(sh, [(d[0] / l) * r * 0.99, (d[1] / l) * r * 0.99, (d[2] / l) * r * 0.99]); };
type Pose = { hip: V3; lean: number; face: number; haN: V3; haF: V3; ftN: V3; ftF: V3; head?: number; trem?: number; alpha?: number; chest?: number; elz?: number };
// lean: torso angle from vertical toward the facing side (rad); head: extra head tilt (look down > 0); face −1 = left, +1 = right
const make = (p: Pose): Body => {
  const s = p.face, chest = p.chest ?? 0;
  const nk: V3 = [p.hip[0] + s * Math.sin(p.lean) * L.torso, p.hip[1] - Math.cos(p.lean) * L.torso, p.hip[2]];
  const ha = p.lean + (p.head ?? 0.25) - 0.25 * chest;
  const head: V3 = [nk[0] + s * Math.sin(ha) * L.neck, nk[1] - Math.cos(ha) * L.neck, nk[2]];
  const shN = add(nk, [-s * 2, 6, L.shZ]), shF = add(nk, [-s * 2, 6, -L.shZ]);
  const hiN = add(p.hip, [0, 0, L.hipZ]), hiF = add(p.hip, [0, 0, -L.hipZ]);
  const haN = reachOf(shN, p.haN), haF = reachOf(shF, p.haF);
  // the elbow hint leans mostly along z (out of the picture plane), so an arm swinging through the x–y plane never flips its elbow
  const ez = p.elz ?? 0.7, ex = 0.45 * (1 - (ez - 0.7) / 0.3 * 0.8);
  const elN = ik3(shN, haN, L.upper, L.fore, [-s * ex, 0.55, ez]), elF = ik3(shF, haF, L.upper, L.fore, [-s * ex, 0.55, -ez]);
  const knN = ik3(hiN, p.ftN, L.thigh, L.shin, [s, -0.6, 0.1]), knF = ik3(hiF, p.ftF, L.thigh, L.shin, [s, -0.6, -0.1]);
  return { head, nk, shN, shF, elN, elF, haN, haF, hip: p.hip, hiN, hiF, knN, knF, ftN: p.ftN, ftF: p.ftF, face: s, alpha: p.alpha ?? 1, trem: p.trem ?? 0 };
};
const lerpBody = (a: Body, b: Body, k: number): Body => {
  const o = { ...b };
  for (const key of ["head", "nk", "shN", "shF", "elN", "elF", "haN", "haF", "hip", "hiN", "hiF", "knN", "knF", "ftN", "ftF"] as const) o[key] = mix(a[key], b[key], k);
  o.alpha = lerp(a.alpha, b.alpha, k); o.trem = lerp(a.trem, b.trem, k); o.face = k < 0.5 ? a.face : b.face;
  return o;
};
// seated at the desk, facing left; `w` = writing (pencil tip offset), `look` 0 = at the book, 1 = twisted round at the crowd
const STAND_HIP = L.thigh + L.shin - 4;
// lane 3's k = 5 card lands at ANGER's feet; ANGER picks it up (7.15–7.47) and throws it back at the crowd (7.75)
const PICK_K = 5, PICK_REST: V3 = [HIP_X + 40 + 34, 0, 12];
const seated = (F: number, t: number, o: { rate: number; jit?: number; look?: number; trem?: number; idle?: boolean; hunch?: number } ): Body => {
  const look = o.look ?? 0, hunch = o.hunch ?? 0;
  const hip: V3 = [HIP_X, F - CHAIR.seat - 6, 0];
  const lean = lerp(0.5 + 0.12 * hunch, -0.12, look);
  const ph = t * o.rate * Math.PI * 2, j = o.jit ?? 0;
  const wx = o.idle ? 0 : Math.sin(ph) * 7 + Math.sin(ph * 2.3) * 2 + j * Math.sin(t * 41) * 3;
  const wy = o.idle ? 0 : Math.abs(Math.cos(ph)) * 2.5;
  const tipN: V3 = [OPEN_X + 10 + wx, F - DESK.top - 3 - wy, 10];
  const pageF: V3 = [OPEN_X - 12, F - DESK.top - 2, -8];
  const turnN: V3 = [CHAIR.back + 4, F - CHAIR.seat - 66, 14]; // forearm over the chair back
  const turnF: V3 = [HIP_X + 18, F - CHAIR.seat - 20, -10];
  const b = make({ hip, lean, face: -1, haN: mix(tipN, turnN, look), haF: mix(pageF, turnF, look), ftN: [HIP_X - 52, F, 10], ftF: [HIP_X - 46, F, -10], head: lerp(0.45 + 0.1 * hunch, -0.9, look), trem: o.trem });
  if (look > 0.5) { // looking over its shoulder: the head turns past the vertical toward the crowd
    const k = (look - 0.5) * 2; b.head = mix(b.head, [b.nk[0] + 10, b.nk[1] - L.neck + 2, b.nk[2]], k);
  }
  return b;
};
const standing = (F: number, x: number, face: number, haN: V3, haF: V3, o: { lean?: number; head?: number; trem?: number; alpha?: number; crouch?: number; chest?: number; z?: number; stride?: number; elz?: number } = {}): Body => {
  const cr = o.crouch ?? 0, z = o.z ?? 0, st = o.stride ?? 0;
  const hip: V3 = [x, F - STAND_HIP + cr * 34, z];
  return make({ hip, lean: (o.lean ?? 0.05) + cr * 0.5, face, haN, haF, ftN: [x + face * (8 + st), F, z + 9], ftF: [x - face * (6 + st), F, z - 9], head: o.head ?? 0.1, trem: o.trem, alpha: o.alpha, chest: o.chest, elz: o.elz });
};

// ── students ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const disBody = (F: number, t: number): Body => {
  // the flinch + glance after the hit, then back to the page
  const glance = smooth(win(t, HIT_AT + 0.05, HIT_AT + 0.3)) * (1 - smooth(win(t, HIT_AT + 0.75, HIT_AT + 1.1)));
  let b = seated(F, t, { rate: 3.2, look: 0.55 * glance, idle: t > 24.8 });
  const jolt = Math.exp(-Math.max(0, t - HIT_AT) * 9) * (t >= HIT_AT ? 1 : 0);
  if (jolt > 0.02) b = { ...b, nk: add(b.nk, [-4 * jolt, 0, 0]), head: add(b.head, [-6 * jolt, 2 * jolt, 0]) };
  // place a finished book: twist right and reach down to the stack top
  for (const d of DIS_DONE) {
    const u = win(t, d - PLACE, d + 0.15);
    if (u <= 0 || u >= 1) continue;
    const reachK = Math.sin(Math.PI * clamp((t - (d - PLACE + 0.2)) / (PLACE - 0.05))) * (t < d + 0.15 ? 1 : 0);
    const n = DIS_DONE.indexOf(d);
    const top: V3 = [STACK_X, F - BOOK.h * (n + 1) - 4, 12];
    const twist = make({ hip: [HIP_X + 4, F - CHAIR.seat - 6, 0], lean: -0.22, face: -1, haN: top, haF: [HIP_X + 6, F - CHAIR.seat - 30, -12], ftN: [HIP_X - 52, F, 10], ftF: [HIP_X - 46, F, -10], head: -1.2 });
    b = lerpBody(b, twist, smooth(clamp(reachK * 1.4)));
  }
  if (t > 24.8) { // done: sits back, calm, hands on the closed desk, slow breathing
    const k = smooth(win(t, 25.0, 25.6)), br = Math.sin(t * 2.6) * 1.5;
    const calm = make({ hip: [HIP_X, F - CHAIR.seat - 6, 0], lean: 0.08, face: -1, haN: [OPEN_X + 30, F - DESK.top - 4, 10], haF: [OPEN_X + 20, F - DESK.top - 4, -8], ftN: [HIP_X - 52, F, 10], ftF: [HIP_X - 46, F, -10], head: 0.15 + br * 0.01 });
    b = lerpBody(b, calm, k);
  }
  return b;
};
const motBody = (F: number, t: number): Body => {
  if (t < MOT_UP[0]) {
    const look = smooth(win(t, MOT_TURN[0], MOT_TURN[1]));
    const b = seated(F, t, { rate: 1.4, look, idle: t > MOT_TURN[0] });
    if (look > 0.9) b.nk = add(b.nk, [0, Math.abs(Math.sin(t * 7)) * 3, 0]); // laughing along
    if (t < 7.6 && Math.sin(t * 1.7) > 0.6) { const k = (Math.sin(t * 1.7) - 0.6) / 0.4; b.head = add(b.head, [6 * k, -2 * k, 0]); } // glances before the turn
    return b;
  }
  const seat = seated(F, t, { rate: 0, look: 1, idle: true });
  if (t < MOT_UP[1]) return lerpBody(seat, standing(F, HIP_X + 6, 1, [HIP_X + 20, F - 70, 10], [HIP_X + 10, F - 70, -10], { z: 10 }), smooth(win(t, MOT_UP[0], MOT_UP[1])));
  // walks off frame-right in front of the crowd (not into it), fading out by x 880
  const u = win(t, MOT_OUT[0], MOT_OUT[1]), x = lerp(HIP_X + 6, 900, u), z = lerp(10, 48, smooth(clamp(u * 4)));
  const st = Math.sin(t * 9) * 14, sw = Math.sin(t * 9) * 16;
  const alpha = 1 - smooth(win(x, 800, 870));
  return standing(F, x, 1, [x + 6 + sw, F - 64, z + 10], [x + 6 - sw, F - 64, z - 10], { z, stride: st * (u < 1 ? 1 : 0), alpha: u >= 1 ? 0 : alpha });
};
const obsBody = (F: number, t: number): Body => {
  const trem = clamp(0.25 + t / 30);
  const W0 = OBS_WALL[0] - 0.2, W1 = OBS_WALL[OBS_WALL.length - 1] + 0.2;
  if (t >= W0 && t < W1 + 0.3) {
    // one continuous hand path: (previous wall spot →) the pile top → the wall, once per 0.4 s; books ride in the hand from
    // OBS_GRAB before each OBS_WALL entry to OBS_WALL + 0.2; then it settles back to writing over 0.3 s
    const b = seated(F, t, { rate: 0, idle: true, trem });
    const from = (m: number): V3 => [PILE_X, F - DESK.top - BOOK.h * (PILE_N - m), 10];
    const to = (m: number): V3 => [DESK.x1 - 16, F - DESK.top - BOOK.h * (m + 1) - 6, 22];
    const m = Math.min(OBS_WALL.length - 1, Math.floor((t - W0) / 0.4)), u = clamp((t - W0 - 0.4 * m) / 0.4);
    const prev = m === 0 ? seated(F, W0, { rate: 6.5, jit: 1, trem }).haN : to(m - 1);
    let h = u < 0.35 ? mix(prev, from(m), smooth(u / 0.35)) : mix(from(m), to(m), smooth((u - 0.35) / 0.65));
    if (t >= W1) h = to(OBS_WALL.length - 1);
    const reach = make({ hip: b.hip, lean: 0.75, face: -1, haN: h, haF: b.haF, ftN: b.ftN, ftF: b.ftF, head: 0.5, trem });
    if (m === 0 && u < 0.35) return lerpBody(seated(F, t, { rate: 6.5, jit: 1, trem }), reach, smooth(u / 0.2));
    if (t >= W1) return lerpBody(reach, seated(F, t, { rate: 6.5, jit: 1, trem, hunch: 0 }), smooth((t - W1) / 0.3));
    return reach;
  }
  const hunch = smooth(win(t, 21, 22));
  return seated(F, t, { rate: 6.5, jit: 1, trem, hunch });
};
const angBody = (F: number, t: number): Body => {
  if (t < ANGER_UP[0]) return seated(F, t, { rate: 5, jit: 0.6, trem: 0.3 });
  const X = HIP_X + 40;
  const yell = (tt: number, ego: number): Body => {
    const pump = Math.abs(Math.sin(tt * 5.2)), pt = Math.sin(tt * 2.1);
    const angry = standing(F, X, 1, [X + 44 + 8 * pt, F - 196 - 18 * pump, 12], [X + 28, F - 128 + 6 * pump, -10], { lean: 0.22 + 0.05 * pump, head: -0.05, trem: 0.7 });
    return angry;
  };
  if (t < ANGER_UP[1]) {
    const u = smooth(win(t, ANGER_UP[0], ANGER_UP[1]));
    return lerpBody(seated(F, t, { rate: 0, idle: true }), yell(t, 0), u);
  }
  if (t >= 7.15 && t < 8.2) { // picks a card off the floor and throws it back (blended in / out of the yelling pose)
    const u = win(t, 7.15, 8.05);
    const card: V3 = [PICK_REST[0], F - 6, PICK_REST[2]];
    const crouch = Math.sin(Math.PI * clamp(u / 0.55));
    const h: V3 = u < 0.55 ? mix([X + 30, F - 120, 12], card, Math.sin(Math.PI * clamp(u / 0.55)) ** 0.7) : u < 0.75 ? mix(card, [X - 30, F - 190, 12], smooth((u - 0.55) / 0.2)) : mix([X - 30, F - 190, 12], [X + 60, F - 170, 12], smooth((u - 0.75) / 0.25));
    const pick = standing(F, X, 1, h, [X + 22, F - 118 + crouch * 30, -16], { crouch: crouch * 0.9, lean: 0.2, elz: 1 });
    return lerpBody(yell(t, 0), pick, smooth(win(t, 7.15, 7.3)) * (1 - smooth(win(t, 8.02, 8.2))));
  }
  if (t < 30.6) return yell(t, 0);
  if (t < EGO_WALK[0]) {
    // turns to the desk to see the grade, slumps; then the change: straightens up, chest out, chin up
    const turn = smooth(win(t, 30.6, 31.0));
    const slump = standing(F, X, -1, [X - 10, F - 96, 10], [X - 4, F - 96, -10], { lean: 0.35, head: 0.7 });
    const proud = standing(F, X, -1, [X + 6, F - 104, 12], [X + 4, F - 104, -12], { lean: -0.08, head: -0.25, chest: 1 });
    return lerpBody(lerpBody(yell(t, 0), slump, turn), proud, egoK(t));
  }
  const proud = (x: number, z: number, face = -1) => standing(F, x, face, [x + face * -8, F - 104, z + 12], [x + face * -6, F - 104, z - 12], { lean: -0.08, head: -0.25, chest: 1, z });
  const EX = 200, EZ = 40;
  if (t < EGO_WALK[1]) { const u = smooth(win(t, EGO_WALK[0], EGO_WALK[1])); const x = lerp(X, EX, u), z = lerp(0, EZ, u); const b = proud(x, z); b.ftN[0] += Math.sin(u * Math.PI * 3) * 10; return b; }
  // one continuous loop facing the crowd: reach back to its own pile, wind up, fling, (next) — 0.46 s per book
  const F0 = EGO_FLING[0] - 0.32, REST: V3 = [EX + 60, F - 150, EZ + 12];
  if (t >= F0 && t < EGO_FLING[9] + 0.14) {
    const m = Math.min(9, Math.floor((t - F0) / 0.46)), u = clamp((t - F0 - 0.46 * m) / 0.46);
    const src = add(bookHome(3, m, F), [0, -6, m === 9 ? 30 : 8]), start = m === 0 ? [EX + 8, F - 104, EZ + 12] as V3 : REST;
    const bz = (a: V3, c: V3, d: V3, k: number): V3 => mix(mix(a, c, k), mix(c, d, k), k); // swing low past the hip, never through the shoulder
    const h: V3 = u < 0.4 ? bz(start, [EX + 20, F - 70, EZ + 34], src, smooth(u / 0.4)) : u < 0.7 ? mix(src, [EX - 20, F - 200, EZ + 12], smooth((u - 0.4) / 0.3)) : mix([EX - 20, F - 200, EZ + 12], REST, smooth((u - 0.7) / 0.3));
    const lean = u < 0.4 ? lerp(0.15, -0.3, smooth(u / 0.4)) : lerp(-0.3, 0.2, smooth((u - 0.4) / 0.6));
    const fling = standing(F, EX, 1, h, [EX - 20, F - 110, EZ - 12], { lean, z: EZ, head: 0, elz: 1 });
    return m === 0 ? lerpBody(proud(EX, EZ), fling, smooth(u / 0.3)) : fling;
  }
  if (t < EGO_FLING[9] + 0.8) return lerpBody(standing(F, EX, 1, REST, [EX - 20, F - 110, EZ - 12], { lean: 0.2, z: EZ, head: 0 }), standing(F, EX, 1, [EX + 30, F - 112, EZ + 12], [EX - 20, F - 110, EZ - 12], { lean: 0.05, z: EZ, chest: 1 }), smooth((t - EGO_FLING[9] - 0.14) / 0.4));
  // arms crossed, chin up, smug
  return standing(F, EX, 1, [EX + 18, F - 128, EZ + 22], [EX + 16, F - 126, EZ + 18], { lean: -0.06, z: EZ, chest: 1, head: -0.3 });
};
export const studentAt = (i: number, t: number): Body => {
  const F = FLOORS[i];
  return i === 0 ? motBody(F, t) : i === 1 ? disBody(F, t) : i === 2 ? obsBody(F, t) : angBody(F, t);
};
// lane 3's chair slides back when ANGER stands up
export const chairShift = (i: number, t: number) => (i === 3 ? 26 * smooth(win(t, ANGER_UP[0], ANGER_UP[0] + 0.4)) : 0);

// ── the crowds: 5 identical jeering figures per lane, the same throw schedule in every lane ──────────────────────────────
export const THROW_EVERY = 1.15, FLIGHT = 0.72, FALL = 0.42, LANE_OFFSET = 0.12, THROW_STOP = 45.2;
export const THROWER = [2, 0, 4, 6, 3] as const; // four front-row throwers + one from the back row, the same in every lane
export const WORDS = ["QUIT", "NERD", "LOSER", "GIVE UP", "BORING"] as const;
export type Throw = { lane: number; k: number; release: number; hit: number; land: number; from: V3; to: V3; rest: V3; ball: boolean; word: string; spin: number; blocked: boolean };
const handRelease = (lane: number, j: number): V3 => [CROWD_X[j] - 34, FLOORS[lane] - 196, CROWD_Z[j] + 12];
// where a throw lands depends on what is in the line of fire at the moment it arrives (same aim in every lane)
const targetOf = (lane: number, hit: number, k: number): { to: V3; rest: V3; blocked: boolean } => {
  const F = FLOORS[lane], z = -20 + 40 * rnd(lane, k), dx = rnd(k, lane + 7);
  if (lane === 3 && k === PICK_K) { const b = studentAt(3, hit), at: V3 = [b.nk[0] + 14, b.nk[1] + 26, 6]; return { to: at, rest: [PICK_REST[0], F - 2, PICK_REST[2]], blocked: false }; }
  if (lane === 1 && stackN(hit) >= 5) { const n = stackN(hit); return { to: [STACK_X + BOOK.w / 2 + 4, F - BOOK.h * n * (0.35 + 0.4 * dx), z], rest: [STACK_X + 40 + 34 * dx, F - 2, z], blocked: true }; }
  if (lane === 0 && hit >= MOT_UP[0]) return { to: [CHAIR.back + 4, F - 70, z], rest: [CHAIR.back + 12 + 26 * dx, F - 2, z], blocked: false };
  const b = studentAt(lane, hit), back = mix(b.hip, b.nk, 0.55), side = b.face < 0 ? 12 : 14 * b.face;
  const at: V3 = [back[0] + side, back[1], z * 0.3];
  return { to: at, rest: [at[0] + 10 + 30 * dx, F - 2, z], blocked: false };
};
const throwsOf = (lane: number): Throw[] => {
  const out: Throw[] = [];
  for (let k = 0; ; k++) {
    const release = -0.45 + THROW_EVERY * k + LANE_OFFSET * lane;
    if (release > THROW_STOP) break;
    const j = THROWER[k % 5], hit = release + FLIGHT, tg = targetOf(lane, hit, k);
    out.push({ lane, k, release, hit, land: hit + FALL, from: handRelease(lane, j), ...tg, ball: k % 4 === 3, word: WORDS[k % 5], spin: 7 + 5 * rnd(k, lane) });
  }
  return out;
};
let THROWS_: Throw[][] | null = null;
export const throwsAll = () => (THROWS_ ??= [0, 1, 2, 3].map(throwsOf));
export const PICK_BACK = { pick: 7.47, release: 7.75, hit: 8.4, to: [640, FLOORS[3] - 150, -20] as V3, rest: [630, FLOORS[3] - 2, 30] as V3 };
export type Missile = { p: V3; rot: [number, number, number]; ball: boolean; word: string; lane: number; key: string };
export const missilesAt = (lane: number, t: number): Missile[] => {
  const out: Missile[] = [];
  for (const th of throwsAll()[lane]) {
    if (t < th.release) continue;
    let p: V3, rot: [number, number, number];
    const key = `${lane}-${th.k}`;
    if (t < th.hit) {
      const u = (t - th.release) / FLIGHT;
      p = mix(th.from, th.to, u); p[1] -= 46 * 4 * u * (1 - u);
      rot = [0.3, 0, (t - th.release) * th.spin];
    } else if (t < th.land) {
      const u = (t - th.hit) / FALL;
      p = mix(th.to, th.rest, u); p[1] = lerp(th.to[1], th.rest[1], u * u); p[0] += Math.sin(u * 9) * 5;
      rot = [lerp(0.3, -1.15, u), 0, lerp(th.spin * FLIGHT, 0.4 * (rnd(th.k, 3) - 0.5), smooth(u))];
    } else { p = th.rest; rot = [-1.15, 0, 0.4 * (rnd(th.k, 3) - 0.5)]; }
    if (lane === 3 && th.k === PICK_K && t >= PICK_BACK.pick) {
      if (t < PICK_BACK.release) { p = studentAt(3, t).haN; rot = [0.2, 0, 0.3]; }
      else if (t < PICK_BACK.hit) { const u = (t - PICK_BACK.release) / (PICK_BACK.hit - PICK_BACK.release); p = mix(studentAt(3, PICK_BACK.release - 1e-3).haN, PICK_BACK.to, u); p[1] -= 60 * 4 * u * (1 - u); rot = [0.3, 0, -(t - PICK_BACK.release) * 9]; }
      else { const u = clamp((t - PICK_BACK.hit) / FALL); p = mix(PICK_BACK.to, PICK_BACK.rest, u); p[1] = lerp(PICK_BACK.to[1], PICK_BACK.rest[1], u * u); rot = [lerp(0.3, -1.15, u), 0, 0.2]; }
    }
    out.push({ p, rot, ball: th.ball, word: th.word, lane, key });
  }
  return out;
};
export const haterAt = (lane: number, j: number, t: number): Body => {
  const F = FLOORS[lane], x = CROWD_X[j], z = CROWD_Z[j], ph = j * 1.3 + lane * 0.7;
  const bob = Math.abs(Math.sin(t * 3.1 + ph)) * 4;
  const point: V3 = [x - 52, F - 176 - 10 * Math.sin(t * 2.3 + ph), z + 12];
  const jeerF: V3 = j % 2 ? [x - 8, F - 214 - 8 * Math.sin(t * 4 + ph), z - 12] : [x + 14, F - 108, z - 12];
  let haN = point;
  // this crowd member's throws (wind-up 0.3 s, release, follow-through 0.25 s)
  for (const th of throwsAll()[lane]) {
    if (THROWER[th.k % 5] !== j || t < th.release - 0.32 || t > th.release + 0.56) continue;
    // wind up behind the head, release, follow through low, then back to pointing (no snap between phases)
    const u = t - th.release;
    const back: V3 = [x + 34, F - 214, z + 12], rel = th.from, follow: V3 = [x - 44, F - 128, z + 12];
    haN = u < -0.18 ? mix(point, back, smooth((u + 0.32) / 0.14)) : u < 0 ? mix(back, rel, smooth((u + 0.18) / 0.18)) : u < 0.26 ? mix(rel, follow, smooth(u / 0.26)) : mix(follow, point, smooth((u - 0.26) / 0.3));
  }
  if (lane === LEAVER.lane && j === LEAVER.j && t >= LEAVER.at[0]) { // turns and walks off frame-right
    const u = win(t, LEAVER.at[0], LEAVER.at[1]), wx = lerp(x, 930, u), sw = Math.sin(t * 9) * 14;
    const walk = standing(F, wx, 1, [wx + 6 + sw, F - 66, z + 10], [wx + 6 - sw, F - 66, z - 10], { z, stride: u < 1 ? sw : 0, alpha: u >= 1 ? 0 : 1 - smooth(win(wx, 850, 885)) });
    const k = smooth(win(t, LEAVER.at[0], LEAVER.at[0] + 0.35));
    return k < 1 ? lerpBody(standing(F, x, -1, haN, jeerF, { lean: 0.08, head: 0.05, z }), walk, k) : walk;
  }
  const b = standing(F, x, -1, haN, jeerF, { lean: 0.08, head: 0.05, z });
  return { ...b, hip: add(b.hip, [0, -bob, 0]), nk: add(b.nk, [0, -bob, 0]), head: add(b.head, [0, -bob, 0]) };
};

// ── books: every desk's 9-book pile + the open book (equal start); what each student does with them ─────────────────────
export type BookState = { p: V3; rot: [number, number, number]; open: number; done: boolean };
export const bookHome = (lane: number, m: number, F = FLOORS[lane]): V3 => (m === 9 ? [OPEN_X, F - DESK.top - 3, 4] : [PILE_X, F - DESK.top - BOOK.h * (PILE_N - m - 0.5), -14]);
// pile index m = 0 is the TOP book (taken first); m = 9 is the open book on the desk
const pileP = (F: number, m: number): V3 => [PILE_X, F - DESK.top - BOOK.h * (PILE_N - m - 0.5), -14];
const OPEN: (F: number) => V3 = (F) => [OPEN_X, F - DESK.top - 3, 4];
export const booksAt = (lane: number, t: number): BookState[] => {
  const F = FLOORS[lane], out: BookState[] = [];
  if (lane === 1) {
    // book b (0 = the one open at F0, then the pile top-down) is read, closed, set on the stack at DIS_DONE[b]; the next one
    // comes off the pile and opens 0.35 s later
    for (let b = 0; b < 10; b++) {
      const done = DIS_DONE[b], opened = b === 0 ? -1 : DIS_DONE[b - 1] + 0.05;
      const home = b === 0 ? OPEN(F) : pileP(F, b - 1);
      if (t < opened) { out.push({ p: home, rot: [0, 0, 0], open: 0, done: false }); continue; }
      if (t < opened + 0.35) { const u = smooth((t - opened) / 0.35); out.push({ p: mix(home, OPEN(F), u), rot: [0, 0, 0], open: u, done: false }); continue; }
      if (t < done - PLACE + 0.2) { out.push({ p: OPEN(F), rot: [0, 0, 0], open: 1, done: false }); continue; }
      const slot: V3 = [STACK_X, F - BOOK.h * (b + 0.5), 6 + (b % 2) * 3];
      if (t < done) { const hand = studentAt(1, t).haN, u = (t - (done - PLACE + 0.2)) / (PLACE - 0.2); out.push({ p: u < 0.15 ? OPEN(F) : u > 0.85 ? mix(hand, slot, (u - 0.85) / 0.15) : hand, rot: [0, 0, 0], open: 1 - smooth(u / 0.25), done: true }); continue; }
      out.push({ p: slot, rot: [0, 0.06 * (rnd(b, 9) - 0.5), 0], open: 0, done: true });
    }
    return out;
  }
  if (lane === 2) {
    out.push({ p: OPEN(F), rot: [0, 0, 0], open: 1, done: false });
    for (let m = 0; m < PILE_N; m++) {
      const home = pileP(F, m), crooked: [number, number, number] = [0, 0.3 * (rnd(m, 2) - 0.5), 0.14 * (rnd(m, 5) - 0.5)];
      if (m < OBS_WALL.length) {
        const w = OBS_WALL[m], to: V3 = [DESK.x1 - 16 + 5 * (rnd(m, 1) - 0.5), F - DESK.top - BOOK.h * (m + 0.5), 22];
        if (t < w - 0.06) { out.push({ p: home, rot: [0, 0, 0], open: 0, done: false }); continue; }
        if (t < w + 0.2) { const hand = studentAt(2, t).haN; out.push({ p: hand, rot: [0, 0, 0.2], open: 0, done: false }); continue; }
        out.push({ p: to, rot: crooked, open: 0.25, done: false });
      } else {
        const k = smooth(win(t, 20.9, 21.2));
        out.push({ p: add(home, [4 * (rnd(m, 4) - 0.5) * k, 0, 0]), rot: [0, crooked[1] * k, crooked[2] * k], open: 0, done: false });
      }
    }
    return out;
  }
  if (lane === 3) {
    for (let m = 0; m < 10; m++) {
      const home = m === 9 ? OPEN(F) : pileP(F, m), fl = EGO_FLING[m];
      if (t < fl - 0.32 + 0.4 * 0.46) { out.push({ p: home, rot: [0, 0, 0], open: m === 9 ? 1 : 0, done: false }); continue; }
      if (t < fl) { out.push({ p: studentAt(3, t).haN, rot: [0, 0, 0.3], open: 0, done: false }); continue; }
      const T = 0.62, rest: V3 = [600 + 70 * (m % 3) + 14 * rnd(m, 6), F - BOOK.h * (0.5 + Math.floor(m / 3)), 34 + 10 * rnd(m, 8)];
      const start = studentAt(3, fl - 1e-3).haN;
      if (t < fl + T) { const u = (t - fl) / T; const p = mix(start, rest, u); p[1] -= 150 * 4 * u * (1 - u); out.push({ p, rot: [u * 6, 0, u * 9], open: 0.3, done: false }); continue; }
      out.push({ p: rest, rot: [0, 0.5 * (rnd(m, 7) - 0.5), 0.12 * (rnd(m, 11) - 0.5)], open: 0.3, done: false }); // dumped in a crooked heap, unread
    }
    return out;
  }
  // MOTIVATION: never touches its pile
  out.push({ p: OPEN(F), rot: [0, 0, 0], open: 1, done: false });
  for (let m = 0; m < PILE_N; m++) out.push({ p: pileP(F, m), rot: [0, 0, 0], open: 0, done: false });
  return out;
};
export const pencilOn = (lane: number, t: number) => !(lane === 0 && t >= MOT_TURN[0]) && !(lane === 3 && t >= ANGER_UP[0]) && !(lane === 1 && t > 24.8);

// ── overlays (screen space): HUD, name pills, grade cards, the prompt ───────────────────────────────────────────────────
const P1 = (x: number) => Math.round(x * 10) / 10;
const fit = (text: string, size: number, min: number, w: number) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const PILL_BOX = (i: number, name: string) => { const w = measure(name, 28) + 36; return { x: 110, y: laneTop(i) + 6, w, h: 40 }; };
export const GRADE_BOX = (i: number) => ({ x: 432, y: laneTop(i) + 44, w: 84, h: 100 });
const Pill: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const ego = i === 3 ? egoK(t) : 0, name = i === 3 && t >= EGO_AT ? EGO_NAME : NAMES[i];
  const c = i === 3 && t >= EGO_AT ? EGO_COLOR : COLORS[i], b = PILL_BOX(i, name), hero = i === 1;
  const s = i === 3 && t >= EGO_AT ? 0.8 + 0.2 * Math.min(1, pop((t - EGO_AT) * TICK)) : 1;
  const out = i === 0 ? 1 - 0.45 * smooth(win(t, MOT_OUT[1], MOT_OUT[1] + 0.6)) : 1;
  return (
    <g fontFamily={sans} fontWeight={800} opacity={P1(out * 100) / 100} transform={`translate(${b.x} ${b.y + b.h / 2}) scale(${P1(s * 1000) / 1000}) translate(${-b.x} ${-(b.y + b.h / 2)})`}>
      <rect x={b.x} y={b.y} width={P1(b.w)} height={b.h} rx={20} fill="rgba(6,8,14,0.86)" stroke={`rgb(${c})`} strokeWidth={hero ? 4 : 3}
        style={hero || ego > 0.5 ? { filter: `drop-shadow(0 0 ${hero ? 10 : 14}px rgba(${c},0.85))` } : undefined} />
      <text x={b.x + 18} y={b.y + 30} fontSize={28} fill={`rgb(${c})`} letterSpacing={1}>{name}</text>
    </g>
  );
};
const Grade: React.FC<{ g: (typeof GRADES)[number]; t: number }> = ({ g, t }) => {
  if (t < g.at) return null;
  const b = GRADE_BOX(g.i), age = (t - g.at) * TICK, s = 0.5 + 0.5 * Math.min(1.08, pop(age)), k = smooth(clamp(age / 4));
  const ink = g.mark === "F" ? "#DC2626" : g.mark === "D" ? "#EA580C" : "#16A34A";
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, tilt = g.i % 2 ? 6 : -6;
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800} transform={`translate(${cx} ${cy}) rotate(${tilt}) scale(${P1(s * 1000) / 1000}) translate(${-cx} ${-cy})`}>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill="#F8F6EE" stroke="rgba(0,0,0,0.5)" strokeWidth={2} style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.6))" }} />
      {[0, 1, 2].map((l) => <rect key={l} x={b.x + 12} y={b.y + 14 + l * 9} width={b.w - 24 - l * 10} height={3} rx={1.5} fill="rgba(60,70,90,0.35)" />)}
      <circle cx={cx} cy={b.y + 66} r={26} fill="none" stroke={ink} strokeWidth={4} />
      <text x={cx} y={b.y + (g.mark.length > 1 ? 78 : 81)} textAnchor="middle" fontSize={g.mark.length > 1 ? 32 : 44} fill={ink}>{g.mark}</text>
      {g.mark === "A+" && <path d={`M ${b.x + b.w - 26} ${b.y + 22} l 6 7 l 12 -14`} fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
};
// During a reframe (Codex QA 12:40 PM): the HUD band masks everything above the floor of the lane over the focal one, so a
// non-focal lane is either fully visible or cleanly hidden, never a half-cut label or grade card (scene y; null = HUD band only)
export const maskY = (t: number): number | null => {
  if (t >= 24.9 && t < 27.0) return FLOORS[0];
  if (t >= 27.0 && t < 27.5) return FLOORS[0]; // + the DISCIPLINE lane dips out under maskDip as the camera moves down
  if ((t >= 27.5 && t < 29.4) || (t >= 31.5 && t < 35.1)) return FLOORS[1];
  return null;
};
// the DISCIPLINE → OBSESSION reframe (27.0–27.5): the DISCIPLINE lane dips to the band colour over 0.2 s before the camera
// moves, so no half-masked A+ card slides under the HUD
export const maskDip = (t: number) => (t >= 27.0 && t < 27.5 ? smooth(clamp((t - 27.0) / 0.2)) : 0);
// HUD and prompt are counter-transformed against the camera so a push-in never moves or scales the text
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const cam = useContext(CamContext);
  const z = cam?.z ?? 1, tx = 540 - (cam?.x ?? 540) * z + (cam?.sx ?? 0), ty = STAGE_MID - (cam?.y ?? 850) * z + (cam?.sy ?? 0);
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  const hide = smooth(win(t, PROMPT_AT - 0.15, PROMPT_AT));
  const age = (t - PROMPT_AT) * TICK, ps = 0.82 + 0.18 * Math.min(1, pop(age)), psz = fit(PROMPT, 70, 48, 740);
  return (
    <g transform={`scale(${1 / z}) translate(${P1(-tx)} ${P1(-ty)})`} fontFamily={sans} fontWeight={800}>
      {/* a dark band behind the HUD (y 0–430): during a push-in the magnified lanes never show through behind the text */}
      <defs><linearGradient id="hudband" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05070D" stopOpacity={1} /><stop offset="1" stopColor="#05070D" stopOpacity={0} /></linearGradient></defs>
      {z > 1.001 && (() => {
        const my = maskY(t), bot = Math.max(404, my === null ? 404 : STAGE_MID + (my - (cam?.y ?? 850)) * z + (cam?.sy ?? 0)), o = P1(clamp((z - 1) / 0.08) * 100) / 100;
        const dip = maskDip(t), bot2 = STAGE_MID + (FLOORS[1] - (cam?.y ?? 850)) * z + (cam?.sy ?? 0);
        return <g opacity={o}><rect x={0} y={0} width={1080} height={P1(bot + 2)} fill="#05070D" /><rect x={0} y={P1(bot + 2)} width={1080} height={14} fill="url(#hudband)" />
          {dip > 0 && bot2 > bot && <rect x={0} y={P1(bot)} width={1080} height={P1(bot2 - bot + 2)} fill="#05070D" opacity={P1(dip * 100) / 100} />}</g>;
      })()}
      {hide < 1 && (
        <g opacity={P1((1 - hide) * 100) / 100}>
          <rect x={110} y={222} width={760} height={136} rx={24} fill="rgba(4,5,8,0.7)" />
          <text x={490} y={282} textAnchor="middle" fontSize={fit(BET[0], 56, 40, 720)} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" letterSpacing={1} style={shadow}>{BET[0]}</text>
          <text x={490} y={342} textAnchor="middle" fontSize={fit(BET[1], 56, 40, 720)} fill="#38BDF8" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" letterSpacing={1} style={shadow}>{BET[1]}</text>
        </g>
      )}
      {t >= PROMPT_AT && (
        <g>
          <rect x={110} y={226} width={760} height={124} rx={24} fill="rgba(4,5,8,0.82)" stroke="rgba(56,189,248,0.9)" strokeWidth={4} />
          <text x={490} y={312} textAnchor="middle" fontSize={psz} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
            transform={`translate(490 288) scale(${P1(ps * 1000) / 1000}) translate(-490 -288)`} style={shadow}>{PROMPT}</text>
        </g>
      )}
    </g>
  );
};
export const SCENE_3D = "race/study-haters-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = f / TICK;
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[0, 1, 2, 3].map((i) => <Pill key={i} i={i} t={t} />)}
        {GRADES.map((g) => <Grade key={g.i} g={g} t={t} />)}
        <Hud t={t} />
      </svg>
    </>
  );
};

// the Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.15, 2.89], [4.6, 6.25], [8.2, 10.26], [10.65, 12.95], [13.26, 15.06], [15.37, 18.03], [18.34, 20.87], [21.18, 24.68], [24.99, 28.33], [28.64, 32.22], [32.53, 34.99], [35.3, 37.29], [37.6, 40.4], [40.71, 43.79], [44.1, 47.08]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.2) : v });
export const studyHaters: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("deep-hit", 0, 0.32),
    // the throws: a soft whoosh per release in two lanes (the rest would be a wall of noise), a tap when DISCIPLINE's stack stops one
    ...throwsAll()[1].filter((th) => th.release > 0.2).map((th) => q("air-whoosh", th.release, 0.07)),
    ...throwsAll()[1].filter((th) => th.blocked).map((th) => q("tap", th.hit, 0.14)),
    q("crash", ANGER_UP[0] + 0.1, 0.22), // the chair scrapes back
    q("whoosh", PICK_BACK.release, 0.2),
    q("tap", HIT_AT, 0.3),
    ...DIS_DONE.map((d) => q("clank", d, 0.12)), // each finished book lands on the stack
    ...OBS_WALL.map((w) => q("tap", w + 0.25, 0.14)),
    ...GRADES.map((g) => q(g.mark === "A+" ? "chime" : "sub-drop", g.at, 0.3)),
    q("day100-drop", EGO_AT, 0.32),
    ...EGO_FLING.map((w) => q("whoosh", w, 0.14)),
    q("soft-pop", PROMPT_AT, 0.25),
  ],
};
