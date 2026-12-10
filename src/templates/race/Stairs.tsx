import React from "react";
import { HIP_H, joints, type Pose } from "../viral/rig";
import { Racer, useTick } from "./fx";
import { solvePose } from "./ik";
import { STAGE_MID, TICK, cameraKeyAt, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// stair-climb (owner 1-to-1 reference rule; Gemini [SCRIPT APPROVED FOR CLAUDE CODE: DISCIPLINE DOESN'T NEGOTIATE], Dec 10
// 2026, on Codex's source-measured beat map; original CoachFlow art and wording). One continuous staircase from bottom-left
// to top-right, one fixed 1× wide shot. DISCIPLINE climbs from frame 0; DISTRACTION stands higher, on the lit landing, and
// conjures each obstacle on the step ahead, in the reference's exact order:
//   doorway lure (0.5, shut 3.0) → TV + controller (4.0, knocked down 5.0) → two figures pull him back (8.0, break free 11.5)
//   → phone + app tiles (13.0) → burger + drink (15.0) → FEAR and DOUBT (18.0, close in 20.0) → slot machine (23.5)
//   → bottles on a table (27.0) → bed + alarm (29.5) → the final clash (33.0) → DISTRACTION falls off into the dark (34.5)
//   → DISCIPLINE climbs alone into the light (36.0).
// Every beat is authored in SOURCE seconds (SRC = the reference's 36.9 s) and played on src = t · SRC / race.seconds, so the
// same order and spacing hold at any runtime. Everything conjured stays where it ends up (the trail of what he passed).
export const SRC = 36.9;
// Owner pacing note (Dec 10, 9 PM Discipline): race.trim = [from, to, cut] tightens one quiet stretch of the climb — scene seconds
// from → to play in (to − from − cut) video seconds with an eased speed-up (1× at both ends, so no visible jump), and every later
// beat plays `cut` s earlier. Without a trim the old uniform map (src = t · SRC / race.seconds) is used.
export const sceneTime = (r: { seconds: number; trim?: [number, number, number] }, t: number) => {
  if (!r.trim) return t * (SRC / r.seconds);
  const [a, b, cut] = r.trim, D = b - cut - a;
  if (t <= a) return t;
  if (t >= a + D) return t + cut;
  const u = (t - a) / D;
  return a + D * u + cut * u * u * (3 - 2 * u);
};
export const videoTime = (r: { seconds: number; trim?: [number, number, number] }, src: number) => {
  if (!r.trim) return src * (r.seconds / SRC);
  const [a, b, cut] = r.trim;
  if (src <= a) return src;
  if (src >= b) return src - cut;
  let lo = a, hi = b - cut;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sceneTime(r, m) < src) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
export const B = {
  door: 0.5, doorShut: 3.0, tv: 4.0, tvHit: 5.0, pull: 8.0, free: 11.5, phone: 13.0, food: 15.0, fear: 18.0, close: 20.0,
  slot: 23.5, bottles: 27.0, bed: 29.5, clash: 33.0, fall: 34.5, alone: 36.0,
} as const;

// ---- the staircase -----------------------------------------------------------------------------------------------------
export const ST = { X0: 40, Y0: 1545, W: 76, H: 60, N: 9 } as const; // step i: x X0+W·i … X0+W·(i+1), top at Y0−H·i; landing = step N
export const stepX = (i: number) => ST.X0 + ST.W * i;
export const stepTop = (i: number) => ST.Y0 - ST.H * Math.min(i, ST.N);
export const LANDING = { x0: stepX(ST.N), y: stepTop(ST.N) } as const; // the lit landing: x 724 → right edge at y 1005
export const surfaceY = (x: number) => stepTop(clamp(Math.floor((x - ST.X0) / ST.W), 0, ST.N));
const S = 0.92; // stickman scale (≈ 310 px tall)

// DISCIPLINE's progress in steps (his trailing foot's step): one steady climb with the reference's holds — slowed by the pull
// (dragged back a little, 8.0 → 10.5), slowed again under FEAR and DOUBT, onto the landing at 36.0
// (each obstacle appears one step ahead of his front foot: step ⌊p⌋ + 2)
const PROG: [number, number][] = [[-0.6, 0.6], [0, 0.75], [4.0, 1.3], [5.0, 1.62], [8.0, 2.3], [10.5, 2.0], [11.5, 2.05], [13.0, 2.5],
  [15.0, 3.2], [18.0, 3.85], [22.0, 4.15], [23.5, 4.4], [27.0, 5.3], [29.5, 6.1], [33.0, 7.0], [34.5, 7.25], [36.0, 8.0], [37.2, 8.4]];
// linear between keys (no stop at every key): one even climbing tempo that only changes at the reference's beats
const lin = (pts: [number, number][], t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
export const heroP = (s: number) => lin(PROG, s);

// ---- poses -------------------------------------------------------------------------------------------------------------
// feet on step tops: at progress p (n = ⌊p⌋, u = p − n) one foot is planted on step n+1; the other is on step n for u < 0.5,
// then swings up to step n+2 — so he always has one foot planted and climbs one step per unit
const footAt = (k: number) => [stepX(k) + ST.W * 0.42, stepTop(k)];
export const heroFeet = (p: number) => {
  const n = Math.floor(p), u = p - n, a = footAt(n + 1), b0 = footAt(n), b1 = footAt(n + 2), k = smooth((u - 0.5) / 0.5);
  const b = [lerp(b0[0], b1[0], k), lerp(b0[1], b1[1], k) - Math.sin(k * Math.PI) * 22];
  return n % 2 === 0 ? [a, b] : [b, a];
};
export const SPOKEN_SFX = 0.3; // non-contact cues under a spoken line
export const CLASH_REACH = 0.35; // s from B.clash until his palms are on its torso (the hit frame)
export const GRIP = { on: 20.0, in: 0.5, off: 22.2, out: 0.5 } as const; // FEAR / DOUBT hands on him
export const squeezeOf = (s: number) => smooth((s - (GRIP.on + 0.3)) / 0.5) * (1 - smooth((s - GRIP.off) / 0.6));
// a point on DISTRACTION's torso centreline, u = 0 at its hip → 1 at its shoulder (its own pose never depends on his)
export const foilTorso = (s: number, u: number) => {
  const p = foilPose(s), j = joints(p);
  return [lerp(j.hip[0], j.sh[0], u), lerp(j.hip[1], j.sh[1], u)];
};
const palmTargets = (s: number) => [foilTorso(s, 0.62), foilTorso(s, 0.3)];
export const heroPose = (s: number): Pose => {
  const p = heroP(s), [fA, fB] = heroFeet(p);
  const mid = [(fA[0] + fB[0]) / 2, (Math.max(fA[1], fB[1]) + Math.min(fA[1], fB[1])) / 2];
  const pull = clamp((s - B.pull) / 0.5) * (1 - clamp((s - B.free) / 0.4)); // dragged back: leans hard into the climb
  // both palms reach DISTRACTION's torso exactly on the hit frame (B.clash + 0.35 = 33.35 s, the deep hit), hold through the push,
  // let go as it falls (Codex QA of PR #58: the palms were 22 / 42 px off its torso)
  const clash = smooth((s - B.clash) / CLASH_REACH) * (1 - clamp((s - B.fall) / 0.5));
  // FEAR and DOUBT grip him (20.0 → 22.2): his weight shifts back and down against the planted foot, then he pushes through
  const sq = squeezeOf(s);
  const hip = [mid[0] + 6 + 14 * pull + 10 * clash - 14 * sq, mid[1] - HIP_H * S * 0.9 + 8 * pull + 12 * sq];
  const touchLean = smooth((s - (B.tvHit - 0.45)) / 0.45) * (1 - smooth((s - (B.tvHit + 0.15)) / 0.35));
  const torso = 10 + 24 * pull + 18 * clash + 12 * touchLean - 16 * sq, ph = p * Math.PI;
  const sh = [hip[0] + Math.sin(((torso) * Math.PI) / 180) * 112 * S, hip[1] - Math.cos((torso * Math.PI) / 180) * 112 * S];
  const swing: number[][] = [[sh[0] + 22 * Math.sin(ph) + 8, sh[1] + 78], [sh[0] - 22 * Math.sin(ph) - 4, sh[1] + 80]];
  const back = [sh[0] - 86, sh[1] + 36]; // the arm the figures hold, stretched back down the stairs
  const push = clash > 0 ? palmTargets(s) : [[sh[0] + 76, sh[1] + 6], [sh[0] + 72, sh[1] + 30]];
  const hands: number[][] = swing.map((h, i) => {
    const w = i === 1 ? back : h, q = [lerp(h[0], w[0], pull), lerp(h[1], w[1], pull)];
    return [lerp(q[0], push[i][0], clash), lerp(q[1], push[i][1], clash)];
  });
  // he swats the TV off its step: the front hand reaches its top-left corner by B.tvHit (contact), then swings on
  const touch = smooth((s - (B.tvHit - 0.45)) / 0.45) * (1 - smooth((s - (B.tvHit + 0.15)) / 0.35));
  if (touch > 0) hands[0] = [lerp(hands[0][0], TV_TOUCH[0], touch), lerp(hands[0][1], TV_TOUCH[1], touch)];
  const lookDoor = s > 0.4 && s < 3.4 ? Math.sin(clamp((s - 0.4) / 3.0) * Math.PI) : 0; // a glance at the doorway, then eyes up
  const fearDown = clamp((s - B.close) / 0.5) * (1 - clamp((s - 22.4) / 0.8)); // head down through FEAR and DOUBT
  return solvePose(S, hip, torso, hands, [fA, fB], 1, -6 + 26 * fearDown - 30 * lookDoor);
};

// DISTRACTION: on the landing facing down the stairs, the orb in the front hand; it reaches out on every conjure, steps down
// for the clash, then loses its footing and falls off the side of the staircase into the dark
export const CONJURE = [B.door, B.tv, B.pull, B.phone, B.food, B.fear, B.slot, B.bottles, B.bed] as const;
export const foilBase = (s: number) => {
  const down = smooth((s - (B.clash - 0.9)) / 0.9); // steps down to meet him
  const x = lerp(LANDING.x0 + 92, LANDING.x0 + 30, down), G = LANDING.y;
  return { x, G };
};
export const foilPose = (s: number): Pose => {
  const { x, G } = foilBase(s), reach = Math.max(...CONJURE.map((c) => (s >= c - 0.25 && s < c + 0.9 ? Math.sin(clamp((s - c + 0.25) / 1.15) * Math.PI) : 0)));
  const clash = clamp((s - B.clash) / 0.4), react = smooth((s - (B.clash + CLASH_REACH)) / 0.3); // knocked back only after the hit
  const hip = [x + 8 * react, G - HIP_H * S * 0.96], torso = 6 + 14 * reach - 16 * react;
  const sh = [hip[0] - Math.sin((torso * Math.PI) / 180) * 112 * S, hip[1] - Math.cos((torso * Math.PI) / 180) * 112 * S];
  const orb = [lerp(sh[0] - 30, sh[0] - 88, reach), lerp(sh[1] + 70, sh[1] + 10, reach)];
  const hands = [[lerp(orb[0], sh[0] - 70, clash), lerp(orb[1], sh[1] + 20, clash)], [lerp(sh[0] + 14, sh[0] - 64, clash), lerp(sh[1] + 82, sh[1] + 40, clash)]];
  return solvePose(S, hip, torso, hands, [[x - 16, G], [x + 18, G]], -1, -8 + 10 * reach);
};
// the fall: loses its footing, tips back and drops straight down into the dark beside the landing, fading (stays inside x ≤ 880)
export const foilFall = (s: number) => {
  const u = s - B.fall; if (u <= 0) return { rot: 0, dx: 0, dy: 0, fade: 1 };
  return { rot: Math.min(15, u * 60), dx: 0, dy: u < 0.25 ? -18 * Math.sin((u / 0.25) * Math.PI) : 1400 * (u - 0.25) * (u - 0.25), fade: 1 - clamp((u - 0.9) / 0.5) };
};
export const orbAt = (s: number) => {
  const p = foilPose(s), sh = [p.x - Math.sin(((p.torso ?? 0) * Math.PI) / 180) * 112 * S, p.y - Math.cos(((p.torso ?? 0) * Math.PI) / 180) * 112 * S];
  const reach = Math.max(...CONJURE.map((c) => (s >= c - 0.25 && s < c + 0.9 ? Math.sin(clamp((s - c + 0.25) / 1.15) * Math.PI) : 0)));
  const held = [lerp(sh[0] - 30, sh[0] - 88, reach), lerp(sh[1] + 70, sh[1] + 10, reach)];
  // Codex QA of PR #58 (8e88520): the orb crossed his face at the clash — it is tucked to DISTRACTION's far hip first
  const tuck = orbTuck(s), back = [p.x + 34, p.y - 10];
  return [lerp(held[0], back[0], tuck), lerp(held[1], back[1], tuck)];
};
export const orbTuck = (s: number) => smooth((s - (B.clash - 0.75)) / 0.4);

// the two figures who drag him back (8.0 → 11.5), on the steps below him; at 11.5 they lose their grip and tumble down
// (Codex QA, Dec 10: every joint and outline stays inside x 100–880, so they stand right behind him, not at the frame edge)
export const GRAB_MIN_X = 160;
// a restrained violet rim in DISTRACTION's family (its own is 168, 85, 247 at full glow), one tint per figure so they read apart,
// and pale lilac forearms / hands on the grips
export const GRAB_RIM = ["139, 112, 214", "112, 118, 230"] as const;
export const GRAB_HAND = ["221, 214, 254", "199, 210, 254"] as const;
export const GRAB_FADE = 0.8; // seconds after B.free until they are gone
export const grabTargets = (s: number, k: 0 | 1) => {
  const j = joints(heroPose(Math.min(s, B.free)));
  if (k) return [j.aB.h, [lerp(j.aB.e[0], j.aB.h[0], 0.5), lerp(j.aB.e[1], j.aB.h[1], 0.5)]];
  return [[lerp(j.hip[0], j.sh[0], 0.45), lerp(j.hip[1], j.sh[1], 0.45)], [lerp(j.hip[0], j.sh[0], 0.25), lerp(j.hip[1], j.sh[1], 0.25)]];
};
export const grabberPose = (s: number, k: 0 | 1): { pose: Pose; on: number; rot: number; dy: number; alpha: number } => {
  const on = clamp((s - B.pull) / 0.4);
  const hero = heroPose(Math.min(s, B.free));
  const x1 = Math.max(GRAB_MIN_X, hero.x - 150), x = k ? x1 : Math.max(x1 + 62, hero.x - 86);
  const G = (q: number) => surfaceY(q);
  const hip = [x, Math.max(G(x - 18), G(x + 16)) - HIP_H * S * 0.88];
  // Codex QA of PR #58: real hand targets on him, not a ring — the far figure clamps both hands on his stretched-back wrist and
  // forearm, the near one grabs the small of his back; they reach in 8.0 → 8.4 and hold until the 11.5 s release
  const hands = grabTargets(s, k), sh0 = [hip[0] + 30, hip[1] - 100], reach = smooth(on);
  const pose = solvePose(S * 0.94, hip, 22, hands.map((h, i) => [lerp(sh0[0] + 20 - 8 * i, h[0], reach), lerp(sh0[1] + 90, h[1], reach)]), [[x - 18, G(x - 18)], [x + 16, G(x + 16)]], 1, -4);
  const u = Math.max(0, s - B.free), k2 = smooth(u / GRAB_FADE);
  return { pose, on, rot: -16 * k2, dy: ST.H * k2, alpha: on * (1 - k2) };
};

// ---- realism polish (owner via Gemini, Dec 10 3:02 PM PKT): depth, light, contact — drawing only, beats / poses unchanged
export const DEPTH = { dx: 22, dy: 16 } as const; // each tread's top face recedes up-right (2.5D)
const CShadow: React.FC<{ x: number; G: number; w: number; k?: number }> = ({ x, G, w, k = 1 }) =>
  k <= 0.01 ? null : <ellipse cx={x} cy={G - 3} rx={w / 2} ry={5 + w * 0.04} fill="url(#scShadow)" opacity={0.9 * k} />;
// a body's contact shadow on the step under it (fades as the lowest foot lifts)
const bodyShadow = (p: Pose, key: string, alpha = 1) => {
  const j = joints(p), xs = [j.lF.ft[0], j.lB.ft[0]], cx = (Math.min(...xs) + Math.max(...xs)) / 2, G = surfaceY(cx);
  const lift = Math.min(...[j.lF.ft, j.lB.ft].map((q) => surfaceY(q[0]) - q[1]));
  return <CShadow key={key} x={cx} G={G} w={Math.abs(xs[0] - xs[1]) + 50} k={alpha * clamp(1 - lift / 50)} />;
};
// a contact burst: a quick white ring + 6 sparks where two bodies meet (on the contact frame, gone in 0.35 s)
const contactBurst = (s: number, at: number, x: number, y: number, key: string, col = "255,255,255") => {
  const u = (s - at) / 0.35; if (u < 0 || u > 1) return null;
  return (
    <g key={key} opacity={1 - u}>
      <circle cx={x} cy={y} r={8 + 30 * u} fill="none" stroke={`rgb(${col})`} strokeWidth={4 * (1 - u) + 1} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return <line key={i} x1={x + Math.cos(a) * (6 + 16 * u)} y1={y + Math.sin(a) * (6 + 16 * u)} x2={x + Math.cos(a) * (14 + 30 * u)} y2={y + Math.sin(a) * (14 + 30 * u)} stroke={`rgb(${col})`} strokeWidth={3} strokeLinecap="round" />; })}
    </g>
  );
};

