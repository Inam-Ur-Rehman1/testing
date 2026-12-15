import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { measure, pop, useTick } from "./fx";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// comfort-climb (owner + Gemini pre-approval Dec 14 2026, 6:15 PM PKT; Codex [READY FOR CLAUDE CODE: COMFORT CLIMB (-xJKW_K_KDA)]
// measured map: reference 37.014 s → 40.000 s, t_out = t_src × 1.080672). One dark stage, one diagonal staircase rising to the
// right, exactly two actors: HERO (white / blue, lower left) climbs; COMFORT (grey / magenta, upper right) keeps sending him easy
// offers down the stairs. Every offer is a physical prop that waits on an upper tread from frame 0 (dim, at the back), is pulled
// forward by Comfort and slides down the treads on a red elastic cord (visible endpoints: Comfort's hand and the prop's hook),
// stops two treads above Hero, is rejected by a real hand contact and stays on the stairs (pushed to the side catch along the
// back edge). No spawning beams, no extra people, no humanoid props, no drinks / casino objects. Source order, in output time:
//    0.000  OFFER     a short-break stool lowered in front of him; open palm, brushed aside, step past      TAKE A SEAT
//    2.972  PHONE     a doomscroll phone on a stand; wrist contact turns it face-down                       STILL CLIMBING
//    5.674  DRAG      Comfort throws the elastic spool past him; three loops hook his pack; he leans,
//                     braces and releases the hook (tight Hero insert, Comfort fully off screen)           KEEP MOVING
//   12.158  SHORTCUT  a flip-clock reading LATER; his hand blocks it aside
//   14.859  SCREEN    a faceless video screen; he folds it down into the catch
//   17.561  DOUBTS    two hinged boards, EXCUSES and SELF DOUBT; the first tilts clear, the second's strap
//                     catches his pack and drags; he braces and unhooks it                                   NOT TODAY
//   24.045  DOOR      a door flat opens on an empty lit alcove marked LATER; he closes it
//   27.287  FOOD      a junk-food tray; he slides it to the side catch
//   29.989  BED       a fold-out mat with an alarm; he points to the landing, rolls the mat, it rolls away
//   32.961  BLOCK     Comfort himself steps down into the way and tethers him; he frees the strap, open palm,
//                     guides him aside (both upright) and steps past                                         MAKE ROOM
//   36.338  LANDING   the last treads, the lip, shoulders open, one forward step; warm light; KEEP MOVING UP (37.3)
// Full 3D: the scene is the baked layer from the isolated R&D bench (ComfortClimb3D.tsx) drawn from the
// skeletons, prop states and camera below; this file keeps the choreography, the projection and the flat overlays.
export const END = 40.0; // 2,400 frames (reference 37.014 s × 1.080672)
export const FPS = 60;

// ── the world (screen-like units: x right, y down, z toward the camera) ─────────────────────────────────────────────────────
// Codex's reblocked frame-0 rectangles put Hero's feet at (≈400, 1215) and Comfort's at (≈750, 915): 7 treads apart, a rise:run
// of 42:49 (≈ 41°) keeps both meshes unsquashed inside x 100–880.
export const RUN = 49, RISE = 42, LAST = 28; // treads 0 … 28, then the landing
export const Z_BACK = -150, Z_FRONT = 120, CATCH_Z = -128; // stair depth; the side catch runs along the back edge
export const treadTop = (k: number) => -Math.min(k, LAST + 1) * RISE;
export const treadX = (k: number) => (k + 0.5) * RUN; // the middle of tread k (k = LAST + 1 is the landing lip)
export const LANDING_X0 = (LAST + 1) * RUN, LANDING_W = 900;
export type V3 = [number, number, number];

// ── the rigs (same joint set and proportions as the other full-3D bakes; 240 px from sole to crown at 1×) ─────────────────────
export const S = 0.72;
export const KS = S / 1.4;
export const L = { upper: 62 * S, fore: 58 * S, torso: 112 * S, neck: 41 * S, head: 23 * S, thigh: 80 * S, shin: 76 * S, sh: 22 * KS, hipW: 6 * KS };
export type Body = { head: V3; neck: V3; shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3; hip: V3; hiL: V3; hiR: V3; knL: V3; knR: V3; ftL: V3; ftR: V3; face: number; trem: number; wet: number };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bell = (t: number, a: number, b: number, c: number, d: number) => smooth(win(t, a, b)) * (1 - smooth(win(t, c, d)));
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
const reachTo = (sh: V3, h: V3, max = (L.upper + L.fore) * 0.92): V3 => {
  const d: V3 = [h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]], n = Math.hypot(...d);
  return n <= max ? h : [sh[0] + (d[0] / n) * max, sh[1] + (d[1] / n) * max, sh[2] + (d[2] / n) * max];
};

