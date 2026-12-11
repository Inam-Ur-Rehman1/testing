import React from "react";
import { rand } from "../../components/Draw";
import { sans } from "../../fonts";
import { textWidth } from "../viral/textfit";
import { joints, type Limb, type Pose } from "../viral/rig";
import { Impact, Racer, Shatter, Smoke, useTick } from "./fx";
import { solvePose } from "./ik";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// shredder-lanes (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "The Shredder", hFXSsazuXYw, 41.80 s /
// 2,508 frames at 60 fps; Codex Dec 11 [READY FOR CLAUDE CODE | THE SHREDDER — MEASURED BUILD HANDOFF]; original CoachFlow art,
// sound and wording). Four horizontal lanes, each its own clipped panel, top to bottom MADNESS · OBSESSION · DISCIPLINE ·
// MOTIVATION; a dark steel shredder drum chases every runner from the left from frame 0. Beats (s, Codex's measured frames):
//   3.90  a hanging cable — everyone steps and ducks under it
//   8.50  MADNESS clears a low pipe in stride · OBSESSION drops its bag · DISCIPLINE trips, slides, plants and rises ·
//         MOTIVATION steps up onto a block
//  13.50  MADNESS braces a long bar into the drum · OBSESSION stays locked on the exit · DISCIPLINE works round a hanging
//         panel · MOTIVATION falls low beside a heavy box
//  18.50  MADNESS resets and rams again · OBSESSION pushes on · DISCIPLINE vaults a box · MOTIVATION still crawling
//  23.45  the exit doors light up in every lane; OBSESSION through first (1ST), DISCIPLINE second (2ND, before 28.4)
//  30.00  MADNESS's bar snaps; the upper lane alone goes black behind its glowing outline; it charges into the drum
//  33.60  MOTIVATION crawls out third (3RD) — MADNESS never takes a door
//  36.80  the upper figure bursts back out and the drum breaks apart (non-graphic steel silhouettes); brace → reaction → step
//         away; 39.30 clear, 40.10 the wide aftermath, held to the end
// One fixed 1× global shot; only the upper lane pushes in (26.2–27.6 and 36.6–39.6, the ranked lanes dim) inside its own clip.
// Hero contrast (project rule): DISCIPLINE is drawn bright off-white with a cool blue rim, a headband and one calm even tempo;
// the other three are dark silhouettes with harsh coloured rims (MADNESS jittery green, OBSESSION hot crimson, MOTIVATION a
// yellow that dims as it slows).
export const END = 41.8;
export const LANE_TOP = [430, 765, 1100, 1435] as const;
export const LANE_H = 305, FLOOR = 262, S = 0.72;
export const DOOR_X = 822; // the exit door's centre in every lane once the scroll has stopped
export const DOOR_ON = 22.6, DOOR_FULL = 23.45;
// Codex preflight on PR #66 (source brackets): the FIRST badge red 26.65–26.75 · blue 27.55–27.65 (blue still visible in the
// doorway through 27.85) · yellow 30.95–31.15. Door crossing, disappearance, badge and the door shutting are separate states:
// the runner reaches the threshold (CROSS), walks into the light, the badge appears (EXIT), the runner is gone (GONE_AT),
// then the door shuts behind them
export const EXIT = { obs: 26.7, dis: 27.6, mot: 31.05 } as const;
export const CROSS = { obs: 26.2, dis: 27.3, mot: 30.65 } as const;
export const GONE_AT = { obs: 26.85, dis: 27.9, mot: 31.2 } as const;
export const THRESH = 800; // the doorway's near edge (runner hip x) once the scroll has stopped
export const SNAP = 29.3, BLACK: [number, number] = [29.7, 31.0], CHARGE = 30.55, GONE = 31.2, BURST = 36.8, CLEAR = 39.3;
export const RAM1 = 13.5, RAM2 = 18.5;
export const NAMES = ["MADNESS", "OBSESSION", "DISCIPLINE", "MOTIVATION"] as const;
export const COLORS = ["34, 197, 94", "239, 68, 68", "56, 189, 248", "250, 204, 21"] as const; // green · red · blue · yellow
const HERO = "244, 244, 246";

const sec = (f: number) => f / TICK;
const G = (k: number) => LANE_TOP[k] + FLOOR;
const P1 = (x: number) => Math.round(x * 10) / 10;

// ── keyframes ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type K = [number, number][];
// eased between keys (smoothstep), held outside
const kf = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, smooth((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
};
// linear between keys
const lin = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, (t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
};
// exact integral of a piecewise-linear speed from 0 to t (px)
const integ = (keys: K, t: number) => {
  let s = 0;
  if (t <= keys[0][0]) return keys[0][1] * t;
  s += keys[0][1] * keys[0][0];
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    if (t <= t1) { const v = lerp(v0, v1, (t - t0) / (t1 - t0)); return s + ((v0 + v) / 2) * (t - t0); }
    s += ((v0 + v1) / 2) * (t1 - t0);
  }
  return s + keys[keys.length - 1][1] * (t - keys[keys.length - 1][0]);
};
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b)); // 0 → 1 → 0 over [a, b]

// ── each lane's floor scroll (its own panel camera, px/s) ─────────────────────────────────────────────────────────────
export const V_NOM = 340;
const V_NOM_ = 340;
export const SCROLL: K[] = [
  [[0, V_NOM], [12.55, V_NOM], [13.0, 0]], // MADNESS stops to take the bar; its panel holds still from then on
  [[0, V_NOM], [21.6, V_NOM], [23.6, 0]],
  [[0, V_NOM], [8.5, V_NOM], [9.5, 0], [10.6, 0], [11.6, V_NOM], [21.6, V_NOM], [23.6, 0]], // the panel slows with the slide
  [[0, V_NOM], [13.5, V_NOM], [14.2, 46], [21.6, 46], [23.6, 0]], // crawling pace after the fall
];
export const scrollAt = (k: number, t: number) => integ(SCROLL[k], t);
// a world-fixed thing at world x `w` (lane k) is drawn at screen x w − scroll
const sx = (k: number, w: number, t: number) => w - scrollAt(k, t);

