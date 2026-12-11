import React from "react";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { Impact, Racer, measure, pop, useTick } from "./fx";
import { solvePose } from "./ik";
import { PitWall, Snake, SnakeNest } from "./pit";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// snake-pit (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Who Climbs Out Of The Snake Pit",
// 6ihRQA-FeJA, 35.9667 s / 2,158 frames at 60 fps; Codex Dec 11 [READY FOR CLAUDE CODE | TESTING | SNAKE PIT — MEASURED BUILD
// HANDOFF]; original CoachFlow art, sound and wording). Beats (s, Codex's measured frames):
//   0.00–2.20  solo flash-forward: one climber large on a narrow wall under a shaft of light, the snake nest below; F30 a snake
//              rises toward the lower foot → startled foot pull-back (no contact)
//   2.20       hard cut to the split: four clipped columns L→R MOTIVATION · DISCIPLINE · OBSESSION · MADNESS, counters 0 m;
//              distinct progress from 2.70
//   4.50 19/10/14/9 · 8.50 19/28/40/0 (Madness slid back into the coils) · 13.00 45/47/59/0 · 17.50 45/60/52/31 (Discipline
//   pauses while a snake passes, Obsession lost ground) · 20.00 54/67/52/54 (Obsession pinned by a coil, Madness inverted) ·
//   21.50 Obsession turns into the red outlined POSSESSED form (label from 24.00) · 24.00 35/89/72/62 · 27.60 36/104/98/97
//   (Madness reaches high, then slips) · 30.80 37/113/116/58 · 31.10–31.30 POSSESSED tops out first (119 → 120) · 31.50
//   37/115/120/58 · 33.75 DISCIPLINE tops out second · 34.50 two poses at the rim · 35.90 38/120/120/59, end question.
// One fixed camera per shot (the solo shot, then the split); no zoom. Hero contrast (project rule): DISCIPLINE is drawn clean
// ivory with a cool blue rim, a headband, a slow breathing halo and one even grip rhythm, every hand on its hold before the
// hips move; the others are muted with harsh rims (MOTIVATION's yellow dims as it stalls, OBSESSION's red heat turns into the
// crimson POSSESSED outline, MADNESS a jittery lavender). The order of arrival is the reference's: red first, then DISCIPLINE.
export const END = 35.967, CUT = 2.2;
export const COL_X = [100, 297, 494, 691] as const;
export const COL_W = 190, TOP = 430, BOT = 1720, RIM = 640;
export const NAMES = ["MOTIVATION", "DISCIPLINE", "OBSESSION", "MADNESS"] as const;
export const POSSESSED_AT = 24.0, TRANSFORM = 21.5;
export const ARRIVE = { obs: 31.3, dis: 33.75 } as const;
const COLORS = ["250, 222, 160", "244, 244, 246", "239, 68, 68", "196, 170, 255"] as const; // ivory-yellow · hero ivory · red · lavender
const RIMS = ["250, 204, 21", "56, 189, 248", "239, 68, 68", "167, 139, 250"] as const;
const S = 0.72;
const H0 = 1500, H120 = 800; // hip y at 0 m and at 120 m (hands on the rim lip)
const cx = (k: number) => COL_X[k] + COL_W / 2;
const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));