// ---- the props (scene px) ----------------------------------------------------------------------------------------------
const PURPLE = "168, 85, 247";
const spark = (s: number, at: number, x: number, y: number, key: string) => {
  const u = s - at; if (u < 0 || u > 0.6) return null;
  const k = u / 0.6;
  return (
    <g key={key} opacity={1 - k}>
      <circle cx={x} cy={y} r={14 + 46 * k} fill="none" stroke={`rgb(${PURPLE})`} strokeWidth={5 * (1 - k) + 1} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + 0.4; return <line key={i} x1={x + Math.cos(a) * (10 + 30 * k)} y1={y + Math.sin(a) * (10 + 30 * k)} x2={x + Math.cos(a) * (22 + 48 * k)} y2={y + Math.sin(a) * (22 + 48 * k)} stroke="#e9d5ff" strokeWidth={3} strokeLinecap="round" />; })}
    </g>
  );
};
export const PS = 1.25; // prop scale (props are drawn at 1 and scaled about their base)
const appear = (s: number, at: number) => PS * smooth((s - at) / 0.35); // conjured props scale up from the step

export const PROPS = { door: 3, tv: 3, phone: 4, food: 5, slot: 6, bottles: 7, bed: 8 } as const; // the step each sits on
// Codex QA (Dec 10): he never walks "through" an obstacle. Once it is passed — the door when it shuts, the TV when he swats
// it, every other prop as his swinging foot comes down on its step — it shrinks onto a back plane (×0.7, toward the back of
// the tread, dimmed), drawn behind him, so his planted feet read cleanly in front of it. Nothing is removed: the trail stays.
export const clearedAt = (k: keyof typeof PROPS, s: number) => {
  if (k === "door") return smooth((s - (B.doorShut + 0.4)) / 0.4);
  if (k === "tv") return smooth((s - B.tvHit) / 0.5);
  const i = PROPS[k];
  return smooth((heroP(s) - (i - 1.2)) / 0.25); // the swinging foot comes down on step i at p = i − 1
};
export const BACK = { scale: 0.7, dx: 0.24 * ST.W, alpha: 0.42 } as const;
const Back: React.FC<{ k: keyof typeof PROPS; s: number; children: React.ReactNode }> = ({ k, s, children }) => {
  const c = clearedAt(k, s), i = PROPS[k], ax = stepX(i + 1), G = stepTop(i), sc = 1 - (1 - BACK.scale) * c;
  return <g opacity={1 - (1 - BACK.alpha) * c} transform={`translate(${ax} ${G}) scale(${sc}) translate(${-ax} ${-G})`}>{children}</g>;
};
// the TV's top-left corner on its step: where his hand lands at B.tvHit
export const TV_TOUCH = [stepX(3) + 20 + 30 - 30 * 1.25 + 4, stepTop(3) - 52 * 1.25 + 12] as const;