// runner screen x (hip), drum front x (the teeth line) — per lane
export const RUN_X: K[] = [
  [[0, 470], [0.5, 478], [3.6, 492], [3.9, 486], [4.4, 496], [8.2, 504], [8.8, 512], [12.55, 520], [13.0, 528], [13.5, 540], [17.9, 586], [18.2, 572], [18.5, 560], [29.2, 652]],
  [[0, 422], [0.9, 604], [3.6, 612], [3.9, 604], [4.4, 614], [8.5, 622], [13.5, 632], [18.5, 640]], // + approach()
  [[0, 450], [0.5, 462], [3.6, 470], [3.9, 466], [4.4, 472], [8.45, 478], [9.5, 560], [10.6, 548], [11.6, 500], [13.0, 470], [14.2, 458], [18.15, 470], [19.0, 512]], // + approach()
  [[0, 530], [0.5, 536], [3.6, 545], [3.9, 540], [4.4, 550], [8.2, 556], [8.8, 572], [13.05, 560], [13.5, 588], [13.9, 600], [14.6, 600], [21.6, 566], [23.6, 540], [30.65, 800], [31.2, 860]],
];
export const DRUM_X: K[] = [
  [[0, 236], [3.9, 250], [8.5, 262], [12.6, 280], [13.45, 296], [13.6, 250], [17.9, 312], [18.2, 330], [18.5, 270], [26.0, 318], [29.2, 368], [29.6, 392], [31.2, 400], [36.8, 404]],
  [[0, 236], [0.5, 300], [8.5, 352], [13.5, 368], [18.5, 380], [21.6, 300], [23.6, 300], [26.2, 560], [27.2, 620], [28.5, 640]],
  [[0, 216], [8.5, 230], [9.5, 300], [10.6, 380], [11.6, 336], [13.0, 300], [14.2, 316], [18.15, 318], [19.0, 330], [21.6, 230], [23.6, 250], [27.3, 560], [28.3, 620], [30, 640]],
  [[0, 280], [8.5, 300], [13.0, 330], [14.6, 440], [21.6, 430], [23.6, 404], [30.65, 640], [31.6, 690], [33, 700]],
];
// OBSESSION's opening surge is one continuous cubic ease-out from behind the pack (≈ 422 → 535 → 588 at F0 / F15 / F30)
// the final approach of OBSESSION / DISCIPLINE (from 21.6 s): a world speed that eases down from the scroll speed and stays
// continuous, integrated, so the runner reaches the threshold exactly at CROSS with no stop and no skating
export const APPROACH_T0 = 21.6;
export const WALK: Record<number, K> = { 1: [[21.6, V_NOM_], [23.0, 230], [23.6, 120], [26.2, 120], [27.2, 110]], 2: [[21.6, V_NOM_], [23.0, 220], [23.6, 105], [27.3, 100], [28.3, 95]] };
const crossOf = (k: number) => (k === 1 ? CROSS.obs : CROSS.dis);
const gain = (k: number, a: number, b: number) => integ(WALK[k], b) - integ(WALK[k], a) - (integ(SCROLL[k], b) - integ(SCROLL[k], a));
export const approachX0 = (k: number) => THRESH - gain(k, APPROACH_T0, crossOf(k));
const runKeys = (k: number): K => (k === 1 || k === 2 ? [...RUN_X[k], [APPROACH_T0, approachX0(k)]] : RUN_X[k]);
export const runX = (k: number, t: number): number => {
  if (k === 1 && t < 0.9) return 422 + 182 * (1 - (1 - t / 0.9) ** 3);
  if ((k === 1 || k === 2) && t > APPROACH_T0) return approachX0(k) + gain(k, APPROACH_T0, t);
  return kf(runKeys(k), t);
};
export const drumX = (k: number, t: number) => kf(DRUM_X[k], t);

// world positions of the props (chosen so they meet the runner exactly at the beat)
const meetW = (k: number, t: number, dx = 0) => runX(k, t) + scrollAt(k, t) + dx;
const CABLE_AT = 3.9;
const OB = {
  pipe0: meetW(0, 8.5, 12), pipe2: meetW(2, 8.45, 44), step3: meetW(3, 8.5, 0),
  bar0: meetW(0, 12.8, 0), panel2: meetW(2, 13.6, 0), box3: meetW(3, 13.5, 225), box2: meetW(2, 18.5, 71),
  bag1: meetW(1, 8.5, -30),
};
// the doors: world-fixed, lit from DOOR_ON; in the upper lane (panel held still since 13 s) it simply lights up in place
const doorW = (k: number) => DOOR_X + scrollAt(k, 23.6);
export const doorX = (k: number, t: number) => (k === 0 ? DOOR_X : sx(k, doorW(k), t));
export const doorLight = (t: number) => smooth((t - DOOR_ON) / (DOOR_FULL - DOOR_ON));

// ── poses ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const L = { thigh: 80, shin: 76 };
// put the lowest foot on the floor (planted contact, never floating)
const plant = (p: Pose, g: number, lift = 0): Pose => {
  const j = joints({ ...p, y: 0 });
  return { ...p, y: g - Math.max(j.lF.ft[1], j.lB.ft[1]) - lift };
};
const run = (ph: number, amp: number, lean = 10, armAmp = 1): Partial<Pose> => ({
  torso: lean,
  legF: [Math.sin(ph) * 36 * amp, 8 + Math.max(0, -Math.cos(ph)) * 58 * amp],
  legB: [-Math.sin(ph) * 36 * amp, 8 + Math.max(0, Math.cos(ph)) * 58 * amp],
  armF: [-Math.sin(ph) * 46 * amp * armAmp, 74], armB: [Math.sin(ph) * 46 * amp * armAmp, 74],
});
const mix = (a: Partial<Pose>, b: Partial<Pose>, k: number): Partial<Pose> => {
  const n = (x?: number, y?: number) => lerp(x ?? 0, y ?? 0, k);
  const l = (x?: Limb, y?: Limb): Limb => [n(x?.[0], y?.[0]), n(x?.[1], y?.[1])];
  return { torso: n(a.torso, b.torso), head: n(a.head, b.head), armF: l(a.armF, b.armF), armB: l(a.armB, b.armB), legF: l(a.legF, b.legF), legB: l(a.legB, b.legB) };
};
const DUCK: Partial<Pose> = { torso: 42, head: -26, legF: [44, 74], legB: [-26, 70], armF: [70, 50], armB: [-30, 60] };
// stooping through the doorway (from just before the crossing until gone), so the head stays under the EXIT sign
const doorDuck = (t: number, cross: number) => 0.7 * smooth(win(t, cross - 0.7, cross - 0.2));
const duckK = (t: number, at = CABLE_AT) => smooth(win(t, at - 0.45, at - 0.12)) * (1 - smooth(win(t, at + 0.22, at + 0.55)));
// leg phase: one cadence per runner (DISCIPLINE: one calm, even tempo); stride follows the world speed so feet don't skate
const CAD = [2.15, 2.35, 1.85, 2.0];
const worldSpeed = (k: number, t: number) => lin(SCROLL[k], t) + (runX(k, t + 0.02) - runX(k, t - 0.02)) / 0.04;
// cadence slows with the world speed (down to 55 %), so slower approach steps are shorter AND slower — the feet don't skate
const cadOf = (k: number, t: number) => CAD[k] * clamp(0.55 + 0.45 * worldSpeed(k, t) / V_NOM, 0.55, 1.1);
const PH_DT = 1 / 120, PH: number[][] = [];
const phase = (k: number, t: number) => {
  if (!PH[k]) { const a = [0]; for (let i = 1; i * PH_DT <= END + 0.1; i++) a.push(a[i - 1] + 2 * Math.PI * cadOf(k, (i - 0.5) * PH_DT) * PH_DT); PH[k] = a; }
  const u = clamp(t, 0, END) / PH_DT, i = Math.floor(u);
  return lerp(PH[k][i], PH[k][Math.min(i + 1, PH[k].length - 1)], u - i) + k * 1.3;
};
// one leg cycle = two steps of ≈ 2·leg·sin(36°·amp) each
const ampOf = (k: number, t: number) => clamp(worldSpeed(k, t) / (cadOf(k, t) * 4 * (L.thigh + L.shin) * S * 0.588), 0.32, 1.15);

type Fig = { pose: Pose; spin?: number; pivot?: [number, number]; dim?: number; hand?: (h: number[]) => React.ReactNode; strain?: number; fury?: number; speed?: number; dizzy?: number; hide?: boolean };

