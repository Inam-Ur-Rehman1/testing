import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { measure, pop, useTick } from "./fx";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// fake-friend (owner Dec 14 2026, 4:11 PM PKT: Claude Code green light for Fake Friend ONLY; strict 1-to-1 adaptation of
// "Fake Friend vs Real Friend", unihdJSBYCk, 62.254 s at 60 fps; Codex Dec 14 6:02 AM measured map + 11:18 AM two-actor script,
// Gemini script lock 11:25 AM; owner cast lock 9:36 AM: two visible actors max). One night sidewalk, the same two characters in
// every take: the COMPANION on the left (labelled FAKE FRIEND or REAL FRIEND by take) and the FRIEND on the right. Five paired
// tests, always FAKE then REAL, each take a hard cut back to the same matched wide (no added cutaways):
//    0.00  FAKE / MUD     a car splashes the friend (1.5); the companion steps in and wipes his cheek with a cloth (3.2–4.2);
//                         the source's only push-in (4.5–6.0)
//    6.00  REAL / MUD     the same splash (7.25); the companion laughs, loses his balance and falls back into the mud (9.0–9.5),
//                         sits, gets up muddy (10.75) and laughs with him (11.0–11.75) — Codex Dec 14 source audit of the real
//                         clip (laugh → slip → muddy landing → recovery), never a deliberate roll in the mud
//   12.00  FAKE / BREAKUP the friend reads IT'S OVER on his phone, lowers it, slumps; the companion gives a brief hug (15.5)
//   18.25  REAL / BREAKUP the same message; the companion carries a pair of compact weights from the reset and sets them down
//                         between them (21.0); the friend looks at the weights, at him, and straightens up
//   24.50  FAKE / SCOOP   the friend's scoop falls (26.0) and stays on the pavement; the companion leans in, keeping his own
//   30.50  REAL / SCOOP   the same drop (32.0); the companion tips his own scoop off on purpose (33.0–33.5): two bare cones, laughs
//   36.50  FAKE / GRADES  the companion shows a green A; the friend turns his red F (37.5–38.0) and closes in on himself
//   42.50  REAL / GRADES  the friend's F first; the companion turns his own F (46.0): two F papers side by side, both relax
//   48.50  FAKE / RAIN    rain (49.5); the companion opens his umbrella over himself only (50.0–50.5); the friend shields his face
//   55.00  REAL / RAIN    the same umbrella opens (56.0), then he lets it go (58.0): the wind takes it, both stand in the rain
//   59.20  WHO STAYS BESIDE YOU?
// Mute-readable: the HUD names the take (FAKE FRIEND crimson / REAL FRIEND green) and the same tag rides over the companion.
// Full 3D: the whole scene is the baked layer drawn by the isolated R&D bench (FakeFriend3D.tsx) from the skeletons and prop
// states below; this file keeps the choreography, the projection and the flat overlays. Two actors only (the phone's IT'S OVER
// replaces the source's third figure in both breakup takes); no logos, handles or source wording.
export const END = 61.0; // 3,660 frames (reference 62.254 s, −1.25 s); phonk-heavy-5 looped once
export const S = 1.9; // rig scale: the standing figures fill the frame like the source (heads ≈ y 720, feet y 1325)
export const KS = S / 1.4;
const k_ = (v: number) => v * KS;
export const L = { upper: 62 * S, fore: 58 * S, torso: 112 * S, neck: 41 * S, head: 23 * S, thigh: 80 * S, shin: 76 * S, sh: 22 * KS, hipW: 13 * KS };
// the locked camera: eye at screen (490, 800) looking straight down −z with a lens shift, so the z = 0 plane (where the two stand)
// maps 1:1 onto the 1080 × 1920 screen; `project` is the exact same projection the 3D bench uses (zoom = the mud push-in)
export const CAM = { x: 490, y: 800, d: 1700 } as const;
export type V3 = [number, number, number];
export const project = (p: V3) => { const k = CAM.d / (CAM.d - p[2]); return { x: CAM.x + (p[0] - CAM.x) * k, y: CAM.y + (p[1] - CAM.y) * k, k }; };
export const GROUND = 1325; // the sidewalk (screen y at z = 0)
export const CURB_Z = 250, CURB_H = 38; // the curb edge (screen ≈ y 1420) and its drop to the road
export const ROAD_Y = GROUND + CURB_H;
export const WALL_Z = -380;
export const X = [300, 660] as const; // the companion (left) and the friend (right)
export const COMP = 0, FRIEND = 1;
export const PUDDLE: V3 = [660, ROAD_Y - 1, CURB_Z + 90]; // the puddle in the gutter in front of the friend

// ── the takes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Kind = "mud" | "break" | "scoop" | "grades" | "rain";
export const TAKES: { t0: number; t1: number; kind: Kind; real: boolean }[] = [
  { t0: 0, t1: 6, kind: "mud", real: false }, { t0: 6, t1: 12, kind: "mud", real: true },
  { t0: 12, t1: 18.25, kind: "break", real: false }, { t0: 18.25, t1: 24.5, kind: "break", real: true },
  { t0: 24.5, t1: 30.5, kind: "scoop", real: false }, { t0: 30.5, t1: 36.5, kind: "scoop", real: true },
  { t0: 36.5, t1: 42.5, kind: "grades", real: false }, { t0: 42.5, t1: 48.5, kind: "grades", real: true },
  { t0: 48.5, t1: 55, kind: "rain", real: false }, { t0: 55, t1: END, kind: "rain", real: true },
];
export const takeAt = (t: number) => {
  let i = 0;
  for (let k = 1; k < TAKES.length; k++) if (t >= TAKES[k].t0) i = k;
  return { ...TAKES[i], i, u: t - TAKES[i].t0 };
};
export const PROMPT_AT = 59.2, PROMPT = "WHO STAYS BESIDE YOU?", BET = "SAME MOMENT, TWO FRIENDS";
export const LABELS = ["FAKE FRIEND", "REAL FRIEND"] as const;
export const LABEL_RGB = ["239,68,68", "34,197,94"] as const;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bell = (t: number, a: number, b: number, c: number, d: number) => smooth(win(t, a, b)) * (1 - smooth(win(t, c, d)));

