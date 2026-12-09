import React from "react";
import { rand } from "../../components/Draw";
import { joints, type Limb, type Pose } from "../viral/rig";
import { pillGone, Bubble, BUBBLE_SPOTS, type BubbleSpot, bubbleFree, pillBox, type CamState, Embers, GoldenSpot, HeadPill, Impact, Racer, Shatter, Smoke, WinBurst, aboveHud, measure, pillLifts, popAgeOf, useCam, useTick } from "./fx";
import { ACCENTS, SPEED_CYCLE, TICK, cameraAt, chaosKind, chaosOf, clamp, dizzyOf, easeOut, fitFollow, focusAt, fr, glide, leaderAt, lerp, propFor, propOf, rageOf, rgba, smooth, strainOf, winnerIndex, type Ore, type RaceRacer, type RaceSpec } from "./spec";
import { lanes, mute, PILL, PILL_H, pillWidth } from "./zones";
import { shoulderOf, solvePose, type P2 } from "./ik";
import type { LayoutKit, Sfx } from "./kit";

// the-mine (v3, user 2026-12-07): 4 colour-coded miners (max 4 lanes, inside x 100–880) dig straight down toward the glowing ore
// that the viewer — never the miners — sees through the rock from frame 0 (diamonds / gold / emerald / ruby = the variant).
// Miners are 1.15× on a 1080 × 2200 world the camera follows down; the swinging pickaxe is drawn 2× a hand tool.
// Story: the surger digs fastest, then burns out (~4.4 s) · the doubter's pick snaps (~9 s) · the underdog — last at frame 0
// while the others flash "TOO SLOW" — cracks a pick (~13.2 s) and tapes it in a 1 s QUICK REPAIR · the leader quits ONE HIT
// short (97 %, the ore glowing through the cracks under their feet, ~16.6 s) · the underdog keeps swinging and breaks through
// at ~18.3 s: 0.4 s celebration (pick raised), then the stamp + prompt overlay for 0.6 s.
const S = 1.15, WORLD = { w: 1080, h: 2200 };
const SURF = 700, D0 = 1100, D1 = 1600, ORE_Y = 1680, HALF = 84, HL = 125, REPAIR = 1.0;
const XS = lanes(4, 195);
export const ORE_RGB: Record<Ore, string> = { diamond: "190, 236, 255", gold: "250, 204, 21", emerald: "52, 211, 120", ruby: "244, 63, 94" };
// swings a second: the hyper-speed surger hacks ×1.8 (chaos contrast, 2026-12-07), the raging breaker hammers harder than
// it should, the calm winner keeps ONE even 1.6 swings a second from frame 0 to the breakthrough
const RATE: Record<string, number> = { surge: 2.3 * SPEED_CYCLE, breaker: 2.0, quitter: 1.65 };
const xOf = (i: number) => XS[Math.min(i, 3)];
// the right-edge lane is drawn mirrored (see the scene); its camera reach is mirrored round its lane centre the same way
const MIRROR = (i: number) => Math.min(i, 3) === 3;
const oreOf = (r: RaceSpec): Ore => r.ore ?? "diamond";
const floorAt = (d: number) => lerp(D0, D1, d);
const mixL = (a: Limb | undefined, b: Limb | undefined, k: number): Limb => [lerp(a?.[0] ?? 0, b?.[0] ?? 0, k), lerp(a?.[1] ?? 0, b?.[1] ?? 0, k)];
const mixPose = (a: Pose, b: Pose, k: number): Pose => ({ ...a, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), torso: lerp(a.torso ?? 0, b.torso ?? 0, k), head: lerp(a.head ?? 0, b.head ?? 0, k),
  armF: mixL(a.armF, b.armF, k), armB: mixL(a.armB, b.armB, k), legF: mixL(a.legF, b.legF, k), legB: mixL(a.legB, b.legB, k) });
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (deg: number): P2 => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

// ── the dig: depth 0 → 1 (1 = the ore) of miner x at time t (s) ──────────────────────────────────────────────────────────
// the underdog's clock stops for the 1 s repair at the slip, so its swing and its depth pick up exactly where they left off
const warp = (x: RaceRacer, t: number) => (x.slip === undefined ? t : t < x.slip ? t : t < x.slip + REPAIR ? x.slip : t - REPAIR);
const depthT = (r: RaceSpec, x: RaceRacer, t: number): number => {
  const out = x.out ?? r.finish, u = Math.min(t, out);
  switch (x.role) {
    case "surge": return 0.18 + 0.42 * easeOut(u / out);
    case "breaker": return 0.12 + 0.48 * clamp(u / out);
    case "quitter": return 0.1 + 0.87 * Math.pow(clamp(u / out), 0.95); // stops ONE HIT short: 97 %
    default: { // the underdog: last at frame 0, passes the quitter's 97 % ~0.4 s before it breaks through at the finish
      const end = r.finish - (x.slip === undefined ? 0 : REPAIR);
      return Math.min(1, 0.03 + 0.97 * Math.pow(clamp(warp(x, t) / end), 1.25)); // a near-even, calm pace
    }
  }
};
const depth = (r: RaceSpec, i: number, f: number) => depthT(r, r.racers[i], f / TICK);
// the swing: phase = strikes so far; k = 1 with the pick raised behind the head, 0 on the strike (slow lift, fast slam)
const phaseOf = (x: RaceRacer, i: number, t: number) => warp(x, Math.min(t, x.out ?? 99)) * (RATE[x.role ?? ""] ?? 1.6) + i * 0.29;
const raiseOf = (u: number) => (u < 0.62 ? smooth(u / 0.62) : 1 - Math.pow((u - 0.62) / 0.38, 2));