// ── heights (m) — eased between keys, held outside; every sampled counter in the handoff is a key at its exact time ───────
type K = [number, number][];
const kf = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, smooth((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
};
export const HEIGHTS: K[] = [
  // MOTIVATION: fast start, stuck at 19 (a coil on the ankle), composes and climbs to 45, 54, then slides back to 35 and stalls
  [[2.7, 0], [4.5, 19], [8.5, 19], [10.4, 19], [13.0, 45], [17.5, 45], [20.0, 54], [21.9, 54], [22.7, 35], [24.0, 35], [27.6, 36], [30.8, 37], [31.5, 37], [33.75, 37], [35.9, 38]],
  // DISCIPLINE: one steady line, a pause (16.4–18.2) while a snake passes above it, the rim at 33.75
  [[2.7, 0], [4.5, 10], [8.5, 28], [13.0, 47], [16.4, 60], [17.5, 60], [18.2, 60], [20.0, 67], [24.0, 89], [27.6, 104], [30.8, 113], [31.5, 115], [33.75, 120]],
  // OBSESSION: forceful lead to 59, hangs one-armed, slips to 52 (14.8–15.5), pinned (18.8–21.5), POSSESSED surge to the rim at 31.30
  [[2.7, 0], [4.5, 14], [8.5, 40], [13.0, 59], [14.8, 59], [15.5, 52], [17.5, 52], [20.0, 52], [21.5, 52], [24.0, 72], [27.6, 98], [30.8, 116], [31.1, 119], [31.3, 120]],
  // MADNESS: a risky leap (9 → 16), misses and slides back into the nest (6.6–7.6), coiled at 0 until 13.5, back to 31, 54
  // (inverted ~19.3–20.4), 62, big leaps to 97, slips (28.2–29.2) to 58, 59 at the end
  [[2.7, 0], [4.5, 9], [5.6, 16], [6.6, 16], [7.6, 0], [8.5, 0], [13.0, 0], [13.5, 0], [17.5, 31], [20.0, 54], [24.0, 62], [27.6, 97], [28.2, 97], [29.2, 58], [30.8, 58], [35.9, 59]],
];
export const heightOf = (k: number, t: number) => kf(HEIGHTS[k], t);
// the counter follows the body, a beat late on a fall (the body visibly slides before the number drops)
export const countOf = (k: number, t: number) => Math.max(0, Math.min(arrived(k, t) ? 120 : 119, Math.round(Math.max(heightOf(k, t), heightOf(k, Math.max(0, t - 0.25))))));
const vel = (k: number, t: number) => (heightOf(k, t) - heightOf(k, t - 0.1)) / 0.1;

// ── the climbing gait: every hand and foot sits on a world-space hold while the hips move; it lets go only to reach the next ─
const STEP = [64, 58, 80, 88] as const; // px between one limb's holds: DISCIPLINE's grips are short and deliberate, MADNESS leaps
const OFF = { hA: 0, fB: 0.12, hB: 0.5, fA: 0.62 } as const; // diagonal pairs: hand A with foot B, hand B with foot A
const MOVE = 0.22; // the last 22 % of a limb's cycle is the reach to the next hold
const HAND_R = -165, FOOT_R = 60;
const climbPx = (k: number, t: number) => (heightOf(k, t) / 120) * (H0 - H120);
const limb = (k: number, d: number, o: number) => {
  const st = STEP[k], u = d / st + o, n = Math.floor(u), fr0 = u - n, mv = smooth((fr0 - (1 - MOVE)) / MOVE);
  return { idx: n + mv - o, moving: mv > 0 && mv < 1 ? Math.sin(Math.PI * mv) : 0 };
};
// the holds a column's climber uses (drawn on the wall so every grip lands on real stone)
const holdsOf = (k: number) => {
  const out: { x: number; y: number; r: number }[] = [], st = STEP[k], c = cx(k);
  for (const [o, side, base, xo] of [[OFF.hA, -1, HAND_R, 30], [OFF.hB, 1, HAND_R, 30], [OFF.fA, -1, FOOT_R, 22], [OFF.fB, 1, FOOT_R, 22]] as const)
    for (let j = -1; j < 14; j++) { const y = H0 + base - (j - o) * st; if (y > RIM + 20 && y < 1640) out.push({ x: c + side * xo, y, r: 7 }); }
  return out;
};

type Fig = { pose: Pose; strain: number; fury: number; spin: number; pivot?: Pt };
type Pt = number[];
// where the four limbs are at climbed distance d (hands / feet on holds, the one that is reaching lifted off the wall)
const gait = (k: number, d: number) => {
  const c = cx(k), hA = limb(k, d, OFF.hA), hB = limb(k, d, OFF.hB), fA = limb(k, d, OFF.fA), fB = limb(k, d, OFF.fB);
  const hand = (l: ReturnType<typeof limb>, side: number): Pt => [c + side * (30 + 14 * l.moving), H0 + HAND_R - l.idx * STEP[k] - 8 * l.moving];
  const foot = (l: ReturnType<typeof limb>, side: number): Pt => [c + side * (22 + 10 * l.moving), H0 + FOOT_R - l.idx * STEP[k] - 10 * l.moving];
  // the same limb on its nearest real hold (planted), for the final reach
  const holdH = (l: ReturnType<typeof limb>, o: number, side: number): Pt => [c + side * 30, H0 + HAND_R - (Math.round(l.idx + o) - o) * STEP[k]];
  const holdF = (l: ReturnType<typeof limb>, o: number, side: number): Pt => [c + side * 22, H0 + FOOT_R - (Math.round(l.idx + o) - o) * STEP[k]];
  return { hands: [hand(hA, -1), hand(hB, 1)], feet: [foot(fA, -1), foot(fB, 1)], heldHands: [holdH(hA, OFF.hA, -1), holdH(hB, OFF.hB, 1)], heldFeet: [holdF(fA, OFF.fA, -1), holdF(fB, OFF.fB, 1)] };
};
const mixP = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
// a hanging / climbing pose at hip height `hip` with the gait at climbed distance d
type Targets = { hip: Pt; hands: Pt[]; feet: Pt[]; head: number; torso: number };
// the climbing gait, eased into a slide (hands scrape up the wall, legs dangle and kick) by `sl` (0 → 1) — never a one-frame
// switch between the two
const climbTargets = (k: number, d: number, hip: number, t: number, sl: number): Targets => {
  const c = cx(k), w = Math.sin(t * 22), g = gait(k, d), sway = 5 * Math.sin((d / STEP[k]) * Math.PI) * (1 - sl);
  const sh: Pt[] = [[c - 34, hip - 150 + 10 * w], [c + 34, hip - 150 - 10 * w]], sf: Pt[] = [[c - 26 + 8 * w, hip + 104], [c + 26 - 8 * w, hip + 100]];
  return { hip: [c + sway, hip], hands: g.hands.map((h, i) => mixP(h, sh[i], sl)), feet: g.feet.map((p, i) => mixP(p, sf[i], sl)), head: lerp(-12 + 3 * Math.sin(t * 2), -18, sl), torso: 0 };
};
const mixT = (a: Targets, b: Targets, u: number): Targets => ({ hip: mixP(a.hip, b.hip, u), hands: a.hands.map((h, i) => mixP(h, b.hands[i], u)), feet: a.feet.map((p, i) => mixP(p, b.feet[i], u)), head: lerp(a.head, b.head, u), torso: lerp(a.torso, b.torso, u) });
const posed = (x: Targets): Pose => solvePose(S, x.hip, x.torso, x.hands, x.feet, 1, x.head);

// ── the arrival (Codex preflight on 84f574c): ONE event per climber — the reaching hand touches the lip, the counter turns 120
// and the cue plays on the same 60 fps frame. Over the REACH frames before it the reaching (lower) hand travels to the lip while
// the support hand and both feet settle onto their nearest holds and stay planted; after contact the support hand follows to
// the lip (SUPPORT s), then the weight shifts and the climber hauls over (HAUL s).
export const REACH = 0.15, SUPPORT = 0.12, HAUL = 0.6; // 9 frames of reach at 60 fps
export const arrivalOf = (k: number) => (k === 2 ? ARRIVE.obs : k === 1 ? ARRIVE.dis : Infinity);
const frameOf = (t: number) => Math.round(t * 60);
export const arrived = (k: number, t: number) => frameOf(t) >= frameOf(arrivalOf(k));
const LIP = RIM + 2;
const reachSide = (k: number) => { const g = gait(k, climbPx(k, arrivalOf(k) - REACH)); return g.hands[0][1] > g.hands[1][1] ? 0 : 1; };
const lipOf = (k: number, side: number): Pt => [cx(k) + (side ? 32 : -32), LIP];
// the planted state at contact: reaching hand on the lip, the other hand and both feet on their holds
const contact = (k: number) => {
  const g = gait(k, climbPx(k, arrivalOf(k) - REACH)), rs = reachSide(k);
  const hands = g.heldHands.map((h, i) => (i === rs ? lipOf(k, i) : h));
  return { hands, feet: g.heldFeet, rs };
};
const reachPose = (k: number, t: number, d: number, hip: number): Pose => {
  const at = arrivalOf(k), w = smooth(win(t, at - REACH, at)), g = gait(k, d), c0 = contact(k);
  const hands = g.hands.map((h, i) => mixP(h, c0.hands[i], w)), feet = g.feet.map((p, i) => mixP(p, c0.feet[i], w));
  const sway = 5 * Math.sin((d / STEP[k]) * Math.PI) * (1 - w); // the climb's sway settles as the grips plant (no jump at the window start)
  return solvePose(S, [cx(k) + sway, hip], 0, hands, feet, 1, lerp(-12 + 3 * Math.sin(t * 2), -18, w));
};
// on the rim: hauled over the lip, then crouched (POSSESSED, heaving) or kneeling upright (DISCIPLINE, steady)
const topPose = (k: number, t: number, at: number): Pose => {
  const c = cx(k), up = k === 1, c0 = contact(k);
  const s1 = smooth(win(t, at, at + SUPPORT)), u = smooth(win(t, at + SUPPORT, at + SUPPORT + HAUL));
  const hip = lerp(H120, up ? 588 : 566, u) + (u >= 1 ? (up ? 1.5 : 4) * Math.sin(t * (up ? 2.6 : 7)) : 0);
  const lean = lerp(0, up ? 12 : 32, u);
  // DISCIPLINE kneels upright, hands resting on the thighs; POSSESSED stands hunched over, hands braced on its knees, heaving
  const onLip = c0.hands.map((h, i) => (i === c0.rs ? h : mixP(h, lipOf(k, i), s1)));
  const handsEnd: Pt[] = up ? [[c - 30, hip + 40], [c + 34, hip + 30]] : [[c + 16, hip + 40], [c + 30, hip + 44]];
  const feetEnd: Pt[] = up ? [[c - 36, RIM - 2], [c + 38, RIM - 2]] : [[c - 16, RIM - 2], [c + 26, RIM - 2]];
  const hu = smooth(win(u, 0.4, 1)), fu = smooth(win(u, 0, 0.92));
  const hands = onLip.map((h, i) => mixP(h, handsEnd[i], hu));
  const feet = c0.feet.map((p, i) => { const q = mixP(p, feetEnd[i], fu); return [q[0], q[1] - 28 * Math.sin(Math.PI * fu)]; });
  return solvePose(S, [c, hip], lean, hands, feet, 1, lerp(-18, up ? -4 : 10, u));
};

// the inversion: turn 0 → 180° (19.3–19.6), held inverted, back to 0 (20.1–20.4); folded from 19.0 to 20.7 (fully folded before the turn starts, unfolded only after it ends)
export const INV = { fold: [19.0, 19.28, 20.42, 20.7], turn: [19.3, 19.6, 20.1, 20.4], mid: 54 } as const;
const invOf = (t: number) => {
  const [f0, f1, f2, f3] = INV.fold, [a0, a1, a2, a3] = INV.turn;
  const tuck = smooth(win(t, f0, f1)) * (1 - smooth(win(t, f2, f3)));
  if (tuck <= 0) return null;
  const c = cx(3), hip = H0 - climbPx(3, t), spin = 180 * smooth(win(t, a0, a1)) * (1 - smooth(win(t, a2, a3)));
  const pivot: Pt = [c, hip - INV.mid]; // the middle of the folded body (head top ≈ hip − 126 … folded heels ≈ hip + 26)
  // the planted hand: the left-hand hold nearest the fold's centre at the start, fixed on the wall (world space)
  const p0 = H0 - climbPx(3, f0) - INV.mid;
  const hold = holdsOf(3).filter((h) => h.x < c).reduce((b, h) => (Math.abs(h.y - p0) < Math.abs(b.y - p0) ? h : b));
  const a = (-spin * Math.PI) / 180, dx = hold.x - pivot[0], dy = hold.y - pivot[1];
  const grip: Pt = [pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)]; // into the turned frame
  const tg: Targets = { hip: [c, hip], torso: 0, head: 22, hands: [grip, [c + 24, hip - 40]], feet: [[c + 22, hip + 16], [c + 12, hip + 20]] };
  return { tuck, spin, pivot, tg };
};

