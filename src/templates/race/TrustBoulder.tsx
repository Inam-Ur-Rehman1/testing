import React from "react";
import { sans } from "../../fonts";
import { type Pose } from "../viral/rig";
import { Racer, measure, pop, useTick } from "./fx";
import { solvePose } from "./ik";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// trust-boulder (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Animation movie - trust",
// O3aRzp5hKFw, 17.400 s; Codex Dec 11 [CODEX MEASURED PREP | TRUST BOULDER] + [READY FOR CLAUDE CODE | TRUST BOULDER — START
// STORYBOARD]; original CoachFlow art, sound and wording, no character dialogue). Three figures, one rock, one crossing:
//   0.00–1.27  the hero (left bank, by the edge) waves the pair ahead; they are already walking over the plank crossing
//   1.40–3.00  the rock rolls in from the left; the hero turns and braces it (feet planted, knees bent, hands under its near
//              edge); the pair reach the far ledge; the camera eases from a closer framing to the crossing-wide shot by 3.00
//   3.93–9.03  on the far ledge one points back dismissively, the other leans in laughing; the hero holds, steady
//   10.43      the hero signals a warning from the same stance (one hand stays on the rock); a dry crack under the pair
//   13.10–13.40 the far ledge gives way and the pair are lost from view (dust, darkness — no impact, nothing graphic)
//   13.93–15.50 the hero stays put as the dust clears, steps down-stage and lets the rock go; it rolls behind him and wedges
//              into the gap (one weighty settle 15.0–15.5)
//   15.50–17.40 the hero turns to the new path; the one-line question; by the last frame his first step toward the rock
//              path (still on the left bank — no completed crossing)
// Hero contrast (project rule): the hero is clean ivory with a cool blue rim, a headband and a slow breathing halo, every move
// even and deliberate; the pair are muted, slouching, their rims dull and their gestures jerky.
export const END = 17.4;
export const DECK = 1120, EDGE_L = 500, LIP = 700, SEAM = 880; // the deck line, the left cliff edge, the far lip, the crack
export const ROCK = { r: 140, hold: 245, wedge: [687, 1277] as const } as const; // radius, held centre x, wedged centre
export const BEAT = { wave: 1.27, roll: 1.4, brace: 2.0, across: 3.0, turn: 3.93, warn: 10.43, crack2: 11.0, give: 13.1, gone: 13.4, clear: 13.93, release: 14.25, wedge: 15.0, settle: 15.5, step: 16.9 } as const;
export const PROMPT = "WHO WOULD YOU TRUST?", PROMPT_AT = 15.5;
const HERO = "244, 244, 246", PAIR = ["150, 146, 120", "158, 104, 104"] as const; // hero ivory · muted olive · dull brick
const S = 1.0, SP = 0.94; // hero / pair scale
const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));
type Pt = number[];
// the left bank rises gently to the left (why the rock wants to roll toward the gap)
export const groundL = (x: number) => DECK - 0.08 * Math.max(0, EDGE_L - x);