// beats in take time u (s after the cut); every FAKE / REAL pair shares the same setup and first event
export const B = {
  walk: 1.3, // both arrive walking (moving from frame 0 of every take) and settle by 1.3 s
  splash: [1.5, 1.25], // FAKE / REAL mud: the car's wheel hits the puddle (abs 1.5 / 7.25)
  wipe: [3.2, 4.2], // FAKE mud: the cloth on the friend's cheek (contact from 3.2)
  // REAL mud end (Codex QA): the muddy forearm comes up 11.0–11.25, the friend throws his head back laughing 11.3–11.6 (staggered,
  // never a wipe), the arm drops 11.6–11.9 so the cut at 12.0 lands on two laughing, separate silhouettes
  armDown: [5.6, 5.9],
  push: [4.5, 5.0, 1.35], // FAKE mud: the source's one push-in (4.5 → 5.0, ×1.35, held to the cut at 6.0)
  laugh: [1.5, 2.95], slip: 3.0, land: 3.5, rise: [4.5, 4.75], reach: [5.0, 5.25, 5.75], // REAL mud (Gemini lock 4:32 PM PKT)
  read: [0.45, 0.9, 2.0, 2.45], slump: [2.4, 3.0], hug: [3.0, 3.5, 5.4, 5.9], // breakup (hug: FAKE)
  // REAL breakup (Codex QA Dec 14 6:26 PM): he walks the weights in and squats them onto the pavement (21.0); the friend looks, steps
  // in and squats beside him, both grip (21.75) and lift together (21.8–22.3, before Adam's 22.0 line), then three synchronized curls
  carry: [1.7, 2.25, 2.75], look: [2.6, 3.0], grip: [2.95, 3.25, 3.5], lift: [3.55, 4.05], curl: [4.4, 5.9], straighten: [3.55, 4.3],
  drop: [1.5, 2.0], lean: [2.2, 3.0], tip: [2.5, 2.6, 3.0], scoopLaugh: 3.3, // scoops
  lick: [[3.3, 3.6, 3.9, 4.2], [4.7, 4.95, 5.15, 5.4]], turnAway: [4.3, 4.9], floorLook: [3.0, 3.5], sigh: [5.0, 5.7], // FAKE scoop reactions
  showA: [0.4, 0.8], turnF: [1.0, 1.5], closeIn: [2.0, 2.8], step: [3.0, 3.8], ownF: [3.4, 3.9], relax: [4.2, 5.0], // grades
  brag: [4.0, 4.5, 5.2, 5.7], hide: [4.4, 5.0], // FAKE grades: he holds his A up high; the friend lowers his F and turns away
  rain: [1.0, 0.5], open: [[1.5, 2.0], [1.0, 1.5]], shield: [1.2, 1.7], glance: [2.0, 2.5], release: 3.0, fly: 1.1, upLook: [3.4, 4.2], together: [4.4, 5.0], // rain
  hugSelf: [2.9, 3.5], plead: [4.0, 4.5, 5.0, 5.4], sidestep: [4.6, 5.3], wipeFace: [5.6, 5.9, 6.1, 6.4], // FAKE rain reactions
} as const;

// ── the skeleton (screen x / y at z = 0, plus z toward the camera) ───────────────────────────────────────────────────────────
export type Body = { head: V3; neck: V3; shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3; hip: V3; hiL: V3; hiR: V3; knL: V3; knR: V3; ftL: V3; ftR: V3; trem: number; wet: number };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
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
// a hand target out of reach is pulled back along the line from the shoulder, so the arm never over-stretches
const reach = (sh: V3, h: V3, max = (L.upper + L.fore) * 0.97): V3 => {
  const d: V3 = [h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]], n = Math.hypot(...d);
  return n <= max ? h : [sh[0] + (d[0] / n) * max, sh[1] + (d[1] / n) * max, sh[2] + (d[2] / n) * max];
};
type BuildOpts = { shake?: number; trem?: number; elOut?: number; knee?: V3; knOut?: number; wet?: number; headX?: number; headUp?: number; headDown?: number; headBack?: number };
const build = (sh: V3, hip: V3, haL: V3, haR: V3, ftL: V3, ftR: V3, o: BuildOpts = {}): Body => {
  const shL = add(sh, [-L.sh, 4 - (o.shake ?? 0), 0]), shR = add(sh, [L.sh, 4 + (o.shake ?? 0), 0]); // laughing: the shoulders rock alternately
  const hiL = add(hip, [-L.hipW, 0, 0]), hiR = add(hip, [L.hipW, 0, 0]);
  haL = reach(shL, haL); haR = reach(shR, haR);
  const eo = o.elOut ?? 1;
  const elL = ik3(shL, haL, L.upper, L.fore, [-eo, 0.35, -0.3]), elR = ik3(shR, haR, L.upper, L.fore, [eo, 0.35, -0.3]);
  const kh = o.knee ?? [0, -0.1, 1], ko = o.knOut ?? 0.12;
  const knL = ik3(hiL, ftL, L.thigh, L.shin, [kh[0] - ko, kh[1], kh[2]]), knR = ik3(hiR, ftR, L.thigh, L.shin, [kh[0] + ko, kh[1], kh[2]]);
  const up: V3 = [sh[0] - hip[0], sh[1] - hip[1], sh[2] - hip[2]], ul = Math.hypot(...up) || 1;
  const dir: V3 = [up[0] / ul + (o.headX ?? 0), up[1] / ul + (o.headDown ?? 0) - (o.headUp ?? 0) * 0.2, up[2] / ul + (o.headDown ?? 0) * 0.6 - (o.headBack ?? 0)];
  const dl = Math.hypot(...dir) || 1;
  const neck = add(sh, [(dir[0] / dl) * 10, (dir[1] / dl) * 10, (dir[2] / dl) * 10]);
  const head = add(sh, [(dir[0] / dl) * L.neck, (dir[1] / dl) * L.neck, (dir[2] / dl) * L.neck]);
  return { head, neck, shL, shR, elL, elR, haL, haR, hip, hiL, hiR, knL, knR, ftL, ftR, trem: o.trem ?? 0, wet: o.wet ?? 0 };
};
export const lerpBody = (a: Body, b: Body, k: number): Body => {
  const o = { ...b } as Body;
  for (const key of ["head", "neck", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "hiL", "hiR", "knL", "knR", "ftL", "ftR"] as const) o[key] = mix(a[key], b[key], k);
  o.trem = lerp(a.trem, b.trem, k); o.wet = lerp(a.wet, b.wet, k);
  return o;
};