// ── poses (exact hand / foot targets through the shared IK) ───────────────────────────────────────────────────────────
type Pick = { g: P2; dir: P2; head?: boolean; taped?: number };
// the overhead swing in a 168 px shaft: hands sweep from low in front (the strike) up and back above the head
const swing = (X: number, Fy: number, k: number): { pose: Pose; pick: Pick } => {
  const hip: P2 = [X - 16 + 6 * (1 - k), Fy - lerp(138, 170, k)], torso = lerp(30, 2, k), sh = shoulderOf(hip, torso, 1, S);
  const a = [X + 40 - sh[0], Fy - 122 - sh[1]], b = [-30, -112];
  const ang = lerp(Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]), k), rad = lerp(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1]), k);
  const dir = unit(lerp(70, -160, k)), back: P2 = [sh[0] + Math.cos(ang) * rad, sh[1] + Math.sin(ang) * rad], front = add(back, dir, 24);
  return { pose: solvePose(S, hip, torso, [front, back], [[X + 20, Fy], [X - 50, Fy]], 1, lerp(18, -10, k)), pick: { g: back, dir, head: true } };
};
const sit = (X: number, Fy: number): Pose => solvePose(S, [X - 50, Fy - 24], -14, [[X + 22, Fy - 96], [X + 6, Fy - 86]], [[X + 48, Fy], [X + 34, Fy]], 1, 28);
const stare = (X: number, Fy: number): Pose => solvePose(S, [X - 16, Fy - 166], 8, [[X + 34, Fy - 262], [X + 20, Fy - 250]], [[X + 20, Fy], [X - 50, Fy]], 1, 26);
const kneel = (X: number, Fy: number, f: number): Pose => {
  const w = [Math.cos(f / 2.2) * 9, Math.sin(f / 2.2) * 9]; // the tape winding round the handle
  return solvePose(S, [X - 20, Fy - 96], 20, [[X + 22 + w[0], Fy - 116 + w[1]], [X - 2, Fy - 112]], [[X + 32, Fy], [X - 95, Fy - 4]], 1, 30);
};
const cheer = (X: number, Fy: number): Pose => solvePose(S, [X - 10, Fy - 176], -4, [[X + 40, Fy - 400], [X - 55, Fy - 395]], [[X + 18, Fy], [X - 38, Fy]], 1, -16);

