import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { measure, pop, useTick } from "./fx";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// one-bar (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "365 Days on One Bar", MBghiGJ6Gso,
// 49.983 s at 60 fps; Codex Dec 12 6:32 AM [CODEX SOURCE MEASUREMENTS] + 6:32 PM opener addendum + 1:49 PM notes; Gemini Dec 12
// 10:26 PM [SCRIPT APPROVED FOR CLAUDE CODE: ONE BAR]; original CoachFlow art, sound and wording). One shared steel bar in a
// night park, three lanes left → right MOTIVATION · DISCIPLINE · OBSESSION, all three mid-pull from frame 0:
//    0–5    DAY 1: OBSESSION rushes short jerky reps, DISCIPLINE full clean reps, MOTIVATION kips; ~4.3 MOTIVATION fails a pull,
//           lets go (5.5) and sits for good (8 reps) · 7.9 OBSESSION drops, paces, jumps back (10.0) · 7.85 DISCIPLINE steps down
//           to reset, shakes out, jumps back (10.9) and its first steady rep after the reset ticks · 13.75 steps down again
//   14.6   30 DAYS LATER (the park stays visible under the card) · DAY 30: MOTIVATION on its phone, DISCIPLINE sets + rests,
//           OBSESSION never lets go
//   23.6   100 DAYS LATER, rain · OBSESSION's grip burns (slow grinding reps, sparks) · DISCIPLINE rests before it breaks
//   35.0   365 DAYS LATER, snow · 39.4 OBSESSION's right hand cramps open (one-arm hang, the free arm shakes out, both arms intact),
//           safe two-hand regrip 41.3 · DISCIPLINE sets and rests · 48.0 "KEEP SHOWING UP."
// Counters tick only on the frame a chin rises past the top of the bar (`countOf` walks the same rep schedule as the pose), never
// during a rest, a failed pull, a regrip or a day card; a new day's total appears when its card lifts (the source's time jump).
// Full 3D: the scene is the baked layer drawn by the isolated R&D bench (OneBar3D.tsx) from the skeletons below; this file keeps
// the choreography + flat overlays (HUD, counter cards, bubbles, day cards). One fixed 1× wide, no cuts. Hero contrast (project
// rule): DISCIPLINE bright off-white with a cyan rim, a headband, one even tempo and full reps; OBSESSION dark with a harsh red rim,
// glowing strained arms and a frantic tempo; MOTIVATION dark with a dim yellow rim. Gore-free: strain = glow, sparks, trembling.
export const END = 49.9; // 2,994 frames: phonk-heavy-1's measured usable_s is 49.95 (reference 49.983 s)
export const S = 1.65; // rig scale (≈ 550 px standing; Gemini: phone-readable, the cast fills Zone B)
export const KS = S / 1.4; // every pixel offset below was tuned at scale 1.4
const k_ = (v: number) => v * KS;
export const BAR = 740, BAR_R = 10, BAR_TOP = BAR - BAR_R; // the shared bar (centre line, screen y)
export const GROUND = Math.round(BAR + 530 * KS); // the dead hang leaves the feet ~30 px over the mat
export const LANES = [236, 490, 744] as const;
export const NAMES = ["MOTIVATION", "DISCIPLINE", "OBSESSION"] as const;
export const COLORS = ["250, 204, 21", "56, 189, 248", "239, 68, 68"] as const;
export const L = { upper: 62 * S, fore: 58 * S, torso: 112 * S, neck: 41 * S, head: 23 * S, thigh: 80 * S, shin: 76 * S, sh: 22 * KS, hipW: 13 * KS, grip: 50 * KS };
// shoulder height (screen y) for a lift k ∈ [0, 1]: 0 = a slightly bent dead hang, 1 = chin a clear 10 px over the bar
export const SH_HANG = BAR + 152 * KS, SH_TOP = BAR + 4;
const shY = (k: number) => lerp(SH_HANG, SH_TOP, k);
export const chinOf = (shy: number) => shy - L.neck + L.head * 0.85;
export const CROSS_K = (SH_HANG - (BAR_TOP + L.neck - L.head * 0.85)) / (SH_HANG - SH_TOP); // chin = top of the bar
export const DAYS = [{ at: 0, day: 1 }, { at: 16.0, day: 30 }, { at: 25.0, day: 100 }, { at: 36.4, day: 365 }];
export const CARDS: { at: number; end: number; text: string; weather?: "rain" | "snow" }[] = [
  { at: 14.6, end: 16.0, text: "30 DAYS LATER" },
  { at: 23.6, end: 25.0, text: "100 DAYS LATER", weather: "rain" },
  { at: 35.0, end: 36.4, text: "365 DAYS LATER", weather: "snow" },
];
export const PROMPT_AT = 48.0, PROMPT = "KEEP SHOWING UP.", BET = "WHO KEEPS SHOWING UP?";
export const dayAt = (t: number) => [...DAYS].reverse().find((d) => t >= d.at)!.day;
// 0 → 1 → 0 over each card: in over the 0.25 s before `at`, out over the 0.3 s BEFORE `end` (Codex QA, Dec 13), so the card is
// fully gone on the first frame of the new day: the header and totals never change under a visible card
export const CARD_OUT = 0.3;
export const cardK = (t: number) => {
  for (const c of CARDS) if (t > c.at - 0.25 && t < c.end) return smooth(clamp((t - c.at + 0.25) / 0.25)) * (1 - smooth(clamp((t - c.end + CARD_OUT) / CARD_OUT)));
  return 0;
};
export const rainK = (t: number) => smooth(clamp((t - 23.7) / 0.9)) * (1 - smooth(clamp((t - 35.1) / 0.8)));
export const snowK = (t: number) => smooth(clamp((t - 35.1) / 0.9));
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