// MADNESS (lane 0): wild high-knee sprint → hurdle → takes the bar, turns, braces it into the drum (13.5), resets (18.5),
// strains until the bar snaps (29.3) → glowing transform in a black lane → charges in (31.2 gone) → bursts out (36.8) → steps away
export const BAR_LEN = 200;
const madness = (t: number): Fig => {
  const g = G(0), x = runX(0, t);
  if (t < 12.55) {
    const ph = phase(0, t);
    let p: Partial<Pose> = run(ph, 1.1, 14, 1.35);
    if (t < 0.9) p = mix({ ...p, legF: [74, 96], legB: [-14, 22], armF: [-60, 40], armB: [96, 60], torso: 6, head: -10 }, p, smooth(t / 0.9)); // frame 0: the knee raise
    p = mix(p, DUCK, duckK(t));
    const hop = bump(t, 8.25, 8.8); // clears the low pipe in stride
    if (hop > 0) p = mix(p, { torso: 18, legF: [70, 40], legB: [-60, 60], armF: [-40, 30], armB: [80, 40] }, hop);
    return { pose: plant({ x, y: 0, scale: S, facing: 1, ...p }, g, 46 * hop), fury: 0.35, speed: 0.25 };
  }
  if (t < BURST && t >= GONE) return { pose: { x, y: g - 100, scale: S }, hide: true };
  if (t < 13.0) { // decelerate and bend to pick up the bar off the floor
    const k = smooth(win(t, 12.55, 12.95));
    const p = mix(run(phase(0, 12.55), 0.6, 14), { torso: 64, head: -10, legF: [40, 70], legB: [-24, 40], armF: [86, 10], armB: [70, 10] }, k);
    return { pose: plant({ x, y: 0, scale: S, facing: 1, ...p }, g), fury: 0.4 };
  }
  if (t < SNAP) { // facing the drum (left), bar in both hands, back foot planted
    const turn = smooth(win(t, 13.0, 13.25));
    const facing: 1 | -1 = turn < 0.5 ? 1 : -1;
    const lunge = t < RAM1 ? smooth(win(t, 13.2, RAM1)) : 1 - 0.35 * bump(t, 17.9, RAM2);
    const strain = clamp(0.35 + 0.65 * win(t, 19, 29));
    const step = Math.sin(t * 2 * Math.PI * 0.9) * 6 * win(t, 14, 29);
    const p: Partial<Pose> = { torso: lerp(20, 34, lunge) + step * 0.3, head: 10, legF: [lerp(10, 38, lunge), lerp(10, 26, lunge)], legB: [lerp(-8, -40, lunge), 4], armF: [lerp(60, 84, lunge), 6], armB: [lerp(56, 80, lunge), 12] };
    return { pose: plant({ x, y: 0, scale: S, facing, ...p }, g), strain: t > RAM1 ? strain : 0, fury: 0.55 + 0.45 * win(t, 20, 29) };
  }
  if (t < GONE) { // the bar snaps: staggers back, then the glowing transform (drawn by the lane), then charges in
    const back = smooth(win(t, SNAP, SNAP + 0.35));
    const crouch = smooth(win(t, BLACK[0], CHARGE));
    const ch = smooth(win(t, CHARGE, GONE));
    const p = mix(mix({ torso: 20, head: 10, legF: [30, 20], legB: [-30, 10], armF: [60, 20], armB: [50, 20] }, { torso: -14, head: -6, legF: [20, 30], legB: [-40, 10], armF: [-30, 60], armB: [30, 60] }, back),
      { torso: 40, head: 0, legF: [60, 90], legB: [-46, 30], armF: [-60, 40], armB: [70, 40] }, crouch);
    const cx = lerp(x + 20 * back, drumX(0, t) - 30, ch);
    return { pose: plant({ x: cx, y: 0, scale: S * (1 + 0.18 * crouch), facing: -1, ...mix(p, run(phase(0, t) * 1.4, 1.1, 30), ch) }, g), fury: 1, speed: ch };
  }
  // 36.8: bursts out of the breaking drum — grounded brace → reaction (looks back) → steps away to the right → stands clear
  const out = t - BURST;
  const brace = { torso: 30, head: -4, legF: [50, 76], legB: [-40, 50], armF: [70, 90], armB: [60, 96] } as Partial<Pose>;
  const react = { torso: -6, head: -24, legF: [20, 16], legB: [-22, 10], armF: [26, 60], armB: [-10, 40] } as Partial<Pose>;
  const stand = { torso: 0, head: 0, legF: [6, 2], legB: [-6, 2], armF: [10, 16], armB: [-10, 16] } as Partial<Pose>;
  const x0 = 360, x1 = 640; // stands clear of the debris, in front of the door it never took (shut since 31.2)
  if (out < 0.6) return { pose: plant({ x: x0 + 40 * smooth(out / 0.6), y: 0, scale: S * 1.06, facing: 1, ...brace }, g), fury: 0.5 };
  if (out < 1.1) return { pose: plant({ x: x0 + 40, y: 0, scale: S * 1.06, facing: -1, ...mix(brace, react, smooth((out - 0.6) / 0.35)) }, g), fury: 0.3 };
  const w = smooth(win(t, BURST + 1.1, CLEAR));
  const xx = lerp(x0 + 40, x1, w);
  const walking = mix(run(2 * Math.PI * 1.7 * t, 0.55, 4, 0.6), stand, smooth(win(t, CLEAR - 0.25, CLEAR + 0.2)));
  return { pose: plant({ x: xx, y: 0, scale: S * 1.06, facing: 1, ...walking }, g), fury: 0.15 * (1 - w) };
};

// OBSESSION (lane 1): low, frantic, out front with a bag in hand — drops it at 8.5, never looks back, first through the door
const obsession = (t: number): Fig => {
  const g = G(1), x = runX(1, t), ph = phase(1, t);
  let p: Partial<Pose> = run(ph, ampOf(1, t) * 1.05, 24, 1.1);
  if (t < 0.7) p = mix({ ...p, torso: 38, head: 14 }, p, smooth(t / 0.7)); // frame 0: a low forward lean from BEHIND the others (Codex storyboard review: an early surge x376–468 → 488–572 → 552–644 over F0–F30, not a starting lead)
  p = mix(p, DUCK, duckK(t) + doorDuck(t, CROSS.obs));
  const exit = win(t, GONE_AT.obs - 0.25, GONE_AT.obs); // walks into the light; gone just after the badge
  return { pose: plant({ x, y: 0, scale: S, facing: 1, ...p }, g), speed: 0.55 * (1 - win(t, 22, 24)), dim: 1 - exit, hide: t >= GONE_AT.obs,
    hand: t < 8.5 ? (h) => <Bag x={h[0]} y={h[1]} /> : undefined };
};