export const figure = (k: number, t: number): Fig => {
  const h = heightOf(k, t), d = climbPx(k, t), hip = H0 - d, v = vel(k, t);
  const at = arrivalOf(k);
  if (arrived(k, t)) return { pose: topPose(k, t, at), strain: 0, fury: 0, spin: 0 };
  if (t >= at - REACH) return { pose: reachPose(k, t, d, hip), strain: 0, fury: k === 2 ? 0.9 : 0, spin: 0 };
  // a slide eases in and out with the fall speed
  let tg = climbTargets(k, d, hip, t, smooth(clamp((-v - 2) / 6)));
  if (k === 3) { // MADNESS down in the nest (7.6–13.5): blended in and out over 0.3 s
    const nest = smooth(win(t, 7.5, 7.9)) * (1 - smooth(win(t, 13.3, 13.7)));
    if (nest > 0) tg = mixT(tg, { hip: [cx(3) + 6 * Math.sin(t * 5), H0 + 10], torso: 6 * Math.sin(t * 3), hands: [[cx(3) - 30, H0 - 160 - 20 * Math.abs(Math.sin(t * 4))], [cx(3) + 34, H0 - 120]], feet: [[cx(3) - 22, H0 + 96], [cx(3) + 24, H0 + 92]], head: -24 }, nest);
  }
  // MADNESS's brief inversion (Codex master QA on c8e6a5f): a tucked, supported flip — never a full-body spin. The body folds
  // (knees to the chest, the free hand hugging the shins, chin tucked) before it turns, one hand stays planted on a real hold
  // the whole time, and the turn is about the middle of the folded body, so every silhouette point keeps ≥ 10 px inside the
  // lane at the horizontal phases (F1158–1225).
  const inv = k === 3 ? invOf(t) : null;
  if (inv) tg = mixT(tg, inv.tg, inv.tuck);
  let pose = posed(tg);
  let strain = 0, fury = 0, spin = inv ? inv.spin : 0;
  if (k === 0) { // the ankle coil (6.0–9.8): the free leg kicks, the caught foot tugs
    const tug = bump(t, 6.0, 9.8);
    if (tug > 0) pose = { ...pose, legB: [pose.legB![0] + 14 * tug * Math.sin(t * 9), pose.legB![1]] };
    strain = 0.8 * tug;
  }
  if (k === 2) { // the hang with a shaking arm (12.2–14.8) and the pin (18.8–21.5)
    const hang = bump(t, 12.0, 15.0);
    if (hang > 0.05) pose = { ...pose, armB: [lerp(pose.armB![0], 30, hang), lerp(pose.armB![1], 20, hang)] };
    strain = Math.max(hang, bump(t, 18.6, 21.6));
    fury = t < TRANSFORM ? 0.25 + 0.5 * win(t, 4, 21) : 0.9;
  }
  if (k === 3) { // the nest struggle (7.6–13.5); the rage marks rest while it is folded for the inversion (19.3–20.4)
    fury = (0.35 + 0.4 * smooth(win(t, 7.5, 7.9)) * (1 - smooth(win(t, 13.3, 13.7)))) * (1 - (inv ? inv.tuck : 0));
  }
  return { pose, strain, fury, spin, pivot: inv && inv.spin > 0 ? inv.pivot : undefined };
};