// ── the rep schedule ─────────────────────────────────────────────────────────────────────────────────────────────────────
// a rep = lift profile over u ∈ [0, 1): up (ease), a short hold over the bar, down. `low` = how far down it goes between reps
// (OBSESSION never reaches a full hang = rushed), `peak` < CROSS_K = a failed pull (never counted)
type Rep = { t0: number; t1: number; p: number; u0?: number; up: number; hold: number; low?: number; peak?: number; trem?: number };
type Seg =
  | ({ k: "reps" } & Rep)
  | { k: "hang"; t0: number; t1: number; trem?: number } // dead hang (breathing / straining), no crossing
  | { k: "drop"; t0: number; t1: number } // let go → land (bent knees) → stand
  | { k: "stand"; t0: number; t1: number; shake?: boolean; pace?: boolean }
  | { k: "jump"; t0: number; t1: number } // reach up, grab, swing the feet off the ground into a dead hang
  | { k: "sit"; t0: number; t1: number } // stand → sit down (MOTIVATION)
  | { k: "seated"; t0: number; t1: number }
  | { k: "cramp"; t0: number; t1: number }; // right hand opens, one-arm hang, the free arm shakes out, regrip
const R = (t0: number, n: number, p: number, o: Partial<Rep> = {}): { k: "reps" } & Rep => {
  const u0 = o.u0 ?? 0;
  return { k: "reps", t0, t1: t0 + (n - u0) * p, p, u0, up: 0.42, hold: 0.1, ...o };
};
const chain = (segs: Seg[]): Seg[] => segs;
// DISCIPLINE: even 0.8 s full reps, planned rests on the ground, always back on the bar
const DIS0 = R(0, 10, 0.8, { u0: 0.2 }); // F0 mid-pull
const D: Seg[] = chain([
  DIS0, { k: "drop", t0: DIS0.t1, t1: DIS0.t1 + 0.45 }, { k: "stand", t0: DIS0.t1 + 0.45, t1: 10.9, shake: true }, { k: "jump", t0: 10.9, t1: 11.35 },
  R(11.35, 3, 0.8), { k: "drop", t0: 13.75, t1: 14.2 }, { k: "stand", t0: 14.2, t1: 16.0 }, { k: "jump", t0: 16.0, t1: 16.45 },
  R(16.45, 3, 0.8), { k: "drop", t0: 18.85, t1: 19.3 }, { k: "stand", t0: 19.3, t1: 19.9, shake: true }, { k: "jump", t0: 19.9, t1: 20.35 },
  R(20.35, 4, 0.8), { k: "hang", t0: 23.55, t1: 25.0 },
  R(25.0, 8, 0.8), { k: "drop", t0: 31.4, t1: 31.85 }, { k: "stand", t0: 31.85, t1: 33.0, shake: true }, { k: "jump", t0: 33.0, t1: 33.45 },
  R(33.45, 2, 0.8), { k: "hang", t0: 35.05, t1: 36.4 },
  R(36.4, 6, 0.8), { k: "drop", t0: 41.2, t1: 41.65 }, { k: "stand", t0: 41.65, t1: 43.6, shake: true }, { k: "jump", t0: 43.6, t1: 44.05 },
  R(44.05, 4, 0.8), { k: "drop", t0: 47.25, t1: 47.7 }, { k: "stand", t0: 47.7, t1: END + 1 },
]);
// OBSESSION: frantic short reps (never a full hang), then a grinding burn, the cramp and the regrip
const OBS0 = R(0, 19, 0.42, { u0: 0.3, up: 0.34, hold: 0.04, low: 0.22, trem: 0.4 });
const O: Seg[] = chain([
  OBS0, { k: "drop", t0: OBS0.t1, t1: OBS0.t1 + 0.4 }, { k: "stand", t0: OBS0.t1 + 0.4, t1: 10.0, pace: true }, { k: "jump", t0: 10.0, t1: 10.45 },
  R(10.45, 10, 0.42, { up: 0.34, hold: 0.04, low: 0.22, trem: 0.5 }), { k: "hang", t0: 14.65, t1: 16.0, trem: 0.7 },
  R(16.0, 18, 0.42, { up: 0.34, hold: 0.04, low: 0.22, trem: 0.6 }), { k: "hang", t0: 23.56, t1: 25.0, trem: 0.8 },
  R(25.0, 8, 0.42, { up: 0.34, hold: 0.04, low: 0.22, trem: 0.7 }), R(28.36, 9, 0.75, { up: 0.5, hold: 0.06, low: 0.12, trem: 1 }), { k: "hang", t0: 35.11, t1: 36.4, trem: 1 },
  R(36.4, 6, 0.5, { up: 0.4, hold: 0.05, low: 0.18, trem: 1 }), { k: "cramp", t0: 39.4, t1: 41.3 },
  R(41.3, 15, 0.6, { up: 0.46, hold: 0.05, low: 0.14, trem: 1 }),
]);
// MOTIVATION: sloppy kipping reps, one failed pull, lets go and sits for the rest of the year
const MOT0 = R(0, 6, 0.72, { u0: 0.3, up: 0.45, hold: 0.06 });
const M: Seg[] = chain([
  MOT0, { k: "reps", t0: MOT0.t1, t1: MOT0.t1 + 1.25, p: 1.25, up: 0.5, hold: 0.12, peak: 0.66, trem: 0.8 }, { k: "hang", t0: MOT0.t1 + 1.25, t1: 5.5, trem: 0.6 },
  { k: "drop", t0: 5.5, t1: 5.95 }, { k: "sit", t0: 5.95, t1: 6.6 }, { k: "seated", t0: 6.6, t1: END + 1 },
]);
export const SCHEDULE = [M, D, O] as const;
export const BASE: number[][] = [ // the counter at each DAYS entry (before that day's reps): MOT · DIS · OBS
  [2, 8, 8, 8], [2, 1206, 3947, 14212], [4, 4918, 16320, 58604],
];
const segAt = (segs: readonly Seg[], t: number) => segs.find((s) => t >= s.t0 && t < s.t1) ?? segs[segs.length - 1];
// the lift profile of one rep
const liftAt = (r: Rep, u: number) => {
  const low = r.low ?? 0, peak = r.peak ?? 1;
  if (u < r.up) return lerp(low, peak, smooth(u / r.up));
  if (u < r.up + r.hold) return peak;
  return lerp(peak, low, smooth((u - r.up - r.hold) / (1 - r.up - r.hold)));
};
// u inside the current rep (the first rep can start part-way: u0); the first rep of a set starts from a full dead hang
const repU = (r: Rep, t: number) => { const x = (t - r.t0) / r.p + (r.u0 ?? 0); return { n: Math.floor(x), u: x - Math.floor(x) }; };
export const liftOf = (r: Rep, t: number) => {
  const { n, u } = repU(r, t);
  const k = liftAt(r, u);
  // a set starts and ends on a full hang: blend the shallow "low" back to 0 at the first rise and the last lowering
  const first = n === 0 && u < r.up, last = t > r.t1 - r.p * (1 - r.up - r.hold);
  return first && (r.u0 ?? 0) === 0 ? lerp(0, r.peak ?? 1, smooth(u / r.up)) : last ? Math.min(k, lerp(r.peak ?? 1, 0, smooth(win(t, r.t1 - r.p * (1 - r.up - r.hold), r.t1)))) : k;
};
// every counted crossing (s) of racer i: the moment the real lift (liftOf, the same one the pose uses) rises past CROSS_K —
// found by bisection inside each rep's rising window, so the counter and the picture can never disagree
export const crossings = (i: number): number[] => {
  const out: number[] = [];
  for (const s of SCHEDULE[i]) {
    if (s.k !== "reps" || (s.peak ?? 1) < CROSS_K) continue;
    for (let n = 0; ; n++) {
      const a0 = s.t0 + (n - (s.u0 ?? 0)) * s.p, a1 = a0 + s.up * s.p; // the rise of rep n
      if (a0 >= s.t1) break;
      const lo = Math.max(a0, s.t0), hi = Math.min(a1, s.t1);
      if (hi <= lo || liftOf(s, lo) >= CROSS_K || liftOf(s, hi - 1e-6) < CROSS_K) continue;
      let x = lo, y = hi - 1e-6;
      for (let k = 0; k < 50; k++) { const m = (x + y) / 2; if (liftOf(s, m) < CROSS_K) x = m; else y = m; }
      out.push(y);
    }
  }
  return out;
};
const CROSS = [0, 1, 2].map(crossings);
export const countOf = (i: number, t: number) => {
  let d = 0;
  for (let k = 1; k < DAYS.length; k++) if (t >= DAYS[k].at) d = k;
  const from = DAYS[d].at;
  return BASE[i][d] + CROSS[i].filter((c) => c >= from && c <= t).length;
};