// keyframed tread position (eased between keys; holds are always whole treads, so a planted foot never hovers)
type Key = [number, number];
const track = (keys: Key[], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, smooth(win(t, t0, t1))); }
  return keys[keys.length - 1][1];
};
// Hero: tread under the lead foot. Moving from frame 0 (lift knee → plant on the first offer).
export const LANDING_AT = 37.25;
export const HERO_KEYS: Key[] = [
  [-0.35, 3], [0.8, 4], [2.1, 4], [2.95, 6], // OFFER: already mid-step at frame 0 (knee up), plant, palm, step past
  [4.65, 6], [5.6, 8], // PHONE
  [6.5, 8], [7.3, 9], [11.0, 9], [12.1, 11], // DRAG: one tread, held by the loops, release, recovery
  [13.95, 11], [14.8, 13], // SHORTCUT
  [16.75, 13], [17.5, 15], // SCREEN
  [19.7, 15], [20.5, 16], [22.9, 16], [23.9, 18], // DOUBTS
  [26.45, 18], [27.25, 20], // DOOR
  [28.95, 20], [29.9, 22], // FOOD
  [32.5, 22], [32.95, 23], // BED
  [35.75, 23], [LANDING_AT, 29], [37.65, 29], [38.45, 30], // plant on the lip, then take one more step
];
// Comfort: stays about six treads above Hero, climbs away during the DRAG insert, steps down into the way for the BLOCK
export const COMFORT_KEYS: Key[] = [
  [0, 11], [6.1, 11], [7.95, 17], [13.95, 17], [14.6, 19], [16.9, 19], [17.7, 21],
  [22.2, 21], [23.1, 24], [26.5, 24], [27.2, 26], [29.0, 26], [29.8, 28], [32.95, 28], [33.6, 25],
  [35.45, 25], [36.08, 24], // back down one step while making room for the pass
];
export const heroS = (t: number) => track(HERO_KEYS, t);
export const comfortS = (t: number) => track(COMFORT_KEYS, t);

// gait on the stairs: at a whole s = n the lead foot is on tread n, the trail foot on n − 1; moving n → n + 1 the trail foot
// swings over to n + 1 (an arc that clears the lip). Even treads carry the left foot.
const feetAt = (s: number, z = 0): [V3, V3] => {
  const n = Math.floor(s + 1e-6), u = s - n;
  const onTread = (k: number, dz: number): V3 => [k > LAST ? treadX(LAST + 1) + (k - LAST - 1) * RUN : treadX(k), treadTop(k), z + dz];
  const lead = onTread(n, 0), trailA = onTread(n - 1, 0), trailB = onTread(n + 1, 0);
  const e = smooth(u), lift = Math.sin(e * Math.PI) * (RISE * 1.15 + 6);
  const swing: V3 = [lerp(trailA[0], trailB[0], e), lerp(trailA[1], trailB[1], e) - lift, 0];
  const leadIsLeft = n % 2 === 0;
  const fL = leadIsLeft ? lead : swing, fR = leadIsLeft ? swing : lead;
  return [add(fL, [0, 0, 7]), add(fR, [0, 0, -7])];
};
type Pose = {
  s: number; face: number; z?: number; dx?: number; lean?: number; crouch?: number; look?: number; up?: number; t: number;
  haL?: V3 | null; haR?: V3 | null; kL?: number; kR?: number; trem?: number; swing?: number;
};
const LEG = L.thigh + L.shin;
const poseBody = (p: Pose): Body => {
  const z = p.z ?? 0, f = p.face, cr = p.crouch ?? 0, ln = p.lean ?? 0;
  let [ftL, ftR] = feetAt(p.s, z);
  if (p.dx) { ftL = add(ftL, [p.dx, 0, 0]); ftR = add(ftR, [p.dx, 0, 0]); }
  const low = Math.max(ftL[1], ftR[1]), high = Math.min(ftL[1], ftR[1]);
  const hipY = lerp(low, high, 0.55) - LEG * (0.9 - 0.22 * cr);
  const hip: V3 = [(ftL[0] + ftR[0]) / 2 + f * (4 + 10 * ln), hipY, z];
  const tl = 0.12 + ln * 0.5 + cr * 0.35; // torso pitch toward the facing side
  const sh: V3 = [hip[0] + f * Math.sin(tl) * L.torso, hip[1] - Math.cos(tl) * L.torso, z];
  const shL = add(sh, [0, 3, -L.sh]), shR = add(sh, [0, 3, L.sh]);
  // default arms: a climbing swing opposite to the legs
  const sw = (p.swing ?? 1) * Math.sin(p.s * Math.PI) * 0.6;
  // a hanging arm swung by `a` radians toward the facing side (left arm forward while the right leg leads, and back)
  const rest = (side: number): V3 => { const a = side * sw + 0.12, s0 = side < 0 ? shL : shR, R = (L.upper + L.fore) * 0.86; return [s0[0] + f * Math.sin(a) * R, s0[1] + Math.cos(a) * R, s0[2]]; };
  let haL = p.haL ?? rest(-1), haR = p.haR ?? rest(1);
  haL = reachTo(shL, haL); haR = reachTo(shR, haR);
  // bend hints sweep through the depth axis while he turns (face −1 … 1), so a knee or elbow never flips sides in one frame
  const fz = Math.sqrt(Math.max(0, 1 - f * f));
  // elbows bend down, out and a little back: never parallel to a forward, upward or downward reach (no solver flips)
  const elL = ik3(shL, haL, L.upper, L.fore, [-f * 0.5, 0.6, -0.5 - fz * 0.3]), elR = ik3(shR, haR, L.upper, L.fore, [-f * 0.5, 0.6, 0.5 + fz * 0.3]);
  const hiL = add(hip, [0, 0, -L.hipW]), hiR = add(hip, [0, 0, L.hipW]);
  const knL = ik3(hiL, ftL, L.thigh, L.shin, [f, -0.15, fz]), knR = ik3(hiR, ftR, L.thigh, L.shin, [f, -0.15, fz]);
  const up: V3 = [sh[0] - hip[0], sh[1] - hip[1], 0], ul = Math.hypot(...up) || 1;
  const look = p.look ?? 0, chin = p.up ?? 0;
  const dir: V3 = [up[0] / ul + f * 0.08 + look * 0.35, up[1] / ul - chin * 0.25, 0], dl = Math.hypot(...dir) || 1;
  const neck = add(sh, [(dir[0] / dl) * 4, (dir[1] / dl) * 4, 0]);
  const head = add(sh, [(dir[0] / dl) * L.neck, (dir[1] / dl) * L.neck, 0]);
  return { head, neck, shL, shR, elL, elR, haL, haR, hip, hiL, hiR, knL, knR, ftL, ftR, face: f, trem: p.trem ?? 0, wet: 0 };
};
// a world point relative to a tread (tread middle, on its top surface)
export const onStep = (k: number, dx = 0, dy = 0, z = 0): V3 => [treadX(k) + dx, treadTop(k) + dy, z];