// a standing / walking pose. slump: shoulders forward and down, head bowed · crouch: knees bend, hips drop · lean: the
// shoulders shift (x) · laugh: shoulders bounce, head back · look: head turned toward x (−1 left … 1 right) · up: chin up
type Stand = { squat?: number; x: number; z?: number; walk?: number; ph?: number; slump?: number; crouch?: number; lean?: number; laugh?: number; look?: number; up?: number; down?: number; t?: number; haL?: V3 | null; haR?: V3 | null; wet?: number; trem?: number; hunch?: number };
export const HIP_STAND = GROUND - (L.thigh + L.shin) * 0.97;
const standBody = (s: Stand): Body => {
  const z = s.z ?? 0, walk = s.walk ?? 0, ph = s.ph ?? 0, sl = s.slump ?? 0, cr = s.crouch ?? 0, t = s.t ?? 0;
  const bounce = (s.laugh ?? 0) * Math.abs(Math.sin(t * 11)) * k_(7);
  const sq = s.squat ?? 0;
  const hipY = HIP_STAND - Math.abs(Math.sin(ph * Math.PI)) * walk * k_(6) + cr * k_(70) + sl * k_(6) + sq * (GROUND - k_(80) - HIP_STAND);
  const hip: V3 = [s.x, hipY, z - cr * k_(24) - sq * k_(30)];
  const hunch = Math.max(sl, s.hunch ?? 0);
  const sh0: V3 = [s.x + (s.lean ?? 0), hipY - L.torso + hunch * k_(26) + cr * k_(6) - bounce, z + hunch * k_(30) + cr * k_(46) - (s.laugh ?? 0) * k_(8)];
  const sh = mix(sh0, [hip[0], hip[1] - L.torso * 0.5, hip[2] + L.torso * 0.8], sq);
  const st = k_(36) * walk * Math.sin(ph * Math.PI);
  const ftL: V3 = [s.x - k_(16), GROUND - Math.max(0, Math.sin(ph * Math.PI)) * walk * k_(18), z + st];
  const ftR: V3 = [s.x + k_(16), GROUND - Math.max(0, -Math.sin(ph * Math.PI)) * walk * k_(18), z - st];
  const swing = walk * Math.sin(ph * Math.PI) * k_(26);
  const downL: V3 = [sh[0] - k_(34) - hunch * k_(4), sh[1] + k_(138) - hunch * k_(10), sh[2] + 8 - swing];
  const downR: V3 = [sh[0] + k_(34) + hunch * k_(4), sh[1] + k_(138) - hunch * k_(10), sh[2] + 8 + swing];
  return build(sh, hip, s.haL ?? downL, s.haR ?? downR, ftL, ftR, {
    elOut: 0.18, knee: [0, -0.1, 1], knOut: 0.1 + cr * 0.2 + sq * 0.3, wet: s.wet ?? 0, trem: s.trem ?? 0, shake: (s.laugh ?? 0) * k_(5) * Math.sin(t * 13),
    headX: (s.look ?? 0) * 0.32, headUp: s.up ?? 0, headDown: sl * 0.9 + (s.down ?? 0), headBack: (s.laugh ?? 0) * 0.22 * (0.6 + 0.4 * Math.abs(Math.sin(t * 11))),
  });
};
// seated on the sidewalk after the fall: legs out in front, knees up, hands planted behind
const seatedBody = (x: number, t: number, laugh: number): Body => {
  const hip: V3 = [x, GROUND - k_(26), -k_(30)], sh: V3 = [x - k_(6), GROUND - k_(26) - L.torso * 0.93, -k_(64)];
  const b = Math.abs(Math.sin(t * 11)) * laugh * k_(6);
  sh[1] -= b;
  const haL: V3 = [x - k_(58), GROUND - 4, -k_(110)], haR: V3 = [x + k_(58), GROUND - 4, -k_(110)];
  const ftL: V3 = [x - k_(30), GROUND - 2, k_(150)], ftR: V3 = [x + k_(30), GROUND - 2, k_(140)];
  return build(sh, hip, haL, haR, ftL, ftR, { elOut: 0.9, knee: [0, -1, 0.3], knOut: 0.2, headBack: 0.25 * laugh, wet: 0.6 });
};
// the grounded back-fall (Codex QA Dec 14): the slipping right foot skids forward along the pavement while the left stays planted,
// the hips drop back (accelerating) and the torso rotates backward, landing seated at B.land — never airborne, legs always above the
// pavement. p: 0 at the slip → 1 at the contact (equals seatedBody at the contact frame); fling: the arms thrown out for balance.
const fallBody = (x: number, p: number, fling: number, st: Body): Body => {
  const d = Math.pow(p, 1.5), e = (smooth(p) + p) / 2;
  const hip: V3 = [x, lerp(HIP_STAND, GROUND - k_(26), d), lerp(0, -k_(30), e)];
  const off: V3 = [lerp(0, -k_(6), e), lerp(-L.torso, -L.torso * 0.93, e), lerp(0, -k_(34), e)];
  const sh = add(hip, off);
  const ftL: V3 = [lerp(x - k_(16), x - k_(30), e), lerp(GROUND, GROUND - 2, e), lerp(0, k_(150), smooth(clamp(p * 1.4 - 0.4)))];
  const ftR: V3 = [lerp(x + k_(16), x + k_(30), e), lerp(GROUND, GROUND - 2, e), lerp(0, k_(140), smooth(clamp(p * 1.6)))];
  const plant = smooth(clamp((p - 0.35) / 0.65));
  const haL = mix([sh[0] - k_(90), sh[1] + k_(30), k_(20)], [x - k_(58), GROUND - 4, -k_(110)], plant);
  const haR = mix([sh[0] + k_(90), sh[1] + k_(20), k_(20)], [x + k_(58), GROUND - 4, -k_(110)], plant);
  const b = build(sh, hip, mix(st.haL, haL, fling), mix(st.haR, haR, fling), ftL, ftR,
    { elOut: lerp(0.18, 0.9, e), knee: [0, lerp(-0.1, -1, e), lerp(1, 0.3, e)], knOut: lerp(0.1, 0.2, e), wet: 0.6 * e });
  return b;
};

// REAL breakup: where each stands over the weights, and the synchronized curl (3 reps over B.curl), hand x given
export const W_X = [410, 600] as const;
const curlHand = (x: number, u: number, side: number): V3 => {
  const v = win(u, B.curl[0], B.curl[1]), c = (1 - Math.cos(v * Math.PI * 6)) / 2 * (v > 0 && v < 1 ? 1 : 0);
  const sh = HIP_STAND - L.torso;
  return [x + side * k_(10) * c, sh + k_(132) - c * k_(96), 8 + c * k_(46)];
};
// both arrive walking at the start of every take (matched resets): from 120 px left, settled by B.walk
const arrive = (i: number, u: number) => ({ x: X[i] - 120 * (1 - smooth(win(u, 0, B.walk))), walk: 1 - smooth(win(u, 0.85, B.walk)), ph: u * 2.3 });
// the friend's head and cheek (the wipe / hug targets), from his own pose
const cheek = (f: Body): V3 => [f.head[0] - k_(18), f.head[1] + k_(8), f.head[2] + k_(14)];

