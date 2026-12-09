import React from "react";
import { joints, standY, type Limb, type Pose } from "../viral/rig";
import { Bubble, GoldenSpot, aboveHud, HeadPill, Impact, Racer, Smoke, WinBurst, measure, pillDropY, pillLifts, pillShift, popAgeOf, toScreen, useCam, useTick, type CamState } from "./fx";
import { ACCENTS, STAGE_MID, TICK, beats, jointXs, jointYs, clamp, comeback, easeOut, focusAt, fr, lerp, rgba, slipK, smooth, winnerIndex, type RaceSpec, type Task } from "./spec";
import { COL, OFF_WHITE, PAD, PILL, PILL_H, pillWidth } from "./zones";
import type { LayoutKit, Sfx } from "./kit";

// smart-vs-hard v3 (user, 2026-12-07: "break repetition & fix physics") — four visually distinct, physically believable
// scenarios, rotated so each one comes back only after the other three (scripts/race_studio.py, r.task):
//   axe     — Grindstone vs Dull Axe: both stand at a chopping block with a dull axe, a grindstone and 5 logs. HARD swings
//             wildly (8 bouncing strikes a log); SMART sharpens first (sparks), then splits each log in 3 clean strikes.
//   wheel   — Same Stone: both lanes hold the same square stone + a hammer and chisel on the floor. HARD shoves the flat block
//             (35° lean, both hands on the face, scraping dust); SMART chisels the four corners round, then rolls the wheel.
//   bridge  — Canyon Crossing: one canyon, one pile of planks. HARD climbs down the wall, across and up the far side; SMART
//             stands each plank on its end at the edge and tips it over the gap (it lands across), lashes it, walks over.
//   rollers — Log Rollers (600 KG): both lanes start with the same block and the same 3 logs behind it. HARD pushes the block
//             on the bare floor; SMART lays 2 logs ahead and rolls the block onto them (the rollers move at half its speed).
// Zero magic spawning: every tool / log / plank is on screen from frame 0 in both lanes; only SMART picks them up.
// Props are drawn 2× the old size (0.5 s readability), the stickmen +35 % (scale 1.0), all inside x 100–880.
const S = 1.0;
const LANE = [890, 1310]; // ground y of HARD's upper lane / SMART's lower lane (stacked tasks)
const X0 = 420, X1 = 725, FIN_X = 790; // the load's centre at the start / at the finish, the FINISH line
const BLOCK = { w: 170, h: 210 }, STONE = 180, LOG_R = 28;
const LEN = { torso: 112, upper: 62, fore: 58, thigh: 80, shin: 76 };
const D = Math.PI / 180;
// the canyon (bridge)
const CLIFF = 910, FLOOR = 1300, GAP0 = 470, GAP1 = 690, PLANK = 260, PIVOT = 450, FLAG_X = 860, S_START = 420, S_END = 790, PL_T = 22;
// the axe yard
const GRIND = { x: 250, r: 56, y: 125 }, CHOP_HIP = 380, AXE_L = 110, LOG_H = 90, STUMP_H = 70;

const hardOf = (r: RaceSpec) => Math.max(0, r.racers.findIndex((x) => !x.winner));
const taskOf = (r: RaceSpec): Task => r.task ?? "rollers";
const toolAt = (r: RaceSpec) => r.tool_at ?? 4.2;
const overAt = (r: RaceSpec) => r.overtake ?? 16.6;
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const frac = (x: number) => x - Math.floor(x);
const laneOf = (r: RaceSpec, i: number) => (r.racers[i].winner ? LANE[1] : LANE[0]);

// progress 0..1. HARD: moving from frame 0, fast early and tiring (a dip at its slip). SMART: 0 while it prepares, then a
// convex curve that meets HARD exactly at r.overtake (the late, decisive pass) and reaches 1 at r.finish.
const hardP = (r: RaceSpec, t: number) =>
  0.05 + 0.85 * Math.pow(clamp(t / (r.finish + 2)), 0.85) - (taskOf(r) === "axe" ? 0 : 0.035 * slipK(r.racers[hardOf(r)], t, 0.3, 1.1));
const smartP = (r: RaceSpec, t: number) => {
  const T = toolAt(r);
  if (t <= T) return 0;
  const p = comeback(t - T, 0, overAt(r) - T, hardP(r, overAt(r)), r.finish - T, 1, 1.6);
  return clamp(p - (taskOf(r) === "axe" ? 0 : 0.03 * slipK(r.racers[winnerIndex(r)], t, 0.3, 1.0)));
};
const progress = (r: RaceSpec, i: number, t: number) => (r.racers[i].winner ? smartP(r, t) : hardP(r, t));
const loadX = (r: RaceSpec, i: number, t: number) => lerp(X0, X1, progress(r, i, t));

// ── the rig: 2-link IK in the rig's convention (0° = straight down, + = toward the facing side) ──────────────────────
type P2 = number[];
const ik = (a: P2, tgt: P2, l1: number, l2: number, facing: number, knee: boolean): Limb => {
  const dx = (tgt[0] - a[0]) * facing, dy = tgt[1] - a[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999), th = Math.atan2(dx, dy) / D;
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / D, be = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)) / D;
  return knee ? [th + al, al + be] : [th - al, al + be];
};
const shoulder = (hip: P2, torso: number, facing: number): P2 => [hip[0] + Math.sin(torso * D) * LEN.torso * S * facing, hip[1] - Math.cos(torso * D) * LEN.torso * S];
const solve = (hip: P2, torso: number, hands: P2[], feet: P2[], facing: 1 | -1 = 1, head = 0): Pose => {
  const sh = shoulder(hip, torso, facing);
  return { x: hip[0], y: hip[1], scale: S, torso, head, facing,
    armF: ik(sh, hands[0], LEN.upper * S, LEN.fore * S, facing, false), armB: ik(sh, hands[1], LEN.upper * S, LEN.fore * S, facing, false),
    legF: ik(hip, feet[0], LEN.thigh * S, LEN.shin * S, facing, true), legB: ik(hip, feet[1], LEN.thigh * S, LEN.shin * S, facing, true) };
};
// walking / jogging (amp) with optional hand targets (carrying)
const walker = (x: number, G: number, ph: number, facing: 1 | -1, hands?: P2[], amp = 1, torso = 4): Pose => {
  const hy = standY(G, S) + 4 - Math.abs(Math.sin(ph)) * 5 * amp, st = 32 * amp, lift = 16 * amp;
  const feet = [[x + facing * st * Math.sin(ph), G - Math.max(0, Math.cos(ph)) * lift], [x - facing * st * Math.sin(ph), G - Math.max(0, -Math.cos(ph)) * lift]];
  const sh = shoulder([x, hy], torso, facing);
  const hs = hands ?? [[sh[0] + facing * (14 - 34 * Math.sin(ph) * amp), sh[1] + 104], [sh[0] + facing * (14 + 34 * Math.sin(ph) * amp), sh[1] + 104]];
  return solve([x, hy], torso, hs, feet, facing, -4);
};
const crouch = (x: number, G: number, facing: 1 | -1, hand: P2, lean = 48, low = 100): Pose =>
  solve([x, G - low], lean, [hand, [hand[0] - facing * 6, hand[1] + 8]], [[x + facing * 34, G], [x - facing * 30, G]], facing, -lean * 0.5);
const kneel = (x: number, G: number, facing: 1 | -1, hands: P2[], lean = 18): Pose =>
  solve([x, G - 84], lean, hands, [[x + facing * 58, G], [x - facing * 66, G]], facing, -lean * 0.4);
// both hands planted on a load face at (face, hy); torso lean `lean`° (HARD ≈ 35°), hips low, the back leg driving
const pusher = (face: number, hy: number, G: number, lean: number, ph: number, hipH = 140, step = 14, back = 60): Pose => {
  const hipY = G - hipH * S, shY = hipY - Math.cos(lean * D) * LEN.torso * S, reach = (LEN.upper + LEN.fore) * S * 0.9;
  const dy = clamp(hy - shY, -reach * 0.8, reach * 0.8), shX = face - Math.sqrt(reach * reach - dy * dy), hipX = shX - Math.sin(lean * D) * LEN.torso * S;
  const feet = [[hipX + 24 - step * Math.sin(ph), G - Math.max(0, Math.cos(ph)) * 12], [hipX - back + step * Math.sin(ph), G - Math.max(0, -Math.cos(ph)) * 10]];
  return solve([hipX, hipY], lean, [[face, hy], [face - 3, hy + 16]], feet, 1, -lean * 0.55);
};
// a fist pump (the 0.4 s celebration): standing tall, the front fist punched up beside the head (never above it)
const pump = (x: number, G: number, v: number, facing: 1 | -1 = 1): Pose => {
  const hip = [x, standY(G, S)], sh = shoulder(hip, -3, facing);
  return solve(hip, -3, [[sh[0] + facing * lerp(30, 46, v), sh[1] - lerp(10, 66, v)], [sh[0] - facing * 26, sh[1] + 96]], [[x + facing * 30, G], [x - facing * 30, G]], facing, -12);
};