// ── the offers (props) ─────────────────────────────────────────────────────────────────────────────────────────────────────
export type PropKind = "stool" | "phone" | "clock" | "screen" | "board-excuses" | "board-doubt" | "door" | "tray" | "mat";
type PropDef = { kind: PropKind; stage: number; send: number; arrive: number; target: number; z: number; r0: number; r1: number; restZ: number; tip: number; hand: "L" | "R" };
// stage = the upper tread it waits on (dim, at the back) from frame 0; send = Comfort pulls it forward and lets it slide;
// arrive = it stops on `target` (two treads above Hero); r0 → r1 = Hero's hand contact and the rejection; restZ / tip = where
// and how it ends up (it stays there).
export const PROPS: PropDef[] = [
  { kind: "stool", stage: 10, send: -1.0, arrive: 0.75, target: 6, z: 30, r0: 1.45, r1: 2.05, restZ: CATCH_Z, tip: 0.0, hand: "R" },
  { kind: "phone", stage: 11, send: 3.05, arrive: 3.55, target: 8, z: 34, r0: 4.15, r1: 4.6, restZ: CATCH_Z, tip: 1.0, hand: "R" },
  { kind: "clock", stage: 17, send: 12.3, arrive: 12.75, target: 13, z: 30, r0: 13.4, r1: 13.9, restZ: CATCH_Z, tip: 0.0, hand: "R" },
  { kind: "screen", stage: 19, send: 14.85, arrive: 15.25, target: 15, z: 28, r0: 16.0, r1: 16.85, restZ: CATCH_Z, tip: 1.0, hand: "R" },
  { kind: "board-excuses", stage: 21, send: 17.75, arrive: 18.1, target: 17, z: 30, r0: 19.0, r1: 19.6, restZ: CATCH_Z, tip: 1.0, hand: "R" },
  { kind: "board-doubt", stage: 22, send: 18.15, arrive: 18.75, target: 14, z: -40, r0: 22.3, r1: 22.8, restZ: -40, tip: 0.0, hand: "L" },
  { kind: "door", stage: 24, send: 23.75, arrive: 24.1, target: 20, z: -78, r0: 25.8, r1: 26.4, restZ: -78, tip: 0.0, hand: "R" },
  { kind: "tray", stage: 26, send: 27.35, arrive: 27.8, target: 22, z: 34, r0: 28.3, r1: 28.9, restZ: CATCH_Z, tip: 0.0, hand: "R" },
  { kind: "mat", stage: 28, send: 30.05, arrive: 30.5, target: 24, z: 10, r0: 32.0, r1: 32.6, restZ: CATCH_Z, tip: 0.0, hand: "R" },
];
export const PROP_STAGE_Z = -112;
const GRAB = 0.4; // Comfort crouches and pulls the prop forward for 0.4 s before it slides
// slide along the flight from tread a to tread b: x moves steadily, y follows the treads with a small hop over each lip
const slidePath = (a: number, b: number, u: number, z: number): V3 => {
  const k = lerp(a, b, u), n = Math.floor(k), fpart = k - n;
  const y = lerp(treadTop(n), treadTop(n + 1), smooth(clamp((fpart - 0.7) / 0.3))) - Math.sin(Math.PI * clamp((fpart - 0.55) / 0.45)) * 10;
  return [treadX(0) + k * RUN, y, z];
};
export type PropState = { kind: PropKind; p: V3; tip: number; open: number; lit: number; hook: V3; staged: boolean; i: number; extra: number };
// open: 0 folded / packed … 1 set up; lit: screens and the door light; extra: per-prop motion (door swing, alarm ring, mat roll)
export const propAt = (i: number, t: number): PropState => {
  const d = PROPS[i];
  const st: V3 = onStep(d.stage, -6, 0, PROP_STAGE_Z), front: V3 = onStep(d.stage, -10, 0, d.z);
  const g0 = d.send - GRAB;
  let p: V3, open = 0, tip = 0, extra = 0, staged = false;
  if (t < g0) { p = st; staged = true; }
  else if (t < d.send) p = mix(st, front, smooth(win(t, g0, d.send)));
  else if (t < d.arrive) {
    const u = win(t, d.send, d.arrive);
    p = d.kind === "stool" // the first offer is lowered in front of him on the cord (Codex: presented from above)
      ? [lerp(front[0], treadX(d.target), smooth(u)), lerp(front[1] - 120, treadTop(d.target), Math.pow(u, 1.6)) - Math.sin(Math.PI * u) * 40, lerp(front[2], d.z, u)]
      : slidePath(d.stage, d.target, smooth(u), d.z);
  } else p = onStep(d.target, 0, 0, d.z);
  if (t >= d.arrive) open = smooth(win(t, d.arrive, d.arrive + 0.3));
  // the rejection: Hero's hand meets the prop at r0, pushes it to its rest (the side catch or face-down) by r1
  const rk = smooth(win(t, d.r0, d.r1));
  if (d.kind === "board-doubt") { // dragged up one tread by the strap while Hero climbs 15 → 16 (19.7–20.5), then left there
    const drag = smooth(win(t, 19.75, 20.5));
    if (t >= d.arrive) p = [lerp(treadX(14), treadX(15), drag), lerp(treadTop(14), treadTop(15), smooth(clamp((drag - 0.5) * 2))) - Math.sin(Math.PI * drag) * 8, d.z];
  } else if (d.kind === "door") { // stands at the back; swings open on the alcove, Hero closes it
    extra = bell(t, d.arrive + 0.3, d.arrive + 0.75, d.r0 + 0.1, d.r1);
  } else if (d.kind === "mat") { // unrolls across the tread, alarm rings; Hero rolls it (r0 → r1) and it rolls away into the catch
    const roll = smooth(win(t, d.r0, d.r1)), away = smooth(win(t, 32.6, 33.35));
    open = open * (1 - roll); extra = roll;
    // it rolls off the back of its own tread into the side catch (never through Hero's feet)
    p = [treadX(d.target), treadTop(d.target) - Math.abs(Math.sin(away * Math.PI * 1.5)) * 10, lerp(d.z, CATCH_Z, away)];
  } else if (t >= d.r0) {
    p = [p[0] + (d.kind === "stool" ? 6 : 0) * rk, p[1], lerp(d.z, d.restZ, rk)];
    tip = d.tip * rk;
  }
  const lit = d.kind === "phone" || d.kind === "screen" ? open * (1 - tip) : d.kind === "door" ? extra : 0;
  const hookH: Record<PropKind, number> = { stool: 70, phone: 150, clock: 64, screen: 150, "board-excuses": 118, "board-doubt": 118, door: 230, tray: 30, mat: 18 };
  return { kind: d.kind, p, tip, open, lit, hook: [p[0], p[1] - hookH[d.kind] * (1 - 0.6 * tip), p[2]], staged, i, extra };
};
// the elastic spool (DRAG): in Comfort's right hand from frame 0, thrown at 5.95, lands at 6.55 on tread 5, stays there
export const SPOOL = { throw: 5.95, land: 6.55, tread: 5 } as const;
export const LOOPS = [6.65, 7.6, 8.45]; // each loop snaps from the spool to Hero's pack hook
export const RELEASE = [10.3, 10.85] as const; // hand back to the hook → the loops snap back onto the spool
export const STRAP = { catch: 18.55, unhook: [22.3, 22.8] } as const; // the SELF DOUBT board's strap
export const TETHER = { on: 33.7, unhook: [34.3, 34.8], palm: [34.9, 35.4], aside: [35.3, 35.9] } as const; // the BLOCK
export const SNAP = 0.28; // an elastic snapping back takes 0.28 s