const friendBody = (t: number): Body => {
  const T = takeAt(t), u = T.u, a = arrive(FRIEND, u), r = T.real ? 1 : 0;
  const base: Stand = { ...a, t };
  switch (T.kind) {
    case "mud": {
      const sp = B.splash[r], hit = bell(u, sp, sp + 0.15, sp + 0.55, sp + 1.1); // recoil from the splash
      // from F0 he watches the car come (head left), and tries a late step-back dodge just before the wheel hits
      const watch = -0.7 * (1 - smooth(win(u, sp + 0.15, sp + 0.6))), dodge = bell(u, sp - 0.5, sp - 0.15, sp + 0.05, sp + 0.4);
      const joinLaugh = T.real ? smooth(win(u, 4.3, 4.8)) : 0;
      const armsUp: V3 = [X[1] - k_(24), HIP_STAND - L.torso - k_(10), k_(60)], armsUp2: V3 = [X[1] + k_(30), HIP_STAND - L.torso - k_(20), k_(56)];
      const wiped = !T.real && u > B.wipe[0] ? bell(u, B.wipe[0] - 0.2, B.wipe[0], B.wipe[1], B.wipe[1] + 0.3) : 0;
      return standBody({ ...base, lean: -hit * k_(14) - dodge * k_(16), slump: (1 - joinLaugh) * smooth(win(u, sp + 0.6, sp + 1.3)) * 0.55 - wiped * 0.2,
        look: watch + (T.real ? -0.6 * smooth(win(u, sp + 0.9, sp + 1.6)) : -0.5 * wiped), laugh: joinLaugh, up: T.real ? 0.9 * bell(u, 5.3, 5.5, 5.7, 5.95) : 0,
        haL: hit > 0.02 ? mix([X[1] - k_(34), HIP_STAND - L.torso + k_(138), 8], armsUp, hit) : null, haR: hit > 0.02 ? mix([X[1] + k_(34), HIP_STAND - L.torso + k_(138), 8], armsUp2, hit) : null, wet: u > sp ? 0.7 : 0 });
    }
    case "break": {
      const raise = bell(u, B.read[0], B.read[1], B.read[2], B.read[3]), sl = smooth(win(u, B.slump[0], B.slump[1]));
      const lookW = T.real ? bell(u, B.look[0], B.look[0] + 0.25, B.look[1], B.look[1] + 0.2) : 0, lookC = T.real ? smooth(win(u, B.look[1], B.look[1] + 0.3)) : 0;
      const up = T.real ? smooth(win(u, B.straighten[0], B.straighten[1])) : 0;
      const hugged = !T.real ? bell(u, B.hug[1] - 0.2, B.hug[1] + 0.2, B.hug[2], B.hug[3]) : 0;
      const sh: V3 = [X[1], HIP_STAND - L.torso, 0];
      // the phone in his right hand: hangs at his side, comes up in front of his chest to read, goes back down
      // Codex QA Dec 14: the phone comes up higher and squarer to the lens so IT'S OVER reads at phone size
      const phoneHand: V3 = mix([X[1] + k_(36), sh[1] + k_(132), k_(10)], [X[1] + k_(2), sh[1] + k_(40), k_(96)], raise);
      if (!T.real) return standBody({ ...base, slump: sl * (1 - hugged * 0.3), haR: mix(phoneHand, [X[1] + k_(30), sh[1] + k_(132), k_(16)], sl * (1 - raise)),
        down: raise * 0.35, look: -0.4 * hugged, lean: -hugged * k_(6) });
      // REAL: looks at the weights, steps in beside him, squats, grips weight 1 with his left hand, lifts with him, curls in sync
      const step = smooth(win(u, B.grip[0], B.grip[1])), x = lerp(a.x, W_X[1], step);
      const sq = smooth(win(u, B.grip[1], B.grip[2])) * (1 - smooth(win(u, B.lift[0], B.lift[1])));
      const reachW = smooth(win(u, B.grip[1], B.grip[2])), lifted = smooth(win(u, B.lift[0], B.lift[1]));
      const restL: V3 = [x - k_(34), sh[1] + k_(138), 8], pocket: V3 = [x + k_(30), sh[1] + k_(132), k_(16)];
      const haL = mix(mix(restL, WEIGHTS_DOWN[1], reachW), curlHand(x - k_(34), u, 1), lifted);
      const haR = mix(phoneHand, pocket, sl * (1 - raise));
      const drop = sq * (GROUND - k_(80) - HIP_STAND); // the phone hand rides down with the squat
      return standBody({ ...base, x, walk: Math.max(a.walk, step > 0.02 && step < 0.98 ? 0.6 : 0), ph: u * 2.3, squat: sq, haL, haR: [haR[0] - X[1] + x, haR[1] + drop * 0.8, haR[2] + sq * k_(110)],
        slump: sl * (1 - up * 0.85) * (1 - reachW), down: raise * 0.35 + lookW * 0.5, look: -0.7 * Math.max(lookW, lookC * (1 - up * 0.3)), laugh: 0.4 * smooth(win(u, B.curl[0], B.curl[0] + 0.5)) });
    }
    case "scoop": {
      const sh: V3 = [X[1], HIP_STAND - L.torso, 0];
      const cone: V3 = [X[1] - k_(20), sh[1] + k_(70), k_(66)];
      const dropped = smooth(win(u, B.drop[0], B.drop[1])), laughK = T.real ? smooth(win(u, B.scoopLaugh, B.scoopLaugh + 0.4)) : 0;
      // FAKE: stares at the scoop on the pavement, looks over at the cone the companion keeps eating, then sighs and sags
      const fl = T.real ? 0 : bell(u, B.floorLook[0], B.floorLook[1], 3.7, 4.0), envy = T.real ? 0 : bell(u, 3.9, 4.3, 4.8, 5.1), sigh = T.real ? 0 : smooth(win(u, B.sigh[0], B.sigh[1]));
      return standBody({ ...base, haL: a.walk > 0.5 ? null : mix([X[1] - k_(34), sh[1] + k_(138), 8], cone, smooth(win(u, 0.9, 1.3)) * (1 - sigh * 0.5)), slump: dropped * 0.55 * (1 - laughK) + sigh * 0.3,
        down: dropped * 0.4 * (1 - laughK) + fl * 0.6 - envy * 0.2, look: T.real ? -0.6 * smooth(win(u, B.tip[0], B.tip[0] + 0.3)) : -0.7 * envy, laugh: laughK });
    }
    case "grades": {
      const sh: V3 = [X[1], HIP_STAND - L.torso, 0];
      const held: V3 = [X[1] - k_(6), sh[1] + k_(66), k_(74)];
      const sl = smooth(win(u, T.real ? 1.8 : B.closeIn[0], T.real ? 2.4 : B.closeIn[1])), rel = T.real ? smooth(win(u, B.relax[0], B.relax[1])) : 0;
      const hide = T.real ? 0 : smooth(win(u, B.hide[0], B.hide[1])), glanceA = T.real ? 0 : bell(u, 4.0, 4.3, 4.5, 4.8);
      const h2: V3 = [held[0] + hide * k_(10), held[1] + hide * k_(64), held[2] - hide * k_(30)];
      return standBody({ ...base, haL: h2, haR: [h2[0] + k_(28), h2[1] + 4, h2[2] - 4], slump: sl * 0.7 * (1 - rel), hunch: sl * 0.5 * (1 - rel) + hide * 0.2,
        look: T.real ? -0.6 * bell(u, B.ownF[1], B.ownF[1] + 0.3, 5.6, 6.0) : -0.4 * smooth(win(u, 0.3, 0.8)) * (1 - sl) - 0.6 * glanceA + 0.7 * hide * (1 - glanceA), laugh: rel * 0.5 });
    }
    case "rain": {
      const rs = B.rain[r], sh: V3 = [X[1], HIP_STAND - L.torso, 0];
      const shield = T.real ? bell(u, rs + 0.2, rs + 0.7, B.release + 0.2, B.release + 0.7) : smooth(win(u, B.shield[0], B.shield[1]));
      const free = T.real ? smooth(win(u, B.upLook[0], B.upLook[1])) : 0, tog = T.real ? smooth(win(u, B.together[0], B.together[1])) : 0;
      const armUp: V3 = [X[1] + k_(4), sh[1] - k_(24), k_(70)], palmL: V3 = [X[1] - k_(90), sh[1] + k_(70), k_(30)], palmR: V3 = [X[1] + k_(90), sh[1] + k_(70), k_(30)];
      const defL: V3 = [X[1] - k_(34), sh[1] + k_(138), 8], defR: V3 = [X[1] + k_(34), sh[1] + k_(138), 8];
      if (!T.real) { // FAKE: shields, then wraps his arms round himself shivering, looks over to plead, wipes the rain off his face
        const hs = smooth(win(u, B.hugSelf[0], B.hugSelf[1])), pl = bell(u, ...B.plead), wf = bell(u, ...B.wipeFace);
        const crossR: V3 = [X[1] - k_(26), sh[1] + k_(40), k_(40)], crossL: V3 = [X[1] + k_(26), sh[1] + k_(46), k_(36)];
        const faceR: V3 = [X[1] - k_(14), sh[1] - k_(24), k_(70)]; // straight up from the crossed arm (no elbow swing)
        const r0 = mix(mix(defR, armUp, shield * (1 - hs)), crossR, hs);
        return standBody({ ...base, haR: mix(r0, faceR, wf), haL: mix(defL, crossL, hs), hunch: Math.max(shield * 0.7, hs * 0.6), trem: hs * 0.8,
          look: -0.7 * pl, down: wf * 0.3, wet: smooth(win(u, rs, rs + 1.5)), t });
      }
      return standBody({ ...base, haR: mix(mix(defR, armUp, shield), palmR, free), haL: mix(defL, palmL, free * (1 - tog * 0.6)), hunch: shield * 0.7,
        up: free * 1.2, laugh: free * 0.8, look: -0.3 * tog, wet: smooth(win(u, rs, rs + 1.5)), t });
    }
  }
};
const companionBody = (t: number, f: Body): Body => {
  const T = takeAt(t), u = T.u, a = arrive(COMP, u), r = T.real ? 1 : 0;
  const base: Stand = { ...a, t };
  switch (T.kind) {
    case "mud": {
      if (!T.real) { // FAKE: steps in and wipes the friend's cheek with the cloth in his right hand
        const step = smooth(win(u, B.wipe[0] - 0.7, B.wipe[0] - 0.1)), x = lerp(a.x, X[0] + 150, step);
        const scrub = u > B.wipe[0] && u < B.wipe[1] ? Math.sin((u - B.wipe[0]) * 14) * k_(8) : 0;
        const c = cheek(f), hand: V3 = [c[0] - k_(4), c[1] + scrub, c[2] + k_(10)];
        const at = bell(u, B.wipe[0] - 0.45, B.wipe[0], B.wipe[1] + 0.4, B.wipe[1] + 1.0);
        const rest: V3 = [x + k_(34), HIP_STAND - L.torso + k_(138), 8];
        return standBody({ ...base, x, walk: Math.max(a.walk, u > B.wipe[0] - 0.7 && u < B.wipe[0] - 0.1 ? 0.6 : 0), ph: u * 2.3, haR: mix(rest, hand, at), look: 0.6 * step - 0.4 * (1 - smooth(win(u, B.splash[0], B.splash[0] + 0.5))), lean: at * k_(10) });
      }
      // REAL: laughs at the splash, loses his balance, falls back into the mud, sits, gets up, laughs with him
      // the laughing hand eases up to his belly from the exact resting hand (no snap), and back down before the slip
      const lg = bell(u, B.laugh[0], B.laugh[0] + 0.3, B.laugh[1] - 0.25, B.slip);
      const restL: V3 = [a.x - k_(34), HIP_STAND - L.torso + k_(138), 8], belly: V3 = [a.x + k_(4), HIP_STAND - L.torso + k_(96), k_(44)];
      const stand = standBody({ ...base, laugh: lg, look: 0.5 * lg - 0.4 * (1 - smooth(win(u, B.splash[1], B.splash[1] + 0.5))), lean: -lg * k_(6), haL: u > B.laugh[0] && u < B.slip ? mix(restL, belly, lg) : null, t });
      if (u < B.slip) return stand;
      // slip (arms flung out, 9.00–9.25) → back-fall (9.25–9.50, hits the pavement at 9.50) → settles sitting (9.50–9.80)
      const x = X[0];
      if (u < B.land) return fallBody(x, win(u, B.slip, B.land), smooth(win(u, B.slip, B.slip + 0.22)), stand);
      const seat = seatedBody(x, t, smooth(win(u, B.land + 0.5, B.land + 0.9)));
      if (u < B.rise[0]) return seat;
      const upB = standBody({ ...base, x, walk: 0, laugh: smooth(win(u, B.rise[1], B.rise[1] + 0.3)), look: 0.5, t, wet: 0.6 });
      if (u < B.rise[1]) return lerpBody(seat, upB, smooth(win(u, B.rise[0], B.rise[1])));
      // up and laughing, a step closer; at 11.00 the muddy right arm is bent across his own chest, by 11.25 the bare muddy forearm
      // rises in front of the friend's face region (in front of the head, never through it) and holds through 11.75 while both laugh
      const sx = lerp(x, x + 150, smooth(win(u, B.rise[1], B.reach[0])));
      const chest: V3 = [sx + k_(12), HIP_STAND - L.torso + k_(52), k_(44)];
      // the bare muddy forearm held up beside / below the friend's chin (shown, never wiping); his own head turns to the camera
      const face: V3 = [f.head[0] - k_(30), f.head[1] + k_(30), f.head[2] + L.head + k_(30)];
      const bent = smooth(win(u, B.rise[1], B.reach[0])), rk = bell(u, B.reach[0], B.reach[1], B.armDown[0], B.armDown[1]);
      const rest: V3 = [sx + k_(34), HIP_STAND - L.torso + k_(138), 8];
      return standBody({ ...base, x: sx, walk: u > B.rise[1] && u < B.reach[0] ? 0.5 : 0, ph: u * 2.3, laugh: 1, look: 0.6 - 0.5 * rk, up: 0.5 * rk, haR: mix(mix(rest, chest, bent * (1 - smooth(win(u, B.armDown[0], B.armDown[1])) * 0.6)), face, rk), t, wet: 0.6 });
    }
    case "break": {
      if (!T.real) { // FAKE: steps over and gives a brief hug, then lets go
        // Codex QA Dec 14: a side hug that reads at phone size — he stands shoulder to shoulder beside the friend (two separate
        // silhouettes), his right arm across the friend's shoulders with the hand cupping the far shoulder, his left hand on the near arm
        const k = bell(u, B.hug[0], B.hug[1], B.hug[2], B.hug[3]), x = lerp(a.x, X[1] - k_(112), smooth(win(u, B.hug[0], B.hug[1])) * (1 - smooth(win(u, B.hug[2] + 0.1, B.hug[3]))));
        const far: V3 = [f.shR[0] - k_(2), f.shR[1] - k_(8), f.shR[2] + k_(6)], near: V3 = [f.shL[0] + k_(2), f.shL[1] + k_(46), f.shL[2] + k_(26)];
        const rest = standBody({ ...base, x, t });
        return standBody({ ...base, x, walk: Math.max(a.walk, (u > B.hug[0] && u < B.hug[1]) || (u > B.hug[2] && u < B.hug[3]) ? 0.6 : 0), ph: u * 2.3,
          haR: mix(rest.haR, far, k), haL: mix(rest.haL, near, k), look: 0.7 * k, slump: 0.15 * k, lean: k * k_(10) });
      }
      // REAL: the weights hang from both hands from the reset; he walks to the middle, crouches and sets them down, rises
      const go = smooth(win(u, B.carry[0], B.carry[1])), x = lerp(a.x, W_X[0], go);
      const sq = smooth(win(u, B.carry[1], B.carry[2])) * (1 - smooth(win(u, B.lift[0], B.lift[1])));
      const sh = HIP_STAND - L.torso;
      const restL: V3 = [x - k_(34), sh + k_(138), 8], restR: V3 = [x + k_(34), sh + k_(138), 8];
      const down = smooth(win(u, B.carry[1], B.carry[2])), up = smooth(win(u, B.lift[0], B.lift[1]));
      const letGo = smooth(win(u, B.carry[2] + 0.2, B.grip[2] - 0.1)); // his right hand leaves weight 1 for the friend
      const knee: V3 = [x + k_(44), GROUND - k_(120), k_(100)];
      const haL = mix(mix(restL, WEIGHTS_DOWN[0], down), curlHand(x - k_(34), u, -1), up);
      const haR = mix(mix(restR, WEIGHTS_DOWN[1], down), knee, letGo * (1 - up)) as V3;
      return standBody({ ...base, x, walk: Math.max(a.walk, u > B.carry[0] && u < B.carry[1] ? 0.6 : 0), ph: u * 2.3, squat: sq, haL, haR: up > 0 ? mix(haR, restR, up) : haR,
        look: 0.5 * smooth(win(u, B.carry[2], B.carry[2] + 0.3)) * (1 - up * 0.4), laugh: 0.4 * smooth(win(u, B.curl[0], B.curl[0] + 0.5)), t });
    }
    case "scoop": {
      const sh: V3 = [a.x, HIP_STAND - L.torso, 0];
      const cone: V3 = [a.x + k_(20), sh[1] + k_(70), k_(66)];
      const hold = a.walk > 0.5 ? null : mix([a.x + k_(34), sh[1] + k_(138), 8], cone, smooth(win(u, 0.9, 1.3)));
      if (!T.real) { // FAKE: leans in close, his own cone lifted away and kept
        const ln = smooth(win(u, B.lean[0], B.lean[1]));
        const lifted: V3 = [a.x - k_(30), sh[1] + k_(30), k_(60)];
        const lk = Math.max(bell(u, ...B.lick[0]), bell(u, ...B.lick[1])), away = smooth(win(u, B.turnAway[0], B.turnAway[1]));
        const mouth: V3 = [a.x + k_(16), sh[1] - k_(6), k_(70)];
        const held = hold && mix(hold, [a.x + k_(10), sh[1] + k_(96), 8], ln);
        return standBody({ ...base, lean: ln * k_(40) * (1 - away * 0.7), look: 0.7 * ln * (1 - away) - 0.5 * away, down: lk * 0.3, haR: held && mix(held, mouth, lk),
          haL: ln > 0.02 ? mix([a.x - k_(34), sh[1] + k_(138), 8], lifted, ln * (1 - away)) : null });
      }
      // REAL: looks at the dropped scoop, then turns his wrist and tips his own off; laughs with him
      const lk = smooth(win(u, B.drop[1], B.drop[1] + 0.3)), tip = bell(u, B.tip[0], B.tip[1], B.tip[2] + 0.3, B.tip[2] + 0.8);
      const laughK = smooth(win(u, B.scoopLaugh, B.scoopLaugh + 0.4));
      return standBody({ ...base, look: 0.6 * lk, haR: hold && add(hold, [tip * k_(12), tip * k_(10), 0]), laugh: laughK });
    }
    case "grades": {
      const sh: V3 = [a.x, HIP_STAND - L.torso, 0];
      const step = T.real ? 0 : smooth(win(u, B.step[0], B.step[1])), x = lerp(a.x, X[0] + 70, step);
      const shown = T.real ? 0 : smooth(win(u, B.showA[0], B.showA[1]));
      const brag = T.real ? 0 : bell(u, ...B.brag);
      const held: V3 = [x + k_(6), sh[1] + k_(66) - shown * k_(30) - brag * k_(110), k_(74) - brag * k_(10)];
      const rel = T.real ? smooth(win(u, B.relax[0], B.relax[1])) : 0;
      return standBody({ ...base, x, walk: Math.max(a.walk, step > 0 && step < 1 ? 0.5 : 0), ph: u * 2.3, haL: [held[0] - k_(28), held[1] + 4, held[2] - 4], haR: held,
        up: shown * 0.5 + brag * 0.6, look: T.real ? 0.6 * smooth(win(u, B.turnF[1], B.turnF[1] + 0.3)) : 0.4 * step * (1 - brag), laugh: rel * 0.5 + brag * 0.6 });
    }
    case "rain": {
      const op = smooth(win(u, B.open[r][0], B.open[r][1])), sh: V3 = [a.x, HIP_STAND - L.torso, 0];
      // the umbrella in his LEFT (outer) hand: closed at his side, then raised so the canopy covers him alone
      const low: V3 = [a.x - k_(36), sh[1] + k_(130), 10], high: V3 = [a.x - k_(26), sh[1] + k_(8), k_(34)];
      if (!T.real) { // FAKE: glances at the pleading friend, turns his face away and side-steps further under his own umbrella
        const ss = smooth(win(u, B.sidestep[0], B.sidestep[1])), x = a.x - ss * k_(44), gl = bell(u, 4.1, 4.4, 4.6, 4.9);
        const lo: V3 = [x - k_(36), sh[1] + k_(130), 10], hi: V3 = [x - k_(26), sh[1] + k_(8), k_(34)];
        return standBody({ ...base, x, walk: Math.max(a.walk, ss > 0.02 && ss < 0.98 ? 0.5 : 0), ph: u * 2.3, haL: a.walk > 0.5 ? null : mix(lo, hi, op), look: -0.15 * op + 0.5 * gl - 0.5 * ss });
      }
      const rel = smooth(win(u, B.release, B.release + 0.25)), free = smooth(win(u, B.upLook[0], B.upLook[1])), tog = smooth(win(u, B.together[0], B.together[1]));
      const x = lerp(a.x, X[0] + 150, tog);
      const thrown: V3 = [x - k_(40), sh[1] - k_(70), k_(30)], palm: V3 = [x - k_(90), sh[1] + k_(70), k_(30)];
      const shoulder: V3 = [f.shL[0] - k_(4), f.shL[1] + k_(6), f.shL[2] - k_(10)];
      return standBody({ ...base, x, walk: Math.max(a.walk, tog > 0.02 && tog < 0.98 ? 0.5 : 0), ph: u * 2.3, haL: a.walk > 0.5 ? null : mix(mix(mix(low, high, op), thrown, rel), palm, free),
        haR: tog > 0.02 ? mix([x + k_(34), sh[1] + k_(138), 8], shoulder, tog) : null, look: 0.5 * smooth(win(u, B.glance[0], B.glance[1])) * (1 - free) + 0.3 * tog, up: free * 1.2, laugh: free * 0.8, wet: free, t });
    }
  }
};
export const bodies = (t: number): [Body, Body] => { const f = friendBody(t); return [companionBody(t, f), f]; };

