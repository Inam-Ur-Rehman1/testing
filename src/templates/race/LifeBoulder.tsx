import React from "react";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { Racer, measure, pop, useTick } from "./fx";
import { solvePose } from "./ik";
import { noise2D } from "@remotion/noise";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// life-boulder (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Life Doesn't Get Easier. You Get
// Stronger", I_NoDX7v3ms, 45.700 s; Codex Dec 11 [CODEX MEASURED PREP | LIFE DOESN'T GET EASIER] + [READY FOR CLAUDE CODE |
// LIFE — START STORYBOARD]). Original CoachFlow art; one hero + the seven observed helpers, the measured 45.7 s arc:
//   0.00      already under the boulder's weight on a night slope (palms under the near lower edge, feet planted, hips load)
//   1.5–3.5   wide reveal of the small cottage below · 4–7 near framing · 8–11 the effort falters (a slip back), wider
//   11–13.5   DISCIPLINE appears and joins · ~15 OBSESSION · ~17.5 CONSISTENCY · ~20.5 RESILIENCE (rain) · ~22.5 HOPE ·
//             ~25.5 COURAGE (pebbles, the sky warms) · ~28 FAITH
//   30.5–35.5 over the crest onto level ground; the boulder rolls on by itself; the team celebrates
//   36–40     the helpers dissolve into warm light one after another; the hero raises an arm
//   40.5–43.5 pull back: the small house low left, the new house + two unbranded cars upper right · 43.2 the one-line question
// World coordinates (the scene's own camera follows the team): the slope rises to the right at 1:2 up to the crest, then the
// summit plateau. Rain (@remotion/noise drift) only in its measured stretch, behind the characters and the text.
// OWNER RE-CUT (Dec 12 2026, 10:20 AM PKT: cut the dead time, a committed push at frame 0, Adam by 0.30 s, trims shorten the
// gaps not the beats; 11:01 AM quality lock: ~1.2–1.35× tempo, something new every 2–3 s). The scene below is still authored
// in the measured 45.7 s SCENE time; CUT maps OUTPUT time → scene time (a monotone cubic, so speed changes are smooth, never a
// jump). The knots are the beats each new Adam cue lands on (fixture race.voiceover): every helper is named on their arrival.
export const SCENE_END = 44.1; // the measured 45.7 s arc with the celebration hold trimmed 1.6 s (Codex FIX on PR #72)
export const PROMPT = "WHAT KEPT YOU GOING?", PROMPT_AT = 42.8; // scene time (output ≈ 30.7 s, after the last line)
export const SLOPE = 0.5, LIP_X = 1500, PLAT_Y = 1200, FAR_X = 2400; // ground: y = 1950 − 0.5 x up to the crest
export const groundY = (x: number) => (x <= LIP_X ? PLAT_Y + SLOPE * (LIP_X - x) : x <= FAR_X ? PLAT_Y : PLAT_Y + 0.6 * (x - FAR_X));
const CA = 1 / Math.hypot(1, SLOPE), SA = SLOPE / Math.hypot(1, SLOPE); // cos / sin of the slope angle (26.6°)
export const R = 150; // the boulder
const HERO = "244, 244, 246";
const S = 0.86, SH = 0.8; // hero / helper scale
const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
type Pt = number[];
const mixP = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

// a monotone cubic through keys (Fritsch–Carlson): smooth speed changes, never overshoots, holds where two keys are equal
type K = [number, number][];
const mono = (keys: K) => {
  const n = keys.length, d = keys.slice(1).map(([t, v], i) => (v - keys[i][1]) / (t - keys[i][0]));
  const m = keys.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = Math.hypot(a, b);
    if (h > 3) { m[i] = (3 * a * d[i]) / h; m[i + 1] = (3 * b * d[i]) / h; }
  }
  return (t: number) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < n - 1; i++) if (t <= keys[i + 1][0]) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1], h = t1 - t0, u = (t - t0) / h;
      const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
      return h00 * v0 + h10 * h * m[i] + h01 * v1 + h11 * h * m[i + 1];
    }
    return keys[n - 1][1];
  };
};

// ── the boulder: its contact point x on the ground (frame 0 already loaded; a slip back at 8–10.5; faster with every helper;
// the crest at 30.5; then it rolls on over the plateau by itself and off the far side) ────────────────────────────────────
// the raised-arms hold after the crest is 1.6 s shorter than measured (Codex FIX on PR #72): the dissolve follows the stone off
export const BEAT = { reveal: 1.5, near: 4, falter: 8, slip: 9.6, crest: 30.5, roll: 31.2, gone: 34.2, celebrate: 31.6, dissolve: 34.4, raise: 37.9, pull: 38.9, wide: 41.9 } as const;
// ONE path coordinate p for the whole move (Codex FIX on PR #71: no slope→plateau normal flip at the crest): p ≤ LIP_X = the
// contact point on the slope; LIP_X < p ≤ LIP_X + PIVOT = the boulder pivots over the lip (its centre on an arc of radius R
// around the lip point, the contact normal turning smoothly from the slope's to vertical); beyond = rolling on the plateau.
// From frame 0 the weight is already moving (owner re-cut + Codex FIX on PR #72: a loaded shove, the stone rolls ~10° in the
// first half second of output).
export const TILT = Math.atan(SLOPE), PIVOT = R * TILT; // the slope angle (rad) and the travel the pivot over the lip takes
const PATH = mono([[0, 600], [0.25, 608], [0.55, 617], [0.9, 624], [1.2, 628], [1.5, 632], [4, 646], [6, 655], [8, 662], [9.6, 630], [10.5, 624], [12.8, 625], [15, 668], [17.5, 758], [20.5, 878], [22.5, 978], [25, 1098], [25.6, 1112], [26.6, 1132], [27.5, 1180],
  [30.5, 1500], [31.2, 1570 + PIVOT], [32.0, 1820 + PIVOT], [32.8, 2160 + PIVOT], [33.5, 2520 + PIVOT], [34.2, 2950 + PIVOT]]);