// ── Hero and Comfort through the whole video ──────────────────────────────────────────────────────────────────────────────
const handTo = (cur: V3, target: V3, k: number): V3 => mix(cur, target, clamp(k));
export const heroBody = (t: number): Body => {
  const s = heroS(t);
  // effort: leaning into the climb, the strain against the loops / strap / tether
  const drag = bell(t, 6.7, 7.4, 10.2, 10.9), strap = bell(t, 20.3, 20.9, 22.2, 22.8), teth = bell(t, 33.75, 34.1, 34.3, 34.8);
  const lean = 0.15 + 0.55 * Math.max(drag, strap, teth * 0.6) + 0.08 * Math.sin(t * 5) * Math.max(drag, strap);
  const crouch = Math.max(bell(t, 31.9, 32.1, 32.5, 32.75) * 0.75, bell(t, 13.3, 13.5, 13.8, 14.0) * 0.15);
  const open = smooth(win(t, LANDING_AT, LANDING_AT + 0.5)); // shoulders open on the landing
  const base = poseBody({ s, face: 1, lean: lean * (1 - open), crouch, t, up: open * 0.6, trem: Math.max(drag, strap) * 0.3 });
  let { haL, haR } = base;
  const hook = packOf(base).hook;
  // the props: the contact hand goes to the prop's hook for the rejection
  PROPS.forEach((d, i) => {
    if (d.kind === "board-doubt" || d.kind === "door" || d.kind === "mat") return;
    const k = bell(t, d.r0 - 0.35, d.r0, d.r1, d.r1 + 0.3);
    if (k <= 0) return;
    const pr = propAt(i, t), tgt: V3 = [pr.hook[0] - 8, pr.hook[1] + 6, pr.p[2] + 10];
    if (d.hand === "R") haR = handTo(haR, tgt, k); else haL = handTo(haL, tgt, k);
  });
  // OFFER: open palm toward the lowered stool before the brush-aside
  haR = handTo(haR, [base.shR[0] + 58, base.shR[1] + 8, 20], bell(t, 0.95, 1.2, 1.3, 1.5));
  // PHONE: a look first (head), then the wrist contact above
  // DRAG / DOUBTS / BLOCK: the left hand goes back over the shoulder to the pack hook to release
  const rel = Math.max(bell(t, RELEASE[0] - 0.3, RELEASE[0], RELEASE[1], RELEASE[1] + 0.3), bell(t, STRAP.unhook[0] - 0.3, STRAP.unhook[0], STRAP.unhook[1], STRAP.unhook[1] + 0.3), bell(t, TETHER.unhook[0] - 0.3, TETHER.unhook[0], TETHER.unhook[1], TETHER.unhook[1] + 0.25));
  haL = handTo(haL, [hook[0] + 4, hook[1] - 4, hook[2] + 2], rel);
  // DOUBTS: the right hand braces on the knee while straining
  // DOOR: hand to the door edge and push it shut
  const door = propAt(6, t), dk = bell(t, PROPS[6].r0 - 0.3, PROPS[6].r0, PROPS[6].r1, PROPS[6].r1 + 0.3);
  haR = handTo(haR, [door.p[0] - 40 + 70 * (1 - door.extra), door.p[1] - 120, door.p[2] + 30], dk);
  // BED: point to the landing, then crouch and roll the mat (both hands), tap the alarm off
  haR = handTo(haR, [base.shR[0] + 70, base.shR[1] - 55, 10], bell(t, 31.35, 31.6, 31.75, 31.95));
  const mat = propAt(8, t), mk = bell(t, 31.9, 32.05, 32.55, 32.8);
  haR = handTo(haR, [mat.p[0] - 10, mat.p[1] - 16, mat.p[2] + 14], mk);
  haL = handTo(haL, [mat.p[0] - 34, mat.p[1] - 14, mat.p[2] - 10], mk);
  // BLOCK: open palm to Comfort's shoulder, guiding him aside
  const c = comfortBody(t), pk = bell(t, TETHER.palm[0], TETHER.palm[1], TETHER.aside[1] - 0.1, TETHER.aside[1] + 0.25);
  haR = handTo(haR, [c.shL[0] - 16, c.shL[1] + 16, c.shL[2] + 12], pk);
  // LANDING: arms open, one forward step
  haL = handTo(haL, [base.shL[0] - 30, base.shL[1] + 60, -30], open * 0.6);
  haR = handTo(haR, [base.shR[0] + 40, base.shR[1] + 60, 30], open * 0.6);
  const look = bell(t, 3.6, 3.85, 4.1, 4.3) * -0.2 + bell(t, 12.85, 13.05, 13.3, 13.45) * 0.2 + bell(t, 15.45, 15.7, 15.9, 16.05) * 0.2 + bell(t, 25.25, 25.45, 25.65, 25.85) * -0.35;
  const hesitate = bell(t, 30.95, 31.15, 31.3, 31.45);
  return poseBody({ s, face: 1, lean: lean * (1 - open) - hesitate * 0.15, crouch, t, look, up: open * 0.6 + bell(t, 31.35, 31.6, 31.8, 31.95) * 0.5, haL, haR, trem: Math.max(drag, strap) * 0.3 });
};
// the pack and its hook (Hero's back, below the neck)
export const PACK = { back: 13, up: 0.62, w: 16, h: 30 } as const; // the pack sits on the back (behind the facing side)
export const packOf = (b: Body) => {
  const f = b.face, m: V3 = [lerp(b.hip[0], b.neck[0], PACK.up) - f * PACK.back, lerp(b.hip[1], b.neck[1], PACK.up), b.hip[2]];
  return { center: m, hook: [m[0] - f * 4, m[1] - PACK.h * 0.62, m[2]] as V3 };
};