// ── the rock: rolls in (1.40–2.00), held (tiny creep under the pressure), released (14.40), wedged (15.00), settles (15.50)
type K = [number, number][];
const kf = (keys: K, t: number, ease = true) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i], u = (t - t0) / (t1 - t0);
    return lerp(v0, v1, ease ? smooth(u) : u);
  }
  return keys[keys.length - 1][1];
};
export const rockAt = (t: number): { x: number; y: number; spin: number; vis: boolean } => {
  const r = ROCK.r, [wx, wy] = ROCK.wedge;
  let x: number, y: number;
  if (t < BEAT.roll) x = -260;
  else if (t < BEAT.brace) { const u = win(t, BEAT.roll, BEAT.brace); x = lerp(-260, ROCK.hold + 14, 1 - (1 - u) * (1 - u)); } // decelerates into the hero's hands
  else if (t < BEAT.release + 0.15) x = ROCK.hold + 14 - 14 * smooth(win(t, BEAT.brace, BEAT.brace + 0.5)) + 1.5 * Math.sin(t * 1.7); // pushed back, creeping
  else x = lerp(ROCK.hold + 1.5 * Math.sin((BEAT.release + 0.15) * 1.7), wx, Math.pow(win(t, BEAT.release + 0.15, BEAT.wedge - 0.12), 1.6));
  if (t < BEAT.release + 0.15 || x <= EDGE_L) y = groundL(x) - r;
  else { // over the edge: drops along an arc into the wedge, then one weighty settle (down 10, back up)
    const u = win(t, BEAT.release + 0.15, BEAT.wedge - 0.12), drop = lerp(groundL(EDGE_L) - r, wy, smooth(win(x, EDGE_L, wx)));
    y = u < 1 ? drop : wy;
    if (t >= BEAT.wedge - 0.12) y = wy + 10 * bump(t, BEAT.wedge - 0.12, BEAT.wedge + 0.2) - 3 * bump(t, BEAT.wedge + 0.2, BEAT.settle);
    if (t >= BEAT.wedge - 0.12) x = wx;
  }
  const spin = ((x + 260) / r) * (180 / Math.PI);
  return { x, y, spin, vis: t >= BEAT.roll - 0.05 };
};
// the two hand contacts under the rock's near (right) edge, at 20° and 42° below horizontal
const onRock = (t: number, deg: number): Pt => { const k = rockAt(t), a = (deg * Math.PI) / 180; return [k.x + ROCK.r * 0.97 * Math.cos(a), k.y + ROCK.r * 0.97 * Math.sin(a)]; };

// ── the hero ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const mixP = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
export const heroPose = (t: number): Pose => {
  const g = (x: number) => groundL(x);
  // 0–1.45: facing the crossing, waving them ahead (open arm sweeping toward the plank)
  if (t < 1.45) {
    const hx = 455, sway = Math.sin(t * 5.2), calm = smooth(win(t, 1.02, 1.42)); // the arm drops after the wave (to 1.27) into a neutral stance
    const hip: Pt = [hx, g(hx) - 155 * S]; // legs straight: the turn at 1.45 is a clean mirror image
    const wave: Pt = mixP([hx + 70 + 22 * sway, hip[1] - 150 - 26 * sway], [hx + 3, hip[1] + 7], calm);
    return solvePose(S, hip, lerp(6, 0, calm), [wave, mixP([hx - 30, hip[1] + 28], [hx - 3, hip[1] + 7], calm)], [[hx + 22, g(hx + 22)], [hx - 20, g(hx - 20)]], 1, lerp(-6, 0, calm));
  }
  // 1.45–2.00: turned to the rock, sinking into the brace; 2.00–14.25: braced (steady breathing, no tremble)
  const hipB: Pt = [470, g(470) - 118], brace = smooth(win(t, 1.45, BEAT.brace));
  const breathe = 2.5 * Math.sin((t * 2 * Math.PI) / 2.4);
  const warn = smooth(win(t, BEAT.warn - 0.65, BEAT.warn)) * (1 - smooth(win(t, 12.8, 13.5))); // free (back) hand up, palm out
  const handA = onRock(t, 15), handB0 = onRock(t, 28);
  const handB = mixP(handB0, [hipB[0] + 70, hipB[1] - 200 + 10 * Math.sin(t * 9)], warn);
  if (t < BEAT.release) {
    const hip = mixP([455, g(455) - 155 * S], [hipB[0], hipB[1] + breathe * 0.4], brace);
    const lean = lerp(0, 40, brace);
    const hands = [mixP([hip[0] - 3, hip[1] + 7], handA, brace), mixP([hip[0] + 3, hip[1] + 7], handB, brace)];
    const feet = [mixP([433, g(433)], [425, g(425)], brace), mixP([475, g(475)], [494, g(494)], brace)];
    return solvePose(S, hip, lean, hands, feet, -1, lerp(0, -16, brace) + 10 * warn);
  }
  // 14.25–14.75: lets go and steps down-stage (toward the camera, onto the near shelf) out of the rock's path
  const shelf = 1168, down = smooth(win(t, BEAT.release, BEAT.release + 0.5));
  const standHip: Pt = [440, shelf - 150 * S];
  // standing tall (legs straight, arms by his sides, no lean) by 15.70, so the turn to face the path is a mirror image, no snap
  const tall = smooth(win(t, BEAT.settle - 0.2, BEAT.settle + 0.2)), TALL = 160 * S * 1.05;
  if (t < BEAT.settle + 0.2) {
    const hip = mixP(mixP([hipB[0], hipB[1]], standHip, down), [440, shelf - TALL], tall);
    const lift = 26 * bump(t, BEAT.release + 0.1, BEAT.release + 0.45);
    const hands = [mixP(onRock(BEAT.release, 15), [hip[0] - 22, hip[1] + 26], down), mixP(onRock(BEAT.release, 28), [hip[0] + 22, hip[1] + 26], down)];
    const feet = [mixP([425, g(425)], [420, shelf], down), [lerp(494, 460, down), lerp(g(494), shelf, down) - lift]];
    return solvePose(S * lerp(1, 1.05, down), hip, lerp(40, 4, down) * (1 - tall), hands, feet, -1, lerp(-16, 0, down));
  }
  // 15.70–17.40: faces the new path, then the first step toward it (front foot lifts and reaches for the rock path)
  const st = smooth(win(t, BEAT.step, END)), sc = S * 1.05;
  const hip: Pt = [440 + 24 * st, shelf - TALL + 10 * st];
  const front: Pt = [lerp(460, 504, st), lerp(shelf, shelf - 30, st) - 36 * Math.sin(Math.PI * Math.min(1, st * 1.15))];
  return solvePose(sc, hip, 6 * st, [[hip[0] + 22, hip[1] + 26 - 10 * st], [hip[0] - 22, hip[1] + 26]], [front, [420, shelf]], 1, -4 * st);
};