// ── the solo flash-forward (0–2.2 s): one big climber on a narrow lit wall, the nest below ────────────────────────────
const SOLO_S = 1.62;
const Solo: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const climb = 26 * t, hip = 905 - climb, c = 446;
  const pull = smooth(win(t, 0.5, 0.78)) * (1 - 0.6 * smooth(win(t, 1.5, 2.1)));
  const ph = Math.sin(t * 3.2);
  const pose = solvePose(SOLO_S, [c, hip], 0, [[c - 66, hip - 372 + 10 * ph], [c + 70, hip - 300 - 10 * ph]], [[c - 50, hip + 236 - 120 * pull], [c + 56, hip + 190]], 1, -12);
  const j = joints(pose), foot = j.lF.ft;
  const rise = smooth(win(t, 0.25, 0.55)) * (1 - 0.7 * smooth(win(t, 0.8, 1.4)));
  return (
    <g>
      <rect x={-20} y={-20} width={1120} height={1960} fill="#050607" />
      <PitWall x0={230} x1={850} y0={300} y1={1760} rim={0.5} seed={9} />
      {/* the shaft of daylight from above */}
      <polygon points="380,300 600,300 800,1760 220,1760" fill="#ffe7b0" opacity={0.08} />
      <polygon points="430,300 560,300 650,1300 330,1300" fill="#fff2cf" opacity={0.07} />
      <rect x={-20} y={-20} width={250} height={1960} fill="#030304" />
      <rect x={850} y={-20} width={250} height={1960} fill="#030304" />
      <Racer pose={pose} color={COLORS[1]} focus="cyan" glow={1} prop="headband" chaos={{ calm: 0.8 }} />
      {/* startled pull-back: harmless stress lines round the lower foot (no contact) */}
      {pull > 0.05 && [0, 1, 2, 3].map((i) => {
        const a = -0.9 + i * 0.6, r0 = 34 + 10 * (f % 4) / 4;
        return <line key={i} x1={P1(foot[0] + Math.cos(a) * r0)} y1={P1(foot[1] + 20 + Math.sin(a) * r0)} x2={P1(foot[0] + Math.cos(a) * (r0 + 26))} y2={P1(foot[1] + 20 + Math.sin(a) * (r0 + 26))} stroke="#fff4c2" strokeWidth={5} strokeLinecap="round" opacity={0.85 * pull * (1 - win(t, 1.1, 1.5))} />;
      })}
      <SnakeNest x0={300} x1={770} y={1736} f={f} n={5} seed={31} rise={0.7} />
      {/* the front snake rises toward the lower foot at F30, then sinks back */}
      <Snake path={[[470, 1730], [500, 1650], [490, 1560], [lerp(470, foot[0] + 10, 0.6), lerp(1500, foot[1] + 120, rise)]]} f={f} seed={77} width={34} color="#3f6b2a" belly="#a7b85a" amp={18} strike={0.5 * rise} aim={[0, -1]} />
    </g>
  );
};