const comfortFace = (t: number) => {
  // he turns to climb (faces right) only while moving up; faces Hero otherwise
  const up = [[6.1, 7.95], [14.0, 14.55], [16.95, 17.65], [22.25, 23.05], [26.55, 27.15], [29.05, 29.75]];
  let f = -1;
  for (const [a, b] of up) f = Math.max(f, -1 + 2 * bell(t, a - 0.15, a + 0.1, b - 0.1, b + 0.15));
  return f;
};
export const comfortBody = (t: number): Body => {
  const s = comfortS(t), f = comfortFace(t);
  const aside = smooth(win(t, TETHER.aside[0], TETHER.aside[1]));
  const zc = lerp(0, -118, aside);
  // the sending pose: crouch over the staged prop, then the arm stays out along the cord until it lets go
  let crouch = 0, haR: V3 | null = null, haL: V3 | null = null;
  const base = poseBody({ s, face: f, z: zc, t, swing: 0.6 });
  PROPS.forEach((d, i) => {
    const g = bell(t, d.send - GRAB - 0.15, d.send - GRAB + 0.1, d.send, d.send + 0.4);
    crouch = Math.max(crouch, g * 0.75);
    const pr = propAt(i, Math.min(t, d.send)); // the hand lets go where it pushed; it never chases the sliding prop
    if (g > 0) haR = handTo(base.haR, [pr.hook[0] + 6, pr.hook[1] + 6, pr.hook[2]], g);
    const hold = bell(t, d.send, d.send + 0.4, cordEnd(i) - 0.1, cordEnd(i) + 0.3) * (1 - g);
    if (hold > 0) {
      haR = handTo(haR ?? base.haR, [base.shR[0] - 62, base.shR[1] + 30, 30], hold);
      // swing the hand under the shoulder on the way (a folded arm has no stable elbow)
      if (hold < 1) haR = [haR[0], haR[1] + 46 * Math.sin(Math.PI * hold), haR[2] + 14 * Math.sin(Math.PI * hold)];
    }
  });
  // the spool: held low from frame 0, wound back and thrown underhand
  const wind = bell(t, 5.55, 5.85, 5.95, 6.2);
  if (t < SPOOL.throw + 0.25) haL = handTo(base.haL, [base.shL[0] - 30 + 40 * wind, base.shL[1] + 70 - 30 * wind, 30], 1);
  // the BLOCK: arms wide in the way, then the cord hand, then one step aside
  const wide = bell(t, 33.55, 33.8, 34.9, 35.3);
  if (wide > 0) {
    haL = handTo(haL ?? base.haL, [base.shL[0] - 10, base.shL[1] + 20, -70], wide);
    haR = handTo(haR ?? base.haR, [base.shR[0] - 70, base.shR[1] + 10, 50], wide);
  }
  return poseBody({ s, face: f, z: zc, crouch, t, haL, haR, swing: 0.6, lean: -0.05 });
};
export const bodies = (t: number): [Body, Body] => [heroBody(t), comfortBody(t)];
// when Comfort's cord on prop i lets go (it snaps back to his hand)
export const cordEnd = (i: number) => (PROPS[i].kind === "board-doubt" ? PROPS[i].arrive : PROPS[i].kind === "door" ? PROPS[i].arrive + 0.3 : PROPS[i].kind === "mat" ? PROPS[i].arrive + 0.35 : PROPS[i].r0 + 0.12);