// ── the pair: over the plank (0–3.00), turn (3.00–3.93), mock (3.93–12.90), lost with the ledge (13.10–13.40) ──────────────
const walk = (x: number, y: number, ph: number, amp: number): [Pt, Pt] => [[x + amp * Math.sin(ph), y - 10 * Math.max(0, Math.cos(ph))], [x - amp * Math.sin(ph), y - 10 * Math.max(0, -Math.cos(ph))]];
export const LEDGE = { tilt: (t: number) => 34 * Math.pow(win(t, BEAT.give, BEAT.gone + 0.2), 1.6), drop: (t: number) => 520 * Math.pow(win(t, BEAT.give, BEAT.gone + 0.3), 2) } as const;
const PAIR_X = [[575, 742], [645, 812]] as const; // [start on the plank, spot on the far ledge]
export const pairPose = (i: number, t: number): { pose: Pose; alpha: number } => {
  const [x0, x1] = PAIR_X[i], arrive = BEAT.across - 0.15 * i;
  const u = win(t, 0, arrive), x = lerp(x0, x1, u), y = DECK;
  if (t < arrive) {
    const ph = t * 7.4 + i * 1.9, [fa, fb] = walk(x, y, ph, 16);
    const hip: Pt = [x, y - 154 * SP + 4 * Math.abs(Math.sin(ph))];
    return { pose: solvePose(SP, hip, 8, [[x + 26 * Math.sin(ph + 3.1), hip[1] + 40], [x - 26 * Math.sin(ph + 3.1), hip[1] + 40]], [fa, fb], 1, 0), alpha: 1 };
  }
  // turned toward the hero (facing left) from 3.0–3.9; mocking: A points back and doubles over laughing, B leans in on A
  const turned = t >= arrive + 0.45 ? -1 : 1;
  const laugh = smooth(win(t, BEAT.turn, BEAT.turn + 0.3)) * (1 - smooth(win(t, 12.7, 13.1)));
  const jig = Math.sin(t * 16 + i * 2) * laugh, hop = Math.abs(Math.sin(t * 8 + i)) * laugh;
  const hip: Pt = [x1 + (i ? -10 * smooth(win(t, 6.8, 7.6)) : 0), y - 154 * SP + 10 * hop];
  const rest: Pt[] = [[hip[0] - 16, hip[1] + 28], [hip[0] + 16, hip[1] + 28]];
  let hands: Pt[], lean = 0, head = 0;
  if (i === 0) {
    const point = smooth(win(t, BEAT.turn - 0.1, BEAT.turn + 0.35)) * (1 - smooth(win(t, 8.8, 9.3)));
    hands = [mixP(rest[0], [hip[0] - 120, hip[1] - 132 + 8 * jig], point), mixP(rest[1], [hip[0] + 6, hip[1] - 52 + 6 * jig], laugh)]; // pointing back · hand on the belly
    lean = -8 * laugh + 14 * smooth(win(t, 9.0, 9.4)) * laugh; head = 22 * laugh * (0.6 + 0.4 * Math.sin(t * 9));
  } else {
    const onShoulder = smooth(win(t, 6.8, 7.6)); // leans into the exchange, an arm slung on A's shoulder
    hands = [mixP(rest[0], [hip[0] - 70, hip[1] - 116], onShoulder * (1 - smooth(win(t, 12.7, 13.0)))), mixP(rest[1], [hip[0] + 4, hip[1] - 50 + 6 * jig], laugh)];
    lean = 10 * onShoulder * (1 - smooth(win(t, 12.7, 13.0))) - 10 * laugh * (1 - onShoulder); head = 18 * laugh * (0.6 + 0.4 * Math.sin(t * 8 + 1));
  }
  // off the plank: the last walking step settles into the stance over 0.25 s
  const settle = smooth(win(t, arrive, arrive + 0.25)), ph = arrive * 7.4 + i * 1.9, [wa, wb] = walk(x1, y, ph, 16);
  const feet: Pt[] = [mixP(wa, [hip[0] - 18, y], settle), mixP(wb, [hip[0] + 18, y], settle)];
  if (settle < 1) { lean = lerp(8, lean, settle); hands = hands.map((h, k) => mixP([x1 + (k ? -1 : 1) * 26 * Math.sin(ph + 3.1), hip[1] + 40], h, settle)); }
  // the crack: they notice too late (12.9–13.1: arms flung up and in), then go down with the ledge, fading into the dark
  const startle = smooth(win(t, 12.9, 13.1));
  hands = [mixP(hands[0], [hip[0] - 66, hip[1] - 96], startle), mixP(hands[1], [hip[0] + (i ? 30 : 60), hip[1] - 100], startle)];
  const pose = solvePose(SP, hip, lean * (1 - startle), hands, feet, turned, head * (1 - startle) - 10 * startle);
  return { pose, alpha: 1 - smooth(win(t, BEAT.give + 0.1, BEAT.gone)) };
};