export const pathAt = (t: number) => PATH(t);
// the boulder's centre: on the slope it sits on the 1:2 line (centre = contact + R·normal); over the lip on the pivot arc; on
// the plateau straight above its contact; over the far edge it follows the drop. Rotation = travel / R (no separate spin clock).
export const boulderAt = (t: number) => {
  const p = PATH(t);
  let c: number[], x: number;
  if (p <= LIP_X) { x = p; c = [x - R * SA, groundY(x) - R * CA]; }
  else if (p <= LIP_X + PIVOT) { const phi = (p - LIP_X) / R - TILT; x = LIP_X; c = [LIP_X + R * Math.sin(phi), PLAT_Y - R * Math.cos(phi)]; }
  else { x = p - PIVOT; c = [x, PLAT_Y - R + (x > FAR_X ? 0.6 * (x - FAR_X) : 0)]; }
  const travel = (Math.min(p, LIP_X) - 600) / CA + Math.max(0, p - LIP_X);
  return { x: c[0], y: c[1], spin: (travel / R) * (180 / Math.PI), vis: x < FAR_X + 420 };
};

// ── the team: one hero + seven helpers, two rows (B = a step behind in depth, a little smaller and higher) ───────────────
// dx = the hip's distance behind the boulder's centre along x; arrive = when they come in from the left (emerge) and plant
export type Member = { name: string; color: string; row: "A" | "B"; dx: number; emerge: number; plant: number };
export const TEAM: Member[] = [
  { name: "YOU", color: HERO, row: "A", dx: 262, emerge: -9, plant: -9 },
  { name: "DISCIPLINE", color: "176, 182, 194", row: "B", dx: 300, emerge: 11.1, plant: 12.9 },
  { name: "OBSESSION", color: "214, 96, 96", row: "B", dx: 368, emerge: 13.9, plant: 15.0 },
  { name: "CONSISTENCY", color: "96, 164, 220", row: "A", dx: 374, emerge: 16.4, plant: 17.6 },
  { name: "RESILIENCE", color: "118, 196, 132", row: "B", dx: 478, emerge: 19.5, plant: 20.7 },
  { name: "HOPE", color: "240, 204, 96", row: "A", dx: 486, emerge: 21.5, plant: 22.7 },
  { name: "COURAGE", color: "236, 146, 76", row: "B", dx: 588, emerge: 24.5, plant: 25.8 },
  { name: "FAITH", color: "186, 146, 234", row: "A", dx: 598, emerge: 26.9, plant: 28.2 },
];
export const DEPTH = 40; // the path's depth: row B walks on its back edge
const HERO_PHASE = 0.319; // see memberPose: f(front) 0.505 → 0.594, f(back) 0.005 → 0.094 over 0–1.5 s (stance < 0.6)
const ROW = { A: { dy: 0, s: S }, B: { dy: -DEPTH, s: SH } } as const;
// on the plateau: where each one stands to celebrate (around the hero) and when each dissolves into light
const CELEB_X = [1560, 1660, 1470, 1735, 1395, 1805, 1330, 1870];
const CELEB_RANK = CELEB_X.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).map((a) => a[1]); // rightmost spot first
export const dissolveAt = (i: number) => (i === 0 ? Infinity : BEAT.dissolve + (7 - i) * 0.55); // FAITH first … DISCIPLINE last
export const CUT: [number, number][] = [
  [0, 0], [3.6, 8.0], // 0.14 "The hill wasn't getting any easier." (already shoving) · "The stone wouldn't budge." (falter → slip)
  // each helper's line starts as they plant (Codex FIX on PR #72: the verb on the first visible plant / push)
  [6.04, 12.85], [8.48, 14.95], [10.84, 17.55], // DISCIPLINE braced · OBSESSION pushed hard · CONSISTENCY kept pushing
  [13.43, 19.65], [16.75, 22.7], [18.22, 25.75], [20.19, 28.15], // "Rain hit." → RESILIENCE plants · HOPE · COURAGE · FAITH
  [22.16, 29.9], [24.6, 34.4], [27.69, 38.9], // "Together, they got it over." · the dissolve: "Then their work became his strength." · the pull back
  [29.89, BEAT.wide], [33.5, SCENE_END], // "The hill stayed the same. He got stronger." over the two houses · the prompt
];
export const END = CUT[CUT.length - 1][0]; // the output runtime
export const sceneT = mono(CUT);
export const outT = (scene: number) => { // the inverse (bisection; the map is strictly increasing)
  let a = 0, b = END;
  for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (sceneT(m) < scene) a = m; else b = m; }
  return (a + b) / 2;
};