// DISCIPLINE (lane 2, the hero): upright, even tempo; ducks the cable; trips on the pipe and slides (8.5–9.5), plants both
// hands and rises (9.5–10.6); steps round the panel (13.0–14.2); vaults the box with a planted hand (18.15–19.0); exits 2nd
const discipline = (t: number): Fig => {
  const g = G(2), x = runX(2, t), ph = phase(2, t);
  let p: Partial<Pose> = run(ph, ampOf(2, t), 8, 0.9);
  if (t < 0.6) p = mix({ ...p, torso: 0, head: -4, legF: [14, 20], legB: [-16, 30] }, p, smooth(t / 0.6)); // frame 0: upright, straightening
  p = mix(p, DUCK, duckK(t));
  if (t >= 8.45 && t < 10.6) {
    // trip → prone slide → hands planted → knee up → stand
    const fall = smooth(win(t, 8.45, 8.85)), rise = smooth(win(t, 9.55, 10.6));
    const prone = { torso: 0, head: -70, legF: [0, 6], legB: [-6, 10], armF: [150, -20], armB: [140, -16] } as Partial<Pose>;
    const push = { torso: 0, head: -40, legF: [60, 100], legB: [-10, 70], armF: [86, 0], armB: [80, 4] } as Partial<Pose>;
    const lying = rise < 0.5 ? mix(prone, push, rise * 2) : mix(push, run(ph, 0.6, 18), (rise - 0.5) * 2);
    const spin = lerp(0, 82, fall) * (1 - smooth(win(t, 9.55, 10.25)));
    const pz = mix(p, lying, fall);
    const pose = plant({ x, y: 0, scale: S, facing: 1, ...pz }, g);
    const j = joints(pose);
    const pv: [number, number] = [Math.max(j.lF.ft[0], j.lB.ft[0]), g];
    return { pose: { ...pose, y: pose.y + 26 * S * fall * (1 - rise) }, spin, pivot: pv };
  }
  const around = bump(t, 13.0, 14.2); // works round the hanging panel: crouch-step under its edge
  if (around > 0) p = mix(p, { torso: 50, head: -30, legF: [50, 86], legB: [-30, 70], armF: [80, 40], armB: [-20, 50] }, around);
  if (t > VAULT[0] && t < VAULT[1]) return { pose: vaultPose(t, p) };
  p = mix(p, DUCK, doorDuck(t, CROSS.dis));
  const exit = win(t, GONE_AT.dis - 0.25, GONE_AT.dis); // still visible in the doorway through 27.85
  return { pose: plant({ x, y: 0, scale: S, facing: 1, ...p }, g), dim: 1 - exit, hide: t >= GONE_AT.dis };
};

// DISCIPLINE's vault (Codex preflight: a locked hand target on the box top, a crouched body with ≥ 12 px head clearance): the
// hips follow a path relative to the (scrolling) box; while the hands are planted (PLANT) both are solved by IK onto the box's
// top face, the torso is near-horizontal over them and the feet are tucked above the box top; take-off and landing blend
// from / to the run
export const VAULT: [number, number] = [18.15, 19.0], PLANT: [number, number] = [0.28, 0.66], BOX2 = { w: 104, h: 60 };
export const vaultPlantAt = VAULT[0] + PLANT[0] * (VAULT[1] - VAULT[0]);
const boxX2 = (t: number) => sx(2, OB.box2, t);
const vaultPose = (t: number, runP: Partial<Pose>): Pose => {
  const g = G(2), u = win(t, VAULT[0], VAULT[1]), xb = boxX2(t);
  const rel = lin([[0, -190], [PLANT[0], -100], [PLANT[1], -52], [1, 120]], u);
  const hy = lin([[0, 112], [PLANT[0], 120], [0.47, 125], [PLANT[1], 122], [0.85, 116], [1, 112]], u);
  const torso = lin([[0, 12], [PLANT[0], 76], [PLANT[1], 78], [0.86, 26], [1, 10]], u);
  const hip = [xb + rel, g - hy * S / 0.72];
  const edge = smooth(win(u, 0, 0.14)) * (1 - smooth(win(u, 0.88, 1)));
  const hipX = lerp(runX(2, t), hip[0], edge), hipY = hip[1];
  const plantK = smooth(win(u, PLANT[0] - 0.06, PLANT[0])) * (1 - smooth(win(u, PLANT[1], PLANT[1] + 0.07)));
  const tuck = smooth(win(u, 0.18, 0.34)) * (1 - smooth(win(u, 0.8, 0.95)));
  const hands = [[xb + 12, g - BOX2.h], [xb - 12, g - BOX2.h]];
  const feet = [[hipX + 26, hipY + 40], [hipX - 14, hipY + 36]];
  const solved = solvePose(S, [hipX, hipY], torso, hands, feet, 1, -20);
  const base: Pose = { x: hipX, y: hipY, scale: S, facing: 1, ...runP, torso };
  const arms = plantK > 0.001 ? { armF: mixL(base.armF, solved.armF, plantK), armB: mixL(base.armB, solved.armB, plantK) } : {};
  const legs = tuck > 0.001 ? { legF: mixL(base.legF, solved.legF, tuck), legB: mixL(base.legB, solved.legB, tuck) } : {};
  const pose: Pose = { ...base, ...arms, ...legs, head: -20 * plantK };
  // take-off and landing: the lowest foot on the floor (blended), in the air over the box
  const grounded = plant(pose, g);
  return { ...pose, y: lerp(grounded.y, hipY, edge) };
};
const mixL = (a: Limb | undefined, b: Limb | undefined, k: number): Limb => [lerp(a?.[0] ?? 0, b?.[0] ?? 0, k), lerp(a?.[1] ?? 0, b?.[1] ?? 0, k)];

// MOTIVATION (lane 3): big arms-back start, steps up onto the block (8.5), falls low beside the heavy box (13.5), crawls
// on hands and knees the rest of the way, out third (33.6). It dims as its energy goes
export const STEP_H = 32;
const motivation = (t: number): Fig => {
  const g = G(3), x = runX(3, t), ph = phase(3, t);
  let p: Partial<Pose> = run(ph, ampOf(3, t), 12, 1.2);
  if (t < 0.7) p = mix({ ...p, armF: [-70, 30], armB: [-84, 26], torso: 18, head: -6 }, p, smooth(t / 0.7)); // frame 0: arms drawn back
  p = mix(p, DUCK, duckK(t));
  const up = smooth(win(t, 8.2, 8.45)) * (1 - smooth(win(t, 8.62, 8.85))); // on the step block, knees bent (head ≥ 12 px inside the lane)
  if (up > 0) p = mix(p, { torso: 24, head: -6, legF: [46, 70], legB: [-18, 52], armF: [40, 50], armB: [-30, 40] }, up);
  const dimK = 1 - 0.32 * win(t, 13.5, 20);
  if (t < 13.05) return { pose: plant({ x, y: 0, scale: S, facing: 1, ...p }, g, STEP_H * up), dim: dimK };
  const fall = smooth(win(t, 13.05, 13.45)); // hands and hip are down by F810 (13.5)
  const crawlPh = 2 * Math.PI * 0.9 * t;
  // hands and knees: torso ~70° forward, thighs down, shins flat behind, arms straight down to the floor; one limb pair at a time
  const sw = Math.sin(crawlPh);
  const crawl = { torso: 70, head: -48, legF: [6 + sw * 14, 92 + sw * 6], legB: [-2 - sw * 14, 90 - sw * 6], armF: [6 - sw * 16, 0], armB: [-2 + sw * 16, 0] } as Partial<Pose>;
  // down on the floor beside the box: prone, legs flat behind, forearms on the floor
  const down = { torso: 88, head: -70, legF: [-86, 4], legB: [-90, 2], armF: [60, 60], armB: [40, 70] } as Partial<Pose>;
  const k = smooth(win(t, 14.2, 14.9));
  const pz = t < 14.2 ? mix(p, down, fall) : mix(down, crawl, k);
  const exit = win(t, GONE_AT.mot - 0.25, GONE_AT.mot);
  const pose = plant({ x, y: 0, scale: S, facing: 1, ...pz }, g);
  return { pose: t < 14.2 ? { ...pose, y: pose.y - 14 * S * fall * (1 - k) } : pose, dim: dimK * (1 - exit), hide: t >= GONE_AT.mot, dizzy: bump(t, 13.5, 15.2) };
};
const FIGS = [madness, obsession, discipline, motivation];