// ── axe: the swing (raise 0 = blade on the log, 1 = wound up over the shoulder at head height) ─────────────────────
const chopPose = (hipX: number, G: number, raise: number, facing: 1 | -1 = 1): Pose => {
  const k = smooth(raise), u = lerp(55, 115, k), b = lerp(5, 50, k);
  return { x: hipX, y: standY(G, S) + lerp(6, 0, k), scale: S, facing, torso: lerp(22, 2, k), head: lerp(-10, -4, k), armF: [u, b], armB: [u - 6, b + 6], legF: [24, 8], legB: [-22, 6] };
};
const axeDir = (raise: number, p: Pose) => (p.armF![0] + p.armF![1]) + lerp(15, 105, smooth(raise)); // rig degrees
const vec = (deg: number, facing: number) => [Math.sin(deg * D) * facing, Math.cos(deg * D)];
const STRIKE = (() => { const p = chopPose(CHOP_HIP, 0, 0), j = joints(p), v = vec(axeDir(0, p), 1); return [j.aF.h[0] + v[0] * AXE_L, j.aF.h[1] + v[1] * AXE_L]; })();
const BLOCK_X = STRIKE[0] - 8; // the chopping block sits where the blade lands (its log's top = the blade's height)
const LOG_TOP = -STRIKE[1]; // above the ground
// strike times (seconds) of each racer's axe: one every 1/8 log for HARD (bouncing), every 1/3 log for SMART (clean)
const strikes = new WeakMap<RaceSpec, number[][]>();
const strikesOf = (r: RaceSpec) => {
  let s = strikes.get(r);
  if (!s) {
    s = r.racers.map((x, i) => {
      const n = x.winner ? 15 : 40, out: number[] = [];
      let last = Math.floor(progress(r, i, 0) * n + 1e-9);
      for (let f = 1; f <= fr(r.finish) + 1; f++) { const c = Math.floor(progress(r, i, f / TICK) * n + 1e-9); if (c > last) { out.push(f / TICK); last = c; } }
      return out;
    });
    strikes.set(r, s);
  }
  return s;
};
// 0..1 wind-up before the next strike (0 at the impact), a small recoil after the last one, else at rest
const raiseAt = (list: number[], t: number, dur: number) => {
  const next = list.find((s) => s >= t);
  const prev = [...list].reverse().find((s) => s < t) ?? -9;
  if (next === undefined) return clamp((t - prev) / 0.12) * 0.25 * (1 - clamp((t - prev - 0.12) / 0.3));
  const span = Math.min(dur, next - prev), u = 1 - (next - t) / span;
  if (u < 0) return clamp((t - prev) / 0.12) * 0.25 * (1 - clamp((t - prev - 0.12) / 0.3));
  return u < 0.62 ? smooth(u / 0.62) : 1 - Math.pow((u - 0.62) / 0.38, 2);
};

// ── poses ────────────────────────────────────────────────────────────────────────────────────────────────────────
type Act = { pose: Pose; G: number; axe?: { grip: P2; head: P2; sharp: number }; tools?: { hammer: P2; chisel: P2; hit: number; corner: P2 } };
const k42 = (r: RaceSpec) => toolAt(r) / 4.2;
// rollers: SMART carries the 3 logs, tips the block's rear up and rolls one under it, walks round, tips the front up and rolls
// one under it (the block now sits level on 2 rollers), lays the third ahead, walks back and pushes
const ROLL = { pick: 0.3, toRear: 0.55, tipRear: 1.15, toFront: 1.75, tipFront: 2.35, lay: 2.6, back: 3.4 };
const SPOTS = [X0 - 45, X0 + 45, X0 + 165]; // rear roller, front roller, the one laid ahead (log 1, 2, 3 of the pile)
const DROP = [330, 560, X0 + 165]; // where each log is set down before it is rolled under
const PILE = [[178, 1], [150, 0], [206, 0]]; // the 3 logs behind each pusher (x, row): the top one is picked first
const pileXY = (k: number, G: number): P2 => [PILE[k][0], G - LOG_R - PILE[k][1] * LOG_R * 1.72];
// wheel: pick the tools up, carve the right corners, walk round, carve the left corners, put the tools back, roll
const WH = { pick: 0.3, toR: 0.9, carveR: 2.1, toL: 2.7, carveL: 3.9 };
const TOOLS_AT = [128, 196]; // hammer, chisel on the floor behind each stone
// bridge: plank 1 (raise, tip), back to the pile, plank 2 (raise, tip), lash the near end
const BR = { grab: 0.3, raise1: 1.3, tip1: 1.6, back: 2.1, grab2: 2.3, raise2: 3.2, tip2: 3.5 };
const plankAngle = (r: RaceSpec, k: number, t: number) => {
  const q = t / k42(r), [g, rs, tp] = k === 0 ? [BR.grab, BR.raise1, BR.tip1] : [BR.grab2, BR.raise2, BR.tip2];
  return q < g ? 0 : q < rs ? 90 * smooth((q - g) / (rs - g)) : 90 + 90 * Math.pow(clamp((q - rs) / (tp - rs)), 1.8);
};
const plankY = (k: number) => CLIFF - (k === 0 ? 2 * PL_T : PL_T);
const plankEnd = (k: number, a: number): P2 => [PIVOT - Math.cos(a * D) * PLANK, plankY(k) - Math.sin(a * D) * PLANK];
// where SMART's hands hold a rising plank: the point along it at about shoulder height, never past its end
const plankGrip = (k: number, a: number): P2 => {
  const d = Math.min(PLANK, 200 / Math.max(0.05, Math.sin(a * D)));
  return [PIVOT - Math.cos(a * D) * d, plankY(k) - Math.sin(a * D) * d];
};
// HARD's canyon route: down the near wall, across the floor, up the far wall, along the top toward the flag
const ROUTE = [FLOOR - CLIFF, GAP1 - GAP0 - 104, FLOOR - CLIFF, 140];
const deckY = (x: number, wob: number) => CLIFF - PL_T + (x > GAP0 && x < GAP1 ? (5 + wob) * Math.sin((Math.PI * (x - GAP0)) / (GAP1 - GAP0)) : 0);
const wobOf = (r: RaceSpec, t: number) => { const x = r.racers[winnerIndex(r)]; return x.slip !== undefined ? Math.sin((t - x.slip) * 22) * 14 * slipK(x, t, 0.2, 0.9) : 0; };

// a roller under the block rolls at half its speed and is left behind once the block's rear passes it; one lying ahead waits
// until the block's front reaches it (d = how far the block has moved)
const rollerX = (spot: number, d: number) => {
  const d0 = Math.max(0, spot - X0 - BLOCK.w / 2), dE = 2 * (spot - X0 + BLOCK.w / 2) - d0;
  return spot + clamp(d - d0, 0, dE - d0) / 2;
};
// SMART's block before it moves: rear tipped up (a log rolled under it), then the front (level on 2 rollers from then on)
const tipLift = (q: number) => {
  const up = (a: number, b: number) => { const u = seg(q, a, b); return u < 0.55 ? 78 * smooth(u / 0.55) : lerp(78, 2 * LOG_R, smooth((u - 0.55) / 0.45)); };
  return { rear: up(ROLL.toRear, ROLL.tipRear), front: up(ROLL.toFront, ROLL.tipFront) };
};
// the carving point on corner c (0 TR, 1 BR, 2 BL, 3 TL) of the square stone centred at X, rounded to radius rr
const cornerPt = (X: number, G: number, c: number, rr: number): P2 => {
  const sx = c === 0 || c === 1 ? 1 : -1, sy = c === 1 || c === 2 ? 1 : -1, cx = X + sx * (STONE / 2 - rr), cy = G - STONE / 2 + sy * (STONE / 2 - rr);
  return [cx + sx * rr * 0.707, cy + sy * rr * 0.707];
};
const radii = (r: RaceSpec, t: number) => { // TR, BR, BL, TL of SMART's stone
  const q = t / k42(r), right = seg(q, WH.toR, WH.carveR), left = seg(q, WH.toL, WH.carveL);
  return [90 * seg(right, 0, 0.5), 90 * seg(right, 0.5, 1), 90 * seg(left, 0.5, 1), 90 * seg(left, 0, 0.5)];
};