// the gait: each foot stays planted in world x while the hip passes it, then swings forward (lifts) to its next plant —
// so a foot only moves when the body moves forward (no sliding while the team holds), and slides back only on the slip
const gait = (hipX: number, L: number, reach: number, s: number, phase = 0) => [0, 1].map((i) => {
  const base = hipX - reach + phase * L, u = (base - (i * L) / 2) / L, n = Math.floor(u), f = u - n, sw = smooth(clamp((f - 0.6) / 0.4));
  const x = (n + sw) * L + (i * L) / 2, lift = Math.sin(Math.PI * clamp((f - 0.6) / 0.4)) * 16 * s;
  return [x, groundY(x) - lift];
});

// where a member's hip is (world) — approaching from off-screen left up the slope, then holding its slot behind the boulder;
// after the crest, walking to its celebration spot on the plateau
const hipX = (m: Member, i: number, t: number) => {
  const b = boulderAt(Math.min(t, BEAT.crest)).x, slot = b - m.dx;
  if (t < m.plant) { const u = smooth(win(t, m.emerge, m.plant)); return lerp(slot - 640, slot, u); }
  if (t <= BEAT.crest) return slot;
  // after the crest each one walks to their celebration spot, but never level with the rolling stone: they stay behind it
  // (a rank-spaced gap, rightmost spot first) until it has cleared their path (Codex FIX on PR #71, 31.15–32.80 s)
  const want = lerp(slot, CELEB_X[i], smooth(win(t, BEAT.crest, BEAT.celebrate + 0.6)));
  const rank = CELEB_RANK.indexOf(i), limit = boulderAt(t).x - R - 70 - rank * 72;
  return Math.min(want, Math.max(slot, limit));
};
// the hands: the two at the front (YOU, DISCIPLINE) on the boulder's near lower face; everyone else on the back of the one
// ahead in the same row (a pushing chain)
const rim = (t: number, deg: number, inset: number): Pt => { const b = boulderAt(t), a = (deg * Math.PI) / 180; return [b.x + (R - inset) * Math.cos(a), b.y + (R - inset) * Math.sin(a)]; };
export const GRIP: Record<string, [number, number]> = { YOU: [138, 152], DISCIPLINE: [150, 164] }; // the rim points facing each pair of shoulders (arms ~85 % extended)

// `clock` = OUTPUT seconds for the rhythmic motion (the hips' load pulse, the running arms, the celebration bounce), so the
// re-cut's variable speed never makes a pulse flutter; every story position stays in scene time `t`.
export const memberPose = (i: number, t: number, clock = t): { pose: Pose; alpha: number; push: number } => {
  const m = TEAM[i], row = ROW[m.row], s = row.s;
  const hx = hipX(m, i, t), g = groundY(hx) + row.dy;
  const pushing = t >= m.plant - 0.25 && t < BEAT.crest + 0.4;
  const push = smooth(win(t, m.plant - 0.4, m.plant)) * (1 - smooth(win(t, BEAT.crest, BEAT.crest + 0.5)));
  const celebrate = smooth(win(t, BEAT.celebrate - 0.3, BEAT.celebrate + 0.2));
  const fade = i === 0 ? 1 : 1 - smooth(win(t, dissolveAt(i), dissolveAt(i) + 0.5));
  // running in (upright, quick steps) → pushing (lean 46°, hips low) → upright celebration
  const lean = lerp(14, 46, push) * (1 - celebrate);
  const load = push * (1 - celebrate) * Math.pow(Math.sin(((clock + i * 0.21) * Math.PI) / 0.85), 2) * 9 * s; // knees / hips load, from F0
  const hipY = g + load - lerp(148, 118, push) * s - (celebrate > 0 ? 14 * celebrate * Math.abs(Math.sin(clock * 5.2 + i)) : 0) * (t < BEAT.dissolve ? 1 : 0);
  // the hero's opening shove (Codex FIX on PR #72): hips / knees already deep at F0, driving up through the first second
  const shove = i === 0 ? 16 * s * (1 - smooth(clamp(clock / 1.1))) : 0;
  const hip: Pt = [hx, hipY + shove];
  // the hero's stride phase puts BOTH feet in stance at frame 0 and through the 0–1.5 s load (Codex: ≤ 3 px drift)
  const feet = gait(hx, lerp(120, 92, push) * s, lerp(-8, 22, push) * s, s, i === 0 ? HERO_PHASE : 0).map((p) => [p[0], p[1] + row.dy]);
  if (celebrate > 0) feet.forEach((p, k) => { p[0] = lerp(p[0], hx + (k ? -24 : 24) * s, celebrate); p[1] = lerp(p[1], groundY(p[0]) + row.dy, celebrate); });
  // hands
  let hands: Pt[];
  const swing = Math.sin(clock * 9 + i) * 26 * s;
  const runHands: Pt[] = [[hx + 30 * s + swing, hipY - 40 * s], [hx + 30 * s - swing, hipY - 36 * s]];
  if (pushing || push > 0) {
    let target: Pt[];
    if (GRIP[m.name]) target = GRIP[m.name].map((d, k) => rim(t, d, 8 + 4 * k));
    else {
      const ahead = TEAM.findIndex((o, k) => k < i && o.row === m.row && TEAM.slice(k + 1, i).every((x) => x.row !== m.row));
      const aj = joints(memberPose(ahead, t, clock).pose);
      target = [[aj.sh[0] - 10, aj.sh[1] + 12], [lerp(aj.sh[0], aj.hip[0], 0.55) - 12, lerp(aj.sh[1], aj.hip[1], 0.55) + 6]];
    }
    hands = runHands.map((h, k) => mixP(h, target[k], push));
  } else hands = runHands;
  if (celebrate > 0) {
    const up = Math.sin(clock * 5.2 + i) * 10;
    const cheer: Pt[] = [[hx + 40 * s, hipY - 250 * s + up], [hx - 40 * s, hipY - 246 * s - up]];
    hands = hands.map((h, k) => mixP(h, cheer[k], celebrate * (t < BEAT.dissolve ? 1 : 0) + (i === 0 ? 0 : 0)));
    if (t >= BEAT.dissolve) hands = hands.map((h, k) => mixP(h, [hx + (k ? -16 : 16) * s, hipY + 8 * s], smooth(win(t, BEAT.dissolve - 0.2, BEAT.dissolve + 0.4))));
  }
  // the hero's arm raise at the end (the fist up, held)
  if (i === 0) {
    const raise = smooth(win(t, BEAT.raise, BEAT.raise + 0.7));
    if (raise > 0) hands[0] = mixP(hands[0], [hx + 26 * s, hipY - 262 * s], raise);
  }
  return { pose: solvePose(s, hip, lean, hands, feet, 1, lerp(0, -10, push)), alpha: t < m.emerge ? 0 : fade, push };
};