// ── art ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Bag: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${P1(x)} ${P1(y)}) rotate(${P1(rot)})`}>
    <rect x={-13} y={2} width={26} height={30} rx={6} fill="#5B2A2A" stroke="#E5A0A0" strokeWidth={2} />
    <path d="M -7 3 Q 0 -10 7 3" fill="none" stroke="#E5A0A0" strokeWidth={3} />
  </g>
);
const hexPts = (cx: number, cy: number, r: number, n: number, rot: number, tooth: number) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i * Math.PI) / n, rr = i % 2 ? r - tooth : r; return `${P1(cx + Math.cos(a) * rr)},${P1(cy + Math.sin(a) * rr)}`; }).join(" ");

// the shredder: a dark steel drum housing, three toothed discs turning, a red core and sparks off the teeth; darkness behind it
const Drum: React.FC<{ k: number; front: number; t: number; jam?: number; green?: number; broken?: number }> = ({ k, front, t, jam = 0, green = 0, broken = 0 }) => {
  const top = LANE_TOP[k], g = G(k), cx = front - 64, spinRate = 4.2 * (1 - 0.75 * jam);
  const rot = t * spinRate * Math.PI * 2 * (k % 2 ? 1 : -1);
  if (broken > 0) return null;
  const R = rand(31 + k * 7 + Math.floor(t * 30));
  const core = green > 0 ? `rgba(74,222,128,${P1(0.5 + 0.4 * green)})` : "rgba(239,68,68,0.55)";
  return (
    <g>
      <defs>
        <linearGradient id={`shDark${k}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.95" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
        <linearGradient id={`shSteel${k}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1A1D24" /><stop offset="0.6" stopColor="#3A3F4A" /><stop offset="1" stopColor="#22262E" /></linearGradient>
      </defs>
      <rect x={-200} y={top} width={front - 110 + 200} height={LANE_H} fill="#030304" />
      <rect x={front - 260} y={top} width={180} height={LANE_H} fill={`url(#shDark${k})`} />
      {/* housing */}
      <rect x={cx - 92} y={top + 24} width={100} height={g - top - 18} rx={10} fill={`url(#shSteel${k})`} stroke="#4B515D" strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={cx - 70} cy={top + 48 + i * 58} r={4} fill="#5C6370" />)}
      <rect x={cx - 92} y={top + 24} width={100} height={14} fill="#B91C1C" opacity={0.55} />
      {/* red core glow */}
      <ellipse cx={cx + 6} cy={(top + g) / 2 + 10} rx={64} ry={(g - top) / 2} fill={core} style={{ filter: "blur(14px)" }} />
      {/* toothed discs */}
      {[0, 1, 2].map((i) => {
        const cy = g - 40 - i * 78;
        return (
          <g key={i}>
            <polygon points={hexPts(cx + 6, cy, 50, 10, rot + i * 0.5, 13)} fill="#8E949F" stroke="#D5D9E0" strokeWidth={2} />
            <circle cx={cx + 6} cy={cy} r={20} fill="#2A2E36" stroke="#5C6370" strokeWidth={3} />
            <circle cx={cx + 6} cy={cy} r={6} fill={green > 0 ? "#4ADE80" : "#EF4444"} />
          </g>
        );
      })}
      {/* sparks off the teeth (more when something is jammed in) */}
      {Array.from({ length: 6 + Math.round(10 * jam) }).map((_, i) => {
        const y0 = g - 40 - (i % 3) * 78 + (R() - 0.5) * 30, len = 14 + R() * 30, a = -0.6 + R() * 1.2;
        const x0 = front - 6 + R() * 10;
        return <line key={i} x1={P1(x0)} y1={P1(y0)} x2={P1(x0 + Math.cos(a) * len)} y2={P1(y0 + Math.sin(a) * len)} stroke={green > 0 && i % 2 ? "#86EFAC" : i % 2 ? "#FDE68A" : "#FB923C"} strokeWidth={3} strokeLinecap="round" opacity={0.85} />;
      })}
      {/* green lightning inside while the transformed figure fights it (31.2–36.8) */}
      {green > 0.05 && Array.from({ length: 3 }).map((_, i) => {
        const yy = top + 50 + R() * (g - top - 80);
        return <polyline key={`l${i}`} points={`${P1(cx - 80)},${P1(yy)} ${P1(cx - 40)},${P1(yy + 18)} ${P1(cx - 10)},${P1(yy - 12)} ${P1(cx + 30)},${P1(yy + 10)}`} fill="none" stroke="#4ADE80" strokeWidth={4} opacity={green * (0.4 + 0.6 * R())} style={{ filter: "drop-shadow(0 0 8px #22C55E)" }} />;
      })}
    </g>
  );
};

// the drum breaking apart (36.8): housing plates and discs fly off on arcs as flat silhouettes and settle on the floor
const DrumDebris: React.FC<{ front: number; t: number }> = ({ front, t }) => {
  const u = t - BURST;
  if (u < 0) return null;
  const top = LANE_TOP[0], g = G(0), cx = front - 64;
  const pieces = [[-1, 0.9, 60, 40], [1, 1.2, 120, 46], [-1, 0.6, 90, 30], [1, 0.8, 200, 26], [-1, 1.3, 40, 52], [1, 0.5, 160, 36]];
  return (
    <g>
      {u < 0.5 && <circle cx={cx} cy={(top + g) / 2} r={60 + 400 * u} fill="#BBF7D0" opacity={0.7 * (1 - u / 0.5)} />}
      {pieces.map(([dir, lift, dist, size], i) => {
        const k = clamp(u / 1.1), x = cx + dir * dist * Math.min(1, k * 1.2) - 20, airborne = 1 - k;
        const y = Math.min(g - size * 0.45, (top + g) / 2 - lift * 120 * Math.sin(Math.PI * Math.min(1, k * 1.15)) + (g - (top + g) / 2) * k);
        const r = dir * 400 * k * (0.5 + i * 0.1);
        return i % 2
          ? <polygon key={i} points={hexPts(x, y, size, 10, r / 50, size * 0.25)} fill="#3B3F48" stroke="#8E949F" strokeWidth={2} opacity={0.95} />
          : <rect key={i} x={P1(x - size)} y={P1(y - size * 0.45)} width={size * 2} height={size * 0.9} rx={6} fill="#262A32" stroke="#5C6370" strokeWidth={2} transform={`rotate(${P1(r * airborne + (1 - airborne) * dir * 8)} ${P1(x)} ${P1(y)})`} />;
      })}
    </g>
  );
};