// ── the skeleton (screen x / y, plus z toward the camera) ────────────────────────────────────────────────────────────────
export type V3 = [number, number, number];
export type Body = { head: V3; neck: V3; shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3; hip: V3; hiL: V3; hiR: V3; knL: V3; knR: V3; ftL: V3; ftR: V3; tilt: number; trem: number; strain: number; phone: number; grip: [boolean, boolean] };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// 2-link IK in the plane spanned by the chain and a bend hint: returns the middle joint
const ik3 = (a: V3, c: V3, l1: number, l2: number, hint: V3): V3 => {
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.max(1e-3, Math.hypot(...d)), dist = clamp(len, Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999);
  const u: V3 = [d[0] / len, d[1] / len, d[2] / len];
  const hd = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2];
  let w: V3 = [hint[0] - hd * u[0], hint[1] - hd * u[1], hint[2] - hd * u[2]];
  const wl = Math.hypot(...w) || 1; w = [w[0] / wl, w[1] / wl, w[2] / wl];
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [a[0] + u[0] * x + w[0] * y, a[1] + u[1] * x + w[1] * y, a[2] + u[2] * x + w[2] * y];
};
const build = (lx: number, sh: V3, hip: V3, haL: V3, haR: V3, ftL: V3, ftR: V3, o: { tilt?: number; trem?: number; strain?: number; phone?: number; grip?: [boolean, boolean]; elOut?: number; knee?: number; knOut?: number } = {}): Body => {
  const shL = add(sh, [-L.sh, 4, 0]), shR = add(sh, [L.sh, 4, 0]);
  const hiL = add(hip, [-L.hipW, 0, 0]), hiR = add(hip, [L.hipW, 0, 0]);
  const eo = o.elOut ?? 1;
  const elL = ik3(shL, haL, L.upper, L.fore, [-eo, 0.35, -0.35]), elR = ik3(shR, haR, L.upper, L.fore, [eo, 0.35, -0.35]);
  const kh: V3 = [0, o.knee !== undefined && o.knee < 0.5 ? -1 : -0.1, o.knee ?? 1];
  const ko = o.knOut ?? 0.18;
  const knL = ik3(hiL, ftL, L.thigh, L.shin, [-ko, 0, 1].map((v, i) => v + kh[i]) as V3), knR = ik3(hiR, ftR, L.thigh, L.shin, [ko, 0, 1].map((v, i) => v + kh[i]) as V3);
  const up: V3 = [sh[0] - hip[0], sh[1] - hip[1], sh[2] - hip[2]], ul = Math.hypot(...up) || 1;
  const tilt = o.tilt ?? 0;
  const dir: V3 = [up[0] / ul + Math.sin(tilt), up[1] / ul, up[2] / ul];
  const dl = Math.hypot(...dir) || 1;
  const neck = add(sh, [(dir[0] / dl) * 10, (dir[1] / dl) * 10, 0]);
  const head = add(sh, [(dir[0] / dl) * L.neck, (dir[1] / dl) * L.neck, (dir[2] / dl) * L.neck]);
  return { head, neck, shL, shR, elL, elR, haL, haR, hip, hiL, hiR, knL, knR, ftL, ftR, tilt, trem: o.trem ?? 0, strain: o.strain ?? 0, phone: o.phone ?? 0, grip: o.grip ?? [false, false] };
};
const TORSO = L.torso, LEGS = L.thigh + L.shin;
// hanging on the bar at lift k (+ a kip for MOTIVATION: knees up and a body swing)
const hangBody = (lx: number, k: number, kip = 0, legs = 0, o: Parameters<typeof build>[7] = {}, sway = 0): Body => {
  const y = shY(k), sh: V3 = [lx + sway, y, 0];
  const hip: V3 = [lx + sway * 1.6, y + TORSO * Math.cos(kip * 0.5), TORSO * Math.sin(kip * 0.5) * 0.6];
  // legs hang with the knees a little forward; ankles crossed (the source's hang)
  const lift = 0.25 + 0.6 * kip + legs;
  const fy = hip[1] + LEGS * (0.93 - 0.25 * lift), fz = k_(30 + 140 * lift);
  return build(lx, sh, hip, [lx - L.grip, BAR, 0], [lx + L.grip, BAR, 0], [lx + k_(6), fy, fz], [lx - k_(6), fy + k_(4), fz - k_(8)], { elOut: 1, grip: [true, true], ...o });
};
const standBody = (lx: number, crouch = 0, arms: "down" | "reach" | "shake" | "fists" = "down", t = 0, o: Parameters<typeof build>[7] = {}, dx = 0): Body => {
  const hipY = GROUND - LEGS * 0.97 + crouch * k_(60), x = lx + dx;
  const hip: V3 = [x, hipY, 0], sh: V3 = [x, hipY - TORSO + crouch * k_(8), crouch * k_(20)];
  const fl: V3 = [x - k_(30), GROUND, 6], fr2: V3 = [x + k_(30), GROUND, -6];
  let haL: V3, haR: V3;
  if (arms === "reach") { haL = [x - L.grip, sh[1] - k_(150), 0]; haR = [x + L.grip, sh[1] - k_(150), 0]; }
  else if (arms === "shake") { const w = Math.sin(t * 26) * k_(14); haL = [x - k_(52) + w, sh[1] + k_(118), 14]; haR = [x + k_(52) - w, sh[1] + k_(118), 14]; }
  else if (arms === "fists") { haL = [x - k_(34), sh[1] + k_(84), k_(40)]; haR = [x + k_(34), sh[1] + k_(84), k_(40)]; }
  else { haL = [x - k_(40), sh[1] + k_(150), 6]; haR = [x + k_(40), sh[1] + k_(150), 6]; }
  return build(x, sh, hip, haL, haR, fl, fr2, { elOut: 0.6, ...o });
};
const sitBody = (lx: number, slump: number, phone: number, t: number): Body => {
  const hip: V3 = [lx, GROUND - k_(26), 0], sh: V3 = [lx, hip[1] - TORSO * 0.95 + slump * k_(18), k_(30) * slump];
  sh[1] += Math.sin(t * 2.2) * 2; // breathing
  const ph: V3 = [lx, hip[1] - k_(70) + k_(6) * slump, k_(120)];
  const ftL: V3 = [lx - k_(66), GROUND, k_(150)], ftR: V3 = [lx + k_(66), GROUND, k_(150)];
  const rest: V3[] = [[lx - k_(62), GROUND - k_(118), k_(120)], [lx + k_(62), GROUND - k_(118), k_(120)]]; // forearms on the knees
  const haL = mix(rest[0], add(ph, [-k_(14), 0, 0]), phone), haR = mix(rest[1], add(ph, [k_(14), 0, 0]), phone);
  return build(lx, sh, hip, haL, haR, ftL, ftR, { tilt: 0, phone, elOut: 0.5, knee: 0.2, knOut: 0.9 });
};
const lerpBody = (a: Body, b: Body, k: number): Body => {
  const o = { ...b } as Body;
  for (const key of ["head", "neck", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "hiL", "hiR", "knL", "knR", "ftL", "ftR"] as const) o[key] = mix(a[key], b[key], k);
  o.trem = lerp(a.trem, b.trem, k); o.strain = lerp(a.strain, b.strain, k); o.phone = lerp(a.phone, b.phone, k);
  return o;
};
// per-racer look parameters over time
const strainOf = (i: number, t: number) => (i !== 2 ? 0 : t < 16 ? 0.35 + 0.15 * Math.sin(t * 3) : t < 28.3 ? 0.65 : 1);
const phoneOf = (i: number, t: number) => (i !== 0 ? 0 : smooth(win(t, 16.0, 16.6)) * (1 - smooth(win(t, 23.6, 24.0))));
// a phase that is not a rep set eases in from where the previous phase ended (0.25 s), so no joint pops between phases; rep
// sets need no blend (each starts and ends on the dead hang the phase before / after uses), which keeps the chin = the counter
const BLEND = 0.25;
export const bodyAt = (i: number, t: number): Body => {
  const segs = SCHEDULE[i], s = segAt(segs, t), k = segs.indexOf(s);
  const b = rawBody(i, s, t);
  if (s.k === "reps" || k <= 0 || t - s.t0 >= BLEND) return b;
  return lerpBody(rawBody(i, segs[k - 1], s.t0 - 1e-4), b, smooth((t - s.t0) / BLEND));
};
const rawBody = (i: number, s: Seg, t: number): Body => {
  const lx = LANES[i];
  const strain = strainOf(i, t), base = { strain, phone: phoneOf(i, t) };
  const kipOf = (k: number) => (i === 0 ? 0.55 * Math.sin(Math.PI * k) : 0);
  const sway = (k: number) => (i === 0 ? k_(10) * Math.sin(t * 4.4) * (1 - k) : 0);
  const hang = (k: number, trem = 0) => hangBody(lx, k, kipOf(k), i === 2 ? 0.1 : 0, { ...base, trem }, sway(k));
  switch (s.k) {
    case "reps": { const k = liftOf(s, t); return hang(k, s.trem ?? 0); }
    case "hang": return hangBody(lx, 0.04 + 0.03 * Math.sin(t * 2.4), 0, i === 2 ? 0.1 : 0, { ...base, trem: s.trem ?? 0 }, i === 0 ? k_(14) * Math.sin(t * 6) : 0);
    case "drop": { // the hands leave the bar, the body drops, the knees absorb the landing, then it stands
      const u = win(t, s.t0, s.t1);
      const b = u < 0.5 ? lerpBody(hang(0), standBody(lx, 1, "reach", t, base), smooth(u / 0.5)) : lerpBody(standBody(lx, 1, "reach", t, base), standBody(lx, 0.6, "down", t, base), smooth((u - 0.5) / 0.5));
      b.grip = [false, false];
      return b;
    }
    case "stand": {
      if ("pace" in s && s.pace) { const dx = k_(26) * Math.sin((t - s.t0) * 3.2); return standBody(lx, 0.1 + 0.1 * Math.abs(Math.sin(t * 6.4)), "fists", t, { ...base, trem: 0.6 }, dx); }
      const settle = 1 - smooth(win(t, s.t0, s.t0 + 0.35));
      if ("shake" in s && s.shake) return lerpBody(standBody(lx, settle, "shake", t, base), standBody(lx, settle, "down", t, base), smooth(win(t, s.t1 - 0.55, s.t1 - 0.15)));
      return standBody(lx, settle, "down", t, base);
    }
    case "jump": { // crouch and reach, spring up: both hands close on the bar (by 70 %), then the feet leave the ground
      const u = win(t, s.t0, s.t1);
      if (u < 0.35) { const b = lerpBody(standBody(lx, 0, "down", t, base), standBody(lx, 0.5, "reach", t, base), smooth(u / 0.35)); b.grip = [false, false]; return b; }
      const b = lerpBody(standBody(lx, 0.5, "reach", t, base), hang(0), smooth((u - 0.35) / 0.65));
      const r = standBody(lx, 0.5, "reach", t, base), k = smooth(win(u, 0.35, 0.7));
      b.haL = mix(r.haL, [lx - L.grip, BAR, 0], k); b.haR = mix(r.haR, [lx + L.grip, BAR, 0], k);
      b.elL = ik3(b.shL, b.haL, L.upper, L.fore, [-1, 0.35, -0.35]); b.elR = ik3(b.shR, b.haR, L.upper, L.fore, [1, 0.35, -0.35]);
      b.grip = [k >= 1, k >= 1];
      return b;
    }
    case "sit": return lerpBody(standBody(lx, 1, "down", t, base), sitBody(lx, 1, 0, t), smooth(win(t, s.t0, s.t1)));
    case "seated": return sitBody(lx, 1 - 0.4 * phoneOf(0, t), phoneOf(0, t), t);
    case "cramp": {
      const u = win(t, s.t0, s.t1);
      const b = hangBody(lx, 0.06, 0, 0.1, { ...base, trem: 1 }, -8 * Math.sin(Math.PI * u));
      // the right hand opens (0–0.15), hangs and shakes out (0.15–0.8), reaches back and regrips (0.8–1)
      const off = smooth(win(u, 0, 0.15)) * (1 - smooth(win(u, 0.8, 1)));
      const shake: V3 = [Math.sin(t * 30) * k_(16), Math.cos(t * 24) * k_(10), 0];
      const loose: V3 = add([lx + L.grip + k_(46), b.shR[1] + L.upper + L.fore - k_(30), k_(24)], shake);
      b.haR = mix(b.haR, loose, off);
      b.elR = ik3(b.shR, b.haR, L.upper, L.fore, [1, 0.6, -0.2]);
      b.grip = [true, off * 300 < 0.5];
      return b;
    }
    default: return sitBody(lx, 1, 0, t);
  }
};
// what a counter shows at t for a crossing-based check (tests): the chin height relative to the bar top
export const chinAt = (i: number, t: number) => bodyAt(i, t).head[1] + L.head * 0.85;

