import React from "react";
import { standY, type Pose } from "../viral/rig";
import { Racer, useTick } from "./fx";
import { solvePose } from "./ik";
import { STAGE_MID, TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// stone-roll (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference; Gemini-locked beats, Codex script,
// original CoachFlow art). Two stacked lanes, one fixed 1× wide shot, no zoom, no cuts, no callouts, no winner burst.
//   top    — DOER pushes a square stone block from frame 0; every push wears the corners (the chips stay on the floor) until
//            it is a round stone that rolls ahead while DOER walks behind it.
//   bottom — OVERTHINKER draws on a whiteboard from frame 0 (graph, square-to-circle sketch, then charts / flowchart / ???)
//            beside an identical square block that never moves; at DAY 74 he puts both hands on it (it does not move), then
//            stands looking down at it.
// HUD: a DAY counter that steps only on the four locked beats (1 / 32 / 74 / 100) over the bet; the one-line prompt at 18.7 s.
export const BEATS = { d32: 4.2, d74: 10.5, hands: 13.4, d100: 16.6 } as const;
export const dayAt = (t: number) => (t < BEATS.d32 ? 1 : t < BEATS.d74 ? 32 : t < BEATS.d100 ? 74 : 100);

const S = 0.9; // stickman scale (≈ 300 px tall)
export const LANE = { top: { y0: 430, y1: 945, G: 900 }, bot: { y0: 975, y1: 1545, G: 1490 } } as const;
export const HALF = 80; // the block: 160 × 160, same for both
export const BOARD = { l: 566, t: 1150, r: 870, b: 1350 } as const;
const OT_STONE = 250; // OVERTHINKER's block centre x (never moves)

// ---- the DOER's stone: where it is, how round it is, how it is tilted ---------------------------------------------------
const key = (pts: [number, number][], t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const PATH: [number, number][] = [[-1.4, 384], [0, 398], [4.2, 430], [10.5, 505], [13.4, 565], [16.6, 632], [18.3, 698], [19.4, 732]];
const ROUND: [number, number][] = [[0, 0], [1.0, 0.03], [4.2, 0.2], [6.0, 0.38], [10.5, 0.62], [13.4, 0.88], [16.6, 1]];
export const PUSH = 1.2, PHASE = 0.7; // one push every 1.2 s (the last 60 % of each cycle), frame 0 is already mid-push
export const pushOf = (t: number) => { const u = (t + PHASE) / PUSH, n = Math.floor(u), fq = u - n, q = (fq - 0.4) / 0.6; return { n, fq, q: clamp(q), on: q >= 0 && q < 1 }; };
// a monotone time warp: it holds between pushes and never runs ahead of the clock, so the block only ever moves forward;
// stepped while square (each push shoves it on), blending into a continuous roll once it is round
const warp = (t: number) => {
  const { n, fq, q } = pushOf(t), a = n * PUSH - PHASE, stepped = a + PUSH * Math.min(fq, smooth(q));
  return lerp(stepped, t, smooth((t - 11.6) / 2.2));
};
export const stoneX = (t: number) => key(PATH, warp(t));
export const roundOf = (t: number) => key(ROUND, t);
const rollOf = (t: number) => smooth((roundOf(t) - 0.6) / 0.4); // 0 = tips on its front corner, 1 = rolls about its centre
const tiltOf = (t: number) => { const { q, on } = pushOf(t); return on ? Math.sin(q * Math.PI) * 9 * (1 - rollOf(t)) : 0; };
const spinOf = (t: number) => ((stoneX(t) - 398) / HALF) * (180 / Math.PI) * rollOf(t);

// a point on the stone (local, from its centre) in scene space
const onStone = (t: number, lx: number, ly: number) => {
  const G = LANE.top.G, cx = stoneX(t), cy = G - HALF, tl = tiltOf(t) * (Math.PI / 180);
  // tilt about the front-bottom corner (cx + HALF, G)
  const px = cx + lx - (cx + HALF), py = cy + ly - G;
  return [cx + HALF + px * Math.cos(-tl) - py * Math.sin(-tl), G + px * Math.sin(-tl) + py * Math.cos(-tl)];
};

// the chips: two per push while the block is still wearing down; each drops from a corner and stays where it lands
export const chips = (until = 14) => {
  const out: { t: number; x: number; to: number; s: number; r: number }[] = [];
  for (let n = 0; n * PUSH - PHASE < until; n++) {
    const t0 = n * PUSH - PHASE + PUSH * 0.8; if (t0 < -0.4) continue;
    for (let k = 0; k < 2; k++) {
      const x = stoneX(t0) + (k ? HALF * 0.85 : -HALF * 0.6), j = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453;
      const rnd = j - Math.floor(j);
      out.push({ t: t0, x, to: x + (k ? 14 + rnd * 18 : -10 - rnd * 14), s: 11 + rnd * 9, r: rnd * 360 });
    }
  }
  return out;
};
const CHIPS = chips();

// ---- poses -----------------------------------------------------------------------------------------------------------
const walkFeet = (hx: number, G: number, facing: 1 | -1, amp = 22): [number[], number[]] => {
  const ph = (hx / 70) * Math.PI;
  return [[hx + amp * Math.sin(ph) * facing, G - Math.max(0, Math.cos(ph)) * 12], [hx - amp * Math.sin(ph) * facing, G - Math.max(0, -Math.cos(ph)) * 12]];
};
const L2 = (u: [number, number] | undefined, v: [number, number] | undefined, k: number): [number, number] => {
  const a = u ?? [0, 0], b = v ?? [0, 0]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
const mix = (a: Pose, b: Pose, k: number): Pose => k <= 0 ? a : k >= 1 ? b : ({ ...b, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), torso: lerp(a.torso ?? 0, b.torso ?? 0, k), head: lerp(a.head ?? 0, b.head ?? 0, k),
  armF: L2(a.armF, b.armF, k), armB: L2(a.armB, b.armB, k), legF: L2(a.legF, b.legF, k), legB: L2(a.legB, b.legB, k) });

export const doerPose = (t: number): Pose => {
  const G = LANE.top.G, { q, on } = pushOf(t), drive = on ? Math.sin(q * Math.PI) : 0;
  // hands flat on the back face (follows the tilt), hip behind, the back leg driving
  const hA = onStone(t, -HALF, -12), hB = onStone(t, -HALF, 22), hip = [hA[0] - 126 - 6 * drive, G - 128 + 4 * drive];
  const push = solvePose(S, hip, 36 + 4 * drive, [hA, hB], [[hip[0] + 18, G], [hip[0] - 58 - 8 * drive, G]], 1, -6);
  // DAY 100: upright, an easy walk behind the round stone
  const wx = Math.min(hA[0] - 130, lerp(stoneX(16.2) - 210, stoneX(19.4) - 230, smooth((t - 16.2) / 3.2)));
  const [fA, fB] = walkFeet(wx, G, 1), ph = (wx / 70) * Math.PI, sy = standY(G, S) - 4 + Math.abs(Math.sin(ph)) * 3;
  const walk = solvePose(S, [wx, sy], 6, [[wx + 30 * Math.sin(ph) + 10, sy + 78], [wx - 30 * Math.sin(ph) - 6, sy + 80]], [fA, fB], 1, -4);
  return mix(push, walk, smooth((t - 16.2) / 0.7));
};

// the board strokes (scene px), drawn in order; each has its own window [t0, t1]
type Stroke = { t0: number; t1: number; pts: number[][]; red?: boolean; w?: number };
const wave = (x0: number, x1: number, y: number, a: number, n: number) => Array.from({ length: 25 }, (_, i) => [lerp(x0, x1, i / 24), y + a * Math.sin((i / 24) * n * Math.PI * 2)]);
const box = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const ring = (cx: number, cy: number, r: number) => Array.from({ length: 29 }, (_, i) => [cx + r * Math.sin((i / 28) * Math.PI * 2), cy - r * Math.cos((i / 28) * Math.PI * 2)]);
const qmark = (x: number, y: number, s = 1) => [[x - 9 * s, y - 12 * s], [x - 6 * s, y - 20 * s], [x + 2 * s, y - 23 * s], [x + 9 * s, y - 18 * s], [x + 9 * s, y - 10 * s], [x + 2 * s, y - 4 * s], [x, y + 4 * s]];
const fit = (pts: number[][]) => pts.map(([x, y]) => [x, 1172 + (y - 1128) * 0.823]);
const RAW: Stroke[] = [
  // DAY 1 — a heading scribble already under way at frame 0, a box, an arrow
  { t0: -0.6, t1: 1.6, pts: wave(588, 712, 1146, 5, 3) },
  { t0: 1.8, t1: 2.9, pts: box(592, 1170, 640, 1204) },
  { t0: 3.0, t1: 3.8, pts: [[646, 1187], [690, 1187], [680, 1179], [690, 1187], [680, 1195]] },
  // DAY 32 — the zigzag graph, then the square-to-circle sketch
  { t0: 4.4, t1: 5.1, pts: [[592, 1226], [592, 1320], [716, 1320]] },
  { t0: 5.2, t1: 6.5, pts: [[598, 1302], [620, 1250], [642, 1292], [664, 1240], [686, 1286], [710, 1236]] },
  { t0: 6.8, t1: 7.6, pts: box(734, 1160, 776, 1202) },
  { t0: 7.7, t1: 8.1, pts: [[782, 1181], [806, 1181], [798, 1174], [806, 1181], [798, 1188]] },
  { t0: 8.2, t1: 9.2, pts: ring(834, 1181, 21) },
  { t0: 9.4, t1: 10.2, pts: qmark(840, 1262, 1.2), red: true },
  // DAY 74 — a flowchart, a bar chart, more ???
  { t0: 10.6, t1: 11.0, pts: box(728, 1226, 790, 1252) },
  { t0: 11.0, t1: 11.2, pts: [[759, 1252], [759, 1272]] },
  { t0: 11.2, t1: 11.6, pts: [[759, 1272], [786, 1292], [759, 1312], [732, 1292], [759, 1272]] },
  { t0: 11.6, t1: 11.8, pts: [[786, 1292], [808, 1292], [808, 1312]] },
  { t0: 11.8, t1: 12.2, pts: [[734, 1150], [734, 1136], [748, 1136], [748, 1150], [756, 1150], [756, 1128], [770, 1128], [770, 1150], [778, 1150], [778, 1140], [792, 1140], [792, 1150]] },
  { t0: 12.2, t1: 12.5, pts: qmark(848, 1150, 0.8), red: true },
  { t0: 12.5, t1: 12.8, pts: qmark(700, 1170, 0.8), red: true },
  { t0: 12.8, t1: 13.0, pts: qmark(842, 1318, 0.8), red: true },
];
export const STROKES: Stroke[] = RAW.map((s) => ({ ...s, pts: fit(s.pts) }));
const plen = (pts: number[][]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
export const strokePoint = (s: Stroke, u: number) => {
  let d = clamp(u) * plen(s.pts);
  for (let i = 1; i < s.pts.length; i++) { const L = Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    if (d <= L || i === s.pts.length - 1) { const q = L ? clamp(d / L) : 1; return [lerp(s.pts[i - 1][0], s.pts[i][0], q), lerp(s.pts[i - 1][1], s.pts[i][1], q)]; } d -= L; }
  return s.pts[s.pts.length - 1];
};
// the marker tip: on the stroke being drawn, gliding between strokes
export const markerAt = (t: number) => {
  for (let i = 0; i < STROKES.length; i++) {
    const s = STROKES[i];
    if (t < s.t0) { const p = STROKES[i - 1]; if (!p) return s.pts[0]; const a = strokePoint(p, 1), b = s.pts[0], k = smooth((t - p.t1) / (s.t0 - p.t1)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
    if (t <= s.t1) return strokePoint(s, (t - s.t0) / (s.t1 - s.t0));
  }
  return strokePoint(STROKES[STROKES.length - 1], 1);
};
export const OT = { walk0: 13.0, hands: 13.9, letGo: 16.4, still: 17.0 } as const;
type Rig = { hip: number[]; torso: number; hands: number[][]; feet: number[][]; facing: 1 | -1; head: number };
const P2L = (a: number[], b: number[], k: number) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const blend = (a: Rig, b: Rig, k: number): Rig => ({ hip: P2L(a.hip, b.hip, k), torso: lerp(a.torso, b.torso, k), hands: [P2L(a.hands[0], b.hands[0], k), P2L(a.hands[1], b.hands[1], k)],
  feet: [P2L(a.feet[0], b.feet[0], k), P2L(a.feet[1], b.feet[1], k)], facing: k < 0.5 ? a.facing : b.facing, head: lerp(a.head, b.head, k) });
const pose = (q: Rig) => solvePose(S, q.hip, q.torso, q.hands, q.feet, q.facing, q.head);
export const otRig = (t: number): Rig => {
  const G = LANE.bot.G;
  // drawing: stands left of the marker, facing the board, marker arm up
  const m = markerAt(Math.min(t, OT.walk0)), dx = clamp(m[0] - 70, 470, 800), sy = standY(G, S) + Math.sin(t * 2.2) * 2;
  const draw: Rig = { hip: [dx, sy], torso: 4, hands: [m, [dx + 18, sy - 30]], feet: [[dx + 16, G], [dx - 14, G]], facing: 1, head: -8 };
  if (t < OT.walk0) return draw;
  // turns (faces the block) and walks to it
  const hx = OT_STONE + HALF + 120, wx = lerp(dx, hx, smooth((t - OT.walk0) / (OT.hands - OT.walk0)));
  const [fA, fB] = walkFeet(wx, G, -1), wy = standY(G, S) - 3;
  const walk: Rig = { hip: [wx, wy], torso: 6, hands: [[wx - 18, wy + 80], [wx + 16, wy + 80]], feet: [fA, fB], facing: -1, head: -4 };
  // both hands flat on the block: leaning in, straining, the block does not move
  const lh = [OT_STONE + HALF + 100, G - 120];
  const lean: Rig = { hip: lh, torso: 45, hands: [[OT_STONE + HALF, G - HALF - 60], [OT_STONE + HALF, G - HALF - 22]], feet: [[lh[0] - 14, G], [lh[0] + 70, G]], facing: -1, head: -6 };
  // stops: steps back, arms down, looking down at the unchanged block
  const ex = hx + 34, ey = standY(G, S);
  const look: Rig = { hip: [ex, ey], torso: 10, hands: [[ex - 14, ey + 84], [ex + 12, ey + 84]], feet: [[ex - 10, G], [ex + 14, G]], facing: -1, head: 26 };
  if (t < OT.hands) return walk;
  if (t < OT.letGo) return blend(walk, lean, smooth((t - OT.hands) / 0.35));
  return blend(lean, look, smooth((t - OT.letGo) / (OT.still - OT.letGo)));
};
export const otPose = (t: number): Pose => pose(otRig(t));
export const otStrain = (t: number) => (t > OT.hands + 0.3 && t < OT.letGo ? 0.6 : 0);

// ---- drawing ----------------------------------------------------------------------------------------------------------
const Block: React.FC<{ cx: number; G: number; round: number; tilt?: number; spin?: number; id: string }> = ({ cx, G, round, tilt = 0, spin = 0, id }) => {
  const rx = HALF * round, cy = G - HALF;
  return (
    <g transform={`rotate(${-tilt} ${cx + HALF} ${G}) rotate(${spin} ${cx} ${cy})`}>
      <defs>
        <radialGradient id={id} cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#a3a6b4" /><stop offset="0.7" stopColor="#767987" /><stop offset="1" stopColor="#5c5f6c" /></radialGradient>
      </defs>
      <rect x={cx - HALF} y={cy - HALF} width={HALF * 2} height={HALF * 2} rx={rx} ry={rx} fill={`url(#${id})`} stroke="#c9ccd6" strokeWidth={4} />
      {/* fixed grain marks, so a roll reads as a roll */}
      <path d={`M ${cx - 34} ${cy - 22} l 26 18 M ${cx + 14} ${cy + 26} l 22 -10 M ${cx - 10} ${cy + 40} l -16 8 M ${cx + 30} ${cy - 40} l -8 16`} stroke="#4f525e" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK;
  const doer = r.racers.findIndex((x) => x.winner), ot = 1 - doer;
  const T = LANE.top, B = LANE.bot, sx = stoneX(t);
  const label = (name: string, col: string, x: number, y: number) => {
    const w = 30 + name.length * 19;
    return (
      <g>
        <rect x={x} y={y} width={w} height={44} rx={22} fill="#0b0d16" stroke={`rgb(${col})`} strokeWidth={3} />
        <text x={x + w / 2} y={y + 30} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={24} letterSpacing="0.04em" fill={`rgb(${col})`}>{name}</text>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="stBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0e1120" /><stop offset="1" stopColor="#1a1830" /></linearGradient>
        <linearGradient id="stLane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#161a2c" /><stop offset="1" stopColor="#20253a" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#stBg)" />
      {[T, B].map((L, k) => (
        <g key={k}>
          <rect x={100} y={L.y0} width={780} height={L.y1 - L.y0} rx={18} fill="url(#stLane)" stroke="#2c3350" strokeWidth={3} />
          <line x1={104} y1={L.G} x2={876} y2={L.G} stroke="#5d6585" strokeWidth={5} />
          <rect x={104} y={L.G + 3} width={772} height={L.y1 - L.G - 6} fill="#12152a" opacity={0.7} />
        </g>
      ))}
      {label(r.racers[doer].name, r.racers[doer].color, 122, T.y0 + 18)}
      {label(r.racers[ot].name, r.racers[ot].color, 122, B.y0 + 18)}

      {/* top lane: the chips stay where they land */}
      {CHIPS.map((c, i) => {
        if (t < c.t) return null;
        const a = clamp((t - c.t) / 0.4), x = lerp(c.x, c.to, a), y = lerp(T.G - HALF * 0.5, T.G - c.s * 0.45, a) - Math.sin(a * Math.PI) * 26;
        return <polygon key={i} points={`${x - c.s},${y + c.s * 0.45} ${x},${y - c.s * 0.6} ${x + c.s * 0.8},${y + c.s * 0.45}`} fill="#8b8e9b" stroke="#c9ccd6" strokeWidth={1.5} transform={`rotate(${c.r * (1 - a) * 0.3} ${x} ${y})`} />;
      })}
      <Block id="stA" cx={sx} G={T.G} round={roundOf(t)} tilt={tiltOf(t)} spin={spinOf(t)} />
      {/* rolling: two soft motion marks behind the round stone */}
      {rollOf(t) > 0.95 && t > BEATS.d100 && [0, 1].map((k) => <line key={k} x1={sx - HALF - 20 - k * 16} y1={T.G - 46 - k * 30} x2={sx - HALF - 4 - k * 16} y2={T.G - 46 - k * 30} stroke="#9aa0b8" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" />)}
      <Racer pose={doerPose(t)} color={r.racers[doer].color} glow={0.9} groundY={T.G} />

      {/* bottom lane: the identical block (never moves) and the whiteboard */}
      <Block id="stB" cx={OT_STONE} G={B.G} round={0} />
      <g>
        <line x1={BOARD.l + 26} y1={BOARD.b} x2={BOARD.l + 12} y2={B.G} stroke="#8a90a8" strokeWidth={6} />
        <line x1={BOARD.r - 26} y1={BOARD.b} x2={BOARD.r - 12} y2={B.G} stroke="#8a90a8" strokeWidth={6} />
        <rect x={BOARD.l} y={BOARD.t} width={BOARD.r - BOARD.l} height={BOARD.b - BOARD.t} rx={6} fill="#eceef3" stroke="#8a90a8" strokeWidth={5} />
        {STROKES.map((s, i) => {
          if (t < s.t0) return null;
          const u = clamp((t - s.t0) / (s.t1 - s.t0)), len = plen(s.pts);
          return <polyline key={i} points={s.pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.red ? "#d9433f" : "#23408e"} strokeWidth={s.w ?? 4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - u)} />;
        })}
        {/* the marker in his hand while he draws */}
        {t < OT.walk0 + 0.2 && (() => { const m = markerAt(Math.min(t, OT.walk0)); return <rect x={m[0] - 4} y={m[1] - 2} width={8} height={24} rx={3} fill="#23408e" transform={`rotate(28 ${m[0]} ${m[1]})`} />; })()}
      </g>
      <Racer pose={otPose(t)} color={r.racers[ot].color} glow={0.9} groundY={B.G} strain={otStrain(t)} />
    </svg>
  );
};

export const stone: LayoutKit = {
  Scene,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }), // one fixed wide shot (CAM_STYLE fixed)
  live: (_r, f) => `DAY ${dayAt(f / TICK)}`,
  milestone: (_r, f) => dayAt(f / TICK),
  impacts: () => [], // no shake: the reference is one calm, fixed shot
  sfx: () => {
    const out: Sfx[] = [];
    for (let n = 0; n * PUSH - PHASE < 16.4; n++) {
      const a = n * PUSH - PHASE; if (a < 0) continue;
      out.push({ name: "tap", at: fr(a + PUSH * 0.42), volume: a < 12 ? 0.45 : 0.3 });
      if (a < 14) out.push({ name: "tick", at: fr(a + PUSH * 0.8), volume: 0.3 });
    }
    STROKES.forEach((s) => s.t0 >= 0 && out.push({ name: "scribble", at: fr(s.t0), volume: 0.28 }));
    out.push({ name: "day100-drop", at: fr(BEATS.d32), volume: 0.45 }, { name: "day100-drop", at: fr(BEATS.d74), volume: 0.45 },
      { name: "deep-hit", at: fr(OT.hands), volume: 0.45 }, { name: "day100-drop", at: fr(BEATS.d100), volume: 0.5 }, { name: "air-whoosh", at: fr(BEATS.d100) + 6, volume: 0.35 });
    return out.filter((s) => s.at >= 0);
  },
};
export const _stoneTest = { stoneX, roundOf, tiltOf, doerPose, otPose, markerAt, chips, LANE, HALF, BOARD, OT_STONE, BEATS, dayAt, PUSH, PHASE, rollOf };