// ── the camera (the scene's own): follows the team up the slope; the measured framings; the final pull back ─────────────────
const ZK = mono([[0, 1.3], [1.2, 1.27], [3.5, 0.95], [5.5, 0.98], [7.6, 1.22], [9.6, 1.22], [10.5, 1.12], [12.5, 1.14], [17, 1.1], [22, 1.02], [28.2, 1.0], [30.5, 1.02], [33, 1.12], [34.9, 1.22], [38.9, 1.22], [41.9, 0.36], [44.1, 0.36]]);
export const camAt = (t: number) => {
  const z = ZK(t);
  const b = boulderAt(t); // keeps following the stone through the crest (no camera stop), blending to the team
  // follow: the boulder at screen (730, 1060) during the climb; the hero at screen centre after the crest
  const climb: Pt = [b.x - 170 / z, b.y + 40 / z]; // the boulder at screen (710, 920)
  const h = TEAM[0], hx = hipX(h, 0, Math.max(t, BEAT.crest)), team: Pt = [hx + 40, groundY(hx) - 80];
  const f = mixP(climb, team, smooth(win(t, BEAT.crest - 0.4, BEAT.celebrate + 0.6)));
  // the wide: small house (x 60) to the new house (x 2250) inside the x 100–880 column (centre 490), centred on y ~1000
  const wide: Pt = [1155 + 50 / 0.36, 1400]; // cottage low left (~y 1300), the new house upper right (~y 760)
  const w = smooth(win(t, BEAT.pull, BEAT.wide));
  return { z, x: lerp(f[0], wide[0], w), y: lerp(f[1], wide[1], w) };
};

// ── the world ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// the sky warms from night (stars, moon) through the measured sunset (25.5–30) to warm gold
const mixC = (a: number[], b: number[], u: number) => a.map((v, i) => lerp(v, b[i], u));
const rgb = (a: number[]) => `rgb(${a.map((v) => Math.round(v)).join(",")})`;
const Sky: React.FC<{ t: number }> = ({ t }) => {
  const warm = smooth(win(t, 25.5, 30.5)), gold = smooth(win(t, 33, 38));
  const top = rgb(mixC(mixC([12, 16, 38], [58, 35, 80], warm), [92, 64, 96], gold)), mid = rgb(mixC(mixC([24, 30, 62], [176, 86, 86], warm), [222, 140, 92], gold)), low = rgb(mixC(mixC([30, 36, 70], [240, 146, 82], warm), [252, 196, 120], gold));
  const stars = 1 - smooth(win(t, 24, 28));
  return (
    <g>
      <defs><linearGradient id="lbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="0.55" stopColor={mid} /><stop offset="1" stopColor={low} /></linearGradient></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lbSky)" />
      {stars > 0.01 && [...Array(46)].map((_, i) => <circle key={i} cx={(i * 211) % 1080} cy={60 + ((i * 137) % 760)} r={1.2 + (i % 3) * 0.7} fill="#fff" opacity={P1(stars * (0.35 + 0.35 * Math.sin(t * 1.3 + i)))} />)}
      {/* moon → low sun (it rises as the sky warms) */}
      <circle cx={820} cy={P1(lerp(330, 560, warm) - 120 * gold)} r={P1(lerp(46, 70, warm))} fill={rgb(mixC([232, 236, 246], [255, 186, 110], warm))} opacity={0.92} />
      <circle cx={820} cy={P1(lerp(330, 560, warm) - 120 * gold)} r={P1(lerp(90, 170, warm))} fill={rgb(mixC([200, 210, 255], [255, 170, 90], warm))} opacity={P1(lerp(0.08, 0.22, warm))} />
    </g>
  );
};