// ── the cords (all elastic, red; both endpoints always on something) ──────────────────────────────────────────────────────
export type Cord = { a: V3; b: V3; slack: number; w: number };
export const cords = (t: number): Cord[] => {
  const out: Cord[] = [];
  const [h, c] = bodies(t);
  const hook = packOf(h).hook;
  // Comfort's sending cords: hand → prop hook while it slides and waits; snaps back to the hand after it lets go
  PROPS.forEach((d, i) => {
    const e = cordEnd(i);
    if (t < d.send || t > e + SNAP) return;
    const pr = propAt(i, t), hand = c.haR;
    const k = smooth(win(t, e, e + SNAP));
    out.push({ a: hand, b: mix(pr.hook, hand, k), slack: t < d.arrive ? 0.1 : 0.25, w: 2.6 });
  });
  // the spool: three loops hook the pack one after another; released at RELEASE, they snap back onto the spool
  const sp = spoolAt(t);
  if (t >= SPOOL.land) LOOPS.forEach((t0, j) => {
    if (t < t0) return;
    const out_ = smooth(win(t, t0, t0 + 0.18)), back = smooth(win(t, RELEASE[1], RELEASE[1] + SNAP));
    if (back >= 1) return;
    const tip = mix(sp, hook, out_ * (1 - back));
    out.push({ a: [sp[0], sp[1] - 4 - j * 3, sp[2] + (j - 1) * 6], b: [tip[0], tip[1] + j * 2, tip[2] + (j - 1) * 2], slack: lerp(0.05, 0.0, bell(t, 6.7, 7.4, 10.2, 10.9)), w: 3.2 });
  });
  // the SELF DOUBT strap: board → pack hook from the catch until the unhook, then back onto the board
  const bd = propAt(5, t);
  if (t >= STRAP.catch && t < STRAP.unhook[1] + SNAP) {
    const back = smooth(win(t, STRAP.unhook[1], STRAP.unhook[1] + SNAP));
    out.push({ a: bd.hook, b: mix(hook, bd.hook, back), slack: lerp(0.02, 0.2, bell(t, 22.0, 22.3, 30, 31)), w: 4 });
  }
  // the BLOCK tether: Comfort's hand → pack hook, freed at the unhook (snaps back to his hand)
  if (t >= TETHER.on - 0.18 && t < TETHER.unhook[1] + SNAP) {
    const out_ = smooth(win(t, TETHER.on - 0.18, TETHER.on)), back = smooth(win(t, TETHER.unhook[1], TETHER.unhook[1] + SNAP));
    out.push({ a: c.haR, b: mix(c.haR, hook, out_ * (1 - back)), slack: 0.04, w: 3.4 });
  }
  return out;
};
export const spoolAt = (t: number): V3 => {
  const c = comfortBody(Math.min(t, SPOOL.throw)), held: V3 = [c.haL[0] - 4, c.haL[1] + 10, c.haL[2]];
  if (t < SPOOL.throw) return held;
  const land = onStep(SPOOL.tread, 0, -12, 40), u = win(t, SPOOL.throw, SPOOL.land);
  if (u < 1) return [lerp(held[0], land[0], u), lerp(held[1], land[1], u) - Math.sin(Math.PI * u) * 260, lerp(held[2], land[2], u)];
  return land;
};
// The alarm sits beside the mat and slides into the rear catch as the mat rolls away.
export const alarmAt = (t: number) => {
  const away = smooth(win(t, 32.25, 32.95));
  return { p: onStep(PROPS[8].target, -6, 0, lerp(64, -86, away)), ring: t > PROPS[8].arrive + 0.3 && t < 32.25 ? 1 : 0, on: t >= PROPS[8].send };
};

// ── the camera ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// a locked lens (focal = 1700 px; the z = 0 plane maps 1:1 at zoom 1) that tracks Hero up the flight: Hero's feet held at about
// (≈400, 1215) in the wides (Codex's frame-0 rectangles); the DRAG insert pushes to ×1.7 on Hero alone, framed right of centre,
// once Comfort has climbed six treads away (fully off screen while the insert holds).
export const FOCAL = 1700;
export const INSERT = [7.7, 8.3, 11.1, 11.9] as const;
export const camAt = (t: number) => {
  const s = heroS(t);
  const fx = treadX(Math.min(s, LAST + 1)) + Math.max(0, s - LAST - 1) * RUN * 0.5, fy = treadTop(s);
  const ins = bell(t, INSERT[0], INSERT[1], INSERT[2], INSERT[3]);
  const zoom = 1 + 0.7 * ins;
  const sx = lerp(420, 620, ins), sy = lerp(1185, 1180, ins);
  return { cx: fx + (540 - sx) / zoom, cy: fy + (960 - sy) / zoom, zoom };
};
export const project = (p: V3, t: number) => {
  const c = camAt(t), e = FOCAL / c.zoom, k = FOCAL / (e - p[2]);
  return { x: 540 + (p[0] - c.cx) * k, y: 960 + (p[1] - c.cy) * k, k };
};