// an industrial corridor: back wall panels + pipes (parallax 0.5), a floor strip with tiles (1×), warning stripe at the floor
const Corridor: React.FC<{ k: number; t: number; tone: string }> = ({ k, t, tone }) => {
  const top = LANE_TOP[k], g = G(k), sc = scrollAt(k, t);
  const off = (s: number, period: number) => ((-(sc * s) % period) + period) % period;
  return (
    <g>
      <rect x={0} y={top} width={1080} height={LANE_H} fill={tone} />
      {Array.from({ length: 9 }, (_, i) => { const x = off(0.5, 160) + i * 160 - 160; return <rect key={i} x={x} y={top + 30} width={150} height={g - top - 40} fill="#FFFFFF" opacity={0.035} />; })}
      {Array.from({ length: 6 }, (_, i) => { const x = off(0.5, 260) + i * 260 - 260; return <g key={`p${i}`}><rect x={x} y={top + 14} width={14} height={g - top - 14} fill="#1C2029" /><rect x={x - 4} y={top + 70} width={22} height={10} fill="#2A2F3A" /></g>; })}
      <rect x={0} y={top + 6} width={1080} height={8} fill="#2A2F3A" />
      <rect x={0} y={g} width={1080} height={LANE_H - FLOOR} fill="#111318" />
      <rect x={0} y={g} width={1080} height={5} fill="#4B515D" />
      {Array.from({ length: 13 }, (_, i) => { const x = off(1, 90) + i * 90 - 90; return <rect key={`t${i}`} x={x} y={g + 12} width={44} height={6} fill="#FACC15" opacity={0.22} />; })}
    </g>
  );
};

// the hanging cable (3.9 s): sags from the ceiling to head height between two anchors, world-fixed in each lane
const Cable: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const top = LANE_TOP[k], g = G(k), cx = sx(k, meetW(k, CABLE_AT, 26), t);
  if (cx < -200 || cx > 1300) return null;
  const low = g - 205 * S;
  return (
    <g>
      <rect x={cx - 150} y={top + 6} width={10} height={26} fill="#3A3F4A" />
      <rect x={cx + 140} y={top + 6} width={10} height={26} fill="#3A3F4A" />
      <path d={`M ${P1(cx - 145)} ${top + 30} Q ${P1(cx)} ${P1(low + (low - top - 30))} ${P1(cx + 145)} ${top + 30}`} fill="none" stroke="#0B0C10" strokeWidth={9} />
      <path d={`M ${P1(cx - 145)} ${top + 30} Q ${P1(cx)} ${P1(low + (low - top - 30))} ${P1(cx + 145)} ${top + 30}`} fill="none" stroke="#F59E0B" strokeWidth={3} opacity={0.75} />
    </g>
  );
};

const Door: React.FC<{ k: number; t: number; rank?: string; at?: number; open?: number }> = ({ k, t, rank, at = 0, open = 0 }) => {
  const g = G(k), x = doorX(k, t), lit = doorLight(t);
  if (lit <= 0.01 || x > 1160) return null;
  const h = 214, w = 92; // tall enough that a runner in the doorway stays under the EXIT text
  const shut = open; // 0 = open slab of light, 1 = closed behind a runner
  const flash = at ? bump(sec(0) + t, at - 0.25, at + 0.35) : 0;
  return (
    <g opacity={lit}>
      <rect x={x - w / 2 - 10} y={g - h - 12} width={w + 20} height={h + 12} rx={6} fill="#1E222B" stroke="#E5E7EB" strokeWidth={4} />
      <rect x={x - w / 2} y={g - h} width={w} height={h} fill="#F8FAFC" opacity={0.92 - 0.5 * shut} style={{ filter: "drop-shadow(0 0 18px rgba(248,250,252,0.85))" }} />
      {shut > 0 && <rect x={x - w / 2} y={g - h} width={w * shut} height={h} fill="#2B303B" stroke="#4B515D" strokeWidth={2} />}
      {flash > 0 && <rect x={x - w / 2 - 30} y={g - h - 30} width={w + 60} height={h + 30} fill="#FFFFFF" opacity={0.5 * flash} />}
      {/* EXIT stays on the door; the rank is a separate fixed tag (RankTag) so it never waits on or overlaps the doorway */}
      {<text x={x} y={g - h - 22} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={20} fill="#E5E7EB" letterSpacing={2}>EXIT</text>}
    </g>
  );
};
// the rank tag: a fixed HUD anchor in the lane's top band (x 695, lane top + 30), clear of the doorway path and the name
// pill; fully legible on its first frame (scale 0.85, opacity 1) with only a small settle to 1.0
export const RANK_TAG = { x: 695, dy: 30 } as const;
const RankTag: React.FC<{ k: number; text: string; t: number; at: number; dim?: number }> = ({ k, text, t, at, dim = 1 }) => {
  if (t < at) return null;
  const u = (t - at) / 0.16;
  const s = u >= 1 ? 1 : 0.85 + 0.2 * smooth(Math.min(1, u * 1.6)) - 0.05 * smooth(Math.max(0, u * 1.6 - 0.6));
  const gold = text === "1ST";
  return (
    <g transform={`translate(${RANK_TAG.x} ${LANE_TOP[k] + RANK_TAG.dy}) scale(${P1(Math.min(1.05, s) * 100) / 100})`} opacity={dim}>
      <rect x={-46} y={-22} width={92} height={44} rx={10} fill="rgba(8,9,12,0.94)" stroke={gold ? "#FACC15" : "#E5E7EB"} strokeWidth={4} style={{ filter: `drop-shadow(0 0 10px ${gold ? "rgba(250,204,21,0.7)" : "rgba(244,244,246,0.5)"})` }} />
      <text x={0} y={11} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={30} fill={gold ? "#FACC15" : "#F4F4F6"}>{text}</text>
    </g>
  );
};

const LanePill: React.FC<{ k: number; dim?: number }> = ({ k, dim = 1 }) => {
  const top = LANE_TOP[k], name = NAMES[k], c = k === 2 ? COLORS[2] : COLORS[k], hero = k === 2;
  const w = 54 + textWidth(name, 26) + name.length * 1;
  return (
    <g opacity={dim}>
      <rect x={105} y={top + 12} width={w} height={42} rx={21} fill="rgba(8,9,12,0.86)" stroke={`rgb(${c})`} strokeWidth={hero ? 4 : 3} style={hero ? { filter: `drop-shadow(0 0 10px rgba(${c},0.8))` } : undefined} />
      <circle cx={127} cy={top + 33} r={8} fill={`rgb(${c})`} />
      <text x={143} y={top + 43} fontFamily={sans} fontWeight={800} fontSize={26} fill={hero ? "#FFFFFF" : "#E5E7EB"} letterSpacing={1}>{name}</text>
    </g>
  );
};

// the colour a mystery (dark silhouette) racer's rim should show: Racer mutes non-focal colours 38 % toward slate, so lift
// the colour first so the rim still reads as pure green / yellow
const unmute = (c: string) => { const a = c.split(",").map(Number), b = [150, 156, 170]; return a.map((v, i) => Math.round(clamp((v - b[i] * 0.38) / 0.62, 0, 255))).join(", "); };

const Runner: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const fig = FIGS[k](t);
  if (fig.hide) return null;
  const g = G(k);
  if (k === 2) return <Racer pose={fig.pose} color={HERO} focus="cyan" glow={1.2} prop="headband" groundY={fig.spin ? undefined : g} dim={fig.dim ?? 1} chaos={{ calm: 1, spin: fig.spin, pivot: fig.pivot }} />;
  const focus = k === 1 ? "crimson" : null;
  const c = k === 1 ? COLORS[1] : unmute(COLORS[k]);
  return <Racer pose={fig.pose} color={c} focus={focus} mystery glow={1.1} groundY={g} dim={fig.dim ?? 1} hand={fig.hand} strain={fig.strain ?? 0}
    prop={k === 1 ? "aura" : undefined} rage={k === 1 ? 0.45 : 0} chaos={{ fury: fig.fury, speed: fig.speed, trail: [1, 0], dizzy: fig.dizzy }} />;
};