// ── prop states (the 3D bench draws them; tests check their continuity) ──────────────────────────────────────────────────────
// Codex QA Dec 14: the car is already entering on F0, its nose in frame at the left edge, at the same spot at both mud resets
// (matched geometry); it reaches the puddle at the splash, then keeps going at the same speed
export const CAR_X0 = 20;
export const carSpeed = (real: boolean) => (PUDDLE[0] - CAR_X0) / B.splash[real ? 1 : 0];
export const carX = (t: number) => { const T = takeAt(t); if (T.kind !== "mud") return null; const x = CAR_X0 + T.u * carSpeed(T.real); return x < 1900 ? x : null; };
// 0 before the splash, 0 → 1 while the spray flies (0.7 s); mud stays on the friend for the rest of the take
export const splashK = (t: number) => { const T = takeAt(t); if (T.kind !== "mud") return -1; return (T.u - B.splash[T.real ? 1 : 0]) / 0.7; };
export const mudOn = (i: number, t: number) => {
  const T = takeAt(t);
  if (T.kind !== "mud") return 0;
  if (i === FRIEND) return smooth(win(T.u, B.splash[T.real ? 1 : 0] + 0.05, B.splash[T.real ? 1 : 0] + 0.3));
  return T.real ? smooth(win(T.u, B.land - 0.05, B.land + 0.15)) : 0;
};
// the clean patch the cloth leaves on the friend's cheek (FAKE mud) grows only while the cloth is on it
export const cleanK = (t: number) => { const T = takeAt(t); return T.kind === "mud" && !T.real ? smooth(win(T.u, B.wipe[0] + 0.2, B.wipe[1])) : 0; };
// the mud the splash leaves on the sidewalk around the puddle and the companion's landing spot (persists through the take)
export const sidewalkMud = (t: number) => { const T = takeAt(t); return T.kind === "mud" ? smooth(win(T.u, B.splash[T.real ? 1 : 0] + 0.1, B.splash[T.real ? 1 : 0] + 0.5)) : 0; };
export const pushZoom = (t: number) => { const T = takeAt(t); return T.i === 0 ? lerp(1, B.push[2], smooth(win(T.u, B.push[0], B.push[1]))) : 1; };
export const PUSH_C = { x: 480, y: 830 } as const; // the push-in centre: both faces and the cloth stay in shot
export const rainK = (t: number) => { const T = takeAt(t); return T.kind === "rain" ? smooth(win(T.u, B.rain[T.real ? 1 : 0], B.rain[T.real ? 1 : 0] + 0.5)) : 0; };
export const UMB_R = 430; // world px from the grip to the farthest point of the open umbrella (shaft 150·KS + canopy 150·KS, with margin)
// the umbrella: closed in his left hand → open over him → (REAL) let go, the wind carries it up and away to the right
export const umbrella = (t: number, c: Body) => {
  const T = takeAt(t);
  if (T.kind !== "rain") return null;
  const op = smooth(win(T.u, B.open[T.real ? 1 : 0][0], B.open[T.real ? 1 : 0][1]));
  const held = { grip: c.haL, open: op, tilt: 0.12, flying: 0 };
  if (!T.real || T.u < B.release) return held;
  // Codex QA Dec 15: the WHOLE umbrella (grip, shaft, hook and canopy, ≤ UMB_R from the grip) is off the canvas by 59.10 s; the wind
  // keeps carrying it (v is not clamped), so nothing of it hangs at the frame edge under the prompt
  const v = Math.max(0, (T.u - B.release) / B.fly), arc: V3 = [c.haL[0] + 1500 * Math.pow(v, 1.3), c.haL[1] - 1300 * v + 260 * v * v, c.haL[2] - 200 * Math.min(v, 1)];
  return { grip: T.u < B.release + 0.12 ? c.haL : arc, open: 1, tilt: 0.12 + 1.6 * Math.min(v, 1), flying: Math.min(v, 1) };
};
// the phone (both breakup takes): in the friend's right hand from the reset; the screen reads IT'S OVER once it buzzes
export const PHONE_MSG = "IT'S OVER";
export const phoneLit = (t: number) => { const T = takeAt(t); return T.kind === "break" ? smooth(win(T.u, B.read[0] - 0.15, B.read[0])) : 0; };
// the weights (REAL breakup): one in each of the companion's hands from the reset; he squats and sets them on the pavement (his
// hands stay on them); the friend grips weight 1, and from the lift each carries one (the bar is in the hand)
export const WEIGHTS_DOWN: [V3, V3] = [[W_X[0] - k_(34) + 3, GROUND - 19, 110], [W_X[0] + k_(34) + 46, GROUND - 19, 110]];
export const weights = (t: number, b: [Body, Body]): [V3, V3] | null => {
  const T = takeAt(t);
  if (T.kind !== "break" || !T.real) return null;
  const [c, f] = b;
  if (T.u < B.carry[2]) { const k = 18 * (1 - smooth(win(T.u, B.carry[1], B.carry[2]))); return [[c.haL[0], c.haL[1] + k, c.haL[2]], [c.haR[0], c.haR[1] + k, c.haR[2]]]; }
  if (T.u < B.lift[0]) return WEIGHTS_DOWN;
  return [c.haL, f.haL];
};
// the cones: each in one hand; a dropped scoop falls to the pavement and stays there for the rest of the take
export const SCOOP_FLOOR: [V3, V3] = [[340, GROUND - 8, 120], [610, GROUND - 8, 130]];
export const scoops = (t: number, b: [Body, Body]) => {
  const T = takeAt(t);
  if (T.kind !== "scoop") return null;
  const cone = (i: number): V3 => { const h = i === COMP ? b[0].haR : b[1].haL; return [h[0], h[1] - 20, h[2] + 6]; };
  const fall = (i: number, t0: number, t1: number) => {
    const top: V3 = add(cone(i), [0, -k_(26), 0]);
    if (T.u < t0) return { on: true, p: top };
    if (T.u < t1) { const v = (T.u - t0) / (t1 - t0), start = top; return { on: false, p: [lerp(start[0], SCOOP_FLOOR[i][0], v), lerp(start[1], SCOOP_FLOOR[i][1], v * v), lerp(start[2], SCOOP_FLOOR[i][2], v)] as V3, falling: true }; }
    return { on: false, p: SCOOP_FLOOR[i], landed: true };
  };
  const fr_ = fall(FRIEND, B.drop[0], B.drop[1]);
  const co = T.real ? fall(COMP, B.tip[1], B.tip[2]) : { on: true, p: add(cone(COMP), [0, -k_(26), 0]) };
  return { cones: [cone(COMP), cone(FRIEND)] as [V3, V3], scoop: [co, fr_] as const, tipK: T.real ? bell(T.u, B.tip[0], B.tip[1], B.tip[2] + 0.3, B.tip[2] + 0.8) : 0 };
};
// the papers: held at the chest, back to the camera; `flip` 0 → 1 turns the marked front to the camera (never changes the mark)
export const papers = (t: number, b: [Body, Body]) => {
  const T = takeAt(t);
  if (T.kind !== "grades") return null;
  const at = (h: Body): V3 => [(h.haL[0] + h.haR[0]) / 2, (h.haL[1] + h.haR[1]) / 2 - k_(16), (h.haL[2] + h.haR[2]) / 2 + 24];
  const cFlip = T.real ? smooth(win(T.u, B.ownF[0], B.ownF[1])) : smooth(win(T.u, B.showA[0], B.showA[1]));
  const fFlip = smooth(win(T.u, B.turnF[0], B.turnF[1]));
  return [{ p: at(b[0]), flip: cFlip, mark: T.real ? "F" : "A" }, { p: at(b[1]), flip: fFlip, mark: "F" }] as const;
};
export const cloth = (t: number, c: Body): V3 | null => { const T = takeAt(t); return T.kind === "mud" && !T.real ? [c.haR[0], c.haR[1] + 6, c.haR[2] + 4] : null; };