// distant ranges (screen space, a slow parallax with the camera)
const Ranges: React.FC<{ t: number; cam: { x: number; y: number } }> = ({ t, cam }) => {
  const warm = smooth(win(t, 25.5, 30.5));
  const px = -((cam.x - 600) * 0.12) % 1200, py = -(cam.y - 1700) * 0.08;
  return (
    <g transform={`translate(${P1(px)} ${P1(py)})`}>
      {[-1, 0, 1, 2].map((k) => (
        <path key={k} d={`M ${k * 1200 - 200} 1100 L ${k * 1200 - 40} 880 L ${k * 1200 + 160} 960 L ${k * 1200 + 380} 820 L ${k * 1200 + 600} 940 L ${k * 1200 + 820} 860 L ${k * 1200 + 1000} 980 L ${k * 1200 + 1000} 1400 L ${k * 1200 - 200} 1400 Z`}
          fill={rgb(mixC([28, 32, 60], [120, 70, 84], warm))} opacity={0.85} />
      ))}
    </g>
  );
};

// the ground (world): the 1:2 slope with grass tufts and stones that pass as the team climbs, the crest, the plateau
const Ground: React.FC<{ t: number }> = ({ t }) => {
  const warm = smooth(win(t, 25.5, 30.5)), gold = smooth(win(t, 33, 38));
  const fill = rgb(mixC(mixC([30, 40, 34], [70, 62, 48], warm), [96, 84, 58], gold));
  const edge = rgb(mixC([70, 92, 70], [196, 150, 90], warm));
  const line = (d: number) => `-600,${groundY(-600) + d} ${LIP_X},${PLAT_Y + d} ${FAR_X},${PLAT_Y + d} ${FAR_X + 900},${groundY(FAR_X + 900) + d}`;
  const top = rgb(mixC(mixC([44, 58, 46], [112, 92, 64], warm), [150, 126, 84], gold));
  return (
    <g>
      {/* the path has depth: a lit top surface from its back edge (DEPTH above the front line, where row B walks) to the front
          edge (row A, the boulder's contact line), then the hillside below */}
      <polygon points={`${line(-DEPTH)} ${FAR_X + 900},9000 -600,9000`} fill={top} />
      <polygon points={`${line(0)} ${FAR_X + 900},9000 -600,9000`} fill={fill} />
      <polyline points={line(-DEPTH)} fill="none" stroke={edge} strokeWidth={3} opacity={0.6} />
      <polyline points={line(0)} fill="none" stroke={edge} strokeWidth={6} />
      {/* tufts and stones every 90 px along the slope (they read the climb) */}
      {[...Array(40)].map((_, k) => {
        const x = -400 + k * 90 + ((k * 37) % 40), y = groundY(x);
        return k % 3 === 0
          ? <ellipse key={k} cx={x} cy={y + 8} rx={14} ry={7} fill="rgba(0,0,0,0.25)" />
          : <path key={k} d={`M ${x - 10} ${y + 2} L ${x - 4} ${y - 12} L ${x} ${y + 1} L ${x + 5} ${y - 15} L ${x + 10} ${y + 2}`} fill="none" stroke={edge} strokeWidth={3} opacity={0.7} />;
      })}
      {/* strata lines under the slope */}
      {[80, 200, 340].map((d) => <polyline key={d} points={`-600,${groundY(-600) + d} ${LIP_X},${PLAT_Y + d} ${FAR_X},${PLAT_Y + d}`} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth={4} />)}
    </g>
  );
};