const act = (r: RaceSpec, i: number, t: number): Act => {
  const x = r.racers[i], task = taskOf(r), G = laneOf(r, i), T = toolAt(r), q = t / k42(r), fin = r.finish;
  const slip = slipK(x, t, 0.3, 0.9);
  if (!x.winner) {
    // ── HARD ──
    if (task === "bridge") {
      // % = the share of the route: down the wall (p 0 → 0.3), the rock-strewn floor (→ 0.6, where it slips), the slow climb up
      // the far wall (→ 0.92) — so SMART walks over the bridge above HARD's head at the overtake, never through it
      const p = hardP(r, t), s = p < 0.3 ? (p / 0.3) * ROUTE[0] : p < 0.6 ? ROUTE[0] + ((p - 0.3) / 0.3) * ROUTE[1] : p < 0.92 ? ROUTE[0] + ROUTE[1] + ((p - 0.6) / 0.32) * ROUTE[2] : ROUTE[0] + ROUTE[1] + ROUTE[2] + ((p - 0.92) / 0.08) * ROUTE[3];
      const ph = s / 26;
      const [a, b, c] = [ROUTE[0], ROUTE[0] + ROUTE[1], ROUTE[0] + ROUTE[1] + ROUTE[2]];
      const climb = (wall: number, hipY: number, f: 1 | -1): Pose =>
        solve([wall - f * 52, hipY], 2, [[wall - f * 3, hipY - 150 + 22 * Math.sin(ph)], [wall - f * 3, hipY - 126 - 22 * Math.sin(ph)]],
          [[wall - f * 4, hipY + 96 - 16 * Math.sin(ph)], [wall - f * 4, hipY + 120 + 16 * Math.sin(ph)]], f, -6);
      if (s < a) return { pose: climb(GAP0, CLIFF - 152 + s, -1), G: FLOOR };
      if (s < b) {
        const base = walker(GAP0 + 52 + (s - a), FLOOR, ph, 1, undefined, 1, 8);
        if (slip > 0.01) return { pose: { ...base, torso: lerp(8, 48, slip), head: lerp(-4, -30, slip), armF: [lerp(20, 120, slip), 20], armB: [lerp(-20, 90, slip), 30], y: base.y + 34 * slip }, G: FLOOR };
        return { pose: base, G: FLOOR };
      }
      if (s < c) {
        // Codex QA of #40 @ 3ad3d01 (14.0 s): while SMART's feet pass over the far lip, HARD's hands and head stay under the deck
        // (they wait a beat below it), so the two never touch at the bridge lip
        const hipY = FLOOR - 152 - (s - b), sx = t >= T ? lerp(S_START, S_END, smartP(r, t)) : S_START;
        const k = clamp(1 - (Math.abs(sx - (GAP1 - 30)) - 90) / 60);
        return { pose: climb(GAP1, lerp(hipY, Math.max(hipY, CLIFF + 210), k), 1), G: FLOOR };
      }
      const hx = lerp(GAP1 - 52, 700, clamp((s - c) / ROUTE[3]));
      return { pose: walker(hx, CLIFF, t >= fin + 0.15 ? 0 : ph, 1, undefined, t >= fin + 0.15 ? 0 : 1), G: CLIFF };
    }
    if (task === "axe") {
      const raise = t >= fin + 0.15 ? 0.15 : raiseAt(strikesOf(r)[i], t, 0.42), p = chopPose(CHOP_HIP, G, raise);
      if (slip > 0.01) { // the dull blade bounces off: the axe flies up and HARD staggers back
        p.torso = lerp(p.torso!, -18, slip); p.x -= 22 * slip; p.armF = [lerp(p.armF![0], 150, slip), lerp(p.armF![1], 40, slip)]; p.armB = [lerp(p.armB![0], 140, slip), 40];
      }
      const j = joints(p), v = vec(axeDir(raise, p) + 40 * slip, 1);
      return { pose: p, G, axe: { grip: j.aF.h, head: [j.aF.h[0] + v[0] * AXE_L, j.aF.h[1] + v[1] * AXE_L], sharp: 0 } };
    }
    // wheel / rollers: shove the load on the bare floor — 35° lean, both hands planted on the face, the back leg driving
    const X = loadX(r, i, t), face = X - (task === "wheel" ? STONE / 2 : BLOCK.w / 2) - 4, hy = G - (task === "wheel" ? 140 : 150);
    // the slip: both feet slide back along the floor, the hips drop, the hands stay on the face (never a kick)
    const after = t >= fin + 0.15, lean = after ? 22 : 35 + 3 * Math.sin(t * 6) + 14 * slip;
    return { pose: pusher(face, hy, G, lean, after || slip > 0.3 ? 0 : t * 7.5, 140 - 36 * slip, 14, 60 + 46 * slip), G };
  }
  // ── SMART ──
  const won = t >= fin ? smooth((t - fin) / 0.25) : 0;
  if (task === "rollers") {
    if (t < T) {
      const carry = (hx: number, f: 1 | -1) => { const sh = shoulder([hx, standY(G, S)], 4, f), h = [sh[0] + f * 52, sh[1] + 30]; return [h, [h[0] - f * 8, h[1] + 8]]; };
      const L = X0 - BLOCK.w / 2, Rt = X0 + BLOCK.w / 2, lf = tipLift(q);
      if (q < ROLL.pick) return { pose: crouch(250, G, -1, [180, G - 80 - 40 * seg(q, 0.12, ROLL.pick)]), G };
      if (q < ROLL.toRear) { const hx = lerp(250, 236, seg(q, ROLL.pick, ROLL.toRear)); return { pose: walker(hx, G, t * 8, 1, carry(hx, 1), 0.6), G }; }
      if (q < ROLL.tipRear) return { pose: crouch(236, G, 1, [L - 4, G - lf.rear - 18], 40, 110), G }; // lifts the rear edge, rolls log 1 under
      if (q < ROLL.toFront) { const hx = lerp(236, 640, seg(q, ROLL.tipRear, ROLL.toFront)); return { pose: walker(hx, G, hx / 24, 1, carry(hx, 1), 1.2), G }; }
      if (q < ROLL.tipFront) return { pose: crouch(612, G, -1, [Rt + 4, G - lf.front - 18], 40, 110), G }; // lifts the front edge, rolls log 2 under
      if (q < ROLL.lay) { const v = Math.sin(Math.PI * seg(q, ROLL.tipFront, ROLL.lay)); return { pose: crouch(650, G, -1, [SPOTS[2] + 10, lerp(G - 120, G - 40, v)], lerp(20, 50, v), lerp(140, 100, v)), G }; }
      const face = L - 4, brace = pusher(face, G - 2 * LOG_R - 150, G, 14, 0, 150);
      if (q < ROLL.back) { const hx = lerp(650, brace.x, seg(q, ROLL.lay, ROLL.back)); return { pose: walker(hx, G, hx / 24, -1, undefined, 1.2), G }; }
      return { pose: pusher(face, G - 2 * LOG_R - 150, G, lerp(14, 26, seg(q, ROLL.back, 4.2)), 0, 150), G };
    }
    const X = loadX(r, i, t);
    if (won > 0) return { pose: pump(X - BLOCK.w / 2 - 70, G, won), G };
    return { pose: pusher(X - BLOCK.w / 2 - 4, G - 2 * LOG_R - 150, G, 16 + 8 * slip, (X - X0) / 20, 150), G };
  }
  if (task === "wheel") {
    if (t < T) {
      const hand = (hx: number, f: 1 | -1) => { const sh = shoulder([hx, standY(G, S)], 4, f); return [[sh[0] + f * 40, sh[1] + 60], [sh[0] + f * 30, sh[1] + 70]]; };
      if (q < WH.pick) return { pose: crouch(240, G, -1, [168, G - 16 - 60 * seg(q, 0.15, WH.pick)]), G };
      if (q < WH.toR) { const hx = lerp(240, 600, seg(q, WH.pick, WH.toR)); return { pose: walker(hx, G, hx / 24, 1, hand(hx, 1), 1.2), G }; }
      const carving = (hx: number, f: 1 | -1, q0: number, q1: number, corners: [number, number]): Act => {
        const u = seg(q, q0, q1), c = u < 0.5 ? corners[0] : corners[1], rr = radii(r, t)[c];
        const sw = frac(t / 0.3), hit = sw < 0.12 ? 1 - sw / 0.12 : 0, pt = cornerPt(X0, G, c, rr);
        const low = c === 1 || c === 2, hip = [hx - (low ? f * 34 : 0), G - (low ? 70 : 84)], lean = low ? 58 : 18;
        const chisel = [pt[0] - f * 10, pt[1] + (low ? -8 : -14)], hammer = [chisel[0] - f * (18 + 26 * (1 - hit)), chisel[1] - 30 - 50 * Math.sin(Math.PI * sw)];
        return { pose: solve(hip, lean, [hammer, chisel], [[hip[0] + f * 58, G], [hip[0] - f * 66, G]], f, -lean * 0.4), G, tools: { hammer, chisel, hit, corner: pt } };
      };
      if (q < WH.carveR) return carving(590, -1, WH.toR, WH.carveR, [0, 1]);
      if (q < WH.toL) { const hx = lerp(600, 250, seg(q, WH.carveR, WH.toL)); return { pose: walker(hx, G, hx / 24, -1, hand(hx, -1), 1.2), G }; }
      if (q < WH.carveL) return carving(250, 1, WH.toL, WH.carveL, [3, 2]);
      const v = seg(q, WH.carveL, 4.2); // the tools go back down where they were, then both hands on the wheel
      return { pose: crouch(lerp(240, 210, v), G, 1, [lerp(176, X0 - 78, v), lerp(G - 20, G - 135, v)], lerp(48, 20, v), lerp(100, 150, v)), G };
    }
    const X = loadX(r, i, t);
    if (won > 0) return { pose: pump(X - 160, G, won), G };
    return { pose: pusher(X - 78, G - 135, G, 14 + 10 * slip, (X - X0) / 20, 150), G };
  }
  if (task === "axe") {
    const head0 = [GRIND.x + GRIND.r * 0.62, G - GRIND.y - GRIND.r * 0.78];
    if (t < T) { // sharpening: blade on the turning stone, the front foot pumping the treadle
      const rub = Math.sin(t * 9) * 6, head = [head0[0] + rub * 0.4, head0[1] - rub * 0.3], grip = [head[0] + 70, head[1] - 12];
      const hip = [CHOP_HIP + 40, standY(G, S) + 8], pumpY = Math.max(0, Math.sin(t * 7)) * 14;
      const pose = solve(hip, 30, [grip, [grip[0] + 22, grip[1] + 4]], [[hip[0] - 58, G - pumpY], [hip[0] + 30, G]], -1, -12);
      return { pose, G, axe: { grip, head, sharp: seg(t, 0.3, T) } };
    }
    if (won > 0) { const p = pump(CHOP_HIP, G, won), j = joints(p); return { pose: p, G, axe: { grip: j.aB.h, head: [j.aB.h[0] - 20, j.aB.h[1] + AXE_L], sharp: 1 } }; }
    const walk = seg(t, T, T + 0.5), raise = walk < 1 ? 0.2 : raiseAt(strikesOf(r)[i], t, 0.5);
    let p = walk < 1 ? walker(lerp(CHOP_HIP + 40, CHOP_HIP, walk), G, t * 8, 1, undefined, 0.6) : chopPose(CHOP_HIP, G, raise);
    if (slip > 0.01) { p = chopPose(CHOP_HIP, G, 0.05); p.torso = lerp(22, -14, slip); p.x -= 16 * slip; } // stuck: yanking the handle back
    const j = joints(p), v = vec(walk < 1 ? 160 : axeDir(raise, p), 1);
    const head = slip > 0.01 ? [STRIKE[0], G + STRIKE[1]] : [j.aF.h[0] + v[0] * AXE_L, j.aF.h[1] + v[1] * AXE_L];
    return { pose: p, G, axe: { grip: j.aF.h, head, sharp: 1 } };
  }
  // bridge
  if (t < T) {
    const a1 = plankAngle(r, 0, t), a2 = plankAngle(r, 1, t);
    const raising = (k: number, a: number): Act => { const g = plankGrip(k, a), hx = Math.min(PIVOT - 44, g[0] - 70); return { pose: solve([hx, standY(CLIFF, S) + 6], 12, [g, [g[0] - 6, g[1] + 14]], [[hx + 30, CLIFF], [hx - 34, CLIFF]], 1, -14), G: CLIFF }; };
    if (q < BR.grab) return { pose: crouch(250, CLIFF, -1, [PIVOT - PLANK + 8, CLIFF - 40 - 30 * seg(q, 0.1, BR.grab)]), G: CLIFF };
    if (q < BR.tip1) return raising(0, Math.min(a1, 92));
    if (q < BR.back) { const hx = lerp(PIVOT - 44, 250, seg(q, BR.tip1, BR.back)); return { pose: walker(hx, CLIFF, hx / 24, -1), G: CLIFF }; }
    if (q < BR.grab2) return { pose: crouch(250, CLIFF, -1, [PIVOT - PLANK + 8, CLIFF - 24 - 40 * seg(q, BR.back, BR.grab2)]), G: CLIFF };
    if (q < BR.tip2) return raising(1, Math.min(a2, 92));
    const tie = Math.sin(t * 10) * 10; // lashing the planks' near end with the rope
    // kneeling a step back from the lip, so the front knee / foot stays clear of HARD's hands on the edge (Codex QA of #40 @ 3ad3d01)
    return { pose: kneel(S_START - 36, CLIFF, 1, [[PIVOT + 4, CLIFF - 40 + tie], [PIVOT - 6, CLIFF - 30 - tie]], 34), G: CLIFF };
  }
  const hx = lerp(S_START, S_END, smartP(r, t)), Gd = deckY(hx, wobOf(r, t));
  if (won > 0) return { pose: pump(hx, CLIFF, won), G: CLIFF };
  if (slip > 0.01) { const sh = shoulder([hx, Gd - 120], 6, 1); return { pose: solve([hx, Gd - 120 + 10 * slip], 6, [[sh[0] + 90, sh[1] + 10], [sh[0] - 80, sh[1] + 14]], [[hx + 44, Gd], [hx - 44, Gd]], 1, -8), G: Gd }; }
  return { pose: walker(hx, Gd, (hx - S_START) / 22, 1, undefined, 0.9), G: Gd };
};