// ── the split: four clipped columns ───────────────────────────────────────────────────────────────────────────────────
const emphasis = (k: number, t: number) => (k === 1 || k === 2 ? 1 : 1 - 0.45 * smooth(win(t, 30.0, 30.8)));
const Column: React.FC<{ k: number; t: number; f: number }> = ({ k, t, f }) => {
  const x0 = COL_X[k], x1 = x0 + COL_W, c = cx(k), dim = emphasis(k, t);
  const fig = figure(k, t), warm = k === 2 ? smooth(win(t, TRANSFORM, POSSESSED_AT)) : 0;
  const daylight = 0.6 + 0.4 * smooth(win(t, 30.0, 30.8)) * (k === 1 || k === 2 ? 1 : 0);
  const lit = arrived(k, t);
  const motDim = k === 0 ? 1 - 0.3 * smooth(win(t, 20, 26)) : 1;
  return (
    <g clipPath={`url(#spClip${k})`}>
      <g opacity={dim}>
        {/* daylight above the rim */}
        <rect x={x0} y={TOP} width={COL_W} height={RIM - TOP} fill="url(#spSky)" opacity={daylight} />
        <PitWall x0={x0} x1={x1} y0={RIM} y1={BOT} holds={holdsOf(k)} rim={daylight} seed={k + 3} />
        {warm > 0 && <rect x={x0} y={RIM} width={COL_W} height={BOT - RIM} fill="#ff3b1f" opacity={0.16 * warm * (0.85 + 0.15 * Math.sin(t * 6))} style={{ mixBlendMode: "screen" }} />}
        <rect x={x0} y={RIM - 10} width={COL_W} height={14} fill="#6b5a44" />
        <rect x={x0} y={RIM - 10} width={COL_W} height={4} fill="#ffe2a6" opacity={0.8 * daylight} />
        {lit && <rect x={x0} y={TOP} width={COL_W} height={RIM - TOP} fill={`rgb(${RIMS[k]})`} opacity={(k === 2 ? 0.18 : 0.1) * smooth(win(t, arrivalOf(k), arrivalOf(k) + (k === 2 ? 0.4 : 0.9)))} />}
        <ColumnSnakes k={k} t={t} f={f} />
        <Climber k={k} t={t} fig={fig} dim={motDim} />
        {k === 2 && <Impact x={c} y={H0 - climbPx(2, TRANSFORM) - 30} at={fr(TRANSFORM)} size={0.7} />}
        {k === 2 && <Impact x={c} y={RIM - 30} at={fr(ARRIVE.obs)} size={0.6} />}
        {/* DISCIPLINE's arrival is a quiet, distinct accent (a slow blue ring), never a second winner burst */}
        {k === 1 && <SoftArrive x={c} y={LIP} t={t} at={ARRIVE.dis} />}
      </g>
      <rect x={x0} y={TOP} width={COL_W} height={BOT - TOP} fill="none" stroke={k === 1 ? "rgba(56,189,248,0.6)" : k === 2 && warm > 0 ? `rgba(239,68,68,${P1(0.25 + 0.4 * warm)})` : "rgba(255,255,255,0.12)"} strokeWidth={k === 1 ? 3 : 2} />
    </g>
  );
};