// the small cottage at the foot of the slope (low left) and the new house + two unbranded cars on the plateau (upper right)
const BACK = 48;
const Houses: React.FC<{ t: number }> = ({ t }) => {
  const lit = smooth(win(t, 33, 38));
  const gy = groundY(160) - DEPTH;
  return (
    <g>
      {/* cottage */}
      <g transform={`translate(160 ${gy})`}>
        <rect x={-90} y={-120} width={180} height={120} fill="#5b4636" />
        <path d="M -110 -116 L 0 -200 L 110 -116 Z" fill="#3b2c24" />
        <rect x={-20} y={-70} width={40} height={70} fill="#2a1f19" />
        <rect x={40} y={-96} width={32} height={30} fill="#f6c46a" opacity={0.85} />
      </g>
      {/* a raised back terrace: the new house and the cars stand BEHIND the plateau's front edge, so the boulder rolls past
          in front of them, never into them */}
      <polygon points={`1640,${PLAT_Y} 1700,${PLAT_Y - BACK} 2380,${PLAT_Y - BACK} 2400,${PLAT_Y}`} fill={rgb(mixC([54, 50, 40], [120, 104, 72], lit))} />
      <line x1={1700} y1={PLAT_Y - BACK} x2={2380} y2={PLAT_Y - BACK} stroke={rgb(mixC([90, 90, 70], [206, 168, 104], lit))} strokeWidth={4} />
      {/* the new house (two storeys) */}
      <g transform={`translate(2130 ${PLAT_Y - BACK}) scale(0.86)`}>
        <rect x={-170} y={-300} width={340} height={300} fill="#e9e1d4" />
        <rect x={-190} y={-318} width={380} height={22} fill="#40362f" />
        <rect x={-170} y={-150} width={340} height={10} fill="#cfc4b4" />
        {[-120, -40, 40, 120].map((x) => <rect key={x} x={x - 24} y={-270} width={48} height={70} fill="#ffd98a" opacity={0.6 + 0.4 * lit} />)}
        {[-120, 120].map((x) => <rect key={x} x={x - 24} y={-120} width={48} height={70} fill="#ffd98a" opacity={0.6 + 0.4 * lit} />)}
        <rect x={-30} y={-110} width={60} height={110} fill="#6b5442" />
        {/* palms */}
        {[-260, 250].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M 0 0 Q 8 -120 -4 -230" fill="none" stroke="#6b4f32" strokeWidth={12} />
            {[-70, -30, 10, 50, 90].map((a) => <path key={a} d={`M -4 -230 q ${50 * Math.cos((a * Math.PI) / 180)} ${-30 + 40 * Math.sin((a * Math.PI) / 180)} ${90 * Math.cos((a * Math.PI) / 180)} ${30 + 50 * Math.sin((a * Math.PI) / 180)}`} fill="none" stroke="#2f6b3a" strokeWidth={10} strokeLinecap="round" />)}
          </g>
        ))}
      </g>
      {/* two unbranded cars */}
      {[[1760, "#c23a3a"], [1900, "#2f5fb0"]].map(([x, c]) => (
        <g key={x as number} transform={`translate(${x} ${PLAT_Y - BACK}) scale(0.86)`}>
          <path d="M -62 -18 L -50 -40 L -14 -52 L 30 -52 L 52 -34 L 66 -30 L 66 -12 L -62 -12 Z" fill={c as string} />
          <path d="M -10 -48 L 26 -48 L 42 -34 L -40 -34 Z" fill="#cfe3f5" opacity={0.8} />
          <circle cx={-36} cy={-10} r={12} fill="#1a1a1a" /><circle cx={42} cy={-10} r={12} fill="#1a1a1a" />
        </g>
      ))}
    </g>
  );
};

// the boulder (2D, lit from the moon / sun side; rotation proportional to travel)
const ROCK_PTS: Pt[] = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, w = 1 - 0.02 * (1 + Math.sin(i * 2.1)) - 0.012 * (1 + Math.cos(i * 3.7)); return [Math.cos(a) * R * w, Math.sin(a) * R * w]; });
const Boulder: React.FC<{ t: number }> = ({ t }) => {
  const b = boulderAt(t), warm = smooth(win(t, 25.5, 30.5));
  if (!b.vis) return null;
  return (
    <g transform={`translate(${P1(b.x)} ${P1(b.y)})`}>
      <g transform={`rotate(${P1(b.spin)})`}>
        <polygon points={ROCK_PTS.map((p) => `${P1(p[0])},${P1(p[1])}`).join(" ")} fill="url(#lbRock)" stroke="#231d1a" strokeWidth={5} />
        <path d={`M ${-R * 0.7} ${-R * 0.3} L ${-R * 0.35} ${-R * 0.1} L ${-R * 0.25} ${R * 0.35} L ${R * 0.05} ${R * 0.6}`} stroke="#2f2824" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.7} />
        <path d={`M ${R * 0.3} ${-R * 0.7} L ${R * 0.45} ${-R * 0.35} L ${R * 0.7} ${-R * 0.25}`} stroke="#2f2824" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.6} />
        {[[0.45, 0.3, 0.16], [-0.5, -0.55, 0.12], [-0.2, 0.62, 0.1]].map(([x, y, r], k) => <ellipse key={k} cx={x * R} cy={y * R} rx={r * R} ry={r * R * 0.55} fill="#55604a" opacity={0.35} />)}
      </g>
      {/* world-fixed light from the upper right (moon, then the low sun) */}
      <ellipse cx={R * 0.32} cy={-R * 0.42} rx={R * 0.42} ry={R * 0.22} fill={warm > 0.5 ? "#ffcf9a" : "#dfe6ff"} opacity={0.12} transform={`rotate(-30 ${R * 0.32} ${-R * 0.42})`} />
    </g>
  );
};