// the upper lane's own push-ins (inside its clip only): ×1.16 on MADNESS straining (26.2–27.6), ×1.16 on the payoff (36.6–39.6)
export const laneZoom = (t: number) => {
  const a = smooth(win(t, 26.2, 26.75)) * (1 - smooth(win(t, 27.1, 27.6)));
  const b = smooth(win(t, 36.6, 37.1)) * (1 - smooth(win(t, 39.6, 40.1)));
  // anchored near the lane top so heads stay inside the clip and the feet stay on the floor line
  return { z: 1 + 0.16 * a + 0.16 * b, cx: lerp(560, 500, b), cy: LANE_TOP[0] + 30 };
};
// the ranked lanes dim while the upper lane plays its payoff
export const rankDim = (t: number) => 1 - 0.55 * smooth(win(t, 36.6, 37.1)) * (1 - smooth(win(t, 39.6, 40.1)));

const Lane: React.FC<{ k: number; t: number; f: number }> = ({ k, t, f }) => {
  const top = LANE_TOP[k], g = G(k);
  const front = drumX(k, t);
  const black = k === 0 ? bump(t, BLACK[0] - 0.15, BLACK[1] + 0.15) : 0;
  const blackK = k === 0 ? Math.min(1, black * 1.8) : 0;
  const z = k === 0 ? laneZoom(t) : { z: 1, cx: 540, cy: g };
  const dim = k === 0 ? 1 : rankDim(t);
  const jam = k === 0 && t >= RAM1 && t < SNAP ? 0.6 + 0.4 * Math.sin(t * 9) ** 2 : 0;
  const greenIn = k === 0 ? win(t, GONE, GONE + 0.4) * (t < BURST ? 1 : 0) : 0;
  const shake = k === 0 ? [RAM1, RAM2, SNAP, BURST].reduce((s, a) => s + Math.max(0, 1 - Math.abs(t - a - 0.12) / 0.3) * Math.sin(f * 2.7) * 4, 0) : 0;
  const tone = ["#0C1410", "#150C0E", "#0B1220", "#15130A"][k];
  return (
    <g clipPath={`url(#shClip${k})`}>
      <g opacity={dim} transform={`translate(${P1(z.cx - z.cx * z.z + shake)} ${P1(z.cy - z.cy * z.z)}) scale(${P1(z.z * 1000) / 1000})`}>
        <Corridor k={k} t={t} tone={tone} />
        <Door k={k} t={t} rank={k === 1 ? "1ST" : k === 2 ? "2ND" : k === 3 ? "3RD" : undefined} at={k === 1 ? EXIT.obs : k === 2 ? EXIT.dis : k === 3 ? EXIT.mot : 0}
          open={k === 1 ? win(t, GONE_AT.obs + 0.05, GONE_AT.obs + 0.4) : k === 2 ? win(t, GONE_AT.dis + 0.05, GONE_AT.dis + 0.4) : k === 3 ? win(t, GONE_AT.mot + 0.05, GONE_AT.mot + 0.4) : win(t, GONE, GONE + 0.5)} />
        <Cable k={k} t={t} />
        <Props k={k} t={t} />
        {t < BURST ? <Drum k={k} front={front} t={t} jam={jam} green={greenIn} /> : k === 0 ? <DrumDebris front={drumX(0, BURST)} t={t} /> : <Drum k={k} front={front} t={t} />}
        {k === 0 && <Bar t={t} />}
        <Runner k={k} t={t} />
        {k === 0 && <Impact x={drumX(0, RAM1) + 4} y={g - 120} at={fr(RAM1)} size={0.8} />}
        {k === 0 && <Impact x={drumX(0, RAM2) + 4} y={g - 120} at={fr(RAM2)} size={0.8} />}
        {k === 0 && <Shatter x={runX(0, SNAP) - 110} y={g - 118} at={fr(SNAP)} kind="steel" scale={1.1} dir={-1} />}
        {k === 2 && <Smoke x={runX(2, 9.2)} y={g} at={fr(8.85)} seed={4} n={7} life={30} scale={0.6} />}
        {k === 3 && <Smoke x={runX(3, 13.9)} y={g} at={fr(13.7)} seed={8} n={7} life={30} scale={0.6} />}
        {k === 0 && <Smoke x={drumX(0, BURST) - 40} y={g} at={fr(BURST)} seed={12} n={10} life={50} scale={1} />}
        {/* the upper lane goes black behind the transformed figure (29.7–31.0) — this lane only, never the full frame */}
        {blackK > 0 && <rect x={0} y={top} width={1080} height={LANE_H} fill="#000" opacity={blackK} />}
        {blackK > 0 && <Transformed t={t} k={blackK} />}
      </g>
      {/* lane frame + name pill stay put (not zoomed) */}
      <rect x={0} y={top} width={1080} height={LANE_H} fill="none" stroke={k === 2 ? "rgba(56,189,248,0.55)" : "rgba(255,255,255,0.10)"} strokeWidth={k === 2 ? 4 : 2} />
      <LanePill k={k} dim={k === 0 ? 1 : 0.6 + 0.4 * dim} />
      {k > 0 && <RankTag k={k} text={["", "1ST", "2ND", "3RD"][k]} t={t} at={[0, EXIT.obs, EXIT.dis, EXIT.mot][k]} dim={0.6 + 0.4 * dim} />}
    </g>
  );
};

// MADNESS's glowing outline in the black lane: the same pose, drawn as a bright green outline with a pulsing aura
const Transformed: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const fig = madness(t);
  if (fig.hide) return null;
  const j = joints(fig.pose), s = fig.pose.scale ?? S;
  const seg = (a: number[], b: number[], c: number[]) => `M ${P1(a[0])} ${P1(a[1])} L ${P1(b[0])} ${P1(b[1])} L ${P1(c[0])} ${P1(c[1])}`;
  const pulse = 0.75 + 0.25 * Math.sin(t * 14);
  return (
    <g opacity={k} style={{ filter: `drop-shadow(0 0 ${P1(14 * pulse)}px #22C55E) drop-shadow(0 0 30px rgba(34,197,94,0.8))` }} fill="none" stroke="#BBF7D0" strokeWidth={6 * s} strokeLinecap="round" strokeLinejoin="round">
      <path d={seg(j.sh, j.aB.e, j.aB.h)} /><path d={seg(j.hip, j.lB.k, j.lB.ft)} /><path d={`M ${P1(j.hip[0])} ${P1(j.hip[1])} L ${P1(j.sh[0])} ${P1(j.sh[1])}`} />
      <path d={seg(j.hip, j.lF.k, j.lF.ft)} /><path d={seg(j.sh, j.aF.e, j.aF.h)} /><circle cx={P1(j.head[0])} cy={P1(j.head[1])} r={24 * s} />
      <circle cx={P1(j.head[0] - 8 * s)} cy={P1(j.head[1] - 2 * s)} r={4 * s} fill="#BBF7D0" /><circle cx={P1(j.head[0] - 22 * s)} cy={P1(j.head[1] - 2 * s)} r={4 * s} fill="#BBF7D0" />
    </g>
  );
};