const SoftArrive: React.FC<{ x: number; y: number; t: number; at: number }> = ({ x, y, t, at }) => {
  const u = (t - at) / 1.1;
  if (u < 0 || u > 1) return null;
  return <ellipse cx={x} cy={y} rx={P1(20 + 70 * smooth(u))} ry={P1(6 + 18 * smooth(u))} fill="none" stroke="#7DD3FC" strokeWidth={3} opacity={P1(0.7 * (1 - u))} />;
};

const Climber: React.FC<{ k: number; t: number; fig: Fig; dim: number }> = ({ k, t, fig, dim }) => {
  const possessed = k === 2 && t >= TRANSFORM;
  const piv = joints(fig.pose).hip;
  return (
    <g>
      <Racer pose={fig.pose} color={COLORS[k]} focus={k === 1 ? "cyan" : null} glow={k === 1 ? 1 : 0.6} dim={dim} strain={fig.strain}
        prop={k === 1 ? "headband" : k === 2 ? "aura" : undefined} rage={k === 2 ? (possessed ? 1 : 0.3 + 0.5 * win(t, 4, 21)) : 0}
        chaos={{ calm: k === 1 ? 1 : 0, fury: fig.fury, spin: fig.spin, pivot: fig.pivot ? [fig.pivot[0], fig.pivot[1]] : [piv[0], piv[1] - 40] }} />
      {possessed && <Outline pose={fig.pose} t={t} k={smooth(win(t, TRANSFORM, TRANSFORM + 0.5))} />}
    </g>
  );
};

// POSSESSED: the same figure as a crimson outline with a pulsing glow (only column 3)
const Outline: React.FC<{ pose: Pose; t: number; k: number }> = ({ pose, t, k }) => {
  const j = joints(pose), s = pose.scale ?? S, pulse = 0.75 + 0.25 * Math.sin(t * 12);
  const seg = (a: number[], b: number[], c: number[]) => `M ${P1(a[0])} ${P1(a[1])} L ${P1(b[0])} ${P1(b[1])} L ${P1(c[0])} ${P1(c[1])}`;
  return (
    <g opacity={k} style={{ filter: `drop-shadow(0 0 ${P1(12 * pulse)}px #EF4444) drop-shadow(0 0 26px rgba(239,68,68,0.8))` }} fill="none" stroke="#FECACA" strokeWidth={5 * s} strokeLinecap="round" strokeLinejoin="round">
      <path d={seg(j.sh, j.aB.e, j.aB.h)} /><path d={seg(j.hip, j.lB.k, j.lB.ft)} /><path d={`M ${P1(j.hip[0])} ${P1(j.hip[1])} L ${P1(j.sh[0])} ${P1(j.sh[1])}`} />
      <path d={seg(j.hip, j.lF.k, j.lF.ft)} /><path d={seg(j.sh, j.aF.e, j.aF.h)} /><circle cx={P1(j.head[0])} cy={P1(j.head[1])} r={24 * s} />
      <circle cx={P1(j.head[0] - 7 * s)} cy={P1(j.head[1] - 2 * s)} r={3.5 * s} fill="#FECACA" /><circle cx={P1(j.head[0] + 7 * s)} cy={P1(j.head[1] - 2 * s)} r={3.5 * s} fill="#FECACA" />
    </g>
  );
};