// rain (19.6–30.2, "Rain hit." on its first drops): streaks in screen space with organic wind drift, drawn behind the
// characters and the text; the streaks fall on the output clock
export const RAIN_AT = 19.6;
const Rain: React.FC<{ t: number; clock: number }> = ({ t, clock }) => {
  const k = smooth(win(t, RAIN_AT, RAIN_AT + 0.6)) * (1 - smooth(win(t, 29.2, 30.2)));
  if (k < 0.01) return null;
  return (
    <g opacity={P1(0.55 * k)} stroke="#b9c8e8" strokeWidth={2.4} strokeLinecap="round">
      {[...Array(110)].map((_, i) => {
        const sp = 1500 + (i % 7) * 120, y = ((i * 977 + clock * sp) % 2100) - 100, drift = 40 * noise2D("lbrain", i * 0.37, clock * 0.6);
        const x = ((i * 389) % 1180) - 50 + drift - y * 0.12;
        return <line key={i} x1={P1(x)} y1={P1(y)} x2={P1(x - 9)} y2={P1(y + 46)} />;
      })}
    </g>
  );
};
// pebbles (25.5–26.6): a handful of stones bounce down the slope over the boulder and past the team (behind them)
const PEBBLES = [0, 1, 2, 3, 4, 5];
const Pebbles: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {PEBBLES.map((i) => {
      const t0 = 25.45 + i * 0.16, u = (t - t0) / 1.05;
      if (u < 0 || u > 1) return null;
      const b = boulderAt(t0), x0 = b.x + 260 + (i % 3) * 40, x = x0 - u * (900 + i * 50);
      const y = groundY(x) - 20 - Math.abs(Math.sin(u * Math.PI * (2.2 + (i % 2)))) * (110 - u * 60) - 30 * (i % 2);
      return <circle key={i} cx={P1(x)} cy={P1(y)} r={9 + (i % 3) * 4} fill="#6d6259" stroke="#2c2622" strokeWidth={3} />;
    })}
  </g>
);

// warm light where a helper dissolves (36–40): the body fades while motes rise from it
const Motes: React.FC<{ t: number; at: number; x: number; y: number; color: string }> = ({ t, at, x, y, color }) => {
  const u = (t - at) / 1.4;
  if (u < 0 || u > 1) return null;
  return (
    <g>
      <circle cx={x} cy={y} r={P1(60 + 60 * u)} fill={`rgba(255,214,140,${P1(0.32 * (1 - u))})`} />
      {[...Array(12)].map((_, k) => {
        const nx = 30 * noise2D("lbmote", k * 0.9, t * 0.8 + at);
        return <circle key={k} cx={P1(x + ((k * 23) % 90) - 45 + nx)} cy={P1(y + 80 - u * (160 + (k % 4) * 40))} r={3 + (k % 3)} fill={`rgb(${color})`} opacity={P1((1 - u) * 0.9)} />;
      })}
    </g>
  );
};

// name tags (owner quality lock Dec 12: large labels directly over each character): YOU from frame 0 until DISCIPLINE
// comes in; each helper's name as they come in, held while Adam names them, until the next one arrives (no %, no counters)
export const TAG_PX = 40, YOU_TAG_OFF = 10.8;
export const tagAlpha = (k: number, t: number) => {
  const m = TEAM[k];
  if (k === 0) return 1 - smooth(win(t, YOU_TAG_OFF - 0.4, YOU_TAG_OFF));
  const next = TEAM[k + 1]?.emerge ?? m.plant + 3, off = Math.min(m.plant + 2.4, next);
  return smooth(win(t, m.plant - 0.7, m.plant - 0.3)) * (1 - smooth(win(t, off - 0.4, off))); // only once they're in view
};
const Tag: React.FC<{ t: number; m: Member; head: Pt; cam: { x: number; y: number; z: number } }> = ({ t, m, head: h0, cam }) => {
  const z = cam.z;
  const a = tagAlpha(TEAM.indexOf(m), t);
  if (a < 0.02) return null;
  const size = TAG_PX / z, w = measure(m.name, TAG_PX) / z + 32 / z;
  // keep the tag inside the x 100–880 column on screen (a helper walking in from the frame edge)
  const sx = (h0[0] - cam.x) * z + 540, half = (w * z) / 2, cx = Math.min(880 - half, Math.max(100 + half, sx));
  const head: Pt = [cam.x + (cx - 540) / z, h0[1]];
  return (
    <g opacity={P1(a)} fontFamily={sans} fontWeight={800}>
      <rect x={P1(head[0] - w / 2)} y={P1(head[1] - 106 / z)} width={P1(w)} height={P1(58 / z)} rx={P1(18 / z)} fill="rgba(6,8,14,0.74)" stroke={`rgb(${m.color})`} strokeWidth={P1(3.5 / z)} />
      <text x={P1(head[0])} y={P1(head[1] - 63 / z)} textAnchor="middle" fontSize={P1(size)} fill="#F4F4F6">{m.name}</text>
    </g>
  );
};