const state = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], X = xOf(i), t = f / TICK;
  const outF = x.out !== undefined ? fr(x.out) : Infinity, after = f - outF;
  const d = depth(r, i, f), Fy = floorAt(d);
  const sw = (tt: number) => swing(X, Fy, raiseOf(((phaseOf(x, i, tt) % 1) + 1) % 1));
  let pose: Pose, pick: Pick | undefined, loose: { at: P2; rot: number; head: boolean; handle: boolean } | undefined, lying = 0, active = after < 0, crack = 0, taped = 0, repair = 0;
  if (after < 0) {
    const s0 = sw(t);
    pose = s0.pose; pick = s0.pick;
    if (x.slip !== undefined && t >= x.slip) {
      crack = clamp((t - x.slip) / 0.08);
      taped = clamp((t - x.slip - 0.2) / (REPAIR - 0.4));
      repair = smooth((t - x.slip) / 0.2) * (1 - smooth((t - x.slip - REPAIR + 0.2) / 0.2));
      if (repair > 0) {
        const kp = kneel(X, Fy, f);
        pose = mixPose(pose, kp, repair);
        if (repair > 0.5) pick = { g: [X - 52, Fy - 110], dir: [0.998, -0.06], head: true };
      }
    }
    if (x.winner && t >= r.finish) { // the 0.4 s celebration: pick raised high in the back hand
      const kc = smooth((t - r.finish) / 0.2), c = cheer(X, Fy);
      pose = mixPose(pose, c, kc);
      if (kc > 0.5) pick = { g: joints(c).aB.h, dir: unit(-118), head: true };
    }
    if (pick) pick.taped = taped;
  } else {
    const at = sw(x.out!), fall = smooth(after / 16);
    if (x.role === "breaker") { // the pick head snaps off and flies; they stare at the bare handle, then sit down
      const st = stare(X, Fy), q = clamp(after / 18), E = add(at.pick.g, at.pick.dir, HL);
      pose = after < 36 ? mixPose(at.pose, st, smooth(after / 8)) : mixPose(st, sit(X, Fy), smooth((after - 36) / 14));
      lying = smooth((after - 36) / 14);
      loose = { at: [lerp(E[0], X + 52, q), lerp(E[1], Fy - 12, q) - 150 * Math.sin(Math.PI * q)], rot: 560 * easeOut(q), head: true, handle: false };
      if (after < 40) pick = { g: joints(pose).aF.h, dir: unit(lerp(-60, -78, smooth(after / 8))), head: false };
      else loose = { ...loose, handle: true };
    } else if (x.role === "surge") { // the hyper-speed surger wipes out: the pick flies out of its hands, spinning, and it drops
      pose = mixPose(at.pose, sit(X, Fy), smooth(after / 10));
      lying = smooth(after / 10);
      const q = clamp(after / 26), E = add(at.pick.g, at.pick.dir, HL * 0.5);
      loose = { at: [lerp(E[0], X + 30, q), lerp(E[1], Fy - 14, q) - 230 * Math.sin(Math.PI * q)], rot: lerp(0, -728, easeOut(q)), head: true, handle: true };
    } else { // quits: the pick drops to the floor, they slump against the wall
      pose = mixPose(at.pose, sit(X, Fy), fall);
      lying = fall;
      if (after < 6) pick = at.pick;
      else loose = { at: [X + 10, Fy - 14], rot: -8, head: true, handle: true };
    }
    pick && (pick.taped = 0);
  }
  const j = joints(pose), R = 22 * S;
  // the pill rides 75 px above the miner's highest point; while they swing, above the top of the swing (no bouncing pill)
  const top = active && repair < 0.5 && !(x.winner && t >= r.finish) ? Fy - 411 : Math.min(j.head[1] - R * (propOf(x.name) === "crown" ? 2 : 1.05), j.aF.h[1] - 10, j.aB.h[1] - 10, pick ? add(pick.g, pick.dir, HL)[1] - 50 : Infinity);
  const u = ((phaseOf(x, i, t) % 1) + 1) % 1, strikeAge = active && repair <= 0 && !(x.winner && t >= r.finish) ? (u / (RATE[x.role ?? ""] ?? 1.6)) * TICK : 99;
  return { pose, j, pick, loose, d, Fy, after, lying, top, crack, taped, repair, strikeAge };
};
const pctAt = (r: RaceSpec, i: number, f: number) => Math.round(clamp(depth(r, i, f)) * 100);
const pillIn = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], s = state(r, i, f);
  const prio = focusAt(r, f).i === i ? 3 : s.after >= 0 ? 0 : 2;
  return { x: s.j.head[0], headTop: s.top, feetY: s.Fy, w: pillWidth(x.name, `${pctAt(r, i, f)}%`, measure), prio };
};
// the camera follows the diggers down: every miner still digging (pill included) and the ore inside Zone B when they fit,
// else the highest pill clear of the header
const followY = (r: RaceSpec, f: number) =>
  fitFollow([...r.racers.map((_, i) => i).filter((i) => !(r.racers[i].out !== undefined && f >= fr(r.racers[i].out!))).map((i) => {
    const s = state(r, i, f);
    return { top: s.top - PILL.above - PILL_H, bottom: s.Fy + 12 };
  }), { top: ORE_Y - 70, bottom: ORE_Y + 70 }]);