// ── overlays (screen space): actor labels over the heads, the lower callouts, the end stamp ─────────────────────────────────
export const LABELS = ["DISCIPLINE", "COMFORT"] as const; // public name DISCIPLINE (owner, Dec 15); internal keys stay hero
export const LABEL_RGB = ["56,189,248", "236,72,153"] as const;
export const PROMPT_AT = 37.3, PROMPT = "KEEP MOVING UP";
export const CALLOUTS: { t0: number; t1: number; text: string; who: 0 | 1 }[] = [
  { t0: 0.7, t1: 2.55, text: "TAKE A SEAT", who: 1 },
  { t0: 4.3, t1: 5.6, text: "STILL CLIMBING", who: 0 },
  { t0: 9.6, t1: 11.7, text: "KEEP MOVING", who: 0 },
  // The climber crosses the sign while it drags up a step.
  { t0: 18.5, t1: 20.85, text: "SELF DOUBT", who: 1 },
  { t0: 21.0, t1: 23.3, text: "NOT TODAY", who: 0 },
  { t0: 34.7, t1: 36.25, text: "MAKE ROOM", who: 0 },
];
export const CALLOUT_BOX = { x: 295, y: 1360, w: 450, h: 80 } as const;
const P1 = (x: number) => Math.round(x * 10) / 10;
const fit = (text: string, size: number, min: number, w: number) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const TAG = { h: 40, size: 22, gap: 21 } as const;
// Half-width of the swept v02 head, including its crest, in scene units.
export const HEAD_RADIUS = 33;
// a label rides above its actor's head (eased over ±0.2 s so it never jitters); Comfort's hides while he is off screen
const baseTag = (t: number, who: 0 | 1) => {
  let ax = 0, ay = 0, w = 0;
  for (let k = -6; k <= 6; k++) {
    const tt = clamp(t + k / 30, 0, END - 1e-3), b = bodies(tt)[who], p = project(b.head, tt);
    const ww = 7 - Math.abs(k); ax += p.x * ww; ay += (p.y - HEAD_RADIUS * p.k) * ww; w += ww;
  }
  const label = LABELS[who], size = TAG.size, tw = measure(label, size) + 30 + 1.5 * (label.length - 1);
  // Move to the clear side before the LATER sign or the other climber passes under the label.
  const door = who === 0 ? bell(t, 25.9, 26.5, 28.95, 29.62) : 0;
  const spool = who === 0 ? bell(t, 4.62, 5.23, 6.16, 6.65) : 0;
  const pass = bell(t, 32.85, 33.46, 35.83, 36.65);
  const shift = -door * 172 - spool * 62 + pass * (who ? 95 : -155);
  const cx = clamp(ax / w + shift, 100 + tw / 2, 880 - tw / 2);
  const head = project(bodies(t)[who].head, t);
  let top = Math.min(ay / w, head.y - HEAD_RADIUS * head.k);
  if (door > 0) {
    const sign = project(add(propAt(6, t).p, [0, -266, 2]), t);
    top = lerp(top, Math.min(top, sign.y - 22), door);
  }
  return { x: cx - tw / 2, y: Math.max(452, top - TAG.gap - TAG.h), w: tw, h: TAG.h, size, label, rawX: ax / w, rawY: ay / w };
};
// the two labels never overlap: while they share x, COMFORT's lifts to sit TAG.h + 8 above HERO's (eased by the horizontal overlap,
// so it never jumps); if the 452 floor stops it, HERO's drops by the remainder
export const tagRect = (t: number, who: 0 | 1) => {
  const h = baseTag(t, 0), c = baseTag(t, 1);
  // When the actors cross, raise both tags above the higher head before they slide back.
  const crossing = bell(t, 35.48, 35.8, 36.35, 37.12);
  const top = Math.min(c.y, h.y);
  c.y = lerp(c.y, top, crossing);
  h.y = lerp(h.y, top, crossing);
  const ox = clamp((Math.min(h.x + h.w, c.x + c.w) - Math.max(h.x, c.x) + 48) / 40); // full push from 8 px before they touch
  const push = ox * Math.max(0, TAG.h + 8 - (h.y - c.y));
  const cy = Math.max(452, c.y - push), rest = push - (c.y - cy);
  return who === 1 ? { ...c, y: cy } : { ...h, y: h.y + Math.max(0, rest) };
};
export const tagVisible = (t: number, who: 0 | 1) => {
  if (t >= PROMPT_AT - 0.2) return clamp(1 - (t - (PROMPT_AT - 0.2)) / 0.3);
  if (who === 0) return 1;
  const r = tagRect(t, 1), b = comfortBody(t), p = project(b.head, t), pf = project(b.ftL, t);
  const inside = p.x > 120 && p.x < 860 && p.y > 470 && pf.y < 1780;
  return inside && r.rawX > 100 && r.rawX < 880 ? 1 : 0;
};
const Tag: React.FC<{ t: number; who: 0 | 1 }> = ({ t, who }) => {
  // fade the Comfort tag across ±0.15 s of a visibility change instead of popping it
  let k = 0;
  for (let j = -3; j <= 3; j++) k += tagVisible(clamp(t + j * 0.05, 0, END - 1e-3), who);
  k /= 7;
  if (k <= 0.01) return null;
  const r = tagRect(t, who), c = LABEL_RGB[who], cx = r.x + r.w / 2;
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800}>
      <rect x={P1(r.x)} y={P1(r.y)} width={P1(r.w)} height={r.h} rx={20} fill="rgba(6,8,14,0.86)" stroke={`rgb(${c})`} strokeWidth={3} style={{ filter: `drop-shadow(0 0 8px rgba(${c},0.8))` }} />
      <text x={P1(cx)} y={P1(r.y + 28)} textAnchor="middle" fontSize={r.size} fill="#FFFFFF" letterSpacing={1.5}>{r.label}</text>
      <line x1={P1(clamp(r.rawX, r.x + 18, r.x + r.w - 18))} y1={P1(r.y + r.h)} x2={P1(r.rawX)} y2={P1(r.rawY - 5)} stroke={`rgb(${c})`} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};