// ── overlays (screen space): the HUD, the three counter cards over the lanes, bubbles, day cards, the prompt ─────────────────
const P1 = (x: number) => Math.round(x * 10) / 10;
const fit = (text: string, size: number, min: number, w: number) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
const fmt = (n: number) => n.toLocaleString("en-US");
export const CARD = { y: 428, h: 160, w: 230 } as const; // counter cards: x LANES[i] ± w/2, y 428–588
export const BUBBLES: { i: number; at: number; end: number; text: string }[] = [
  { i: 0, at: 5.9, end: 7.4, text: "TOO HARD." },
  { i: 2, at: 8.45, end: 9.95, text: "NO DAYS OFF!" },
  { i: 0, at: 27.0, end: 28.9, text: "MUST BE GENETICS." },
  { i: 0, at: 36.6, end: 38.6, text: "MONDAY. FOR SURE." },
  { i: 2, at: 41.4, end: 43.0, text: "NOT ENOUGH." },
];
export const BUBBLE_Y = GROUND + 46;
// the counter comparison (45.0–47.6): the three cards pulse in turn, DISCIPLINE last (Codex QA, Dec 13: the payoff names the
// steady winner separately from OBSESSION's raw total; the scores themselves never change)
export const COMPARE: [number, number][] = [[45.0, 45.8], [46.2, 47.6], [45.6, 46.4]];
export const TAGS: { i: number; at: number; lines: string[] }[] = [
  { i: 2, at: 45.6, lines: ["MOST", "REPS"] },
  { i: 1, at: 46.2, lines: ["STEADY", "ALL YEAR"] },
];
// under each racer's feet, on the bubble row (free after 43.0 s): between the cards and the bar the climbers' heads rise to y 638
export const TAG = { y: GROUND + 46, size: 36, line: 42, pad: 16 };
export const tagBox = (g: (typeof TAGS)[number]) => {
  const w = Math.max(...g.lines.map((l) => measure(l, TAG.size))) + 2 * TAG.pad;
  return { x: LANES[g.i] - w / 2, y: TAG.y, w, h: g.lines.length * TAG.line + 2 * TAG.pad - 8 };
};
const Tag: React.FC<{ g: (typeof TAGS)[number]; t: number }> = ({ g, t }) => {
  if (t < g.at) return null;
  const age = (t - g.at) * TICK, k = smooth(clamp(age / 6)), s = 0.8 + 0.2 * Math.min(1, pop(age)), b = tagBox(g);
  const hero = g.i === 1, ink = hero ? "250,204,21" : COLORS[g.i];
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800}
      transform={`translate(${LANES[g.i]} ${b.y}) scale(${P1(s * 1000) / 1000}) translate(${-LANES[g.i]} ${-b.y})`}>
      <rect x={P1(b.x)} y={b.y} width={P1(b.w)} height={b.h} rx={18} fill="rgba(6,8,14,0.86)" stroke={`rgb(${ink})`} strokeWidth={hero ? 4 : 3}
        style={hero ? { filter: "drop-shadow(0 0 14px rgba(250,204,21,0.85))" } : undefined} />
      {g.lines.map((l, j) => (
        <text key={j} x={LANES[g.i]} y={b.y + TAG.pad + 31 + j * TAG.line} textAnchor="middle" fontSize={TAG.size}
          fill={hero ? "#FACC15" : "#F4F4F6"} letterSpacing={1}>{l}</text>
      ))}
    </g>
  );
};
const Counter: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const n = countOf(i, t), hero = i === 1, c = COLORS[i];
  const cr = CROSS[i].filter((x) => x <= t).pop();
  const age = cr !== undefined ? (t - cr) * TICK : 99;
  const s = age < 10 && t < PROMPT_AT ? 1 + 0.12 * (1 - pop(age)) : 1; // no score flash under the final prompt
  const cmp = COMPARE[i], pulse = Math.sin(Math.PI * win(t, cmp[0], cmp[1]));
  const dim = 1 - 0.55 * cardK(t), x0 = LANES[i] - CARD.w / 2;
  const size = fit(fmt(n), 62, 36, CARD.w - 24);
  return (
    <g opacity={P1(dim * 100) / 100} fontFamily={sans} fontWeight={800}>
      <rect x={x0} y={CARD.y} width={CARD.w} height={CARD.h} rx={22} fill="rgba(6,8,14,0.82)" stroke={`rgba(${c},${hero ? 1 : 0.75})`} strokeWidth={hero ? 4 : 3}
        style={hero || pulse > 0.05 ? { filter: `drop-shadow(0 0 ${P1(8 + 14 * pulse)}px rgba(${c},0.9))` } : undefined} />
      <text x={LANES[i]} y={CARD.y + 46} textAnchor="middle" fontSize={fit(NAMES[i], 30, 22, CARD.w - 28)} fill={`rgb(${c})`} letterSpacing={1}>{NAMES[i]}</text>
      <text x={LANES[i]} y={CARD.y + 126} textAnchor="middle" fontSize={size} fill={hero ? "#FFFFFF" : "#F4F4F6"} stroke="rgba(0,0,0,0.7)" strokeWidth={3} paintOrder="stroke"
        transform={`translate(${LANES[i]} ${CARD.y + 106}) scale(${P1((s + 0.1 * pulse) * 1000) / 1000}) translate(${-LANES[i]} ${-(CARD.y + 106)})`}>{fmt(n)}</text>
    </g>
  );
};
const Bubble: React.FC<{ b: (typeof BUBBLES)[number]; t: number }> = ({ b, t }) => {
  const k = smooth(win(t, b.at, b.at + 0.15)) * (1 - smooth(win(t, b.end - 0.15, b.end)));
  if (k <= 0) return null;
  const w = measure(b.text, 40) + 48, x = clamp(LANES[b.i] - w / 2, 104, 876 - w), c = COLORS[b.i];
  const s = 0.85 + 0.15 * Math.min(1, pop((t - b.at) * TICK));
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800} transform={`translate(${LANES[b.i]} ${BUBBLE_Y}) scale(${P1(s * 1000) / 1000}) translate(${-LANES[b.i]} ${-BUBBLE_Y})`}>
      <path d={`M ${LANES[b.i] - 14} ${BUBBLE_Y} L ${LANES[b.i]} ${BUBBLE_Y - 22} L ${LANES[b.i] + 14} ${BUBBLE_Y} Z`} fill="#F4F4F6" />
      <rect x={P1(x)} y={BUBBLE_Y} width={P1(w)} height={68} rx={20} fill="#F4F4F6" stroke={`rgb(${c})`} strokeWidth={4} />
      <text x={P1(x + w / 2)} y={BUBBLE_Y + 48} textAnchor="middle" fontSize={40} fill="#0B0B0F">{b.text}</text>
    </g>
  );
};
const DayCard: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS.find((x) => t > x.at - 0.25 && t < x.end);
  if (!c) return null;
  const k = cardK(t), s = 0.86 + 0.14 * Math.min(1, pop((t - c.at + 0.25) * TICK)), size = fit(c.text, 76, 50, 740);
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800}>
      <rect x={0} y={0} width={1080} height={1920} fill="rgba(2,3,6,0.42)" />
      <g transform={`translate(490 905) scale(${P1(s * 1000) / 1000}) translate(-490 -905)`}>
        <rect x={110} y={845} width={760} height={120} rx={26} fill="rgba(4,5,8,0.82)" stroke="rgba(244,244,246,0.85)" strokeWidth={3} />
        <text x={490} y={932} textAnchor="middle" fontSize={size} fill="#FFFFFF" letterSpacing={3}>{c.text}</text>
      </g>
    </g>
  );
};
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  if (t >= PROMPT_AT) {
    const age = (t - PROMPT_AT) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 72, 48, 740);
    return (
      <g fontFamily={sans} fontWeight={800}>
        <rect x={110} y={226} width={760} height={124} rx={24} fill="rgba(4,5,8,0.8)" stroke="rgba(56,189,248,0.9)" strokeWidth={4} />
        <text x={490} y={312} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
          transform={`translate(490 288) scale(${P1(s * 1000) / 1000}) translate(-490 -288)`} style={shadow}>{PROMPT}</text>
      </g>
    );
  }
  const day = dayAt(t), d = DAYS.find((x) => x.day === day)!, age = (t - d.at) * TICK;
  const s = d.at > 0 && age < 24 ? 0.85 + 0.15 * pop(age) : 1;
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={130} y={222} width={720} height={136} rx={24} fill="rgba(4,5,8,0.62)" />
      <text x={490} y={298} textAnchor="middle" fontSize={78} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" letterSpacing={3}
        transform={`translate(490 270) scale(${P1(s * 1000) / 1000}) translate(-490 -270)`} style={shadow}>{`DAY ${day}`}</text>
      <text x={490} y={342} textAnchor="middle" fontSize={fit(BET, 34, 26, 680)} fill="#F4F4F6" letterSpacing={1} style={shadow}>{BET}</text>
    </g>
  );
};
export const SCENE_3D = "race/one-bar-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = f / TICK;
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <DayCard t={t} />
        {[0, 1, 2].map((i) => <Counter key={i} i={i} t={t} />)}
        {TAGS.map((g) => <Tag key={g.i} g={g} t={t} />)}
        {BUBBLES.map((b, k) => <Bubble key={k} b={b} t={t} />)}
        <Hud t={t} />
      </svg>
    </>
  );
};