// ── overlays (screen space): the HUD (take label + bet), the companion's tag, the prompt ───────────────────────────────────────
const P1 = (x: number) => Math.round(x * 10) / 10;
const fit = (text: string, size: number, min: number, w: number) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const TAG = { h: 46, size: 26, gap: 34 } as const;
// the tag rides over the companion's head (eased so it never jitters); hidden during the mud push-in (it would not track the zoom)
export const tagRect = (t: number) => {
  let acc = 0, w = 0;
  for (let k = -6; k <= 6; k++) {
    const tt = clamp(t + k / 30, takeAt(t).t0, takeAt(t).t1 - 1e-3), b = bodies(tt)[0], p = project(b.head);
    const ww = 7 - Math.abs(k); acc += (p.y - L.head * p.k) * ww; w += ww;
  }
  const b = bodies(t)[0], label = LABELS[takeAt(t).real ? 1 : 0], size = fit(label, TAG.size, 20, 300), tw = measure(label, size) + 34;
  const cx = clamp(project(b.head).x, 100 + tw / 2, 880 - tw / 2);
  // FAKE grades: while he holds his A up high the tag rises 100 px on the same eased bell, so it never covers the page
  const T = takeAt(t), lift = T.kind === "grades" && !T.real ? TAG_LIFT * bell(T.u, ...B.brag) : 0;
  return { x: cx - tw / 2, y: Math.max(452, acc / w - TAG.gap - TAG.h) - lift, w: tw, h: TAG.h, size, label };
};
export const TAG_LIFT = 100;
// Codex QA Dec 15: IT'S OVER must read at phone width. The 3D screen stays as it is; while he reads, a message bubble pops out of
// the phone (screen space, tail on the phone) with the same words at 50 px
export const phoneBubble = (t: number) => {
  const T = takeAt(t);
  if (T.kind !== "break") return null;
  const k = bell(T.u, B.read[0] + 0.05, B.read[1] - 0.1, B.read[2], B.read[3] - 0.15);
  if (k <= 0.01) return null;
  const h = bodies(t)[1], p = project([h.haR[0] - 4, h.haR[1] - 48, h.haR[2] + 12]);
  const size = 50, w = measure(PHONE_MSG, size) + 48, H = 80;
  const x = clamp(p.x + 52, 100, 1040 - w), y = p.y - 64 * p.k - H - 18;
  return { x, y, w, h: H, size, k, ax: p.x + 18 * p.k, ay: p.y - 50 * p.k };
};
const PhoneBubble: React.FC<{ t: number }> = ({ t }) => {
  const r = phoneBubble(t);
  if (!r) return null;
  const s = 0.8 + 0.2 * r.k, ox = r.x + 26, oy = r.y + r.h;
  return (
    <g opacity={P1(r.k * 100) / 100} fontFamily={sans} fontWeight={900} transform={`translate(${P1(ox)} ${P1(oy)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-ox)} ${P1(-oy)})`}
      style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.6))" }}>
      <path d={`M ${P1(r.x + 18)} ${P1(oy - 2)} L ${P1(r.ax)} ${P1(r.ay)} L ${P1(r.x + 54)} ${P1(oy - 2)} Z`} fill="#FFFFFF" />
      <rect x={P1(r.x)} y={P1(r.y)} width={P1(r.w)} height={r.h} rx={26} fill="#FFFFFF" />
      <text x={P1(r.x + r.w / 2)} y={P1(r.y + 58)} textAnchor="middle" fontSize={r.size} fill="#0A0C12" letterSpacing={1}>{PHONE_MSG}</text>
    </g>
  );
};
const Tag: React.FC<{ t: number }> = ({ t }) => {
  const T = takeAt(t), hide = smooth(win(T.i === 0 ? T.u : -1, B.push[0] - 0.25, B.push[0])) + smooth(win(t, PROMPT_AT - 0.2, PROMPT_AT + 0.1));
  const k = clamp(1 - hide);
  if (k <= 0.01) return null;
  const r = tagRect(t), c = LABEL_RGB[T.real ? 1 : 0], age = T.u * TICK, s = 0.85 + 0.15 * Math.min(1, pop(age));
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800} transform={`translate(${P1(cx)} ${P1(cy)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-cx)} ${P1(-cy)})`}>
      <rect x={P1(r.x)} y={P1(r.y)} width={P1(r.w)} height={r.h} rx={23} fill="rgba(6,8,14,0.86)" stroke={`rgb(${c})`} strokeWidth={3.5} style={{ filter: `drop-shadow(0 0 10px rgba(${c},0.8))` }} />
      <text x={P1(cx)} y={P1(r.y + 33)} textAnchor="middle" fontSize={r.size} fill="#FFFFFF" letterSpacing={1}>{r.label}</text>
      <path d={`M ${P1(cx - 10)} ${P1(r.y + r.h)} L ${P1(cx)} ${P1(r.y + r.h + 12)} L ${P1(cx + 10)} ${P1(r.y + r.h)} Z`} fill={`rgb(${c})`} />
    </g>
  );
};
export const HUD = { x: 120, y: 224, w: 740, h: 132 } as const;
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  if (t >= PROMPT_AT) {
    const age = (t - PROMPT_AT) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 70, 46, 720);
    return (
      <g fontFamily={sans} fontWeight={800}>
        <rect x={HUD.x} y={HUD.y + 6} width={HUD.w} height={120} rx={24} fill="rgba(4,5,8,0.84)" stroke="rgba(34,197,94,0.95)" strokeWidth={4} />
        <text x={490} y={311} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
          transform={`translate(490 288) scale(${P1(s * 1000) / 1000}) translate(-490 -288)`} style={shadow}>{PROMPT}</text>
      </g>
    );
  }
  const T = takeAt(t), label = LABELS[T.real ? 1 : 0], c = LABEL_RGB[T.real ? 1 : 0], age = T.u * TICK, s = 0.85 + 0.15 * Math.min(1, pop(age));
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={HUD.x} y={HUD.y} width={HUD.w} height={HUD.h} rx={24} fill="rgba(4,5,8,0.66)" stroke={`rgba(${c},0.9)`} strokeWidth={3} />
      <text x={490} y={300} textAnchor="middle" fontSize={fit(label, 76, 56, 700)} fill={`rgb(${c})`} stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" letterSpacing={3}
        transform={`translate(490 272) scale(${P1(s * 1000) / 1000}) translate(-490 -272)`} style={shadow}>{label}</text>
      <text x={490} y={340} textAnchor="middle" fontSize={fit(BET, 32, 24, 680)} fill="#F4F4F6" letterSpacing={1} style={shadow}>{BET}</text>
    </g>
  );
};
export const SCENE_3D = "race/fake-friend-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = f / TICK;
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <Tag t={t} />
        <PhoneBubble t={t} />
        <Hud t={t} />
      </svg>
    </>
  );
};