const valueOf = (r: RaceSpec, i: number, t: number) =>
  taskOf(r) === "axe" ? `${Math.min(5, Math.floor(progress(r, i, t) * 5 + 1e-9))}/5` : `${Math.round(progress(r, i, t) * 100)}%`;
const pillIn = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i], s = act(r, i, t), j = joints(s.pose);
  const top = Math.min(j.head[1] - 22 * j.s - 2, j.aF.h[1] - 10, j.aB.h[1] - 10); // the pill rides PILL.above (75 px) over the highest limb
  const prio = focusAt(r, t * TICK).i === i ? 3 : 2;
  return { x: j.head[0], headTop: top, feetY: s.G + 4, w: pillWidth(x.name, valueOf(r, i, t), measure), prio };
};
// the smart-vs-hard HUD at tick f with the real camera, pure so tests read what renders (Codex local QA of #40, Dec 9):
// - every pill rides a head anchor dropped just enough to stay inside Zone B (pillDropY), so a racer still in frame keeps a
//   readable counter below the header while the camera pushes in on the other one (SMART WORK at 8.85–9.58 s); a dropped
//   pill steps beside its own body too, its leader on the body
// - a pill that would cross the OTHER stickman's drawn body takes its own track beside that body — left of it, or right when
//   the left side has no room inside the column — with its leader line still on its own racer (HARD WORK over SMART WORK's
//   legs / torso at 13.4 / 15 / 16 s)
// - a speech bubble opens on the side away from the other racer (HOW?! covered the winner's torso at 18.5–19.2 s)
const BODY_PAD = 14; // drawn stroke + rim glow around the joints (scene px)
export const bodyBox = (r: RaceSpec, i: number, t: number) => {
  const j = joints(act(r, i, t).pose), xs = jointXs(j), ys = jointYs(j), hr = 22 * j.s;
  return { l: Math.min(...xs, j.head[0] - hr) - BODY_PAD, r: Math.max(...xs, j.head[0] + hr) + BODY_PAD, t: Math.min(...ys, j.head[1] - hr) - BODY_PAD, b: Math.max(...ys) + BODY_PAD };
};
// the drawn x span of stickman i between scene y0 and y1 (its limbs, torso and head, stroke + rim included), or null when no
// part of it is in that band — what a pill at that height must keep clear of
export const bodySpan = (r: RaceSpec, i: number, t: number, y0: number, y1: number, pad = BODY_PAD): [number, number] | null => {
  const j = joints(act(r, i, t).pose), hr = 22 * j.s;
  const segs: number[][][] = [[j.sh, j.hip], [j.sh, j.aF.e], [j.aF.e, j.aF.h], [j.sh, j.aB.e], [j.aB.e, j.aB.h], [j.hip, j.lF.k], [j.lF.k, j.lF.ft], [j.hip, j.lB.k], [j.lB.k, j.lB.ft]];
  let l = Infinity, rr = -Infinity;
  for (const [a, b] of segs) {
    const lo = Math.min(a[1], b[1]) - pad, hi = Math.max(a[1], b[1]) + pad;
    if (hi < y0 || lo > y1) continue;
    const dy = b[1] - a[1], u0 = dy === 0 ? 0 : clamp((y0 - pad - a[1]) / dy), u1 = dy === 0 ? 1 : clamp((y1 + pad - a[1]) / dy);
    for (const u of [u0, u1]) { const x = a[0] + (b[0] - a[0]) * u; l = Math.min(l, x - pad); rr = Math.max(rr, x + pad); }
  }
  if (j.head[1] + hr + pad >= y0 && j.head[1] - hr - pad <= y1) { l = Math.min(l, j.head[0] - hr - pad); rr = Math.max(rr, j.head[0] + hr + pad); }
  return l <= rr ? [l, rr] : null;
};
export const lvHud = (r: RaceSpec, f: number, cam: CamState) => {
  const t = f / TICK;
  const pillsAt = (tt: number) => r.racers.map((_, i) => {
    const p = pillIn(r, i, tt / TICK);
    return { ...p, tip: p.headTop, headTop: p.headTop + pillDropY(cam, p.headTop, 400) };
  });
  const pills = pillsAt(f), lift = pillLifts(pillsAt, f, cam), bodies = r.racers.map((_, i) => bodyBox(r, i, t)), gap = PAD / cam.z;
  const shift = pills.map((p, i) => {
    const y = p.headTop - PILL.above - PILL_H - lift[i], cx = p.x + pillShift(cam, p.x, p.w);
    const inCol = (c: number) => toScreen(cam, c - p.w / 2, 0).x >= COL.left && toScreen(cam, c + p.w / 2, 0).x <= COL.right;
    let c = cx;
    // its own body counts too once the pill has been dropped onto it (SMART WORK's torso at 8.85–9.58 s in the push-in)
    const spans = r.racers.map((_, m) => (m === i && p.headTop === p.tip ? null : bodySpan(r, m, t, y - gap, y + PILL_H + gap)));
    for (let pass = 0; pass < 2; pass++) {
      const other = spans.find((sp) => sp && c - p.w / 2 < sp[1] + gap && sp[0] - gap < c + p.w / 2);
      if (!other) break;
      const left = other[0] - gap - p.w / 2, right = other[1] + gap + p.w / 2;
      if (inCol(left)) c = left;
      else if (inCol(right)) c = right;
      else {
        // no side has full room: the column edge on the side that leaves the least overlap (the 20 px gap gives way first)
        const lo = cam.x + (COL.left + 1 - 540) / cam.z + p.w / 2, hi = cam.x + (COL.right - 1 - 540) / cam.z - p.w / 2;
        c = other[1] + gap - (hi - p.w / 2) < lo + p.w / 2 - (other[0] - gap) ? hi : lo;
        break;
      }
    }
    return c - cx;
  });
  // the leader line (pill edge -> 10 px above its racer's anchor) is drawn only where it crosses no other racer's drawn body;
  // where it would (HARD's relocated pill over SMART's legs at 4.0 / 15.0 s) the pill keeps its colour ring and no pointer
  const leader = pills.map((p, i) => {
    const y = p.headTop - PILL.above - PILL_H - lift[i], cx = p.x + pillShift(cam, p.x, p.w) + shift[i];
    const a = [cx, y + PILL_H], b = [p.x, p.headTop - 10];
    return !r.racers.some((_, m) => m !== i && [...Array(13).keys()].some((k) => {
      const u = k / 12, yy = a[1] + (b[1] - a[1]) * u, xx = a[0] + (b[0] - a[0]) * u, sp = bodySpan(r, m, t, yy - 2, yy + 2, 10);
      return !!sp && xx > sp[0] && xx < sp[1];
    }));
  });
  const bubbles = r.racers.map((_, i) => {
    const j = joints(act(r, i, t).pose), o = r.racers.findIndex((_, m) => m !== i);
    const side: 1 | -1 = o >= 0 && joints(act(r, o, t).pose).head[0] > j.head[0] ? -1 : 1;
    return { x: j.head[0] + side * 20, y: j.head[1] - 6, side };
  });
  return { pills, lift, shift, leader, bodies, bubbles };
};
const liveAt = (r: RaceSpec, f: number) => {
  const t = f / TICK, h = hardOf(r), w = winnerIndex(r);
  if (t >= r.finish) return `${r.racers[w].name} WINS`;
  return `${r.racers[t >= overAt(r) ? w : h].name} LEADS`;
};