const Callout: React.FC<{ t: number }> = ({ t }) => {
  const c = CALLOUTS.find((x) => t >= x.t0 && t < x.t1);
  if (!c) return null;
  const k = Math.min(smooth(win(t, c.t0, c.t0 + 0.15)), 1 - smooth(win(t, c.t1 - 0.2, c.t1)));
  const age = (t - c.t0) * TICK, s = 0.8 + 0.2 * Math.min(1, pop(age)), rgb = LABEL_RGB[c.who];
  const size = fit(c.text, 44, 30, CALLOUT_BOX.w - 60), tw = Math.min(CALLOUT_BOX.w, measure(c.text, size) + 64), cx = 520, cy = CALLOUT_BOX.y + CALLOUT_BOX.h / 2;
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800} transform={`translate(${cx} ${cy}) scale(${P1(s * 1000) / 1000}) translate(${-cx} ${-cy})`}>
      <rect x={P1(cx - tw / 2)} y={CALLOUT_BOX.y + 6} width={P1(tw)} height={CALLOUT_BOX.h - 12} rx={18} fill="rgba(4,5,8,0.82)" stroke={`rgb(${rgb})`} strokeWidth={3.5} />
      <text x={cx} y={cy + size * 0.36} textAnchor="middle" fontSize={size} fill="#FFFFFF" letterSpacing={2} style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" }}>{c.text}</text>
    </g>
  );
};
export const STAMP_Y = [310, 360] as const;
const Stamp: React.FC<{ t: number }> = ({ t }) => {
  if (t < PROMPT_AT) return null;
  const age = (t - PROMPT_AT) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 64, 40, 560);
  return (
    <g fontFamily={sans} fontWeight={900} opacity={P1(smooth(win(t, PROMPT_AT, PROMPT_AT + 0.2)) * 100) / 100}>
      <text x={500} y={352} textAnchor="middle" fontSize={size} fill="#FCD34D" stroke="rgba(0,0,0,0.8)" strokeWidth={4} paintOrder="stroke" letterSpacing={3}
        transform={`translate(500 335) scale(${P1(s * 1000) / 1000}) translate(-500 -335)`} style={{ filter: "drop-shadow(0 0 14px rgba(252,211,77,0.55))" }}>{PROMPT}</text>
    </g>
  );
};
export const SCENE_3D = "race/comfort-climb-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = f / TICK;
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <Tag t={t} who={1} />
        <Tag t={t} who={0} />
        <Callout t={t} />
        <Stamp t={t} />
      </svg>
    </>
  );
};

// ── sound: every effect sits on its visible contact; inside an Adam line it stays at or under 0.22 ─────────────────────────
// Filled from the voiced clips' exact lengths (tests: VO_WINDOWS must match the fixture).
export const VO_WINDOWS: [number, number][] = [[0.15, 2.19], [2.9, 4.39], [4.7, 6.89], [7.2, 9.47], [9.78, 11.9], [12.27, 14.31], [14.62, 16.74], [17.05, 19.01], [19.32, 21.28], [21.59, 23.31], [23.62, 25.58], [25.89, 27.54], [27.85, 29.73], [30.04, 31.84], [32.15, 33.64], [33.95, 35.75], [36.06, 37.78], [38.09, 39.5]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(fr(t) / TICK) ? Math.min(v, 0.22) : v });
// footfalls: every time a swinging foot lands on a tread
export const footfalls = (keys: Key[]) => {
  const out: number[] = [];
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    if (b === a) continue;
    for (let n = Math.min(a, b) + 1; n <= Math.max(a, b); n++) {
      // s crosses n at the time the eased segment reaches it
      const target = b > a ? (n - a) / (b - a) : (a - n + 1) / (a - b);
      let lo = 0, hi = 1;
      for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (smooth(m) < target) lo = m; else hi = m; }
      out.push(t0 + (t1 - t0) * hi);
    }
  }
  return out;
};
export const SFX_AT = (() => {
  const list: Sfx[] = [];
  footfalls(HERO_KEYS).forEach((t) => list.push(q("tap", t, 0.18)));
  PROPS.forEach((d) => {
    list.push(q("air-whoosh", d.send, 0.16)); // the cord pulls taut and the prop starts to slide
    list.push(q(d.kind === "phone" || d.kind === "clock" ? "tick" : "clank", d.arrive, 0.2)); // it lands on the tread
    if (d.kind !== "door" && d.kind !== "mat" && d.kind !== "board-doubt") list.push(q(d.kind === "tray" ? "scribble" : d.kind === "phone" ? "tap" : "clank", d.r0, 0.24)); // the hand contact
    list.push(q("whoosh", cordEnd(PROPS.indexOf(d)), 0.14)); // the cord snaps back
  });
  list.push(q("whoosh", SPOOL.throw, 0.24), q("sub-drop", SPOOL.land, 0.26));
  LOOPS.forEach((t) => list.push(q("air-whoosh", t, 0.22)));
  list.push(q("whoosh", RELEASE[1], 0.3), q("soft-pop", RELEASE[1] + 0.05, 0.2));
  list.push(q("air-whoosh", STRAP.catch, 0.22), q("whoosh", STRAP.unhook[1], 0.28));
  list.push(q("clank", PROPS[6].arrive + 0.75, 0.2), q("clank", PROPS[6].r1, 0.28)); // the door opens / latches shut
  list.push(q("chime", PROPS[8].arrive + 0.3, 0.2), q("tick", 32.25, 0.22), q("soft-pop", PROPS[8].r1, 0.22)); // alarm · stop · mat rolled
  list.push(q("air-whoosh", TETHER.on, 0.24), q("whoosh", TETHER.unhook[1], 0.28), q("soft-pop", TETHER.palm[1], 0.2));
  list.push(q("deep-hit", LANDING_AT - 0.05, 0.3)); // 50 ms attack to the impact peak
  list.push(q("soft-pop", PROMPT_AT, 0.25));
  return list.sort((a, b) => a.at - b.at);
})();
export const comfortClimb: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 960 }),
  wide: () => ({ x: 540, y: 960 }),
  impacts: () => [],
  sfx: (): Sfx[] => SFX_AT,
};