// the pill HUD at tick f under camera cam: each miner's pill top (stacked) and the box of every pill that is drawn (grown for
// its pop) — what a speech bubble must keep clear of
export const mineHud = (r: RaceSpec, f: number, cam: CamState) => {
  const pills = r.racers.map((_, i) => pillIn(r, i, f)), lift = pillLifts((tt) => r.racers.map((_, i) => pillIn(r, i, tt)), f, cam);
  const top = r.racers.map((_, i) => pills[i].headTop - PILL.above - PILL_H - lift[i]);
  const boxes = r.racers.map((x, i) => (1 - pillGone(x.out, r.finish, f / TICK) > 0.01 ? pillBox(cam, pills[i].x, pills[i].headTop, lift[i], pills[i].w) : null));
  return { pills, lift, top, boxes, shown: boxes.filter((b): b is NonNullable<typeof b> => !!b) };
};
// the scene x of miner i's drawn pill edge on a beside bubble's side
export const mineBesideOf = (h: ReturnType<typeof mineHud>, i: number, side: 1 | -1) => {
  const b = h.boxes[i];
  return b ? (side > 0 ? b.x + b.w : b.x) : h.pills[i].x;
};
// the ONE spot and the ONE continuous hold of bubble k of miner i (Codex QA of PR #37: HYPE's 60 % pill covered the white TOO
// SLOW bubble at 3.80 s, mine-fear-hype-patience-20261208-20), the same plan as the rope: every 60 fps frame of its life (pop,
// hold, fade) is checked with the real (shake-free) camera, and the first of BUBBLE_SPOTS (above the pill, beside it, below)
// that keeps >= 20 px from every drawn pill on all of them wins. If none does, the spot clear for the longest unbroken run from
// the start, its hold cut so the fade ends before the conflict (>= 22 ticks, else the bubble is left out).
export const MINE_BUBBLE_HOLD = 48, MINE_BUBBLE_MIN_HOLD = 22, MINE_BUBBLE_GAP = 20;
const minePlans = new WeakMap<RaceSpec, Map<string, (BubbleSpot & { hold: number }) | null>>();
export const mineBubblePlan = (r: RaceSpec, i: number, k: number) => {
  let m = minePlans.get(r);
  if (!m) minePlans.set(r, (m = new Map()));
  const key = `${i}:${k}`;
  if (m.has(key)) return m.get(key)!;
  const bb = r.racers[i].bubbles![k], t0 = fr(bb.at), cands = BUBBLE_SPOTS(xOf(i) > 520 ? -1 : 1), run = cands.map(() => -1);
  const end = t0 + MINE_BUBBLE_HOLD + 8;
  for (let tt = t0; tt <= end + 1e-9; tt += 0.5) {
    const c = cameraAt(r, tt, (q, ff) => posOf(r, q, ff), (ff) => wideOf(r, ff), WORLD), cam: CamState = { ...c, sx: 0, sy: 0 };
    const h = mineHud(r, tt, cam), hx = state(r, i, tt).j.head[0];
    cands.forEach((sp, q) => {
      if (run[q] < 0 && !bubbleFree(cam, hx, h.top[i] - 4 + sp.dy, bb.text, sp.side, h.shown, MINE_BUBBLE_GAP, sp.beside ? mineBesideOf(h, i, sp.side) : undefined)) run[q] = tt - t0;
    });
    if (run[0] >= 0 && run.every((v) => v >= 0)) break;
  }
  const all = run.findIndex((v) => v < 0), best = run.indexOf(Math.max(...run));
  const hold = all >= 0 ? MINE_BUBBLE_HOLD : Math.floor(run[best] - 8 - 0.5);
  const got = all >= 0 ? { ...cands[all], hold } : hold >= MINE_BUBBLE_MIN_HOLD ? { ...cands[best], hold } : null;
  m.set(key, got);
  return got;
};
// the miner's real reach for the camera guard (Codex QA of PR #37: PRIDE's pick crossed the right safe edge at 9.2 s and
// FEAR's fall the left at 17.2 s): every joint and the held pick (butt, head tips), + a 30 px rim (a flung pick is a prop)
const posOf = (r: RaceSpec, i: number, f: number) => {
  const s = state(r, i, f), j = s.j, xs: number[] = [j.head[0] - 26, j.head[0] + 26, j.hip[0], j.sh[0], j.aF.e[0], j.aF.h[0], j.aB.e[0], j.aB.h[0], j.lF.k[0], j.lF.ft[0], j.lB.k[0], j.lB.ft[0]];
  if (s.pick) {
    const { g, dir } = s.pick, E = add(g, dir, HL), n: P2 = [-dir[1], dir[0]];
    xs.push(add(g, dir, -16)[0], E[0] + dir[0] * 22, add(add(E, n, 60), dir, -18)[0], add(add(E, n, -60), dir, -18)[0]);
  }
  const X = xOf(i), l = Math.min(...xs) - 30, rr = Math.max(...xs) + 30;
  return { x: X, y: (j.hip[1] + j.sh[1]) / 2 - 40, l: MIRROR(i) ? 2 * X - rr : l, r: MIRROR(i) ? 2 * X - l : rr };
};
const wideOf = (r: RaceSpec, f: number) => glide((t) => ({ x: 540, y: followY(r, t) }), f);
const liveAt = (r: RaceSpec, f: number) => {
  if (f >= fr(r.finish)) return `${r.racers[winnerIndex(r)].name} WINS`;
  return `${r.racers[leaderAt(r, "mine", (i, t) => depth(r, i, t), f, 0.005)].name} LEADS`;
};