// ── the HUD: nothing on screen until the closing question (one line, y 220–360, inside x 100–880) ───────────────────────
const fit = (text: string, size: number, min: number, w = 680) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
const PROMPT_OUT = outT(PROMPT_AT);
const Hud: React.FC<{ t: number; clock: number }> = ({ t, clock }) => {
  if (t < PROMPT_AT) return null;
  const age = Math.max(0, clock - PROMPT_OUT) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 56, 40, 680);
  return (
    <g fontFamily={sans} fontWeight={800} opacity={P1(Math.min(1, 0.35 + age / 8))}>
      <rect x={120} y={226} width={760} height={108} rx={22} fill="rgba(4,5,8,0.62)" />
      <text x={500} y={300} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
        transform={`translate(500 280) scale(${P1(s * 1000) / 1000}) translate(-500 -280)`} style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.6))" }}>{PROMPT}</text>
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), u = sec(f), t = sceneT(u), cam = camAt(t); // u = output seconds, t = scene seconds (the re-cut)
  const camT = `translate(540 960) scale(${P1(cam.z * 10000) / 10000}) translate(${P1(-cam.x)} ${P1(-cam.y)})`;
  const team = TEAM.map((_, i) => memberPose(i, t, u));
  const strain = 1 - smooth(win(t, 12.6, 13.4)); // the hero's red strain tint while alone, gold once DISCIPLINE joins
  const order = [1, 2, 4, 6, 0, 3, 5, 7]; // row B first (behind), then row A
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <radialGradient id="lbRock" cx="0.62" cy="0.3" r="0.9"><stop offset="0" stopColor="#8f857a" /><stop offset="0.6" stopColor="#5f564e" /><stop offset="1" stopColor="#3a332e" /></radialGradient>
      </defs>
      <Sky t={t} />
      <Ranges t={t} cam={cam} />
      <g transform={camT}>
        <Ground t={t} />
        <Houses t={t} />
        <Pebbles t={t} />
      </g>
      <Rain t={t} clock={u} />
      <g transform={camT}>
        {order.filter((i) => TEAM[i].row === "B").map((i) => team[i].alpha > 0.01 && (
          <g key={i} opacity={P1(team[i].alpha)}><Racer pose={team[i].pose} color={TEAM[i].color} glow={0.5} dim={0.9} /></g>
        ))}
        <Boulder t={t} />
        {order.filter((i) => TEAM[i].row === "A").map((i) => team[i].alpha > 0.01 && (
          <g key={i} opacity={P1(team[i].alpha)}>
            {i === 0 ? (
              <>
                {strain > 0.01 && <g opacity={P1(strain)}><Racer pose={team[0].pose} color={HERO} focus="crimson" glow={1} prop="headband" chaos={{ calm: 1 }} /></g>}
                {strain < 0.99 && <g opacity={P1(1 - strain)}><Racer pose={team[0].pose} color={HERO} focus="gold" glow={1} prop="headband" chaos={{ calm: 1 }} /></g>}
              </>
            ) : <Racer pose={team[i].pose} color={TEAM[i].color} glow={0.5} />}
          </g>
        ))}
        {TEAM.map((m, i) => i > 0 && <Motes key={i} t={t} at={dissolveAt(i)} x={team[i].pose.x} y={team[i].pose.y - 60} color={m.color} />)}
        {TEAM.map((m, i) => team[i].alpha > 0.01 && <Tag key={i} t={t} m={m} head={joints(team[i].pose).head} cam={cam} />)}
      </g>
      <Hud t={t} clock={u} />
    </svg>
  );
};

// the twelve Adam lines of the re-cut (fixture race.voiceover, OUTPUT seconds of audible speech): SFX inside a line stay quiet
// so nothing competes with the words. Every SFX is authored in scene time and placed at its output time.
export const VO_WINDOWS: [number, number][] = [[0.14, 2.34], [3.6, 5.57], [6.04, 8.01], [8.48, 10.37], [10.84, 12.96], [13.43, 16.28], [16.75, 17.75], [18.22, 19.72], [20.19, 21.69], [22.16, 24.13], [24.6, 27.22], [27.69, 30.86]];
const inVO = (o: number) => VO_WINDOWS.some(([a, b]) => o > a - 0.1 && o < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => { const o = t <= 0 ? 0 : outT(t); return { name, at: fr(o), volume: inVO(o) ? Math.min(v, 0.2) : v }; };
export const lifeBoulder: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("deep-hit", 0, 0.3), // frame 0: already under the weight
    q("air-whoosh", BEAT.slip, 0.3), q("thunder", BEAT.slip + 0.1, 0.24), // the slip back
    ...TEAM.slice(1).map((m) => q("tap", m.plant, 0.28)), // each helper plants
    q("thunder", RAIN_AT + 0.05, 0.22), // the rain rolls in
    q("tick", 25.5, 0.24), q("tick", 25.8, 0.24), q("tick", 26.1, 0.22), // pebbles
    q("deep-hit", BEAT.crest, 0.4), q("air-whoosh", BEAT.roll, 0.3), // over the crest; the boulder rolls on
    q("chime", BEAT.celebrate, 0.3),
    ...TEAM.slice(1).map((_, k) => q("soft-pop", dissolveAt(k + 1), 0.14)),
    q("sub-drop", BEAT.pull, 0.3),
    q("soft-pop", PROMPT_AT, 0.25),
  ],
};