// the snakes of one column: the floor nest, plus the reference's beats (ankle coil, nest coils, the passing snake, the pin)
const ColumnSnakes: React.FC<{ k: number; t: number; f: number }> = ({ k, t, f }) => {
  const x0 = COL_X[k], c = cx(k), out: React.ReactNode[] = [];
  const wake = k === 3 ? 0.4 + 0.5 * bump(t, 6.5, 14) : 0.35;
  out.push(<SnakeNest key="nest" x0={x0 + 10} x1={x0 + COL_W - 10} y={BOT - 6} f={f} n={3} seed={40 + k * 7} rise={wake} />);
  if (k === 0) { // the ankle coil: rises from the nest to the left foot, wraps, then slides back down
    const k1 = smooth(win(t, 5.6, 6.2)) * (1 - smooth(win(t, 9.6, 10.4)));
    if (k1 > 0.01) {
      const ft = joints(figure(0, t).pose).lB.ft;
      out.push(<Snake key="coil" path={[[c - 50, BOT - 10], [c - 60, lerp(BOT - 60, ft[1] + 80, k1)], [lerp(c - 50, ft[0] - 16, k1), lerp(BOT - 90, ft[1] + 14, k1)]]} f={f} seed={53} width={18} amp={8} />);
      out.push(<g key="loops" opacity={k1}><ellipse cx={ft[0]} cy={ft[1] - 4} rx={15} ry={6} fill="none" stroke="#3f6b2a" strokeWidth={7} /><ellipse cx={ft[0]} cy={ft[1] - 16} rx={13} ry={5} fill="none" stroke="#4d7f33" strokeWidth={6} /></g>);
    }
  }
  if (k === 3) { // coils round MADNESS's legs while it is down in the nest
    const k3 = smooth(win(t, 7.6, 8.1)) * (1 - smooth(win(t, 13.2, 13.7)));
    if (k3 > 0.01) {
      out.push(<Snake key="c3a" path={[[c + 70, BOT - 6], [c + 50, H0 + 110], [c + 18, H0 + 70]]} f={f} seed={61} width={18} amp={10} dim={k3} />);
      out.push(<Snake key="c3b" path={[[c - 70, BOT - 6], [c - 46, H0 + 120], [c - 14, H0 + 40]]} f={f} seed={62} width={16} amp={10} dim={k3} />);
      out.push(<g key="l3" opacity={k3}><ellipse cx={c} cy={H0 + 70} rx={30} ry={8} fill="none" stroke="#5b4a1f" strokeWidth={7} /><ellipse cx={c + 4} cy={H0 + 88} rx={26} ry={7} fill="none" stroke="#6a2e22" strokeWidth={6} /></g>);
    }
  }
  if (k === 1) { // a snake slides across the wall above DISCIPLINE while it waits (16.2–18.4)
    const u = win(t, 16.2, 18.4);
    if (u > 0 && u < 1) {
      const y = H0 - climbPx(1, 17.3) - 230, x = lerp(COL_X[1] + COL_W + 60, COL_X[1] - 260, u);
      out.push(<Snake key="pass" path={[[x + 200, y + 10], [x + 140, y - 8], [x + 80, y + 8], [x + 20, y - 6], [x, y]]} f={f} seed={71} width={20} amp={14} speed={0.08} color="#2e4a3c" belly="#7fb39a" aim={[-1, 0]} />);
    }
  }
  if (k === 2) { // the pin across OBSESSION's waist (18.8–21.5); the snake lets go and slides off at the transformation
    const k2 = smooth(win(t, 18.5, 19.0)), off = smooth(win(t, TRANSFORM, TRANSFORM + 0.8));
    if (k2 > 0.01 && off < 1) {
      const hip = joints(figure(2, t).pose).hip, dx = 240 * off;
      out.push(<g key="pin" opacity={1 - off}><Snake path={[[COL_X[2] + COL_W + 30 + dx, hip[1] - 70], [c + 50 + dx, hip[1] - 40], [c + dx, hip[1] - 20], [c - 40 + dx, hip[1] - 30]]} f={f} seed={82} width={20} amp={8} color="#6a2e22" belly="#d07a4e" aim={[-1, 0]} />
        <ellipse cx={hip[0] + dx} cy={hip[1] - 26} rx={26} ry={8} fill="none" stroke="#6a2e22" strokeWidth={8} opacity={k2} /></g>);
    }
  }
  return <g>{out}</g>;
};