const Door: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.door, x = stepX(i) + 8, G = stepTop(i) - 0, a = appear(s, B.door), shut = smooth((s - B.doorShut) / 0.35);
  if (a <= 0) return null;
  const w = 76, h = 150, hue = (s * 140) % 360;
  return (
    <g transform={`translate(${x + w / 2} ${G}) scale(${a}) translate(${-x - w / 2} ${-G})`}>
      {/* the doorway lights the steps in front of it (reads at frame 0–1 without a word) */}
      <ellipse cx={x + w / 2 - 30} cy={G - 2} rx={120} ry={16} fill={`hsl(${hue} 90% 62%)`} opacity={0.35 * (1 - shut)} />
      <polygon points={`${x},${G} ${x + w},${G} ${x - 40},${G + 4} ${x - 130},${G + 4}`} fill={`hsl(${hue} 90% 70%)`} opacity={0.22 * (1 - shut)} />
      <rect x={x - 8} y={G - h - 8} width={w + 16} height={h + 8} rx={6} fill="#1b1430" stroke="#6b5a9a" strokeWidth={4} style={{ filter: (1 - shut) > 0.05 ? `drop-shadow(0 0 ${18 * (1 - shut)}px hsl(${hue} 90% 60%))` : undefined }} />
      <rect x={x} y={G - h} width={w} height={h} fill={`hsl(${hue} 85% 58%)`} opacity={0.85 * (1 - shut)} />
      {(1 - shut) > 0.02 && [0, 1, 2, 3].map((k) => <circle key={k} cx={x + 14 + ((k * 23 + s * 90) % (w - 20))} cy={G - h + 26 + k * 30} r={7} fill={`hsl(${(hue + k * 80) % 360} 95% 70%)`} opacity={1 - shut} />)}
      <rect x={x} y={G - h} width={w * shut} height={h} fill="#2a2140" stroke="#6b5a9a" strokeWidth={3} />
      {shut > 0.98 && <circle cx={x + w - 12} cy={G - h / 2} r={4} fill="#9b8cc8" />}
    </g>
  );
};
// the TV + controller: placed on the step ahead at 4.0; at 5.0 he walks into it and it topples back down the stairs, cracked
export const TV_FALL = 0.7; // s from the swat (B.tvHit) to the TV landing two steps down — the crash plays on the landing
const tvFall = (s: number) => { const u = clamp((s - B.tvHit) / TV_FALL); return { u, rot: -100 * smooth(u), dx: -2 * ST.W * smooth(u), dy: 2 * ST.H * smooth(u) - Math.sin(u * Math.PI) * 26 }; };
const TV: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.tv, a = appear(s, B.tv); if (a <= 0) return null;
  const x = stepX(i) + 20, G = stepTop(i), f = tvFall(s);
  return (
    <g>
      <g transform={`translate(${f.dx} ${f.dy}) rotate(${f.rot} ${x} ${G}) translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
        <rect x={x} y={G - 52} width={64} height={46} rx={5} fill="#0f172a" stroke="#94a3b8" strokeWidth={4} />
        <rect x={x + 6} y={G - 46} width={52} height={34} fill={f.u > 0.3 ? "#1e293b" : "#2563eb"} />
        {f.u <= 0.3 && <polygon points={`${x + 8},${G - 44} ${x + 30},${G - 44} ${x + 12},${G - 18} ${x + 8},${G - 18}`} fill="#ffffff" opacity={0.18} />}
        <line x1={x + 14} y1={G - 6} x2={x + 8} y2={G} stroke="#64748b" strokeWidth={3} /><line x1={x + 50} y1={G - 6} x2={x + 56} y2={G} stroke="#64748b" strokeWidth={3} />
        {f.u <= 0.3 && <polygon points={`${x + 26},${G - 38} ${x + 26},${G - 20} ${x + 40},${G - 29}`} fill="#fff" />}
        {f.u > 0.3 && <path d={`M ${x + 14} ${G - 44} l 14 12 l -6 8 l 16 10 M ${x + 40} ${G - 46} l -8 14`} stroke="#cbd5e1" strokeWidth={2.5} fill="none" />}
        <rect x={x + 26} y={G - 6} width={12} height={6} fill="#475569" />
      </g>
      {/* screen shards: thrown where it lands (5.7 s) and left on the step */}
      {f.u >= 1 && [0, 1, 2, 3, 4].map((k) => { const sx = x + f.dx + 10 + k * 13, sy = G + f.dy - 3, w2 = 5 + (k % 3) * 2;
        return <polygon key={k} points={`${sx},${sy} ${sx + w2},${sy - 4} ${sx + w2 + 3},${sy}`} fill="#93c5fd" opacity={0.75} />; })}
      {/* the controller stays on the step */}
      <g transform={`translate(${x + 58} ${G}) scale(${a}) translate(${-x - 58} ${-G})`}>
        <rect x={x + 44} y={G - 12} width={30} height={12} rx={6} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
        <circle cx={x + 52} cy={G - 6} r={2.5} fill="#f87171" /><circle cx={x + 66} cy={G - 6} r={2.5} fill="#60a5fa" />
      </g>
    </g>
  );
};
export const TILE_Y = 112; // the swarm's centre above his hip: tile tops stay ≥ 20 px under the DISCIPLINE pill
export const tileAt = (s: number, k: number) => {
  const i = PROPS.phone, pass = clamp((s - (B.phone + 1.6)) / 0.8), ang = s * 2.2 + (k / 5) * Math.PI * 2, h = heroPose(Math.min(s, B.phone + 1.6));
  const fx = h.x + 40 + Math.cos(ang) * 70, fy = h.y - TILE_Y + Math.sin(ang) * 30;
  const rest = [stepX(i - 1 + (k % 3)) + 14 + k * 9, stepTop(i - 1 + (k % 3)) - 9];
  return [lerp(fx, rest[0], smooth(pass)), lerp(fy, rest[1], smooth(pass)) - Math.sin(pass * Math.PI) * 30];
};
const Phone: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.phone, a = appear(s, B.phone); if (a <= 0) return null;
  const x = stepX(i) + 16, G = stepTop(i), pass = clamp((s - (B.phone + 1.6)) / 0.8);
  return (
    <g>
      <g transform={`translate(${x + 18} ${G}) scale(${a}) translate(${-x - 18} ${-G})`}>
        <rect x={x} y={G - 70} width={38} height={70} rx={7} fill="#111827" stroke="#9ca3af" strokeWidth={3} />
        <rect x={x + 4} y={G - 62} width={30} height={52} rx={3} fill={pass > 0.9 ? "#1f2937" : "#93c5fd"} />
      </g>
    </g>
  );
};
// the app tiles swarm around his head, then drop and lie on the steps (drawn on the front plane, not with the cleared phone)
const TILE_COLS = ["#ef4444", "#22c55e", "#3b82f6", "#f59e0b", "#ec4899"];
const Tiles: React.FC<{ s: number }> = ({ s }) => {
  const a = appear(s, B.phone); if (a <= 0) return null;
  const pass = clamp((s - (B.phone + 1.6)) / 0.8);
  return <g>{TILE_COLS.map((c, k) => { const [px, py] = tileAt(s, k); return <rect key={k} x={px - 9} y={py - 9} width={18} height={18} rx={5} fill={c} opacity={a / PS} stroke="#0b0d16" strokeWidth={1.5} transform={`rotate(${pass * (k % 2 ? 80 : -60)} ${px} ${py})`} />; })}</g>;
};
const Food: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.food, a = appear(s, B.food); if (a <= 0) return null;
  const x = stepX(i) + 10, G = stepTop(i);
  return (
    <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
      <path d={`M ${x} ${G - 18} q 20 -30 40 0 z`} fill="#d97706" stroke="#92400e" strokeWidth={2} />
      <rect x={x - 1} y={G - 18} width={42} height={6} fill="#65a30d" /><rect x={x - 1} y={G - 12} width={42} height={6} fill="#7c2d12" />
      <rect x={x} y={G - 6} width={40} height={6} rx={3} fill="#f59e0b" />
      <path d={`M ${x + 48} ${G} l -3 -40 h 20 l -3 40 z`} fill="#dc2626" stroke="#7f1d1d" strokeWidth={2} />
      <line x1={x + 58} y1={G - 40} x2={x + 62} y2={G - 54} stroke="#f8fafc" strokeWidth={3} />
    </g>
  );
};
const Slot: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.slot, a = appear(s, B.slot); if (a <= 0) return null;
  const x = stepX(i) + 6, G = stepTop(i), spin = s < B.slot + 1.2;
  const sym = (k: number) => (spin ? String((Math.floor(s * 14) + k * 3) % 9 + 1) : "7");
  return (
    <g>
      <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
        <rect x={x} y={G - 100} width={60} height={100} rx={8} fill="#b91c1c" stroke="#fca5a5" strokeWidth={3} />
        <rect x={x + 4} y={G - 112} width={52} height={14} rx={7} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={2} />
        {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x + 10 + k * 10} cy={G - 105} r={3} fill={(Math.floor(s * 8) + k) % 2 ? "#fde047" : "#fff7ed"} />)}
        <rect x={x + 8} y={G - 14} width={44} height={10} rx={3} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={1.5} />
        <rect x={x + 6} y={G - 86} width={48} height={26} rx={3} fill="#fef3c7" />
        {[0, 1, 2].map((k) => <text key={k} x={x + 14 + k * 16} y={G - 66} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={18} fill="#b91c1c">{sym(k)}</text>)}
        <line x1={x + 62} y1={G - 70} x2={x + 72} y2={G - 96} stroke="#e5e7eb" strokeWidth={4} /><circle cx={x + 72} cy={G - 98} r={6} fill="#facc15" />
        <rect x={x + 14} y={G - 30} width={32} height={8} rx={3} fill="#450a0a" />
      </g>
    </g>
  );
};
// the coins it pours out stay scattered on the steps (front plane, not shrunk with the cleared machine)
const Coins: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.slot, x = stepX(i) + 6, G = stepTop(i);
  return <g>
      {Array.from({ length: 9 }, (_, k) => {
        const t0 = B.slot + 1.2 + k * 0.09, u = clamp((s - t0) / 0.6); if (s < t0) return null;
        const st = i - (k % 3 === 0 ? 1 : 0), ex = stepX(st) + 10 + ((k * 23) % 52), ey = stepTop(st) - 5;
        const sx = x + 30, sy = G - 26, cx = lerp(sx, ex, u), cy = lerp(sy, ey, u) - Math.sin(u * Math.PI) * 40;
        return <ellipse key={k} cx={cx} cy={cy} rx={7} ry={u >= 1 ? 3.5 : 7} fill="#facc15" stroke="#a16207" strokeWidth={1.5} />;
      })}
  </g>;
};
const Bottles: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.bottles, a = appear(s, B.bottles); if (a <= 0) return null;
  const x = stepX(i) + 6, G = stepTop(i);
  return (
    <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
      <rect x={x} y={G - 34} width={60} height={6} fill="#78350f" /><rect x={x + 6} y={G - 28} width={5} height={28} fill="#78350f" /><rect x={x + 49} y={G - 28} width={5} height={28} fill="#78350f" />
      {[0, 1, 2].map((k) => <path key={k} d={`M ${x + 10 + k * 16} ${G - 34} v -26 q 0 -6 4 -8 v -10 h 6 v 10 q 4 2 4 8 v 26 z`} fill={["#15803d", "#a16207", "#1e40af"][k]} opacity={0.9} stroke="#0b0d16" strokeWidth={1.5} />)}
      {[0, 1, 2].map((k) => <g key={`l${k}`}><rect x={x + 11 + k * 16} y={G - 54} width={12} height={10} fill="#f5f5f4" opacity={0.85} /><line x1={x + 13 + k * 16} y1={G - 62} x2={x + 13 + k * 16} y2={G - 38} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={2} /></g>)}
    </g>
  );
};
const Bed: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.bed, a = appear(s, B.bed); if (a <= 0) return null;
  const x = stepX(i) + 2, G = stepTop(i), ring = s > B.bed + 0.4 && s < B.clash ? Math.sin(s * 40) * 3 : 0;
  return (
    <g transform={`translate(${x + 34} ${G}) scale(${a}) translate(${-x - 34} ${-G})`}>
      <rect x={x} y={G - 30} width={68} height={18} rx={4} fill="#e2e8f0" /><rect x={x} y={G - 36} width={22} height={10} rx={4} fill="#f8fafc" />
      <rect x={x + 18} y={G - 34} width={50} height={8} rx={3} fill="#6366f1" />
      <rect x={x - 6} y={G - 52} width={10} height={52} rx={3} fill="#64748b" stroke="#94a3b8" strokeWidth={1.5} /><rect x={x + 64} y={G - 34} width={9} height={34} rx={3} fill="#64748b" stroke="#94a3b8" strokeWidth={1.5} />
      <rect x={x} y={G - 12} width={68} height={6} fill="#334155" />
      <path d={`M ${x + 30} ${G - 34} q 8 6 0 10 M ${x + 48} ${G - 34} q 8 6 0 10`} stroke="#4338ca" strokeWidth={2} fill="none" />
      <g transform={`translate(${ring} 0)`}>
        <circle cx={x + 34} cy={G - 58} r={12} fill="#f8fafc" stroke="#ef4444" strokeWidth={3} />
        <line x1={x + 34} y1={G - 58} x2={x + 34} y2={G - 66} stroke="#0f172a" strokeWidth={2.5} /><line x1={x + 34} y1={G - 58} x2={x + 40} y2={G - 58} stroke="#0f172a" strokeWidth={2.5} />
      </g>
      {s > B.bed + 0.4 && s < B.clash && [0, 1, 2].map((k) => { const u = ((s - B.bed) * 0.8 + k / 3) % 1; return <text key={k} x={x + 46 + u * 24} y={G - 70 - u * 50} fontFamily="Inter" fontWeight={800} fontSize={14 + 8 * u} fill="#c7d2fe" opacity={1 - u}>Z</text>; })}
    </g>
  );
};
// FEAR and DOUBT: two tall shadows rise from the stairs either side of him at 18.0, lean in at 20.0, then sink back into the
// steps as he keeps climbing (dim shapes stay behind on the steps). Codex QA (Dec 10): both stand clear of him — FEAR below
// and behind, DOUBT above and ahead — drawn behind him, so neither face nor word ever covers his face or body
// they close in as the camera pushes in (SQUEEZE_LEAD s before B.close), so the push-in holds on the finished squeeze (Codex QA of 8e88520)
export const SQUEEZE_LEAD = 0.3;
export const SHADOW_GAP = [-150, 172] as const; // base x offset from his hip (FEAR, DOUBT); the lean brings them 24 px closer. Dec 10 (owner: a visibly closer push-in): FEAR 15 px and DOUBT 6 px closer, so both fit the 1.85× shot with DISTRACTION staged offstage
export const shadowAt = (s: number, k: 0 | 1) => {
  const rise = smooth((s - B.fear - k * 0.15) / 0.6), lean = smooth((s - (B.close - SQUEEZE_LEAD)) / 0.5) * (1 - smooth((s - 22.6) / 0.8));
  const sink = smooth((s - 22.6) / 1.2), hero = heroPose(clamp(s, B.fear, 22.6));
  const x = clamp(hero.x + SHADOW_GAP[k] + (k ? -1 : 1) * 24 * lean, 160, 820), G = surfaceY(x);
  return { x, G, h: 300 * rise * (1 - 0.82 * sink), lean: (k ? -1 : 1) * 6 * lean, alpha: rise * (1 - 0.6 * sink) };
};
// FEAR / DOUBT arms (Codex QA of PR #58: wisps touched him but nothing gripped): the hand target is ON his body — FEAR on his back
// between the shoulder blades, DOUBT on top of his front shoulder — reached 20.0 → 20.5, held, released 22.2 → 22.7
export const DOUBT_ELBOW = [-62, -64] as const; // DOUBT's elbow sits in front of and below his face (scene px from the head centre: −x = toward DOUBT, −y = down)
export const gripOf = (s: number) => smooth((s - GRIP.on) / GRIP.in) * (1 - smooth((s - GRIP.off) / GRIP.out));
export const shadowArm = (s: number, k: 0 | 1) => {
  const g = gripOf(s), sd = shadowAt(s, k); if (g <= 0.01 || sd.alpha <= 0.05) return null;
  const j = joints(heroPose(s)), w = 110 * (sd.h / 300);
  const sh = [sd.x + (k ? -0.36 : 0.32) * w, sd.G - sd.h * (k ? 0.2 : 0.66)]; // DOUBT's arm leaves its body under its DOUBT label
  const tgt = k ? [lerp(j.sh[0], j.aF.e[0], 0.4), lerp(j.sh[1], j.aF.e[1], 0.4)] : [lerp(j.hip[0], j.sh[0], 0.78), lerp(j.hip[1], j.sh[1], 0.78)];
  // DOUBT's hand swings in low (a curve through a point under his chin) so it never sweeps across his face on the way in or out
  const via = [tgt[0] + 48, tgt[1] + 34], qa = [lerp(sh[0], via[0], g), lerp(sh[1], via[1], g)], qb = [lerp(via[0], tgt[0], g), lerp(via[1], tgt[1], g)];
  const h = k ? [lerp(qa[0], qb[0], g), lerp(qa[1], qb[1], g)] : [lerp(sh[0], tgt[0], g), lerp(sh[1], tgt[1], g)];
  // DOUBT reaches in at chest height, below his face, and clamps his front upper arm at the shoulder (Codex QA of ffaff61: its
  // forearm crossed his face at 20.3–22.35 s); FEAR's arm stays low behind his back
  const ov = smooth(g / 0.35), el = k ? [lerp((sh[0] + h[0]) / 2, j.head[0] - DOUBT_ELBOW[0], ov), lerp(Math.max(sh[1], h[1]) + 20, j.head[1] - DOUBT_ELBOW[1], ov)] : [(sh[0] + h[0]) / 2, Math.min(sh[1], h[1]) - 30];
  return { sh, el, h, tgt, g, alpha: sd.alpha };
};
const Shadow: React.FC<{ s: number; k: 0 | 1 }> = ({ s, k }) => {
  const { x, G, h, lean, alpha } = shadowAt(s, k); if (alpha <= 0.01) return null;
  const w = 110 * (h / 300);
  return (
    <g opacity={alpha} transform={`rotate(${lean} ${x} ${G})`}>
      <path d={`M ${x - w / 2} ${G} q ${-w * 0.1} ${-h * 0.6} ${w * 0.12} ${-h * 0.82} q ${w * 0.38} ${-h * 0.2} ${w * 0.76} 0 q ${w * 0.22} ${h * 0.22} ${w * 0.12} ${h * 0.82} z`} fill="#0a0812" stroke={`rgba(${PURPLE},0.9)`} strokeWidth={3} style={{ filter: `drop-shadow(0 0 14px rgba(${PURPLE},0.75))` }} />
      <circle cx={x - w * 0.12} cy={G - h * 0.74} r={4 * (h / 300) + 1} fill="#e9d5ff" /><circle cx={x + w * 0.12} cy={G - h * 0.74} r={4 * (h / 300) + 1} fill="#e9d5ff" />
      {h > 120 && <text x={x} y={G - h * 0.42} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={26} letterSpacing="0.06em" fill="#F4F4F6" stroke="#0b0d16" strokeWidth={1.5} paintOrder="stroke">{k ? "DOUBT" : "FEAR"}</text>}
    </g>
  );
};

// the name pill above a head
const Pill: React.FC<{ text: string; col: string; x: number; y: number; alpha?: number }> = ({ text, col, x, y, alpha = 1 }) => {
  const w = 30 + text.length * 16, cx = clamp(x, 100 + w / 2, 880 - w / 2);
  return (
    <g opacity={alpha}>
      <rect x={cx - w / 2} y={y - 40} width={w} height={38} rx={19} fill="#0b0d16" stroke={`rgb(${col})`} strokeWidth={3} />
      <text x={cx} y={y - 13} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={20} letterSpacing="0.04em" fill={`rgb(${col})`}>{text}</text>
    </g>
  );
};
// the two name pills (DISCIPLINE's never moves; DISTRACTION's lifts ≥ 20 px clear of it when they would touch)
export const pillW = (text: string) => 30 + text.length * 16;
// Codex QA (Dec 10): in the clash DISTRACTION leans into him, so his pill slides left off DISTRACTION's head and neck
export const CLASH_PILL = 120;
// through the Fear/Doubt close-up his pill slides left so it never covers DOUBT's eyes (Codex QA of ffaff61)
export const SQUEEZE_PILL = 80;
export const squeezePill = (s: number) => smooth((s - 19.45) / 0.3) * (1 - smooth((s - 22.75) / 0.4));
export const clashPill = (s: number) => smooth((s - (B.clash - 0.6)) / 0.5) * (1 - smooth((s - (B.fall + 0.4)) / 0.6));
export const pills = (r: RaceSpec, s: number) => {
  const hi = r.racers.findIndex((x) => x.winner), fo = 1 - hi, hero = heroPose(s), foil = foilPose(s), fall = foilFall(s);
  const h = { x: clamp(hero.x + 20 - CLASH_PILL * clashPill(s) - SQUEEZE_PILL * squeezePill(s), 100 + pillW(r.racers[hi].name) / 2, 880 - pillW(r.racers[hi].name) / 2), y: Math.max(470, headTop(hero) - 10) };
  const fx = clamp(foil.x + fall.dx, 100 + pillW(r.racers[fo].name) / 2, 880 - pillW(r.racers[fo].name) / 2);
  let fy = Math.max(470, headTop(foil) - 10);
  if (Math.abs(fx - h.x) < (pillW(r.racers[hi].name) + pillW(r.racers[fo].name)) / 2 + 20 && Math.abs(fy - h.y) < 38 + 20) fy = Math.min(fy, h.y - 38 - 20);
  return { hero: h, foil: { x: fx, y: Math.max(470, fy) } };
};
const headTop = (p: Pose) => p.y - (112 + 41 + 29) * (p.scale ?? 1) - 6;

// during the Fear/Doubt push-in DISTRACTION stays in shot inside x 100–880 (Codex QA of 8e88520), but its wide pill would cross
// x 880 at that scale, so the label fades out for the push-in and comes back as the shot returns wide
export const squeezeZoom = (r: RaceSpec, t: number) => { const c = t < 25 ? cameraKeyAt(r, t) : null; return c ? clamp((c.z - 1) / 0.08) : 0; };
// Codex QA of 7159132: during the Fear/Doubt push-in DISTRACTION + its orb must never show clipped at the right edge — the
// whole figure (body, orb, glow) fades as ONE unit while its on-screen right edge moves from x 880 to 930, i.e. fully gone
// while still ≥ 150 px inside the frame, and returns the same way on the pull-back. Only the squeeze push-in (t < 25 s)
export const foilVis = (r: RaceSpec, t: number, s: number) => {
  const c = t < 25 ? cameraKeyAt(r, t) : null; if (!c) return 1;
  const j = joints(foilPose(s)), o = orbAt(s);
  const right = Math.max(j.head[0] + 29, j.sh[0], j.hip[0], j.aF.h[0], j.aB.h[0], j.aF.e[0], j.aB.e[0], j.lF.ft[0], j.lB.ft[0], o[0] + 15) + 18; // + glow
  return 1 - clamp((540 + (right - c.x) * c.z - 880) / 50);
};
const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, s = sceneTime(r, t);
  const hi = r.racers.findIndex((x) => x.winner), fo = 1 - hi;
  const hero = heroPose(s), foil = foilPose(s), fall = foilFall(s), orb = orbAt(s);
  const light = 0.55 + 0.45 * smooth((s - B.fall) / 1.4); // the landing light grows once he is alone
  const steps = Array.from({ length: ST.N }, (_, i) => i);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="scBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c0b18" /><stop offset="1" stopColor="#15132a" /></linearGradient>
        <radialGradient id="scLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff7d6" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde68a" stopOpacity="0.4" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
        {/* DISTRACTION drops behind the landing's edge into the dark (clipped at the landing line) */}
        <clipPath id="scAbove"><rect x={0} y={0} width={1080} height={LANDING.y + 3} /></clipPath>
        <linearGradient id="scStep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3f5c" /><stop offset="1" stopColor="#1d2036" /></linearGradient>
        <linearGradient id="scTread" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#4a5075" /><stop offset="1" stopColor="#2c3150" /></linearGradient>
        <linearGradient id="scRiser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000000" stopOpacity={0.05} /><stop offset="1" stopColor="#000000" stopOpacity={0.32} /></linearGradient>
        <radialGradient id="scShadow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#000000" stopOpacity={0.8} /><stop offset="0.6" stopColor="#000000" stopOpacity={0.35} /><stop offset="1" stopColor="#000000" stopOpacity={0} /></radialGradient>
        <radialGradient id="scVig" cx="0.55" cy="0.5" r="0.65"><stop offset="0.6" stopColor="#000000" stopOpacity={0} /><stop offset="1" stopColor="#000000" stopOpacity={0.5} /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#scBg)" />
      {/* the light at the top of the stairs */}
      <ellipse cx={LANDING.x0 + 70} cy={LANDING.y - 170} rx={260 * light} ry={330 * light} fill="url(#scLight)" opacity={light} />
      <polygon points={`${LANDING.x0 + 10},${LANDING.y} ${LANDING.x0 + 120},${LANDING.y} ${LANDING.x0 + 150},430 ${LANDING.x0 - 20},430`} fill="#fff7d6" opacity={0.1 + 0.18 * light} />
      {/* the staircase: one continuous flight, bottom-left to the landing at top-right */}
      <path d={`M 0 1920 L 0 ${stepTop(0)} ${steps.map((i) => `L ${stepX(i)} ${stepTop(i)} L ${stepX(i + 1)} ${stepTop(i)} L ${stepX(i + 1)} ${stepTop(i + 1)}`).join(" ")} L 1080 ${LANDING.y} L 1080 1920 Z`} fill="url(#scStep)" />
      {/* 2.5D: every tread shows its top face receding up-right, every riser is shaded toward its foot, a back wall + rail */}
      {(() => { const R = 110, x0 = stepX(0) + DEPTH.dx, y0 = stepTop(0) - DEPTH.dy - R, x1 = LANDING.x0 + DEPTH.dx, y1 = LANDING.y - DEPTH.dy - R;
        const railY = (x: number) => y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
        return <g opacity={0.8}><line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#3a4064" strokeWidth={6} strokeLinecap="round" />
          {steps.filter((i) => i % 2 === 1).map((i) => { const px = stepX(i) + ST.W / 2 + DEPTH.dx; return <line key={`p${i}`} x1={px} y1={stepTop(i) - DEPTH.dy} x2={px} y2={railY(px)} stroke="#2e3354" strokeWidth={4} />; })}</g>; })()}
      {steps.map((i) => <polygon key={`t${i}`} points={`${stepX(i)},${stepTop(i)} ${stepX(i + 1)},${stepTop(i)} ${stepX(i + 1) + DEPTH.dx},${stepTop(i) - DEPTH.dy} ${stepX(i) + DEPTH.dx},${stepTop(i) - DEPTH.dy}`} fill="url(#scTread)" />)}
      {steps.map((i) => <rect key={`r${i}`} x={stepX(i + 1)} y={stepTop(i + 1)} width={ST.W} height={ST.H} fill="url(#scRiser)" />)}
      <polygon points={`${LANDING.x0},${LANDING.y} 1080,${LANDING.y} 1080,${LANDING.y - DEPTH.dy} ${LANDING.x0 + DEPTH.dx},${LANDING.y - DEPTH.dy}`} fill="#3a3550" />
      {steps.map((i) => <line key={i} x1={stepX(i)} y1={stepTop(i)} x2={stepX(i + 1)} y2={stepTop(i)} stroke="#8a90b8" strokeWidth={4} />)}
      {/* the warm pool the landing light throws down the top steps */}
      <ellipse cx={LANDING.x0 + 40} cy={LANDING.y - 4} rx={200 * light} ry={18} fill="#fde68a" opacity={0.18 + 0.25 * light} />
      <line x1={LANDING.x0} y1={LANDING.y} x2={1080} y2={LANDING.y} stroke="#fde68a" strokeOpacity={0.5 + 0.5 * light} strokeWidth={5} />
      {/* the dark drop under the landing that DISTRACTION falls into */}
      <rect x={LANDING.x0 + 4} y={LANDING.y + 8} width={1080 - LANDING.x0} height={1920} fill="#05040a" opacity={0.55} />

      {/* the conjured obstacles, in the reference's order; they stay where they end up */}
      <Back k="door" s={s}><Door s={s} /></Back>
      <Shadow s={s} k={0} />
      <Shadow s={s} k={1} />
      <Back k="tv" s={s}><TV s={s} /></Back>
      <Back k="phone" s={s}><Phone s={s} /></Back>
      <Tiles s={s} />
      <Back k="food" s={s}><Food s={s} /></Back>
      <Back k="slot" s={s}><Slot s={s} /></Back>
      <Coins s={s} />
      <Back k="bottles" s={s}><Bottles s={s} /></Back>
      <Back k="bed" s={s}><Bed s={s} /></Back>
      {CONJURE.map((c, k) => { const at = ({ [B.door]: [stepX(PROPS.door) + 46, stepTop(PROPS.door) - 80], [B.tv]: [stepX(PROPS.tv) + 50, stepTop(PROPS.tv) - 30], [B.pull]: [hero.x - 60, hero.y], [B.phone]: [stepX(PROPS.phone) + 34, stepTop(PROPS.phone) - 36],
        [B.food]: [stepX(PROPS.food) + 40, stepTop(PROPS.food) - 20], [B.fear]: [hero.x, hero.y - 120], [B.slot]: [stepX(PROPS.slot) + 36, stepTop(PROPS.slot) - 50], [B.bottles]: [stepX(PROPS.bottles) + 36, stepTop(PROPS.bottles) - 40],
        [B.bed]: [stepX(PROPS.bed) + 36, stepTop(PROPS.bed) - 30] } as Record<number, number[]>)[c]; return spark(s, c, at[0], at[1], `sp${k}`); })}

      {/* contact shadows: every body on the step under it */}
      {s >= B.pull && ([0, 1] as const).map((k) => { const g = grabberPose(s, k); return g.alpha > 0.05 && g.dy < 4 ? bodyShadow(g.pose, `gs${k}`, g.alpha) : null; })}
      {bodyShadow(hero, "hs")}
      {fall.fade > 0.99 && fall.dy <= 0 && bodyShadow(foil, "fs", foilVis(r, t, s))}
      {/* the two figures who drag him back */}
      {s >= B.pull && ([0, 1] as const).map((k) => { const g = grabberPose(s, k); return (
        g.alpha > 0.005 && <g key={k} opacity={g.alpha} transform={`translate(0 ${g.dy}) rotate(${g.rot} ${g.pose.x} ${g.pose.y})`}>
          <g style={{ filter: `drop-shadow(0 0 7px rgba(${GRAB_RIM[k]},0.85))` }}><Racer pose={g.pose} color={GRAB_RIM[k]} glow={0.9} mystery /></g>
          {/* Inaam via Codex (Dec 10): the pulling figures must read — brighter forearms and hands on the two separate grips */}
          {(() => { const j = joints(g.pose); return [j.aF, j.aB].map((a, q) => <g key={q}>
            <line x1={a.e[0]} y1={a.e[1]} x2={a.h[0]} y2={a.h[1]} stroke={`rgb(${GRAB_HAND[k]})`} strokeWidth={6} strokeLinecap="round" />
            <circle cx={a.h[0]} cy={a.h[1]} r={7.5} fill={`rgb(${GRAB_HAND[k]})`} stroke="#0b0d16" strokeWidth={1.5} /></g>); })()}
        </g>); })}

      {/* DISCIPLINE */}
      <Racer pose={hero} color={r.racers[hi].color} glow={0.9} groundY={surfaceY(hero.x)} strain={s > B.pull && s < B.free ? 0.5 : s > B.clash && s < B.fall ? 0.4 : 0} />
      {/* his backpack */}
      {(() => { const a = (((hero.torso ?? 0) - 90) * Math.PI) / 180, bx = hero.x - Math.cos(a) * 0 - 18 * Math.cos(((hero.torso ?? 0) * Math.PI) / 180), by = hero.y - 64 * S - 10;
        return <rect x={bx - 16} y={by - 34} width={26} height={44} rx={8} fill="#475569" stroke="#cbd5e1" strokeWidth={2.5} transform={`rotate(${hero.torso ?? 0} ${bx} ${by})`} />; })()}

      {/* the pull: each figure's hands visibly clamp onto him (a grip ring on the contact) and his planted foot scuffs dust */}
      {s > B.pull + 0.4 && s < B.free && (() => { const j = joints(hero), ft = j.lB.ft[1] > j.lF.ft[1] ? j.lB.ft : j.lF.ft, u = ((s - B.pull) * 2.2) % 1;
        return [0, 1].map((k) => <circle key={`pd${k}`} cx={ft[0] + 10 + k * 12 + u * 16} cy={ft[1] - 4 - u * 10} r={5 + u * 9} fill="#a5adc8" opacity={0.35 * (1 - u)} />); })()}
      {(() => { const g = grabTargets(B.pull + 0.4, 1)[0], h = grabTargets(B.free, 1)[0]; return <>{contactBurst(s, B.pull + 0.4, g[0], g[1], "cbPull")}{contactBurst(s, B.free, h[0], h[1], "cbFree", "253,230,138")}</>; })()}
      {/* the squeeze: FEAR (behind him) grips his back and DOUBT (above) grips his shoulder with real arms — two segments with
          an elbow and a clawed hand that sits exactly on him; his weight shifts back against the planted foot, then they let go */}
      {([0, 1] as const).map((k) => { const a = shadowArm(s, k); if (!a) return null;
        return <g key={`fa${k}`} opacity={a.alpha} style={{ filter: `drop-shadow(0 0 8px rgba(${PURPLE},0.9))` }}>
          <path d={`M ${a.sh[0]} ${a.sh[1]} L ${a.el[0]} ${a.el[1]} L ${a.h[0]} ${a.h[1]}`} stroke="#0a0812" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M ${a.sh[0]} ${a.sh[1]} L ${a.el[0]} ${a.el[1]} L ${a.h[0]} ${a.h[1]}`} stroke={`rgba(${PURPLE},0.9)`} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {[-1, 0, 1].map((q) => { const ang = Math.atan2(a.h[1] - a.el[1], a.h[0] - a.el[0]) + q * 0.6; return <line key={q} x1={a.h[0]} y1={a.h[1]} x2={a.h[0] + Math.cos(ang) * 13} y2={a.h[1] + Math.sin(ang) * 13} stroke="#0a0812" strokeWidth={6} strokeLinecap="round" />; })}
          <circle cx={a.h[0]} cy={a.h[1]} r={8} fill="#0a0812" stroke={`rgba(${PURPLE},0.95)`} strokeWidth={2.5} />
        </g>; })}
      {(() => { const t = shadowArm(GRIP.on + GRIP.in, 0); return t ? contactBurst(s, GRIP.on + GRIP.in, t.h[0], t.h[1], "cbGrip", PURPLE) : null; })()}
      {/* the clash: his palms land on DISTRACTION's chest (burst on the deep-hit frame); the fall kicks dust off the landing edge */}
      {(() => { const j = joints(hero); return contactBurst(s, B.clash + 0.35, (j.aF.h[0] + j.aB.h[0]) / 2, (j.aF.h[1] + j.aB.h[1]) / 2, "cbClash", "233,213,255"); })()}
      {s > B.fall && s < B.fall + 0.8 && [0, 1, 2].map((k) => { const u = (s - B.fall) / 0.8; return <circle key={`fd${k}`} cx={LANDING.x0 + 30 + k * 22 + u * 20} cy={LANDING.y - 6 - u * (14 + k * 6)} r={6 + u * 14} fill="#c4b5fd" opacity={0.4 * (1 - u)} />; })}
      {/* DISTRACTION + the orb (falls off the staircase into the dark at 34.5) */}
      {fall.fade > 0.01 && (
        <g clipPath="url(#scAbove)"><g opacity={fall.fade * foilVis(r, t, s)} transform={`translate(${fall.dx} ${fall.dy}) rotate(${fall.rot} ${foil.x} ${foil.y + 60})`}>
          <Racer pose={foil} color={PURPLE} glow={1.1} mystery />
          <circle cx={orb[0]} cy={orb[1]} r={15} fill={`rgb(${PURPLE})`} style={{ filter: `drop-shadow(0 0 16px rgba(${PURPLE},0.95))` }} />
        </g></g>
      )}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#scVig)" pointerEvents="none" />
      {(() => { const L = pills(r, s); return (<>
        <Pill text={r.racers[hi].name} col={r.racers[hi].color} x={L.hero.x} y={L.hero.y} />
        <Pill text={r.racers[fo].name} col={PURPLE} x={L.foil.x} y={L.foil.y} alpha={(s < B.fall ? 1 : 1 - clamp((s - B.fall) / 0.4)) * (1 - squeezeZoom(r, t)) * foilVis(r, t, s)} />
      </>); })()}
    </svg>
  );
};