// the Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.14, 2.99], [3.3, 5.73], [6.05, 8.09], [8.5, 10.85], [11.2, 13.24], [14.65, 16.14], [16.45, 18.49], [18.9, 22.06], [23.65, 25.37], [25.7, 27.82], [28.2, 30.89], [31.6, 34.37], [35.05, 36.28], [36.6, 39.37], [39.7, 41.55], [41.85, 43.26], [43.56, 47.03], [48.05, 49.36]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
const disReps = () => CROSS[1].filter((c) => c < PROMPT_AT).map((c) => q("tick", c, 0.1));
export const oneBar: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    ...disReps(),
    q("clank", 5.5, 0.3), q("tap", 5.95, 0.3), // MOTIVATION lets go, lands
    q("tap", 8.1, 0.25), q("tap", 8.3, 0.25), // both drop
    q("clank", 10.35, 0.25), q("clank", 11.2, 0.25), // back on the bar
    ...CARDS.flatMap((c) => [q("whoosh", c.at - 0.2, 0.3), q("sub-drop", c.at, 0.32), q("deep-hit", c.end, 0.3)]),
    q("thunder", 23.7, 0.3), // the rain
    q("soft-pop", 16.2, 0.18), // the phone lights up
    q("clank", 39.4, 0.35), q("crash", 39.45, 0.2), q("clank", 41.3, 0.3), // the cramp, the regrip
    q("chime", 45.0, 0.2), q("chime", 45.6, 0.22), q("chime", 46.2, 0.26), // the counter comparison
    q("soft-pop", PROMPT_AT, 0.25),
  ],
};