// ── props (2× the old size) ──────────────────────────────────────────────────────────────────────────────────────
const KgText: React.FC<{ x: number; y: number; kg: number; size?: number }> = ({ x, y, kg, size = 34 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={size} fill={OFF_WHITE} stroke="rgba(0,0,0,0.6)" strokeWidth={2} paintOrder="stroke">{`${kg} KG`}</text>
);
const LogEnd: React.FC<{ x: number; y: number; r?: number; a?: number }> = ({ x, y, r = LOG_R, a = 0 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#8a5a30" stroke="#3b2612" strokeWidth={4} />
    <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#5a3a1f" strokeWidth={3} />
    <circle cx={x} cy={y} r={r * 0.26} fill="#c08a52" />
    <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.9} y2={y + Math.sin(a) * r * 0.9} stroke="#3b2612" strokeWidth={3.5} />
  </g>
);
const Dust: React.FC<{ x: number; y: number; f: number; k?: number; dir?: number }> = ({ x, y, f, k = 1, dir = -1 }) => (
  <g opacity={k}>{Array.from({ length: 4 }).map((_, n) => { const ph = ((f + n * 6) % 24) / 24; return <circle key={n} cx={x + dir * ph * 60} cy={y - 6 - ph * 22} r={9 + ph * 18} fill="rgba(170,160,140,0.35)" opacity={1 - ph} />; })}</g>
);
// an axe from the grip to the head; `sharp` 0 = a dull grey, nicked edge → 1 = bright steel with a glint
const Axe: React.FC<{ grip: P2; head: P2; sharp: number; f: number }> = ({ grip, head, sharp, f }) => {
  const dx = head[0] - grip[0], dy = head[1] - grip[1], L = Math.hypot(dx, dy) || 1, v = [dx / L, dy / L], n = [-v[1], v[0]];
  const end = [grip[0] - v[0] * 22, grip[1] - v[1] * 22], s = 1.1;
  const pt = (a: number, b: number) => [head[0] + n[0] * a * s + v[0] * b * s, head[1] + n[1] * a * s + v[1] * b * s];
  const [a, b, c, d] = [pt(-12, 14), pt(-12, -14), pt(40, 22), pt(40, -22)];
  const edge = sharp > 0.5 ? `rgb(${Math.round(lerp(150, 236, sharp))},${Math.round(lerp(156, 246, sharp))},${Math.round(lerp(166, 255, sharp))})` : "#7d828c";
  const g = 0.5 + 0.4 * Math.sin(f / 8);
  return (
    <g>
      <line x1={end[0]} y1={end[1]} x2={head[0] + v[0] * 10} y2={head[1] + v[1] * 10} stroke="#b0844e" strokeWidth={10} strokeLinecap="round" />
      <polygon points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${d[0]},${d[1]} ${c[0]},${c[1]}`} fill="#4a4f59" stroke="#22252b" strokeWidth={3} strokeLinejoin="round" />
      <line x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} stroke={edge} strokeWidth={7} strokeLinecap="round" style={sharp > 0.7 ? { filter: `drop-shadow(0 0 8px rgba(${ACCENTS.cyan},${(0.8 * sharp).toFixed(2)}))` } : undefined} />
      {sharp < 0.4 && [0.25, 0.6].map((u) => <circle key={u} cx={lerp(c[0], d[0], u)} cy={lerp(c[1], d[1], u)} r={4} fill="#2c2f36" />)}
      {sharp > 0.8 && <circle cx={lerp(c[0], d[0], g)} cy={lerp(c[1], d[1], g)} r={5} fill="#fff" opacity={0.8} />}
    </g>
  );
};
const Grindstone: React.FC<{ G: number; spin: number; sparks: P2 | null; f: number }> = ({ G, spin, sparks, f }) => {
  const cx = GRIND.x, cy = G - GRIND.y, R = GRIND.r;
  return (
    <g>
      <path d={`M ${cx - 62} ${G} L ${cx - 8} ${cy} L ${cx + 8} ${cy} L ${cx + 62} ${G}`} fill="none" stroke="#6b4a2a" strokeWidth={10} strokeLinejoin="round" />
      <line x1={cx + 20} y1={G - 8} x2={cx + 100} y2={G - 24} stroke="#6b4a2a" strokeWidth={8} strokeLinecap="round" />
      <rect x={cx - 46} y={G - 40} width={92} height={22} rx={6} fill="#3a4250" stroke="#20242c" strokeWidth={3} />
      <circle cx={cx} cy={cy} r={R} fill="#8f8a80" stroke="#4d4a44" strokeWidth={5} />
      <circle cx={cx} cy={cy} r={R - 12} fill="none" stroke="#a8a294" strokeWidth={3} />
      {[0, 1, 2].map((k) => { const a = spin + (k * Math.PI * 2) / 3; return <line key={k} x1={cx} y1={cy} x2={cx + Math.cos(a) * (R - 8)} y2={cy + Math.sin(a) * (R - 8)} stroke="#6f6a61" strokeWidth={5} />; })}
      <circle cx={cx} cy={cy} r={9} fill="#2a2c31" />
      {sparks && Array.from({ length: 9 }).map((_, k) => {
        const ph = ((f * 1.7 + k * 2.3) % 12) / 12, a = Math.PI * (0.62 + (0.25 * ((k * 37) % 10)) / 10), v = 30 + 70 * ph;
        return <line key={k} x1={sparks[0] + Math.cos(a) * v} y1={sparks[1] + Math.sin(a) * v * 0.6 + 30 * ph * ph} x2={sparks[0] + Math.cos(a) * (v + 16)} y2={sparks[1] + Math.sin(a) * (v + 16) * 0.6 + 30 * ph * ph}
          stroke={k % 3 ? "#ffcf6a" : "#fff"} strokeWidth={4} strokeLinecap="round" opacity={1 - ph} />;
      })}
    </g>
  );
};
const Hammer: React.FC<{ at: P2; ang: number }> = ({ at, ang }) => (
  <g transform={`rotate(${ang} ${at[0]} ${at[1]})`}>
    <line x1={at[0]} y1={at[1] + 22} x2={at[0]} y2={at[1] - 52} stroke="#b0844e" strokeWidth={9} strokeLinecap="round" />
    <rect x={at[0] - 24} y={at[1] - 70} width={48} height={24} rx={4} fill="#9aa1ad" stroke="#3a3d44" strokeWidth={3} />
  </g>
);
const Chisel: React.FC<{ at: P2; ang: number }> = ({ at, ang }) => (
  <g transform={`rotate(${ang} ${at[0]} ${at[1]})`}>
    <rect x={at[0] - 7} y={at[1] - 66} width={14} height={36} rx={3} fill="#b0844e" stroke="#4a2f16" strokeWidth={2} />
    <polygon points={`${at[0] - 6},${at[1] - 30} ${at[0] + 6},${at[1] - 30} ${at[0] + 3},${at[1]} ${at[0] - 3},${at[1]}`} fill="#c9d0da" stroke="#3a3d44" strokeWidth={2} />
  </g>
);
const rrect = (x: number, y: number, w: number, h: number, [tr, br, bl, tl]: number[]) =>
  `M ${x + tl} ${y} H ${x + w - tr} A ${tr} ${tr} 0 0 1 ${x + w} ${y + tr} V ${y + h - br} A ${br} ${br} 0 0 1 ${x + w - br} ${y + h} H ${x + bl} A ${bl} ${bl} 0 0 1 ${x} ${y + h - bl} V ${y + tl} A ${tl} ${tl} 0 0 1 ${x + tl} ${y} Z`;
const Chips: React.FC<{ at: P2; f: number; on: number; dir: number }> = ({ at, f, on, dir }) =>
  on <= 0 ? null : (
    <g>{Array.from({ length: 6 }).map((_, k) => {
      const a = -Math.PI * (0.15 + 0.12 * k), v = 18 + 30 * (1 - on) + 6 * k, x = at[0] + dir * Math.cos(a) * v, y = at[1] + Math.sin(a) * v + 20 * (1 - on) * (1 - on);
      return <rect key={k} x={x} y={y} width={9} height={7} fill="#c9c3b6" transform={`rotate(${(f * 13 + k * 50) % 360} ${x} ${y})`} opacity={on} />;
    })}</g>
  );

// the backdrop for the stacked lanes: a quarry yard's stone-block wall, HARD on a raised deck, SMART on the yard floor
const WALL = Array.from({ length: 22 }).flatMap((_, row) => {
  const y = -10 + row * 64, off = row % 2 ? -75 : 0;
  return Array.from({ length: 9 }).map((__, c) => ({ x: off + c * 150, y, w: 150, h: 64, fill: ["#1d222c", "#222835", "#1a1e27"][(row * 7 + c * 3) % 3] }));
}).filter((b) => b.y < LANE[1]);
const Yard: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={LANE[1]} fill="url(#lvSky)" />
    {WALL.map((b, k) => <rect key={k} x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill={b.fill} stroke="#3a4152" strokeWidth={3} />)}
    {WALL.filter((_, k) => k % 3 === 0).map((b, k) => <path key={`c${k}`} d={`M ${b.x + b.w * 0.3} ${b.y + 8} l 14 ${b.h * 0.4} l -6 ${b.h * 0.35}`} fill="none" stroke="#151922" strokeWidth={2.5} />)}
    <polygon points={`470,${LANE[0] - 360} 530,${LANE[0] - 360} 780,${LANE[0]} 220,${LANE[0]}`} fill="rgba(255,150,90,0.06)" />
    <polygon points={`470,${LANE[1] - 360} 530,${LANE[1] - 360} 780,${LANE[1]} 220,${LANE[1]}`} fill="rgba(90,200,255,0.06)" />
    <rect x={0} y={LANE[0]} width={1080} height={28} fill="url(#lvDeck)" stroke="#20232a" strokeWidth={2} />
    {[60, 300, 540, 780, 1020].map((x) => <line key={x} x1={x} y1={LANE[0] + 28} x2={x} y2={LANE[1] - 70} stroke="#262a33" strokeWidth={10} />)}
    <rect x={0} y={LANE[1]} width={1080} height={1920 - LANE[1]} fill="url(#lvFloor)" />
    <line x1={0} y1={LANE[1]} x2={1080} y2={LANE[1]} stroke="#62666f" strokeWidth={3} />
    {[1340, 1390, 1460, 1550, 1670, 1820].map((y) => <line key={y} x1={0} y1={y} x2={1080} y2={y} stroke="#30343d" strokeWidth={3} />)}
  </g>
);
const FinishLine: React.FC<{ won: number }> = ({ won }) => {
  const top = 450, g = `rgb(${ACCENTS.gold})`, cam = useCam();
  return (
    <g>
      <rect x={FIN_X - 9} y={top + 56} width={18} height={LANE[1] - top - 56} fill="url(#lvChecker)" opacity={0.9} />
      {won > 0 && <rect x={FIN_X - 9} y={top + 56} width={18} height={LANE[1] - top - 56} fill={rgba(ACCENTS.gold, 0.6 * won)} />}
      <g opacity={aboveHud(cam, top)}>{/* the banner fades out before a push-in can lift it under the header */}
      <rect x={FIN_X - 76} y={top} width={152} height={46} rx={8} fill="#11141b" stroke={won > 0 ? g : "rgba(244,244,246,0.75)"} strokeWidth={3} />
      <text x={FIN_X} y={top + 32} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={26} letterSpacing={3} fill={won > 0 ? g : OFF_WHITE}>FINISH</text>
      </g>
    </g>
  );
};

// ── per-task lanes (back = behind the racer, front = in its hands) ─────────────────────────────────────────────────
type LaneProps = { r: RaceSpec; i: number; t: number; f: number; a: Act; front: boolean };
const RollersLane: React.FC<LaneProps> = ({ r, i, t, f, a, front }) => {
  const G = laneOf(r, i), smart = !!r.racers[i].winner, X = loadX(r, i, t), d = X - X0, kg = r.load ?? 600, q = t / k42(r), T = toolAt(r);
  const lf = smart ? (t >= T ? { front: 2 * LOG_R, rear: 2 * LOG_R } : tipLift(q)) : { front: 0, rear: 0 }, L = X - BLOCK.w / 2, ang = Math.atan2(lf.front - lf.rear, BLOCK.w) / D;
  const jolt = smart ? slipK(r.racers[i], t, 0.2, 0.6) : 0;
  // SMART's 3 logs: carried together, then set down (rear, front, ahead) and rolled under; HARD's 3 never move
  const jj = joints(a.pose), held = [jj.aF.h[0] + 6 * (a.pose.facing ?? 1), jj.aF.h[1] - LOG_R + 2];
  const setAt = [ROLL.toRear + 0.08, ROLL.toFront + 0.08, ROLL.tipFront + 0.1];
  const underAt = [[ROLL.toRear + 0.1, ROLL.tipRear - 0.25], [ROLL.toFront + 0.1, ROLL.tipFront - 0.25], [9, 9]];
  const logs = [0, 1, 2].map((n) => {
    if (!smart || q < ROLL.pick * 0.4) return { xy: pileXY(n, G), a: 0, carried: false };
    if (t >= T) { const x = rollerX(SPOTS[n], d); return { xy: [x, G - LOG_R], a: (x - SPOTS[n]) / LOG_R, carried: false }; }
    if (q >= setAt[n]) { const u = smooth(seg(q, underAt[n][0], underAt[n][1])), x = lerp(DROP[n], SPOTS[n], u); return { xy: [x, G - LOG_R], a: (x - DROP[n]) / LOG_R, carried: false }; }
    const m = seg(q, ROLL.pick * 0.4, ROLL.pick), stack = n - setAt.filter((s0) => q >= s0).length; // the logs still held stack up in the arms
    const hh = [held[0], held[1] - stack * (2 * LOG_R - 6) + (n === 0 ? 0 : 0)];
    return { xy: [lerp(pileXY(n, G)[0], hh[0], m), lerp(pileXY(n, G)[1], hh[1], m)], a: 0, carried: true };
  });
  if (front) return <g>{logs.filter((l) => l.carried).map((l, n) => <LogEnd key={n} x={l.xy[0]} y={l.xy[1]} a={l.a} />)}</g>;
  return (
    <g>
      {logs.filter((l) => !l.carried).map((l, n) => <LogEnd key={n} x={l.xy[0]} y={l.xy[1]} a={l.a} />)}
      {!smart && t < r.finish + 1 && <Dust x={L + BLOCK.w + 6} y={G} f={f} dir={1} k={0.8} />}
      {!smart && <Dust x={a.pose.x - 50} y={G} f={f + 9} />}
      <g transform={`translate(0 ${-lf.rear}) rotate(${-ang - 3 * jolt * Math.sin(t * 30)} ${L} ${G})`}>
        <rect x={L} y={G - BLOCK.h} width={BLOCK.w} height={BLOCK.h} rx={8} fill="url(#lvStone)" stroke="#24262b" strokeWidth={4} />
        <path d={`M ${L + 26} ${G - BLOCK.h + 22} l 22 32 l -10 26 M ${L + BLOCK.w - 34} ${G - 22} l -18 -30`} fill="none" stroke="#2c2e33" strokeWidth={4} />
        <KgText x={X} y={G - BLOCK.h / 2 + 12} kg={kg} />
      </g>
    </g>
  );
};
const WheelLane: React.FC<LaneProps> = ({ r, i, t, f, a, front }) => {
  const G = laneOf(r, i), smart = !!r.racers[i].winner, X = loadX(r, i, t), kg = r.load ?? 600, q = t / k42(r), T = toolAt(r);
  const held = smart && t < T && q >= WH.pick * 0.5 && q < WH.carveL + 0.2;
  if (front) {
    if (!held) return null;
    const tl = a.tools, jj = joints(a.pose);
    if (tl) { const right = tl.corner[0] > X; return <g><Chisel at={tl.chisel} ang={right ? -35 : 35} /><Hammer at={tl.hammer} ang={right ? -60 : 60} /><Chips at={tl.corner} f={f} on={tl.hit} dir={right ? 1 : -1} /></g>; }
    return <g><Hammer at={jj.aF.h} ang={20} /><Chisel at={[jj.aB.h[0], jj.aB.h[1] + 30]} ang={10} /></g>;
  }
  const rr = smart ? radii(r, t) : [0, 0, 0, 0], round = smart && t >= T, roll = round ? (X - X0) / (STONE / 2) / D : 0;
  const wob = smart ? Math.sin(t * 26) * 7 * slipK(r.racers[i], t, 0.2, 0.8) : 0, tilt = !smart && t < r.finish ? 2.5 * Math.max(0, Math.sin(t * 7)) : 0;
  return (
    <g>
      {!held && <g><Hammer at={[TOOLS_AT[0], G - 12]} ang={-90} /><Chisel at={[TOOLS_AT[1], G - 9]} ang={-90} /></g>}
      {!smart && t < r.finish + 1 && <Dust x={X + STONE / 2 + 6} y={G} f={f} dir={1} k={0.8} />}
      {!smart && <Dust x={a.pose.x - 50} y={G} f={f + 9} />}
      <g transform={`rotate(${-tilt + wob} ${X + (smart ? 0 : STONE / 2)} ${G})`}>
        <g transform={round ? `rotate(${roll} ${X} ${G - STONE / 2})` : undefined}>
          <path d={rrect(X - STONE / 2, G - STONE, STONE, STONE, rr)} fill="url(#lvStone)" stroke="#24262b" strokeWidth={4} />
          {round && [0, 1, 2].map((n) => <line key={n} x1={X} y1={G - STONE / 2} x2={X + Math.cos((n * 2 * Math.PI) / 3) * 74} y2={G - STONE / 2 + Math.sin((n * 2 * Math.PI) / 3) * 74} stroke="#4e5159" strokeWidth={5} strokeLinecap="round" />)}
          {round && <circle cx={X} cy={G - STONE / 2} r={16} fill="#3b3e45" />}
        </g>
        <KgText x={X} y={G - STONE / 2 + (round ? -28 : 12)} kg={kg} size={round ? 28 : 34} />
      </g>
    </g>
  );
};
const AxeLane: React.FC<LaneProps> = ({ r, i, t, f, a, front }) => {
  const G = laneOf(r, i), smart = !!r.racers[i].winner, list = strikesOf(r)[i], per = smart ? 3 : 8;
  const hits = list.filter((s) => s <= t), n = hits.length, done = Math.min(5, Math.floor(n / per)), last = hits[n - 1] ?? -9;
  if (front) {
    if (!a.axe) return null;
    const hit = t - last < 0.14 ? 1 - (t - last) / 0.14 : 0, sy = G + STRIKE[1];
    return (
      <g>
        <Axe grip={a.axe.grip} head={a.axe.head} sharp={a.axe.sharp} f={f} />
        {!smart && hit > 0 && Array.from({ length: 6 }).map((_, k) => { const ang = -Math.PI * (0.15 + 0.14 * k), v = 46 * (1.5 - hit); return <line key={k} x1={STRIKE[0] + Math.cos(ang) * v * 0.4} y1={sy + Math.sin(ang) * v * 0.4} x2={STRIKE[0] + Math.cos(ang) * v} y2={sy + Math.sin(ang) * v} stroke="#ffd27a" strokeWidth={4} strokeLinecap="round" opacity={hit} />; })}
      </g>
    );
  }
  const split = done > 0 ? t - list[done * per - 1] : 99; // seconds since the last log split
  const pile = Math.max(0, 4 - done), bx = BLOCK_X, top = G - LOG_TOP, crack = done >= 5 ? 0 : (n - done * per) / per;
  const sharpening = smart && t < toolAt(r), sparkAt = sharpening ? [GRIND.x + GRIND.r * 0.62, G - GRIND.y - GRIND.r * 0.78] : null;
  return (
    <g>
      <Grindstone G={G} spin={sharpening ? -t * 9 : 0} sparks={sparkAt} f={f} />
      {/* the logs still to split, lying end-on beside the block */}
      {[[756, 0], [806, 0], [856, 0], [781, 1]].slice(0, pile).map(([x, row], k) => <LogEnd key={k} x={x} y={G - 24 - row * 42} r={24} />)}
      {/* split halves stacked on both sides of the block */}
      {Array.from({ length: done * 2 }).map((_, k) => { const side = k % 2 ? 1 : -1, row = Math.floor(k / 4), col = Math.floor(k / 2) % 2; return <path key={k} d={`M ${bx + side * (66 + col * 26)} ${G - 2 - row * 24} a 13 20 0 0 ${side > 0 ? 1 : 0} ${side * 26} 0 Z`} fill="#c08a52" stroke="#5a3a1f" strokeWidth={3} />; })}
      {/* the chopping block + the log on it (a crack grows with every strike; it bursts apart on the last) */}
      <rect x={bx - 52} y={G - STUMP_H} width={104} height={STUMP_H} rx={8} fill="#6e4a2a" stroke="#3b2612" strokeWidth={4} />
      <ellipse cx={bx} cy={G - STUMP_H} rx={52} ry={10} fill="#a57446" stroke="#3b2612" strokeWidth={3} />
      {done < 5 && split > 0.25 && (
        <g>
          <rect x={bx - 34} y={top} width={68} height={LOG_H - 4} rx={8} fill="#8a5a30" stroke="#3b2612" strokeWidth={4} />
          <ellipse cx={bx} cy={top} rx={34} ry={9} fill="#c08a52" stroke="#3b2612" strokeWidth={3} />
          {crack > 0 && <path d={`M ${bx} ${top} l -6 ${crack * 30} l 8 ${crack * 26} l -5 ${crack * 26}`} fill="none" stroke="#2a1a0c" strokeWidth={4} />}
        </g>
      )}
      {split <= 0.6 && done > 0 && [-1, 1].map((side) => {
        const u = split / 0.6, cx = bx + side * (8 + 120 * easeOut(u));
        return <rect key={side} x={cx - 17} y={top + 200 * u * u - 60 * u} width={34} height={LOG_H - 4} rx={6} fill="#c08a52" stroke="#5a3a1f" strokeWidth={3} transform={`rotate(${side * 120 * u} ${cx} ${top + 40})`} opacity={1 - u * 0.6} />;
      })}
    </g>
  );
};
const Canyon: React.FC<{ r: RaceSpec; t: number; f: number; won: number }> = ({ r, t, f, won }) => {
  const wob = wobOf(r, t), a1 = plankAngle(r, 0, t), a2 = plankAngle(r, 1, t), T = toolAt(r), k = k42(r), q = t / k;
  const plank = (n: number, a: number) => {
    if (a >= 180) {
      const xs = Array.from({ length: 14 }).map((_, m) => PIVOT + (PLANK * m) / 13), y = (x: number) => deckY(x, wob) - (n === 1 ? 6 : 0);
      return <path key={`p${n}`} d={`M ${xs.map((x) => `${x} ${y(x)}`).join(" L ")} L ${xs.slice().reverse().map((x) => `${x} ${y(x) + PL_T}`).join(" L ")} Z`} fill={n === 1 ? "#6e4a26" : "#9a6a3a"} stroke="#3b2612" strokeWidth={3} />;
    }
    const e = plankEnd(n, a), y0 = plankY(n), nx = Math.sin(a * D) * PL_T, ny = Math.cos(a * D) * PL_T;
    return <polygon key={`p${n}`} points={`${PIVOT},${y0} ${e[0]},${e[1]} ${e[0] - nx},${e[1] + ny} ${PIVOT - nx},${y0 + ny}`} fill="#9a6a3a" stroke="#3b2612" strokeWidth={3} />;
  };
  const lashed = q >= BR.tip2 + 0.1 || t >= T;
  const landed = [[a1, BR.tip1], [a2, BR.tip2]].map(([a, tp]) => (a >= 180 ? fr(tp * k) : -1));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cnSky)" />
      <path d="M 0 760 L 90 700 L 170 712 L 240 640 L 330 652 L 400 600 L 520 610 L 600 680 L 700 664 L 790 590 L 900 600 L 980 660 L 1080 640 L 1080 910 L 0 910 Z" fill="#3a2a2e" opacity={0.85} />
      <path d="M 0 820 L 120 790 L 260 800 L 380 760 L 520 780 L 640 740 L 780 770 L 920 740 L 1080 770 L 1080 910 L 0 910 Z" fill="#2c2026" />
      {/* the canyon: back wall, floor with loose rocks, near + far cliffs with strata */}
      <rect x={GAP0} y={CLIFF} width={GAP1 - GAP0} height={FLOOR - CLIFF} fill="#170f12" />
      <rect x={0} y={FLOOR} width={1080} height={1920 - FLOOR} fill="#24181a" />
      {[[GAP0 + 40, FLOOR - 12, 20], [GAP0 + 118, FLOOR - 9, 14], [GAP1 - 60, FLOOR - 11, 16]].map(([x, y, rr], m) => <ellipse key={m} cx={x} cy={y} rx={rr * 1.4} ry={rr} fill="#3d2a26" stroke="#5a3e34" strokeWidth={3} />)}
      <path d={`M 0 ${CLIFF} L ${GAP0} ${CLIFF} L ${GAP0 - 8} ${CLIFF + 120} L ${GAP0 + 6} ${CLIFF + 240} L ${GAP0 - 4} ${FLOOR} L ${GAP0 - 4} 1920 L 0 1920 Z`} fill="url(#cnRock)" stroke="#7a5244" strokeWidth={4} />
      <path d={`M ${GAP1} ${CLIFF} L 1080 ${CLIFF} L 1080 1920 L ${GAP1 + 4} 1920 L ${GAP1 + 4} ${FLOOR} L ${GAP1 - 6} ${CLIFF + 260} L ${GAP1 + 8} ${CLIFF + 130} Z`} fill="url(#cnRock)" stroke="#7a5244" strokeWidth={4} />
      {[60, 150, 250, 360].map((dy) => <g key={dy}><line x1={0} y1={CLIFF + dy} x2={GAP0 - 10} y2={CLIFF + dy + 8} stroke="#5a3a30" strokeWidth={3} /><line x1={GAP1 + 10} y1={CLIFF + dy + 6} x2={1080} y2={CLIFF + dy} stroke="#5a3a30" strokeWidth={3} /></g>)}
      {/* the plank pile + rope coil on the near cliff (on screen from frame 0) */}
      {!lashed && <g>{[0, 1, 2].map((m) => <ellipse key={m} cx={150} cy={CLIFF - 12 - m * 8} rx={34 - m * 4} ry={10} fill="none" stroke="#d9c08a" strokeWidth={6} />)}</g>}
      {plank(1, a2)}
      {plank(0, a1)}
      {lashed && [PIVOT + 10, PIVOT + 24].map((x) => <line key={x} x1={x} y1={CLIFF - 26} x2={x - 6} y2={CLIFF + 2} stroke="#d9c08a" strokeWidth={6} strokeLinecap="round" />)}
      {landed.map((at, m) => (at >= 0 ? <Smoke key={m} x={PIVOT + PLANK - 10} y={CLIFF} at={at} seed={m + 2} scale={0.6} n={6} life={20} /> : null))}
      {/* the flag on the far cliff (gold once SMART reaches it) */}
      <line x1={FLAG_X} y1={CLIFF} x2={FLAG_X} y2={512} stroke="#d8dbe2" strokeWidth={8} strokeLinecap="round" />
      <path d={`M ${FLAG_X} 516 L ${FLAG_X - 68} ${536 + 5 * Math.sin(f / 6)} L ${FLAG_X} 560 Z`} fill={won > 0 ? `rgb(${ACCENTS.gold})` : "url(#lvChecker)"} stroke="#111" strokeWidth={3} />
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam(), task = taskOf(r);
  const fo = focusAt(r, f), w = winnerIndex(r), fin = fr(r.finish);
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const acts = r.racers.map((_, i) => act(r, i, t));
  const { pills, lift, shift, leader, bubbles } = lvHud(r, f, { ...cam, sx: 0, sy: 0 });
  const won = t >= r.finish ? smooth((t - r.finish) / 0.4) : 0, snap = fr(toolAt(r));
  const Lane = task === "rollers" ? RollersLane : task === "wheel" ? WheelLane : AxeLane;
  const sj = joints(acts[w].pose);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="lvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141822" /><stop offset="0.6" stopColor="#1d2230" /><stop offset="1" stopColor="#262b39" /></linearGradient>
        <linearGradient id="lvStone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9a9ea7" /><stop offset="1" stopColor="#4f535c" /></linearGradient>
        <linearGradient id="lvDeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4f5b" /><stop offset="1" stopColor="#2a2e37" /></linearGradient>
        <linearGradient id="lvFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#363a44" /><stop offset="0.3" stopColor="#23252b" /><stop offset="1" stopColor="#17181c" /></linearGradient>
        <linearGradient id="cnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1424" /><stop offset="0.45" stopColor="#3b2433" /><stop offset="0.7" stopColor="#6a3a36" /><stop offset="1" stopColor="#2a1a1c" /></linearGradient>
        <linearGradient id="cnRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a46" /><stop offset="0.25" stopColor="#6a4234" /><stop offset="1" stopColor="#2e1e1c" /></linearGradient>
        <pattern id="lvChecker" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#f4f4f6" /><rect width="12" height="12" fill="#15171c" /><rect x="12" y="12" width="12" height="12" fill="#15171c" /></pattern>
      </defs>
      {task === "bridge" ? <Canyon r={r} t={t} f={f} won={won} /> : <Yard />}
      {(task === "rollers" || task === "wheel") && <FinishLine won={won} />}
      <GoldenSpot x={sj.hip[0]} y={acts[w].G} at={fin} top={430} />
      {r.racers.map((x, i) => {
        const s = acts[i], smart = !!x.winner, j = joints(s.pose);
        const strain = smart || t >= r.finish ? 0 : clamp(0.3 + 0.6 * (x.slip !== undefined && t < x.slip ? smooth((t - x.slip + 2.2) / 2.2) : 0));
        return (
          <g key={i}>
            {task !== "bridge" && <Lane r={r} i={i} t={t} f={f} a={s} front={false} />}
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} groundY={task === "bridge" ? undefined : s.G} glow={smart && won > 0 ? 1.7 : 0.9} strain={strain} />
            {task !== "bridge" && <Lane r={r} i={i} t={t} f={f} a={s} front={true} />}
            {x.slip !== undefined && <Impact x={j.sh[0]} y={j.sh[1] + 30} at={fr(x.slip)} size={0.8} />}
          </g>
        );
      })}
      {/* the 0:03–0:05 twist: SMART's tool / bridge / rollers take hold — a cyan ring + impact */}
      <Impact x={sj.hip[0] + 60} y={sj.hip[1] - 40} at={snap} size={0.9} />
      {f >= snap && f < snap + 24 && <circle cx={sj.hip[0] + 60} cy={sj.hip[1] - 40} r={lerp(40, 220, easeOut((f - snap) / 24))} fill="none" stroke={rgba(ACCENTS.cyan, 0.85)} strokeWidth={6} opacity={1 - (f - snap) / 24} />}
      {/* the finish burst, centred on the winning stickman */}
      <WinBurst x={sj.hip[0]} y={sj.sh[1] + 10} at={fin} />
      {/* speech bubbles on top of the burst ("LAZY?" early, "HOW?!" at the finish) */}
      {r.racers.map((x, i) => (x.bubbles ?? []).map((bb, k) => <Bubble key={`b${i}${k}`} x={bubbles[i].x} y={bubbles[i].y} text={bb.text} at={fr(bb.at)} side={bubbles[i].side} />))}
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} shift={shift[i]} leader={leader[i]} name={x.name} value={valueOf(r, i, t)}
          color={x.color} focus={accentOf(i)} popAge={popAgeOf((tt) => (task === "axe" ? valueOf(r, i, tt / TICK) : Math.floor(progress(r, i, tt / TICK) * 10)), f)} />
      ))}
    </svg>
  );
};

const posOf = (r: RaceSpec, i: number, f: number) => {
  const t = f / TICK, j = joints(act(r, i, t).pose), task = taskOf(r);
  const x = task === "rollers" || task === "wheel" ? (j.hip[0] + loadX(r, i, t)) / 2 : task === "axe" ? (j.hip[0] + BLOCK_X) / 2 : j.hip[0];
  return { x, y: j.sh[1] + 40 };
};

export const leverage: LayoutKit = {
  Scene,
  pos: posOf,
  wide: () => ({ x: 540, y: STAGE_MID }),
  live: liveAt, // "HARD WORK LEADS" → "SMART WORK LEADS" (at the late overtake) → "SMART WORK WINS"
  milestone: liveAt,
  impacts: (r) => [fr(toolAt(r)), ...beats(r).map((b) => fr(b.at))],
  sfx: (r) => {
    const out: Sfx[] = [], T = toolAt(r), task = taskOf(r), k = k42(r), h = hardOf(r), w = winnerIndex(r), H = r.racers[h], W = r.racers[w];
    if (task === "axe") {
      for (let a = 0.1; a < T; a += 0.7) out.push({ name: "scribble", at: fr(a), volume: 0.28 }); // the grindstone
      strikesOf(r)[h].forEach((s, n) => { out.push({ name: "clank", at: fr(s), volume: 0.2 }, { name: "tap", at: fr(s), volume: 0.22 }); if (n % 8 === 7) out.push({ name: "soft-pop", at: fr(s) + 2, volume: 0.3 }); });
      strikesOf(r)[w].forEach((s, n) => { out.push({ name: "deep-hit", at: fr(s), volume: 0.4 }); if (n % 3 === 2) out.push({ name: "crash", at: fr(s) + 2, volume: 0.3 }); });
    } else if (task === "bridge") {
      for (let f = 6; f < fr(r.finish); f += 15) out.push({ name: "tap", at: f, volume: 0.07 }); // HARD's hands and feet on the rock
      for (const [g, tp] of [[BR.grab, BR.tip1], [BR.grab2, BR.tip2]]) out.push({ name: "scribble", at: fr(g * k), volume: 0.35 }, { name: "air-whoosh", at: fr(tp * k) - 6, volume: 0.4 }, { name: "crash", at: fr(tp * k), volume: 0.45 });
      out.push({ name: "scribble", at: fr(BR.tip2 * k + 0.2), volume: 0.3 });
    } else {
      for (let f = 4; f < fr(r.finish); f += 11) out.push({ name: "tap", at: f, volume: 0.07 }); // HARD's scraping, straining steps
      if (task === "rollers") for (const q of [ROLL.toRear + 0.08, ROLL.tipRear - 0.25, ROLL.toFront + 0.08, ROLL.tipFront - 0.25, ROLL.tipFront + 0.1]) out.push({ name: "tap", at: fr(q * k), volume: 0.5 }); // logs set down / rolled under
      else for (let a = WH.toR * k; a < T - 0.4; a += 0.3) if (a < WH.carveR * k || a > WH.toL * k) out.push({ name: "tick", at: fr(a), volume: 0.35 }); // hammer on chisel
    }
    out.push({ name: "clank", at: fr(T), volume: 0.85 }, { name: "chime", at: fr(T) + 4, volume: 0.45 }, { name: "air-whoosh", at: fr(T) + 6, volume: 0.4 });
    if (H.slip !== undefined) out.push({ name: "sub-drop", at: fr(H.slip), volume: 0.55 }, { name: "crash", at: fr(H.slip) + 4, volume: 0.5 });
    if (W.slip !== undefined) out.push({ name: "clank", at: fr(W.slip), volume: 0.5 }, { name: "sub-drop", at: fr(W.slip), volume: 0.4 });
    out.push({ name: "air-whoosh", at: fr(overAt(r)) - 6, volume: 0.55 }, { name: "sub-drop", at: fr(overAt(r)), volume: 0.55 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.85 }, { name: "chime", at: fr(r.finish) + 12, volume: 0.55 });
    return out;
  },
};