// the Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words. Filled from the
// voiced clips' exact lengths (see tests: VO_WINDOWS must match the fixture).
export const VO_WINDOWS: [number, number][] = [[0.15, 3.86], [4.2, 5.51], [7.6, 9.87], [10.25, 11.995], [12.45, 15.22], [15.55, 18.32], [18.65, 20.69], [22.0, 24.27], [24.7, 27.47], [27.8, 30.31], [30.65, 32.37], [33.5, 36.01], [36.6, 39.03], [39.35, 42.51], [42.85, 45.12], [46.1, 48.61], [48.95, 51.54], [52.05, 54.4], [55.15, 57.11], [58.1, 60.45]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(fr(t) / TICK) ? Math.min(v, 0.22) : v }); // the cap uses the tick the sound really plays on
// every sound sits on its visible contact (abs seconds)
export const SFX_AT = (() => {
  const T = (i: number, u: number) => TAKES[i].t0 + u;
  return [
    ...[0, 1].flatMap((i) => [q("whoosh", T(i, B.splash[i] - 0.45), 0.3), q("crash", T(i, B.splash[i]), 0.26), q("air-whoosh", T(i, B.splash[i] + 0.05), 0.22)]),
    q("scribble", T(0, B.wipe[0]), 0.2), q("scribble", T(0, B.wipe[0] + 0.5), 0.16),
    q("air-whoosh", T(1, B.slip), 0.2), q("deep-hit", T(1, B.land - 0.05), 0.3), /* the landing: an instant hit (peak at +0.05 s) on the 9.50 contact — the ElevenLabs sub-drop peaks 1.29 s late */ q("tap", T(1, B.rise[1]), 0.16), q("soft-pop", T(1, B.reach[1]), 0.18), // slip · landing · recovery · contact
    ...[2, 3].map((i) => q("chime", T(i, B.read[0] - 0.1), 0.24)),
    q("soft-pop", T(2, B.hug[1]), 0.16),
    q("clank", T(3, B.carry[2]), 0.3), q("tap", T(3, B.carry[2] + 0.06), 0.2),
    q("soft-pop", T(4, B.drop[1]), 0.28), q("soft-pop", T(5, B.drop[1]), 0.28), q("soft-pop", T(5, B.tip[2]), 0.28),
    q("scribble", T(6, B.showA[0]), 0.18), q("scribble", T(6, B.turnF[0]), 0.2), q("scribble", T(7, B.turnF[0]), 0.2), q("scribble", T(7, B.ownF[0]), 0.2),
    q("thunder", T(8, B.rain[0]), 0.26), q("air-whoosh", T(8, B.open[0][0]), 0.24),
    q("thunder", T(9, B.rain[1]), 0.26), q("air-whoosh", T(9, B.open[1][0]), 0.24), q("whoosh", T(9, B.release), 0.3), q("air-whoosh", T(9, B.release + 0.5), 0.2),
    ...TAKES.slice(1).map((x) => q("deep-hit", x.t0, 0.22)), // every matched reset
    q("soft-pop", PROMPT_AT, 0.25),
  ];
})();
export const fakeFriend: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => SFX_AT,
};