export const stairs: LayoutKit = {
  Scene,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }), // one fixed wide shot (CAM_STYLE fixed)
  impacts: () => [], // no shake: one calm fixed shot
  sfx: (r) => {
    // Codex QA of PR #58 (8e88520): the phone conjure pop sat on "take" — any cue inside a spoken line ±0.1 s plays at 30 %,
    // on its visual frame (the contact cues — clank, TV, grab, break-free, hit, fall — never fall inside a line)
    const spoken = (at: number) => (r.voiceover ?? []).some((l) => at / TICK >= l.at - 0.1 && at / TICK <= l.at + l.dur + 0.1);
    const at = (src: number) => fr(videoTime(r, src)), out: Sfx[] = [];
    // a footstep every time a foot lands on a new step
    for (let n = 0, prev = Math.floor(heroP(0) * 2); n <= Math.round(SRC * 60); n++) {
      const s = n / 60, h = Math.floor(heroP(s) * 2 + 0.5); if (h !== prev && s > 0.05) out.push({ name: "tap", at: at(s), volume: 0.35 }); prev = h;
    }
    CONJURE.forEach((c) => out.push({ name: "soft-pop", at: at(c), volume: 0.4 }));
    out.push({ name: "clank", at: at(B.doorShut), volume: 0.35 }, { name: "tap", at: at(B.tvHit), volume: 0.45 }, { name: "crash", at: at(B.tvHit + TV_FALL), volume: 0.5 }, { name: "whoosh", at: at(B.pull), volume: 0.4 },
      { name: "deep-hit", at: at(B.free), volume: 0.5 }, { name: "tick", at: at(B.phone + 0.3), volume: 0.3 }, { name: "sub-drop", at: at(B.fear), volume: 0.45 },
      { name: "thunder", at: at(B.close), volume: 0.35 }, { name: "chime", at: at(B.slot + 1.2), volume: 0.4 }, { name: "clank", at: at(B.bottles + 0.2), volume: 0.3 },
      { name: "tick", at: at(B.bed + 0.4), volume: 0.35 }, { name: "tick", at: at(B.bed + 0.9), volume: 0.35 }, { name: "deep-hit", at: at(B.clash + 0.35), volume: 0.55 },
      { name: "air-whoosh", at: at(B.fall), volume: 0.45 }, { name: "day100-drop", at: at(B.alone), volume: 0.5 });
    return out.filter((x) => x.at >= 0).map((x) => (spoken(x.at) ? { ...x, volume: x.volume * SPOKEN_SFX } : x));
  },
};
export const _stairsTest = { sceneTime, videoTime, orbAt, orbTuck, grabTargets, shadowArm, gripOf, squeezeOf, foilTorso, CLASH_REACH, GRIP, TV_TOUCH, TV_FALL, tvFall: (s: number) => tvFall(s), clearedAt, BACK, tileAt, TILE_Y, headTop: (p: Pose) => headTop(p), CLASH_PILL, pills, pillW, heroP, heroPose, heroFeet, foilPose, foilFall, grabberPose, shadowAt, stepX, stepTop, surfaceY, ST, LANDING, B, SRC, PROPS, S };