// ── the set ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Backdrop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-400} y={-400} width={1880} height={2720} fill="url(#tbSky)" />
    {/* distant mesas */}
    <path d="M -400 900 L -120 760 L 40 790 L 160 700 L 330 740 L 470 650 L 640 720 L 800 680 L 960 760 L 1120 700 L 1480 820 L 1480 1200 L -400 1200 Z" fill="#3b2a3f" opacity={0.9} />
    <path d="M -400 990 L -60 900 L 180 950 L 420 880 L 700 940 L 940 890 L 1480 960 L 1480 1300 L -400 1300 Z" fill="#2a1f30" />
    <circle cx={820} cy={560} r={70} fill="#ffcf8a" opacity={0.55 + 0.1 * smooth(win(t, BEAT.settle, END))} />
    <circle cx={820} cy={560} r={150} fill="#ffcf8a" opacity={0.08} />
  </g>
);
const Banks: React.FC<{ t: number }> = ({ t }) => {
  const tilt = LEDGE.tilt(t), drop = LEDGE.drop(t), gone = t >= BEAT.gone + 0.3;
  const crack = smooth(win(t, BEAT.warn, BEAT.warn + 0.2)), crack2 = smooth(win(t, BEAT.crack2, BEAT.crack2 + 0.4)), crack3 = smooth(win(t, 12.3, BEAT.give));
  return (
    <g>
      {/* the chasm: dark below, walls narrowing */}
      <path d={`M ${EDGE_L} ${DECK} L 580 1420 L 610 2400 L 770 2400 L 790 1420 L ${SEAM} ${DECK} Z`} fill="url(#tbChasm)" />
      {/* the left bank (rising to the left) + its cliff face */}
      <path d={`M -400 ${groundL(-400)} L ${EDGE_L} ${DECK} L 580 1420 L 610 2400 L -400 2400 Z`} fill="#5a3f2e" />
      <path d={`M -400 ${groundL(-400)} L ${EDGE_L} ${DECK} L ${EDGE_L - 6} ${DECK + 14} L -400 ${groundL(-400) + 14} Z`} fill="#c08a58" />
      <path d={`M ${EDGE_L} ${DECK} L 580 1420 L 562 1420 L ${EDGE_L - 8} ${DECK + 20} Z`} fill="#3a281d" />
      {/* rock strata on both faces (depth, not filler) */}
      <g stroke="#3e2b1f" strokeWidth={6} opacity={0.55} fill="none" strokeLinecap="round">
        {[1330, 1450, 1580, 1720, 1850].map((y, i) => <path key={i} d={`M -400 ${y} L ${180 + 30 * (i % 2)} ${y + 12} L ${520 + (y - 1260) * 0.08} ${y + 4}`} />)}
        {[1300, 1440, 1590, 1740].map((y, i) => <path key={`r${i}`} d={`M ${820 - (y - 1120) * 0.1} ${y} L 960 ${y - 10 - 8 * (i % 2)} L 1480 ${y + 6}`} />)}
      </g>
      {/* the near shelf (down-stage) the hero steps onto */}
      <path d={`M -400 1168 L 520 1168 L 500 1260 L -400 1260 Z`} fill="#6c4b35" />
      <path d="M -400 1168 L 520 1168 L 516 1180 L -400 1180 Z" fill="#d79c63" />
      <path d="M -400 1260 L 500 1260 L 590 2400 L -400 2400 Z" fill="#4a3324" />
      {/* the far bank behind the seam */}
      <path d={`M ${SEAM} ${DECK} L 1480 ${DECK} L 1480 2400 L 770 2400 L 790 1420 Z`} fill="#5a3f2e" />
      <path d={`M ${SEAM} ${DECK} L 1480 ${DECK} L 1480 ${DECK + 14} L ${SEAM + 4} ${DECK + 14} Z`} fill="#c08a58" />
      {/* the fragile far ledge (the pair's side of the crossing), with its cracks; it tilts and drops at 13.10 */}
      {!gone && (
        <g transform={`translate(0 ${P1(drop)}) rotate(${P1(-tilt)} ${SEAM} ${DECK + 300})`}>
          <path d={`M ${LIP} ${DECK} L ${SEAM} ${DECK} L 790 1420 L 730 1420 Z`} fill="#62452f" />
          <path d={`M ${LIP} ${DECK} L ${SEAM} ${DECK} L ${SEAM - 2} ${DECK + 14} L ${LIP + 2} ${DECK + 14} Z`} fill="#c08a58" />
          <path d={`M ${LIP} ${DECK} L 730 1420 L 746 1420 L ${LIP + 10} ${DECK + 18} Z`} fill="#3a281d" />
          <g stroke="#1b120c" strokeWidth={5} strokeLinecap="round" fill="none">
            <path d={`M ${SEAM} ${DECK} L 866 1170 L 872 1222 L 850 1290`} opacity={crack} />
            <path d="M 866 1170 L 830 1196 L 806 1188" opacity={crack2} strokeWidth={4} />
            <path d="M 872 1222 L 820 1250 L 792 1300" opacity={crack2} strokeWidth={4} />
            <path d={`M 790 ${DECK} L 778 1160 L 790 1200`} opacity={crack3} strokeWidth={4} />
          </g>
        </g>
      )}
      {/* the plank crossing (its far end rides the ledge; it swings down with it) */}
      {!gone && <g transform={`rotate(${P1(70 * Math.pow(win(t, BEAT.give, BEAT.gone + 0.2), 1.4))} ${EDGE_L - 4} ${DECK - 2})`}>
        <rect x={EDGE_L - 14} y={DECK - 12} width={LIP - EDGE_L + 40} height={14} rx={3} fill="#8a6440" />
        {[0, 1, 2, 3].map((k) => <line key={k} x1={EDGE_L + 20 + k * 40} y1={DECK - 12} x2={EDGE_L + 20 + k * 40} y2={DECK + 2} stroke="#5c4128" strokeWidth={3} />)}
      </g>}
    </g>
  );
};
const RockShape: React.FC<{ t: number }> = ({ t }) => {
  const k = rockAt(t);
  if (!k.vis) return null;
  const r = ROCK.r, pts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, w = 1 - 0.0175 * (1 + Math.sin(i * 2.3)) - 0.01 * (1 + Math.cos(i * 4.1)); /* never past r: x ≥ 100 while held */ return `${P1(Math.cos(a) * r * w)},${P1(Math.sin(a) * r * w)}`; }).join(" ");
  return (
    <g transform={`translate(${P1(k.x)} ${P1(k.y)})`}>
      <ellipse cx={0} cy={r - 4} rx={r * 0.9} ry={12} fill="#000" opacity={k.x <= EDGE_L ? 0.35 : 0} />
      <g transform={`rotate(${P1(k.spin)})`}>
        <polygon points={pts} fill="url(#tbRock)" stroke="#2b2420" strokeWidth={5} />
        {/* weathering: a long crack and lichen patches placed off-axis (nothing that reads as a face) */}
        <path d={`M ${P1(-r * 0.85)} ${P1(-r * 0.25)} L ${P1(-r * 0.45)} ${P1(-r * 0.05)} L ${P1(-r * 0.3)} ${P1(r * 0.3)} L ${P1(-r * 0.05)} ${P1(r * 0.55)}`} stroke="#3a312b" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
        {[[0.42, -0.5, 0.2, 0.09, 30], [0.55, 0.35, 0.14, 0.07, -50], [-0.6, 0.55, 0.12, 0.06, 15]].map(([x, y, a, b, rr], i) => (
          <ellipse key={i} cx={P1(x * r)} cy={P1(y * r)} rx={P1(a * r)} ry={P1(b * r)} transform={`rotate(${rr} ${P1(x * r)} ${P1(y * r)})`} fill="#56604a" opacity={0.35} />
        ))}
      </g>
      {/* a fixed top-left highlight (light from the sun, not spinning with the rock) */}
      <ellipse cx={-r * 0.35} cy={-r * 0.45} rx={r * 0.35} ry={r * 0.18} fill="#fff" opacity={0.08} />
    </g>
  );
};
// dust from the chasm when the ledge goes (covers the pair's disappearance) and when the rock wedges
const Dust: React.FC<{ t: number; at: number; x: number; y: number; size: number; span?: number }> = ({ t, at, x, y, size, span = 1.2 }) => {
  const u = (t - at) / span;
  if (u < 0 || u > 1) return null;
  return (
    <g opacity={P1((1 - u) * 0.9)}>
      {[...Array(9)].map((_, i) => {
        const a = -Math.PI / 2 + (i - 4) * 0.32, d = size * (0.3 + u) * (0.7 + 0.3 * Math.sin(i * 1.7));
        return <circle key={i} cx={P1(x + Math.cos(a) * d)} cy={P1(y + Math.sin(a) * d * 0.8)} r={P1(size * (0.22 + 0.35 * u))} fill="#b49a7e" />;
      })}
    </g>
  );
};