// MADNESS's bar: lies on the floor ahead (world-fixed) until it is picked up at 12.8 s, then rides in both hands, its tip in
// the drum's teeth from 13.5; it snaps at 29.3 (the near half stays in hand a moment, then drops)
const Bar: React.FC<{ t: number }> = ({ t }) => {
  const g = G(0);
  if (t < 12.85) {
    const x = sx(0, OB.bar0, t);
    if (x > 1200) return null;
    return <rect x={x - BAR_LEN / 2} y={g - 9} width={BAR_LEN} height={9} rx={4} fill="#9CA3AF" stroke="#E5E7EB" strokeWidth={1.5} />;
  }
  if (t >= SNAP + 0.4) return null;
  const fig = madness(t), j = joints(fig.pose);
  const hx = (j.aF.h[0] + j.aB.h[0]) / 2, hy = (j.aF.h[1] + j.aB.h[1]) / 2;
  const pick = smooth(win(t, 12.85, 13.25));
  const tipX = t < 13.25 ? hx + lerp(BAR_LEN / 2, -BAR_LEN + 30, pick) : Math.min(hx - 30, drumX(0, t) + 6);
  const tailX = t < 13.25 ? hx - lerp(BAR_LEN / 2, -30, pick) : hx + 30;
  const snapped = t >= SNAP;
  const y = hy;
  return (
    <g opacity={snapped ? 1 - win(t, SNAP + 0.15, SNAP + 0.4) : 1}>
      {snapped
        ? <line x1={P1(hx + 30)} y1={P1(y)} x2={P1(hx - 50)} y2={P1(y + 30 * win(t, SNAP, SNAP + 0.4))} stroke="#9CA3AF" strokeWidth={9} strokeLinecap="round" />
        : <line x1={P1(tailX)} y1={P1(y)} x2={P1(tipX)} y2={P1(y + 2)} stroke="#9CA3AF" strokeWidth={9} strokeLinecap="round" />}
    </g>
  );
};

// the other props, world-fixed in their lane
const Props: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const g = G(k), top = LANE_TOP[k];
  const at = (w: number) => sx(k, w, t);
  const out: React.ReactNode[] = [];
  if (k === 0) { const x = at(OB.pipe0); out.push(<g key="p0"><rect x={x - 70} y={g - 30} width={140} height={22} rx={11} fill="#6B7280" stroke="#D1D5DB" strokeWidth={2} /><rect x={x - 66} y={g - 10} width={8} height={10} fill="#4B5563" /><rect x={x + 58} y={g - 10} width={8} height={10} fill="#4B5563" /></g>); }
  if (k === 2) {
    const x = at(OB.pipe2); out.push(<g key="p2"><rect x={x - 60} y={g - 24} width={120} height={18} rx={9} fill="#6B7280" stroke="#D1D5DB" strokeWidth={2} /><rect x={x - 56} y={g - 6} width={8} height={6} fill="#4B5563" /><rect x={x + 48} y={g - 6} width={8} height={6} fill="#4B5563" /></g>);
    const xp = at(OB.panel2); out.push(<g key="pn"><rect x={xp - 4} y={top + 6} width={8} height={24} fill="#3A3F4A" /><rect x={xp - 60} y={top + 28} width={120} height={g - 215 * S - top - 28} rx={6} fill="#2B303B" stroke="#64748B" strokeWidth={3} />{[0, 1, 2].map((i) => <rect key={i} x={xp - 48} y={top + 46 + i * 20} width={96} height={8} fill="#FACC15" opacity={0.35} />)}</g>);
    const xb = at(OB.box2), bw = BOX2.w / 2, bh = BOX2.h; out.push(<g key="b2"><rect x={xb - bw} y={g - bh} width={bw * 2} height={bh} rx={6} fill="#5B4636" stroke="#C8A27A" strokeWidth={3} /><path d={`M ${xb - bw} ${g - bh} L ${xb + bw} ${g} M ${xb + bw} ${g - bh} L ${xb - bw} ${g}`} stroke="#8A6A4E" strokeWidth={3} /></g>);
  }
  if (k === 3) {
    const x = at(OB.step3); out.push(<rect key="s3" x={x - 64} y={g - STEP_H} width={128} height={STEP_H} rx={4} fill="#4B5563" stroke="#9CA3AF" strokeWidth={3} />);
    const xb = at(OB.box3); out.push(<g key="b3"><rect x={xb - 62} y={g - 110} width={124} height={110} rx={6} fill="#3F3A33" stroke="#A8A29E" strokeWidth={3} /><rect x={xb - 62} y={g - 74} width={124} height={10} fill="#78716C" /><text x={xb} y={g - 22} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={22} fill="#A8A29E">500 KG</text></g>);
  }
  if (k === 1 && t >= 8.5) { // the dropped bag: tumbles to the floor, then scrolls back off with the floor
    const u = t - 8.5, fall = clamp(u / 0.35);
    const x = at(OB.bag1) - 30 * fall, y = lerp(g - 120, g - 32, fall * fall);
    out.push(<Bag key="bag" x={x} y={y} rot={-200 * fall} />);
  }
  return <g>{out}</g>;
};

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick();
  const t = sec(f);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>{LANE_TOP.map((y, k) => <clipPath key={k} id={`shClip${k}`}><rect x={0} y={y} width={1080} height={LANE_H} /></clipPath>)}</defs>
      <rect x={-200} y={-200} width={1480} height={2320} fill="#050608" />
      {LANE_TOP.map((_, k) => <Lane key={k} k={k} t={t} f={f} />)}
    </svg>
  );
};

// the six Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.2, 2.79], [7.1, 9.37], [13.9, 15.78], [22.7, 24.97], [27.7, 30.63], [38.8, 40.6]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const shredder: LayoutKit = {
  Scene,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  live: (_r, f) => {
    const t = sec(f);
    if (t >= 8.5 && t < 13.3) return "KEEP MOVING";
    if (t >= DOOR_FULL && t < 28.3) return "EXIT AHEAD";
    if (t >= 28.4 && t < EXIT.mot) return "STILL GOING";
    return undefined;
  },
  milestone: (_r, f) => { const t = sec(f); return t < 8.5 ? 0 : t < 13.3 ? 1 : t < DOOR_FULL ? 2 : t < 28.3 ? 3 : t < 28.4 ? 4 : t < EXIT.mot ? 5 : 6; },
  impacts: () => [], // no global shake: only the upper lane shakes, inside its own clip
  sfx: (): Sfx[] => [
    q("whoosh", 3.7, 0.4), // everyone ducks the cable
    q("crash", 8.6, 0.3), // DISCIPLINE trips and slides
    q("soft-pop", 8.55, 0.2), // the bag hits the floor
    q("clank", RAM1, 0.6), q("deep-hit", RAM1, 0.45), // the bar into the drum
    q("crash", 13.4, 0.35), // MOTIVATION hits the floor beside the box
    q("clank", RAM2, 0.6), q("deep-hit", RAM2, 0.4), // reset + second ram
    q("tap", vaultPlantAt, 0.3), // the vault's first hand plant
    q("chime", DOOR_ON + 0.5, 0.3), // the doors light up
    q("chime", EXIT.obs, 0.4), // 1ST
    q("chime", EXIT.dis, 0.35), // 2ND
    q("crash", SNAP, 0.35), q("sub-drop", BLACK[0], 0.4), // the bar snaps · the lane goes black
    q("deep-hit", GONE, 0.5), q("air-whoosh", CHARGE, 0.4), // charges into the drum
    q("chime", EXIT.mot, 0.45), // 3RD
    q("crash", BURST, 0.6), q("thunder", BURST, 0.45), q("day100-drop", BURST, 0.4), // the drum breaks apart
  ],
};