// ── the HUD (drawn here so the four counter cells sit exactly over their columns) ────────────────────────────────────────
export const BET = "WHO REACHES THE RIM FIRST?", PROMPT = "WHICH WOULD YOU CHOOSE?", PROMPT_AT = 34.6;
export const CALLOUTS: [string, number, number][] = [["FIND A GRIP", 2.7, 5.0], ["HOLD STEADY", 16.0, 19.0], ["ONE MORE", 30.0, 31.3]];
const fit = (text: string, size: number, min: number, w = 760) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const line1 = (t: number): { text: string; kind: "bet" | "callout" | "prompt"; at: number } => {
  if (t >= PROMPT_AT) return { text: PROMPT, kind: "prompt", at: PROMPT_AT };
  const c = CALLOUTS.find(([, a, b]) => t >= a && t < b);
  return c ? { text: c[0], kind: "callout", at: c[1] } : { text: BET, kind: "bet", at: 0 };
};
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const L = line1(t), age = (t - L.at) * TICK;
  const size = L.kind === "bet" ? fit(L.text, 42, 32) : fit(L.text, 50, 36);
  const s = L.kind === "bet" ? 1 : 0.7 + 0.3 * Math.min(1, pop(age));
  const color = L.kind === "callout" ? "#FACC15" : L.kind === "prompt" ? "#FFFFFF" : "#F4F4F6";
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={90} y={214} width={900} height={150} rx={20} fill="rgba(4,5,8,0.62)" />
      <text x={540} y={262} textAnchor="middle" fontSize={size} fill={color} stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
        transform={`translate(540 248) scale(${P1(s * 1000) / 1000}) translate(-540 -248)`} style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.6))" }}>{L.text}</text>
      {NAMES.map((n, k) => {
        const x = COL_X[k] + 4, w = COL_W - 8, name = k === 2 && t >= POSSESSED_AT ? "POSSESSED" : n;
        const v = countOf(k, t), lit = arrived(k, t);
        const ns = fit(name, 19, 14, w - 16);
        return (
          <g key={k}>
            <rect x={x} y={282} width={w} height={74} rx={14} fill={lit ? `rgba(${RIMS[k]},0.32)` : "rgba(12,14,19,0.9)"} stroke={`rgba(${RIMS[k]},${k === 1 ? 0.95 : 0.7})`} strokeWidth={k === 1 ? 3 : 2} />
            <rect x={x + 14} y={286} width={w - 28} height={4} rx={2} fill={`rgb(${RIMS[k]})`} />
            <text x={x + w / 2} y={312} textAnchor="middle" fontSize={ns} letterSpacing={1} fill={k === 2 && t >= TRANSFORM ? "#FECACA" : "#F4F4F6"}>{name}</text>
            <text x={x + w / 2} y={347} textAnchor="middle" fontSize={32} fill="#FFFFFF">{`${v} m`}</text>
          </g>
        );
      })}
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        {COL_X.map((x, k) => <clipPath key={k} id={`spClip${k}`}><rect x={x} y={TOP} width={COL_W} height={BOT - TOP} /></clipPath>)}
        <linearGradient id="spSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c46a" /><stop offset="1" stopColor="#8a5a2a" /></linearGradient>
      </defs>
      {t < CUT ? <Solo t={t} f={f} /> : (
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill="#07080a" />
          {/* full-bleed pit strata behind the columns */}
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-20} y={TOP + i * 230} width={1120} height={120} fill="#141210" opacity={0.6} />)}
          {COL_X.map((_, k) => <Column key={k} k={k} t={t} f={f} />)}
        </g>
      )}
      <Hud t={t} />
    </svg>
  );
};

// the seven Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.3, 1.98], [3.15, 5.61], [9.3, 11.47], [16.0, 18.07], [22.3, 24.6], [31.45, 33.26], [33.97, 35.43]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const snakePit: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("air-whoosh", 0.45, 0.35), // the snake rises at the foot
    q("whoosh", CUT, 0.4), // the cut to the split
    q("tap", 2.75, 0.25), q("tap", 3.4, 0.2), q("tap", 4.1, 0.2), // first grips
    q("crash", 6.7, 0.3), // MADNESS slides back into the nest
    q("air-whoosh", 6.0, 0.3), // the coil on MOTIVATION's ankle
    q("tap", 13.6, 0.25), // MADNESS breaks free
    q("crash", 14.9, 0.3), // OBSESSION slips
    q("air-whoosh", 16.3, 0.3), // the snake passes DISCIPLINE
    q("air-whoosh", 18.7, 0.3), // the pin
    q("sub-drop", TRANSFORM, 0.45), q("deep-hit", TRANSFORM, 0.4), // POSSESSED
    q("crash", 22.0, 0.25), // MOTIVATION slides back
    q("crash", 28.3, 0.35), // MADNESS slips from 97
    q("chime", ARRIVE.obs, 0.45), q("deep-hit", ARRIVE.obs, 0.3), // red tops out first
    q("chime", ARRIVE.dis, 0.28), // DISCIPLINE tops out — a softer cue than red's first arrival
  ],
};