// ── the HUD: nothing until the rock settles; then the one-line question (y 220–360) ─────────────────────────────────────
const fit = (text: string, size: number, min: number, w = 760) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
const Hud: React.FC<{ t: number }> = ({ t }) => {
  if (t < PROMPT_AT) return null;
  const age = (t - PROMPT_AT) * TICK, s = 0.7 + 0.3 * Math.min(1, pop(age)), size = fit(PROMPT, 64, 40);
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={110} y={236} width={860} height={108} rx={22} fill="rgba(4,5,8,0.62)" opacity={Math.min(1, age / 6)} />
      <text x={540} y={312} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
        transform={`translate(540 290) scale(${P1(s * 1000) / 1000}) translate(-540 -290)`} style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.6))" }}>{PROMPT}</text>
    </g>
  );
};

// the camera: a closer framing on the hero + crossing at frame 0, easing to the crossing-wide composition by 3.00 (the only reframe)
export const camAt = (t: number) => { const u = smooth(win(t, 0.6, BEAT.across)); return { z: lerp(1.24, 1, u), x: lerp(625, 540, u), y: lerp(1010, 960, u) }; };

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f), cam = camAt(t);
  const pair = [0, 1].map((i) => pairPose(i, t));
  const ledgeT = `translate(0 ${P1(LEDGE.drop(t))}) rotate(${P1(-LEDGE.tilt(t))} ${SEAM} ${DECK + 300})`;
  const warnGlow = smooth(win(t, BEAT.warn - 0.65, BEAT.warn)) * (1 - smooth(win(t, 12.8, 13.5)));
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="tbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d1630" /><stop offset="0.45" stopColor="#7a3f4a" /><stop offset="0.62" stopColor="#e2895a" /><stop offset="1" stopColor="#2a1c24" /></linearGradient>
        <linearGradient id="tbChasm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1c16" /><stop offset="0.35" stopColor="#0b0706" /><stop offset="1" stopColor="#000" /></linearGradient>
        <radialGradient id="tbRock" cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#9a8c7e" /><stop offset="0.6" stopColor="#6b5f55" /><stop offset="1" stopColor="#40372f" /></radialGradient>
      </defs>
      <g transform={`translate(540 960) scale(${P1(cam.z * 1000) / 1000}) translate(${P1(-cam.x)} ${P1(-cam.y)})`}>
        <Backdrop t={t} />
        <Banks t={t} />
        {/* the pair ride the ledge as it goes (same transform), fading into the dark */}
        {pair.map((p, i) => p.alpha > 0.01 && (
          <g key={i} transform={t >= BEAT.give ? ledgeT : undefined} opacity={P1(p.alpha)}>
            <Racer pose={p.pose} color={PAIR[i]} glow={0.35} dim={0.92} />
          </g>
        ))}
        {/* the rock rolls behind the hero once he has stepped down-stage */}
        <RockShape t={t} />
        <Racer pose={heroPose(t)} color={HERO} focus="cyan" glow={1} prop="headband" chaos={{ calm: 1 }} />
        {warnGlow > 0.02 && <circle cx={heroPose(t).x + 70} cy={heroPose(t).y - 200} r={26} fill="none" stroke="#7DD3FC" strokeWidth={4} opacity={P1(0.6 * warnGlow * (0.7 + 0.3 * Math.sin(t * 9)))} />}
        <Dust t={t} at={13.15} x={790} y={1300} size={170} span={1.1} />
        <Dust t={t} at={BEAT.wedge - 0.05} x={ROCK.wedge[0]} y={ROCK.wedge[1] + 60} size={150} span={0.9} />
      </g>
      <Hud t={t} />
    </svg>
  );
};

// Codex's five narration windows (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.15, 1.22], [1.69, 3.22], [4.0, 5.63], [10.7, 12.07], [15.55, 16.87]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const trustBoulder: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 960 }),
  wide: () => ({ x: 540, y: 960 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("tap", 0.4, 0.18), q("tap", 0.9, 0.18), // steps on the plank
    q("thunder", BEAT.roll, 0.3), // the rock rumbles in
    q("deep-hit", BEAT.brace, 0.35), // caught
    q("clank", BEAT.warn, 0.32), // the first dry crack (with the warning)
    q("tick", BEAT.crack2, 0.3), q("tick", 12.4, 0.3),
    q("crash", BEAT.give + 0.05, 0.4), q("air-whoosh", BEAT.give + 0.1, 0.3), // the ledge goes (a short debris beat)
    q("air-whoosh", BEAT.release + 0.2, 0.3), // the rock rolls
    q("deep-hit", BEAT.wedge, 0.5), q("sub-drop", BEAT.wedge, 0.4), q("crash", BEAT.wedge + 0.02, 0.3), // one weighty settle
    q("soft-pop", PROMPT_AT, 0.25),
  ],
};