// ── drawing ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = (v: number) => Math.round(v * 10) / 10;
// the 2× pickaxe: an ash handle, a forged double-point head across its end (no head = the snapped handle); `taped` = the
// white tape of the quick repair, `crack` = the crack across the handle
const PickAxe: React.FC<{ p: Pick; crack?: number; opacity?: number }> = ({ p, crack = 0, opacity = 1 }) => {
  const { g, dir } = p, B = add(g, dir, -16), E = add(g, dir, HL), n: P2 = [-dir[1], dir[0]];
  const t1 = add(add(E, n, 60), dir, -18), t2 = add(add(E, n, -60), dir, -18), m = add(g, dir, HL * 0.55);
  return (
    <g opacity={opacity}>
      <line x1={P(B[0])} y1={P(B[1])} x2={P(E[0])} y2={P(E[1])} stroke="#1b120b" strokeWidth={15} strokeLinecap="round" />
      <line x1={P(B[0])} y1={P(B[1])} x2={P(E[0])} y2={P(E[1])} stroke="#b88a55" strokeWidth={10} strokeLinecap="round" />
      {(p.taped ?? 0) > 0 && <line x1={P(add(m, dir, -14 * p.taped!)[0])} y1={P(add(m, dir, -14 * p.taped!)[1])} x2={P(add(m, dir, 14 * p.taped!)[0])} y2={P(add(m, dir, 14 * p.taped!)[1])} stroke="#f4f4f6" strokeWidth={14} />}
      {crack > 0 && <path d={`M ${P(m[0] + n[0] * 6)} ${P(m[1] + n[1] * 6)} l ${P(dir[0] * 6 - n[0] * 5)} ${P(dir[1] * 6 - n[1] * 5)} l ${P(-dir[0] * 4 - n[0] * 5)} ${P(-dir[1] * 4 - n[1] * 5)}`} stroke="#1b120b" strokeWidth={3} fill="none" opacity={crack} />}
      {p.head !== false && (
        <g>
          <path d={`M ${P(t1[0])} ${P(t1[1])} Q ${P(E[0] + dir[0] * 22)} ${P(E[1] + dir[1] * 22)} ${P(t2[0])} ${P(t2[1])} L ${P(E[0] - dir[0] * 4 - n[0] * 9)} ${P(E[1] - dir[1] * 4 - n[1] * 9)} Q ${P(E[0] + dir[0] * 4)} ${P(E[1] + dir[1] * 4)} ${P(E[0] - dir[0] * 4 + n[0] * 9)} ${P(E[1] - dir[1] * 4 + n[1] * 9)} Z`}
            fill="#9aa3b2" stroke="#1a1d24" strokeWidth={4} strokeLinejoin="round" />
          <path d={`M ${P(add(E, n, 40)[0])} ${P(add(E, n, 40)[1])} Q ${P(E[0] + dir[0] * 14)} ${P(E[1] + dir[1] * 14)} ${P(add(E, n, -40)[0])} ${P(add(E, n, -40)[1])}`} stroke="#e8edf5" strokeWidth={3} fill="none" opacity={0.7} />
          <rect x={P(E[0] - 9)} y={P(E[1] - 9)} width={18} height={18} rx={4} fill="#5b6270" transform={`rotate(${P((Math.atan2(dir[1], dir[0]) * 180) / Math.PI)} ${P(E[0])} ${P(E[1])})`} />
        </g>
      )}
    </g>
  );
};
// a gem (diamond cut / emerald cut / gold nugget) in the ore colour
const Gem: React.FC<{ x: number; y: number; s: number; ore: Ore; rot?: number }> = ({ x, y, s, ore, rot = 0 }) => {
  const c = ORE_RGB[ore], pts = (a: number[][]) => a.map(([u, v]) => `${P(u * s)},${P(v * s)}`).join(" ");
  return (
    <g transform={`translate(${P(x)} ${P(y)}) rotate(${rot})`}>
      {ore === "diamond" && <>
        <polygon points={pts([[-1, 0], [-0.6, -0.6], [0.6, -0.6], [1, 0], [0, 1.15]])} fill={`rgb(${c})`} stroke="#ffffff" strokeWidth={2} />
        <polyline points={pts([[-1, 0], [1, 0]])} stroke="#6fb8d8" strokeWidth={2} fill="none" />
        <polyline points={pts([[-0.6, -0.6], [-0.25, 0], [0, 1.15], [0.25, 0], [0.6, -0.6]])} stroke="#6fb8d8" strokeWidth={2} fill="none" />
        <polygon points={pts([[-0.45, -0.5], [-0.1, -0.5], [-0.3, -0.05]])} fill="#ffffff" opacity={0.85} />
      </>}
      {(ore === "ruby" || ore === "emerald") && <>
        <polygon points={pts([[-0.7, -0.85], [0.7, -0.85], [1, -0.5], [1, 0.5], [0.7, 0.85], [-0.7, 0.85], [-1, 0.5], [-1, -0.5]])} fill={`rgb(${c})`} stroke="#ffffff" strokeWidth={2} />
        <polygon points={pts([[-0.4, -0.5], [0.4, -0.5], [0.58, -0.28], [0.58, 0.28], [0.4, 0.5], [-0.4, 0.5], [-0.58, 0.28], [-0.58, -0.28]])} fill="#ffffff" opacity={0.22} stroke="#ffffff" strokeWidth={1.5} />
        <polygon points={pts([[-0.6, -0.7], [-0.2, -0.7], [-0.5, -0.2]])} fill="#ffffff" opacity={0.7} />
      </>}
      {ore === "gold" && <>
        <path d={`M ${P(-s)} ${P(0.1 * s)} C ${P(-1.1 * s)} ${P(-0.7 * s)} ${P(-0.2 * s)} ${P(-0.95 * s)} ${P(0.4 * s)} ${P(-0.7 * s)} C ${P(1.1 * s)} ${P(-0.5 * s)} ${P(1.15 * s)} ${P(0.5 * s)} ${P(0.5 * s)} ${P(0.8 * s)} C ${P(-0.1 * s)} ${P(1.05 * s)} ${P(-0.9 * s)} ${P(0.8 * s)} ${P(-s)} ${P(0.1 * s)} Z`}
          fill={`rgb(${c})`} stroke="#fff3b0" strokeWidth={2} />
        <ellipse cx={P(-0.3 * s)} cy={P(-0.35 * s)} rx={P(0.3 * s)} ry={P(0.16 * s)} fill="#ffffff" opacity={0.6} />
      </>}
    </g>
  );
};
// the ore under each shaft: a big stone flanked by two smaller ones (and a few more along the vein)
const CLUSTER = [[0, 0, 34, 0], [-40, 22, 20, -18], [40, 26, 24, 14]];
const VEIN = [[45, 30, 16, 10], [300, 52, 14, -20], [690, 46, 15, 25], [1040, 24, 18, 8], [150, 90, 12, 30], [880, 88, 13, -12]];

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam();
  const w = winnerIndex(r), fin = fr(r.finish), fo = focusAt(r, f), ore = oreOf(r), oc = ORE_RGB[ore];
  const st = r.racers.map((_, i) => state(r, i, f)), Wj = st[w].j;
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const hud = mineHud(r, f, cam), { pills, lift } = hud;
  const broke = f >= fin ? easeOut((f - fin) / 6) : 0, pulse = 0.85 + 0.15 * Math.sin(f / 6);
  return (
    <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} width={WORLD.w} height={WORLD.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="mnCave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101218" /><stop offset="1" stopColor="#1d2029" /></linearGradient>
        <linearGradient id="mnRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3f38" /><stop offset="0.45" stopColor="#3a312c" /><stop offset="1" stopColor="#241e1b" /></linearGradient>
        <linearGradient id="mnShaft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#07080b" /><stop offset="0.5" stopColor="#14151b" /><stop offset="1" stopColor="#07080b" /></linearGradient>
        <radialGradient id="mnGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={`rgb(${oc})`} stopOpacity="0.6" /><stop offset="0.5" stopColor={`rgb(${oc})`} stopOpacity="0.18" /><stop offset="1" stopColor={`rgb(${oc})`} stopOpacity="0" /></radialGradient>
      </defs>
      {/* the cavern above the rock: timber supports and a dim back wall */}
      <rect x={0} y={0} width={WORLD.w} height={SURF} fill="url(#mnCave)" />
      {[60, 1020].map((x) => <rect key={x} x={x - 14} y={0} width={28} height={SURF} fill="#3a2a1c" opacity={0.75} />)}
      {Array.from({ length: 14 }).map((_, k) => <path key={k} d={`M ${k * 80} ${SURF} l 40 -${40 + ((k * 37) % 50)} l 40 ${40 + ((k * 37) % 50)} Z`} fill="#262a33" />)}
      {/* the rock: strata, speckles — everything below the surface */}
      <rect x={0} y={SURF} width={WORLD.w} height={WORLD.h - SURF} fill="url(#mnRock)" />
      {Array.from({ length: 16 }).map((_, k) => {
        const y = SURF + 60 + k * 72;
        return <path key={`s${k}`} d={`M 0 ${y} C 270 ${y - 18 + (k % 3) * 12} 540 ${y + 22} 810 ${y - 6} S 1080 ${y + 10} 1080 ${y + 10}`} stroke="#1f1a17" strokeWidth={4} fill="none" opacity={0.55} />;
      })}
      {Array.from({ length: 90 }).map((_, k) => { const R = rand(k * 13 + 2); return <circle key={`p${k}`} cx={R() * 1080} cy={SURF + 20 + R() * (WORLD.h - SURF)} r={2 + R() * 5} fill={R() > 0.5 ? "#5a4d44" : "#1c1715"} opacity={0.8} />; })}
      {/* the ore the miners can't see: a glowing vein right under every shaft, visible through the rock from frame 0 */}
      <g style={{ mixBlendMode: "screen" }}>
        {XS.map((X, i) => <ellipse key={i} cx={X} cy={ORE_Y + 10} rx={150 * (i === w ? 1 + broke : 1)} ry={110 * (i === w ? 1 + broke : 1)} fill="url(#mnGlow)" opacity={pulse * (0.75 + 0.25 * clamp((st[i].d - 0.8) / 0.2))} />)}
      </g>
      {VEIN.map(([x, dy, s, rot], k) => <Gem key={`v${k}`} x={x} y={ORE_Y + dy} s={s} ore={ore} rot={rot} />)}
      {XS.map((X, i) => CLUSTER.map(([dx, dy, s, rot], k) => <Gem key={`c${i}${k}`} x={X + dx} y={ORE_Y + dy} s={s * (i === w ? 1 + 0.25 * broke : 1)} ore={ore} rot={rot} />))}
      {/* the shafts: jagged walls from the surface down to each miner's floor; cracks glow once the floor is close to the ore */}
      {r.racers.map((_, i) => {
        const X = xOf(i), s = st[i], Fy = s.Fy, rr = rand(i * 7 + 3), noise = Array.from({ length: 24 }).map(() => (rr() - 0.5) * 14);
        const rows = Math.max(1, Math.floor((Fy - SURF) / 40));
        const left = Array.from({ length: rows }).map((_, k) => `${P(X - HALF + noise[k % 24])},${SURF + k * 40}`);
        const right = Array.from({ length: rows }).map((_, k) => `${P(X + HALF + noise[(k + 7) % 24])},${SURF + k * 40}`).reverse();
        const hole = i === w && broke > 0 ? lerp(Fy, ORE_Y - 6, broke) : Fy;
        const near = clamp((s.d - 0.84) / 0.13), c = fo.i === i ? ACCENTS[fo.accent] : mute(r.racers[i].color);
        return (
          <g key={i}>
            <polygon points={[...left, `${X - HALF + 6},${P(hole)}`, `${X - 20},${P(hole + 6)}`, `${X + 30},${P(hole - 4)}`, `${X + HALF - 4},${P(hole)}`, ...right].join(" ")} fill="url(#mnShaft)" stroke="#120f0d" strokeWidth={5} />
            <polygon points={`${X + HALF - 20},${SURF - 4} ${X + HALF - 4},${SURF - 4} ${X + 40},${P(Fy)} ${X - 70},${P(Fy)}`} fill={rgba(c, fo.i === i ? 0.13 : 0.05)} />
            <rect x={X - HALF - 14} y={SURF - 18} width={2 * HALF + 28} height={20} rx={4} fill="#5b4228" stroke="#2a1d12" strokeWidth={3} />
            <circle cx={X + HALF - 12} cy={SURF - 26} r={9} fill="#ffd27a" style={{ filter: "drop-shadow(0 0 12px rgba(255,200,110,0.9))" }} />
            {near > 0 && !(i === w && broke > 0) && [[-50, 0.9], [-8, 1.0], [36, 0.8], [62, 0.7]].map(([dx, k], m) => (
              <path key={m} d={`M ${X + dx} ${P(Fy + 2)} l ${6 - m * 3} ${P((ORE_Y - Fy - 20) * 0.45 * k)} l ${-8 + m * 4} ${P((ORE_Y - Fy - 20) * 0.55 * k)}`} stroke={`rgb(${oc})`} strokeWidth={3}
                fill="none" opacity={near * pulse} style={{ filter: `drop-shadow(0 0 6px rgb(${oc}))` }} />
            ))}
          </g>
        );
      })}
      <GoldenSpot x={xOf(w)} y={st[w].Fy} at={fin} top={SURF - 120} />
      {r.racers.map((x, i) => {
        const s = st[i], out = s.after >= 0, X = xOf(i);
        const fade = aboveHud(cam, s.top);
        if (fade <= 0.01) return null;
        const burn = x.role === "surge" && !out ? clamp((f - (fr(x.out ?? r.finish) - 150)) / 120) : 0;
        const strike = s.pick && s.pick.head !== false ? add(s.pick.g, s.pick.dir, HL) : null;
        return (
          <g key={i} opacity={fade}>
            {/* the right-edge miner is drawn mirrored (it faces and swings toward the centre), so its 2× pick never reaches past
                the scene edge, where no camera can keep it inside x 100–880 (Codex QA of PR #37, PRIDE at 9.2 s) */}
            <g transform={MIRROR(i) ? `translate(${2 * X} 0) scale(-1 1)` : undefined}>
            <Embers x={s.j.sh[0]} y={s.j.sh[1] + 50} k={burn} seed={i + 1} />
            {s.loose && <g transform={`translate(${P(s.loose.at[0])} ${P(s.loose.at[1])}) rotate(${P(s.loose.rot)})`}>
              <PickAxe p={{ g: [-HL * 0.62, 0], dir: [1, 0], head: s.loose.head && !s.loose.handle ? true : s.loose.handle && x.role !== "breaker" }} opacity={0.95} />
              {x.role === "breaker" && <PickAxe p={{ g: [-HL, 0], dir: [1, 0], head: true }} opacity={0.95} />}
            </g>}
            {x.role === "breaker" && s.loose?.handle && <line x1={X - 60} y1={s.Fy - 6} x2={X + 40} y2={s.Fy - 10} stroke="#b88a55" strokeWidth={10} strokeLinecap="round" />}
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} glow={out ? (fo.i === i ? 0.6 : 0) : x.winner && f >= fin ? 1.6 : 0.9} dim={out ? lerp(1, 0.6, s.lying) : 1} groundY={s.Fy}
              mystery={x.mystery} strain={strainOf(r, i, f)} prop={propFor(r, x)} rage={rageOf(r, i, f)} lost={out ? s.after : -1}
              chaos={{ ...chaosOf(r, i, f), trail: [0, 1], dizzy: dizzyOf(r, i, f, 10) }} />
            {s.pick && <PickAxe p={s.pick} crack={s.crack} />}
            {/* rock chips off every strike */}
            {strike && s.strikeAge < 10 && [0, 1, 2, 3, 4].map((k) => {
              const a = -Math.PI / 2 + (k - 2) * 0.5, v = 5 + k, q = s.strikeAge;
              return <rect key={k} x={P(X + 40 + Math.cos(a) * v * q)} y={P(s.Fy - 4 + Math.sin(a) * v * q + 0.35 * q * q)} width={8} height={7} fill={k % 2 ? "#7a6a5e" : "#d8cfc4"} opacity={1 - q / 10} />;
            })}
            {out && x.role === "breaker" && <Impact x={X + 70} y={s.Fy - 20} at={fr(x.out!)} size={1.3} />}
            {out && chaosKind(r, x) === "rage" && <><Shatter x={X + 70} y={s.Fy - 30} at={fr(x.out!)} kind="steel" scale={1.3} /><Shatter x={X + 30} y={s.Fy - 60} at={fr(x.out!) + 1} kind="wood" scale={1.1} dir={-1} /></>}
            {out && x.role !== "breaker" && <Smoke x={X - 10} y={s.Fy - 8} at={fr(x.out!) + 10} seed={i + 7} scale={1.1} />}
            {out && x.role !== "breaker" && <Impact x={s.j.hip[0]} y={s.Fy - 30} at={fr(x.out!) + (x.role === "surge" ? 8 : 12)} size={x.role === "surge" ? 1.4 : 0.8} />}
            {x.slip !== undefined && <Impact x={X + 40} y={s.Fy - 160} at={fr(x.slip)} size={0.9} />}
            </g>
            {(x.bubbles ?? []).map((bb, k) => {
              // one spot and one continuous hold, clear of every pill (mineBubblePlan): never under a counter, never moved per frame
              const sp = mineBubblePlan(r, i, k);
              return sp ? <Bubble key={k} x={s.j.head[0]} y={hud.top[i] - 4 + sp.dy} text={bb.text} at={fr(bb.at)} hold={sp.hold} side={sp.side} beside={sp.beside ? mineBesideOf(hud, i, sp.side) : undefined} /> : null;
            })}
          </g>
        );
      })}
      {/* the breakthrough: the floor gives way into the ore, rock flies, the ore flares */}
      {f >= fin && <>
        <Impact x={xOf(w)} y={ORE_Y - 20} at={fin} size={1.4} />
        <Smoke x={xOf(w)} y={ORE_Y - 30} at={fin} seed={41} scale={1.4} />
        {Array.from({ length: 10 }).map((_, k) => {
          const R = rand(k * 17 + 9), a = -Math.PI * (0.15 + 0.7 * R()), v = 7 + 7 * R(), q = Math.min(f - fin, 30);
          return <polygon key={k} points="0,-9 10,-3 7,8 -6,9 -10,-2" fill="#5a4d44" stroke="#241e1b" strokeWidth={2}
            transform={`translate(${P(xOf(w) + Math.cos(a) * v * q)} ${P(ORE_Y - 20 + Math.sin(a) * v * q + 0.3 * q * q)}) rotate(${P(q * 14 + k * 40)})`} opacity={1 - clamp((f - fin - 20) / 14)} />;
        })}
      </>}
      <WinBurst x={(Wj.sh[0] + Wj.hip[0]) / 2} y={(Wj.sh[1] + Wj.hip[1]) / 2} at={fin} />
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} name={x.name} value={`${pctAt(r, i, f)}%`}
          color={x.color} focus={accentOf(i)} out={st[i].after >= 0} gone={pillGone(x.out, r.finish, t)} popAge={st[i].after >= 0 ? undefined : popAgeOf((tt) => Math.floor(pctAt(r, i, tt) / 25), f)} />
      ))}
    </svg>
  );
};

export const mine: LayoutKit = {
  Scene,
  pos: posOf,
  wide: wideOf,
  world: () => WORLD,
  live: liveAt, // "RUSH LEADS" → "WILLPOWER LEADS" → "PATIENCE WINS"
  milestone: liveAt,
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)), ...r.racers.filter((x) => x.slip !== undefined).map((x) => fr(x.slip!)), fr(r.finish)],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      // a pick strike on every swing (until they stop), the leader's and the underdog's a touch louder
      const end = Math.min(x.out ?? r.finish, r.finish), rate = RATE[x.role ?? ""] ?? 1.6;
      for (let n = Math.ceil(phaseOf(x, i, 0)); ; n++) {
        let tt = (n - i * 0.29) / rate; // swing clock → real time (the underdog's clock pauses for the repair)
        if (x.slip !== undefined && tt > x.slip) tt += REPAIR;
        if (tt >= end) break;
        out.push({ name: "tap", at: fr(tt), volume: x.winner ? 0.16 : 0.1 });
      }
      if (x.out !== undefined) {
        const o = fr(x.out);
        if (x.role === "breaker") out.push({ name: "clank", at: o, volume: 0.9 }, { name: "day100-drop", at: o, volume: 0.7 }, { name: "tap", at: o + 18, volume: 0.5 });
        else out.push({ name: "day100-drop", at: o, volume: 0.75 }, { name: "clank", at: o + 6, volume: 0.45 }, { name: "crash", at: o + 12, volume: 0.6 });
        if (x.role === "surge") out.push({ name: "air-whoosh", at: o, volume: 0.5 }, { name: "clank", at: o + 26, volume: 0.55 }); // the flung pick lands
      }
      if (x.slip !== undefined) out.push({ name: "clank", at: fr(x.slip), volume: 0.6 }, { name: "sub-drop", at: fr(x.slip), volume: 0.6 }, { name: "scribble", at: fr(x.slip + 0.25), volume: 0.45 });
    });
    out.push({ name: "crash", at: fr(r.finish), volume: 0.9 }, { name: "deep-hit", at: fr(r.finish), volume: 0.9 }, { name: "chime", at: fr(r.finish) + 4, volume: 0.7 });
    return out;
  },
};
