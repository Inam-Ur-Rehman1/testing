import React from "react";
import { joints, standY, walk, type Pose } from "../viral/rig";
import { pillGone, Bubble, BUBBLE_SPOTS, type BubbleSpot, bubbleFree, colFit, pillShift, popScale, type CamState, GoldenSpot, HeadPill, Impact, Racer, Shatter, Smoke, WinBurst, measure, pillLifts, popAgeOf, useCam, useTick } from "./fx";
import { ACCENTS, SPEED_CYCLE, STAGE_MID, TICK, cameraAt, jointXs, jointYs, chaosKind, chaosOf, clamp, comeback, dizzyOf, easeOut, focusAt, fr, glide, lerp, propFor, propOf, rageOf, rgba, smooth, strainOf, winnerIndex, type Hazard, type RaceRacer, type RaceSpec } from "./spec";
import { GROUND, OFF_WHITE, PILL, PILL_H, mute, pillWidth, type Box } from "./zones";
import type { LayoutKit, Sfx } from "./kit";

// escape-chase (user, 2026-12-04: the "Who Escapes?" survival chase — mechanics only, original art): four colour-coded runners
// sprint right along two levels of an industrial tunnel (an upper catwalk at y 820 and the floor at y 1176) while a red wall of
// smoke and embers — THE WAVE — rolls in from the left. The camera tracks the chase (the tunnel scrolls past); the panicking
// runner falls back into the wave, the overdriven one burns out and the wave swallows them, the fake-out leader trips — and
// the underdog, last at frame 0 while the others flash "TOO SLOW", overtakes everyone and makes the EXIT gate.
// Every runner's position = the chase's base (the camera) + their own offset, so the whole pack always stays in the x 120–920
// column at the wide shot; name pills ("FEAR 7 M": metres ahead of the wave) ride above the heads.
// v3 (user, 2026-12-07): centred on the x 100–880 column; the rival leader trips (~13.4 s), gets up, and is passed late (~16.6 s)
// Two decks (Codex QA Dec 9, 9 PM fixture: the burnout, the trip and the finish stacked bodies on the one floor): the three
// runners who fall, stop or trip race along an upper catwalk; the underdog runs alone on the tunnel floor below, so it
// passes every one of them in its own lane and no two silhouettes ever touch. Four runners only fit the x 100–880 column
// side by side at 0.8× (the v2 size), so both decks use it. Catwalk names ride above the heads; the floor name sits under
// the feet (the catwalk is right above the underdog's head).
const V = 230, SCALE = 0.8, LOWER = GROUND, M = 40; // px per second · runner scale · the floor · px per metre
export const UPPER = 889; // the catwalk deck: a standing runner + 20 px above the floor runner's head
const WAVE = -385; // the wave's front, relative to the camera
const CAUGHT_AT = WAVE + 120, CAUGHT_HOLD = 0.35; // where the caught runner freezes · how long its silhouette reads at the hit
const onDeck = (x: RaceRacer) => !x.winner;
const laneOf = (x: RaceRacer, i: number) => { void i; return onDeck(x) ? UPPER : LOWER; };
// the camera's height for a push-in on each deck (×1.1 at most): a bubble over the catwalk names and the floor runner's feet
// both stay inside Zone B on a catwalk shot; the floor name and every catwalk body stay inside it on a floor shot
const CAM_Y: Record<number, number> = { [UPPER]: 800, [LOWER]: 880 };
const VIEW_DX = 50; // the camera sits 50 px right of the chase's base, so the pack is centred on the column (x 490 on screen)
const base = (r: RaceSpec, t: number) => 540 + V * clamp(t, 0, r.finish);
const waveOff = (t: number) => WAVE + 16 * Math.sin(t * 2.2);
const exitX = (r: RaceSpec) => base(r, r.finish) + 230 + 40;
// the camera leads to the right over the last 3 s so the EXIT gate slides in and the wave drops out of frame
const leadOf = (r: RaceSpec, t: number) => 150 * smooth((t - (r.finish - 3.2)) / 2.6);

// the rival leader: out front from frame 0, trips at its slip (loses ~170 px), scrambles up and keeps running — second out
const tripK = (x: RaceRacer, t: number) => (x.slip === undefined || t < x.slip ? 0 : smooth((t - x.slip) / 0.5));
// after the underdog passes it (the overtake) it fades back ~140 px, so the two never meet at the door (Codex QA Dec 9)
const rivalOff = (x: RaceRacer, t: number, over = 99) =>
  265 - 10 * Math.sin(t * 1.3) - 170 * tripK(x, t) + 30 * clamp((t - (x.slip ?? 99) - 0.6) / 4) - 140 * smooth((t - over) / 1.7);
// offset (px, relative to the camera's base) of runner i at time t (seconds) — before any engulf
const offRaw = (r: RaceSpec, x: RaceRacer, t: number): number => {
  const out = x.out ?? Infinity, fin = r.finish;
  switch (x.role) {
    case "caught": // the back of the catwalk: panics and falls back into the wave
      // stays a readable ~120 px ahead of the wave front up to its freeze, then is dragged in over 0.6 s (Codex QA Dec 9:
      // the old path reached the front before the fail, so the caught beat showed only an impact ring)
      return t < out ? lerp(-250, CAUGHT_AT, smooth(t / out)) : lerp(CAUGHT_AT, waveOff(t) - 40, smooth((t - out) / 0.6)) - 140 * Math.max(0, t - out - 0.6);
    case "burnout": { // mid-catwalk: overdrives, then drops to its knees where it stands (the chase moves on without it)
      const run = (u: number) => -5 + 20 * easeOut(u / (0.6 * out)) - 10 * smooth((u - 0.6 * out) / (0.4 * out));
      return t < out ? run(t) : run(out) - V * (t - out);
    }
    case "surge": { // the fake-out leader: out front from frame 0 ("TOO SLOW"), trips, lies where it fell
      const run = (u: number) => 265 - 10 * Math.sin(u * 1.3);
      return t < out ? run(t) : run(out) + 30 * easeOut((t - out) / 0.4) - V * (Math.min(t, fin) - out);
    }
    case "rival": return rivalOff(x, t, r.overtake ?? fin - 1.7);
    default: { // the underdog: last at frame 0, meets the rival exactly at the overtake, through the gate at the finish
      const rv = r.racers.find((y) => y.role === "rival"), over = r.overtake ?? fin - 1.7;
      if (!rv) return -280 + 510 * Math.pow(clamp(t / fin), 1.5);
      return comeback(t, -280, over, rivalOff(rv, over), fin, 230, 1.25); // a near-even, calm pace
    }
  }
};
// when the wave swallows a runner who went down (seconds), or undefined
const engulfs = new WeakMap<RaceSpec, (number | undefined)[]>();
export const engulfAt = (r: RaceSpec, i: number) => {
  let e = engulfs.get(r);
  if (!e) {
    e = r.racers.map((x) => {
      if (x.out === undefined) return undefined;
      if (x.role === "caught") return x.out + CAUGHT_HOLD;
      for (let t = x.out; t < r.seconds + 4; t += 1 / TICK) if (offRaw(r, x, t) <= waveOff(t) + 10) return Math.round(t * 100) / 100;
      return undefined;
    });
    engulfs.set(r, e);
  }
  return e[i];
};
const worldX = (r: RaceSpec, i: number, t: number) => base(r, t) + offRaw(r, r.racers[i], t);

// the stride phase: follows the ground covered — frantic (×1.8) on the hyper-speed rival until it trips — except the calm
// winner, who runs at ONE even cadence from frame 0 to the EXIT (the average of its whole run)
const stridePhase = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i], k = chaosKind(r, x), X = worldX(r, i, t);
  if (k === "calm") return (t * (worldX(r, i, r.finish) - worldX(r, i, 0))) / r.finish / 34;
  if (k === "speed") { const w = x.slip ?? x.out ?? 99; return (X + (SPEED_CYCLE - 1) * worldX(r, i, Math.min(t, w))) / 34; }
  return X / 34;
};
type Run = { pose: Pose; X: number; lane: number; down: number; gone: number; out: boolean; safe: boolean; spin?: number; pivot?: [number, number] };
// the pose moved up or down so its lowest joint (knee / foot / hand, + the limb stroke) rests on the deck
const onFloor = (p: Pose, lane: number): Pose => {
  const j = joints(p), low = Math.max(j.lF.k[1], j.lF.ft[1], j.lB.k[1], j.lB.ft[1], j.aF.h[1], j.aB.h[1]) + 12 * j.s;
  return { ...p, y: p.y + lane - low };
};
// a tumble on the catwalk: the body turns round its middle (hip–shoulder), lifted just enough that no limb dips under the deck
const tumble = (p: Pose, spin: number, lane: number): { pose: Pose; pivot: [number, number] } => {
  const j = joints(p), pv: [number, number] = [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2], a = (spin * Math.PI) / 180;
  const xs = jointXs(j), ys = jointYs(j);
  const low = Math.max(...ys.map((y, k) => pv[1] + (xs[k] - pv[0]) * Math.sin(a) + (y - pv[1]) * Math.cos(a))) + 26.5 * j.s;
  const up = Math.max(0, low - lane);
  return { pose: { ...p, y: p.y - up }, pivot: [pv[0], pv[1] - up] };
};
const run = (r: RaceSpec, i: number, f: number): Run => {
  const x = r.racers[i], t = f / TICK, lane = laneOf(x, i), X = worldX(r, i, t);
  const out = x.out !== undefined && t >= x.out, after = out ? t - x.out! : -1, eng = engulfAt(r, i);
  const gone = eng !== undefined && t >= eng ? clamp((t - eng) / 0.6) : 0;
  const ph = stridePhase(r, i, t);
  const w = walk(ph, 1.35), bob = Math.abs(Math.sin(ph)) * 9 * SCALE;
  const stand = standY(lane, SCALE);
  const runPose = (lean: number, arms = 1): Pose => ({ x: X, y: stand - bob + 4, scale: SCALE, torso: lean, head: -lean * 0.5, legF: w.legF, legB: w.legB,
    armF: [-Math.sin(ph) * 58 * arms + 8, 78], armB: [Math.sin(ph) * 58 * arms + 8, 78] });
  const fin = x.winner && t >= r.finish;
  if (fin) {
    const v = smooth((t - r.finish) / 0.35);
    return { pose: { x: X, y: stand, scale: SCALE, torso: -2, head: -10, armF: [lerp(40, 165, v), 8], armB: [lerp(-30, -165, v), -8], legF: [8, 0], legB: [-8, 0] }, X, lane, down: 0, gone: 0, out: false, safe: true };
  }
  if (!out) {
    let pose = runPose(x.role === "caught" ? lerp(18, -6, smooth((t - (x.out! - 1.3)) / 1.0)) : x.role === "burnout" ? 24 : 18);
    if (x.role === "caught" && x.out !== undefined && t > x.out - 1.3) // panic: upright, arms flailing
      pose = { ...pose, armF: [130 + 30 * Math.sin(t * 19), 30], armB: [-120 + 30 * Math.cos(t * 17), -30] };
    // the trip: pitches forward onto the hands, then scrambles back up (0.9 s)
    if (x.slip !== undefined && t >= x.slip && t < x.slip + 0.9) {
      const k = Math.sin(clamp((t - x.slip) / 0.9) * Math.PI);
      pose = { ...pose, y: pose.y + 70 * k * SCALE, torso: lerp(pose.torso ?? 18, 72, k), head: lerp(pose.head ?? -9, -30, k), armF: [lerp(pose.armF?.[0] ?? 0, 150, k), lerp(pose.armF?.[1] ?? 0, 10, k)], armB: [lerp(pose.armB?.[0] ?? 0, 130, k), 10], legB: [lerp(pose.legB?.[0] ?? 0, -40, k), lerp(pose.legB?.[1] ?? 0, 60, k)] };
    }
    // the underdog hops over a runner lying in its lane
    if (x.winner) {
      for (let k = 0; k < r.racers.length; k++) {
        const o = r.racers[k];
        if (k === i || o.out === undefined || t < o.out || laneOf(o, k) !== lane) continue;
        const d = worldX(r, k, t) - X;
        if (Math.abs(d) < 110) pose = { ...pose, y: pose.y - 92 * Math.cos((d / 110) * (Math.PI / 2)), legF: [70, 90], legB: [-40, 60] };
      }
    }
    // the hyper-speed rival's trip is a full forward roll (head over heels) before it scrambles up
    const spin = chaosKind(r, x) === "speed" && x.slip !== undefined && t >= x.slip && t < x.slip + 0.9 ? 360 * smooth((t - x.slip) / 0.9) : 0;
    if (spin) { const g = tumble(pose, spin, lane); return { pose: g.pose, X, lane, down: 0, gone, out: false, safe: false, spin, pivot: g.pivot }; }
    return { pose, X, lane, down: 0, gone, out: false, safe: false, spin };
  }
  if (x.role === "caught") { // swallowed: arms up, dragged back into the smoke
    return { pose: { x: X, y: stand - 10, scale: SCALE, torso: -18, head: -20, armF: [170, 10], armB: [-160, -14], legF: [30, 40], legB: [-40, 30] }, X, lane, down: 0, gone: Math.max(gone, clamp((after - CAUGHT_HOLD) / 0.6)), out: true, safe: false };
  }
  // the burnout runs out of fuel: stride stops, it sinks to its knees, shoulders slumped, head down — compact, so it never
  // reaches the runner ahead on the catwalk (Codex QA Dec 9: the old forward dive crossed the rival)
  if (x.role === "burnout") {
    const k = smooth(after / 0.45);
    const p: Pose = { x: X, y: stand, scale: SCALE, torso: lerp(24, 34, k), head: lerp(-10, 30, k),
      armF: [lerp(40, 14, k), lerp(70, 12, k)], armB: [lerp(-30, 6, k), lerp(70, 10, k)], legF: [lerp(30, 62, k), lerp(20, 96, k)], legB: [lerp(-30, 2, k), lerp(20, 104, k)] };
    return { pose: onFloor(p, lane), X, lane, down: k, gone, out: true, safe: false };
  }
  // the surger trips and dives: flat on the deck
  const k = smooth(after / 0.33);
  const pose: Pose = { x: X, y: lerp(stand, lane - 26, k), scale: SCALE, torso: lerp(20, 86, k), head: lerp(-10, 8, k),
    armF: [lerp(40, 150, k), lerp(70, 10, k)], armB: [lerp(-30, 120, k), lerp(70, 10, k)], legF: [lerp(30, 96, k), lerp(20, 8, k)], legB: [lerp(-30, 82, k), lerp(20, 6, k)] };
  return { pose, X, lane, down: k, gone, out: true, safe: false };
};

const metres = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i];
  if (x.out !== undefined && t >= x.out) return "OUT";
  if (x.winner && t >= r.finish) return "SAFE";
  return `${Math.max(0, Math.round((offRaw(r, x, t) - waveOff(t)) / M))} M`;
};
const pillIn = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i], s = run(r, i, t * TICK), j = joints(s.pose), R = 22 * j.s;
  let top = Math.min(j.head[1] - R * (propOf(x.name) === "crown" ? 2 : 1.05), j.aF.h[1] - 8, j.aB.h[1] - 8);
  // mid-tumble the body is drawn turned round its pivot: the name clears the highest turned point (+ head radius / stroke)
  if (s.spin && s.pivot) {
    const a = (s.spin * Math.PI) / 180, [px, py] = s.pivot, xs = jointXs(j), ys = jointYs(j);
    top = Math.min(top, ...ys.map((y, k) => py + (xs[k] - px) * Math.sin(a) + (y - py) * Math.cos(a) - 26.5 * j.s - 8));
  }
  const prio = focusAt(r, t * TICK).i === i ? 3 : s.out ? 0 : 2;
  return { x: j.head[0], headTop: top, feetY: s.lane + 4, w: pillWidth(x.name, metres(r, i, t), measure), prio, below: !onDeck(x) };
};
// a name shows only while its runner's whole silhouette sits inside the x 100–880 column (colFit: a 16 px fade), so a name is
// never dragged in from the frame edge onto a neighbour's (Codex QA Dec 9: the catwalk names sit 20+ px apart side by side)
const nameFit = (r: RaceSpec, i: number, f: number, cam: CamState) => { const b = bodyBox(run(r, i, f)); return colFit(cam, b.x, b.x + b.w); };
// the stacking input: only the catwalk names that are drawn stack — the floor name sits under the feet, far below them
const stackIn = (r: RaceSpec, i: number, t: number, cam?: CamState) => {
  const p = pillIn(r, i, t);
  return p.below || (cam && nameFit(r, i, t * TICK, cam) < 0.01) ? { ...p, headTop: 1e5 } : p;
};
const pillHidden = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i], e = engulfAt(r, i);
  return Math.max(run(r, i, t * TICK).gone, e !== undefined && t >= e ? 1 : pillGone(x.out, r.finish, t));
};
// a runner's drawn silhouette box (scene px): every joint ± the limb stroke, the head ± its radius
const bodyBox = (s: Run): Box => {
  const j = joints(s.pose), xs = jointXs(j), ys = jointYs(j), w = 14 * j.s, R = 26.5 * j.s;
  const l = Math.min(...xs, j.head[0] - R) - w, r = Math.max(...xs, j.head[0] + R) + w, t = Math.min(...ys, j.head[1] - R) - w, b = Math.max(...ys) + w;
  return { x: l, y: t, w: r - l, h: b - t };
};
// a name's milestone pop this tick (HeadPill: up to +22 % as its metres tick over; none once out)
const popOf = (r: RaceSpec, i: number, f: number) => (run(r, i, f).out ? 1 : popScale(popAgeOf((tt) => metres(r, i, tt / TICK), f), 0.22));
// where a name pill is drawn (scene px, after the stacking lift), grown by its pop (`g`, default the most). Escape names never
// slide in from the frame edge (no column clamp): a name stays over its runner and fades as it leaves the column (zoneFade +
// nameFit), so it can never be dragged onto the next catwalk name (Codex QA Dec 9)
const pillDrawn = (cam: CamState, p: ReturnType<typeof pillIn>, lift: number, g = 1.22): Box => {
  void cam;
  const y = p.below ? p.feetY + BELOW : p.headTop - PILL.above - PILL_H - lift, cx = p.x, gw = p.w * g, gh = PILL_H * g;
  return { x: cx - gw / 2, y: y + PILL_H / 2 - gh / 2, w: gw, h: gh };
};
// a bubble's anchor: just over the speaker's name (catwalk) or head (floor)
const BELOW = 12; // the floor name: 12 px under the feet (clear of a striding foot)
const bubbleY = (p: ReturnType<typeof pillIn>, lift: number) => (p.below ? p.headTop : p.headTop - PILL.above - PILL_H - lift) - 4;
// Each speech bubble gets ONE spot and ONE hold (Codex QA Dec 9: HOW?! clipped the winner's pill): the first of BUBBLE_SPOTS
// whose drawn box keeps 14 screen px from every shown name pill AND every body, on every tick of its life with the real
// camera; when no spot is clear for the whole life, the spot clear the longest (≥ 24 ticks) with the hold cut short; else none.
const BUBBLE_HOLD = 48, BUBBLE_MIN = 24;
const plans = new WeakMap<RaceSpec, Map<string, (BubbleSpot & { hold: number }) | null>>();
export const escBubblePlan = (r: RaceSpec, i: number, k: number) => {
  let m = plans.get(r);
  if (!m) plans.set(r, (m = new Map()));
  const key = `${i}:${k}`;
  if (m.has(key)) return m.get(key)!;
  const bb = r.racers[i].bubbles![k], t0 = fr(bb.at), end = t0 + BUBBLE_HOLD + 8;
  const camAt = (f: number): CamState => ({ ...cameraAt(r, f, (q, ff) => escape.pos(r, q, ff), (ff) => escape.wide(r, ff), exitWorld(r)), sx: 0, sy: 0 });
  const c0 = camAt(t0), cands = BUBBLE_SPOTS(joints(run(r, i, t0).pose).head[0] - c0.x > 0 ? -1 : 1), clear = cands.map(() => -1);
  for (let f = t0; f <= end + 1e-9; f += 1) {
    const cam = camAt(f), t = f / TICK, ps = r.racers.map((_, q) => pillIn(r, q, t)), lift = pillLifts((tt) => r.racers.map((_, q) => stackIn(r, q, tt / TICK, cam)), f);
    const boxes: Box[] = [
      ...ps.flatMap((p, q) => (pillHidden(r, q, t) < 0.95 && nameFit(r, q, f, cam) > 0.01 ? [pillDrawn(cam, p, p.below ? 0 : lift[q], popOf(r, q, f))] : [])),
      ...r.racers.flatMap((_, q) => { const s = run(r, q, f); return s.gone < 0.95 ? [bodyBox(s)] : []; }),
    ];
    const p = ps[i], hx = joints(run(r, i, f).pose).head[0], pb = pillDrawn(cam, p, p.below ? 0 : lift[i]);
    cands.forEach((s, q) => {
      if (clear[q] < 0 && !bubbleFree(cam, hx, bubbleY(p, p.below ? 0 : lift[i]) + s.dy, bb.text, s.side, boxes, 14, s.beside ? (s.side > 0 ? pb.x + pb.w : pb.x) : undefined)) clear[q] = f - t0;
    });
    if (clear.every((v) => v >= 0)) break;
  }
  const all = clear.findIndex((v) => v < 0), best = clear.indexOf(Math.max(...clear));
  const got = all >= 0 ? { ...cands[all], hold: BUBBLE_HOLD } : clear[best] - 8 >= BUBBLE_MIN ? { ...cands[best], hold: clear[best] - 8 } : null;
  m.set(key, got);
  return got;
};
const liveAt = (r: RaceSpec, f: number) => {
  const t = f / TICK;
  if (t >= r.finish) return `${r.racers[winnerIndex(r)].name} ESCAPES`;
  const alive = r.racers.map((_, i) => i).filter((i) => !(r.racers[i].out !== undefined && t >= r.racers[i].out!));
  // a little hysteresis: the lead changes only once a runner is clearly ahead
  const lead = alive.reduce((a, b) => (worldX(r, b, t) > worldX(r, a, t) + 4 ? b : a), alive[0] ?? 0);
  return `${r.racers[lead].name} LEADS`;
};

// speed lines streaming back from a runner
const SpeedLines: React.FC<{ x: number; y: number; color: string; f: number; seed: number }> = ({ x, y, color, f, seed }) => (
  <g>
    {Array.from({ length: 5 }).map((_, k) => {
      const LIFE = 12, ph = ((f + k * 2.6 + seed * 3) % LIFE) / LIFE, yy = y + (k - 2) * 26 + ((seed * 7 + k * 13) % 11);
      return <line key={k} x1={x - ph * 60} y1={yy} x2={x - ph * 60 - 34 - (k % 3) * 14} y2={yy} stroke={rgba(color, 0.7)} strokeWidth={4} strokeLinecap="round" opacity={1 - ph} />;
    })}
  </g>
);

// what chases the runners (race.hazard, 2026-12-04): gradient back → front, glow, smoke, two particle colours
export const HAZARDS: Record<Hazard, { stops: [string, string, string, string]; glow: string; smoke: string; sparks: [string, string] }> = {
  fire: { stops: ["#1a0303", "#5e0d07", "#b3240f", "#ff6a2b"], glow: "rgba(255,90,40,0.75)", smoke: "#2a0605", sparks: ["#FFB347", "#FF6A2B"] },
  flood: { stops: ["#020c1a", "#06305e", "#0f6fb3", "#7fd8ff"], glow: "rgba(70,180,255,0.75)", smoke: "#03182c", sparks: ["#E6F7FF", "#8FDCFF"] },
  toxic: { stops: ["#041204", "#0d4a10", "#2fa31a", "#b6ff4a"], glow: "rgba(150,255,60,0.7)", smoke: "#0a2208", sparks: ["#D9FF7A", "#8CFF3C"] },
  sand: { stops: ["#1a1004", "#5e3c0d", "#b3801f", "#ffd27a"], glow: "rgba(255,196,90,0.7)", smoke: "#3a2808", sparks: ["#FFE3A3", "#E8B45C"] },
};

// the wave: a churning wall (fire / flood / toxic sludge / sandstorm) with a glowing front and particles blowing ahead of it
const Wave: React.FC<{ front: number; f: number; hazard?: Hazard }> = ({ front, f, hazard = "fire" }) => {
  const hz = HAZARDS[hazard] ?? HAZARDS.fire, id = `esWave-${hazard}`;
  const ys = Array.from({ length: 58 }, (_, k) => k * 34); // full bleed: the wave fills the whole height
  const edge = ys.map((y) => [front + 24 * Math.sin(y / 58 + f / 5) + 14 * Math.sin(y / 21 - f / 3), y]);
  const pts = [[front - 2200, 0], ...edge, [front - 2200, ys[ys.length - 1]]].map((p) => p.join(",")).join(" ");
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">{hz.stops.map((c, k) => <stop key={k} offset={[0, 0.72, 0.93, 1][k]} stopColor={c} />)}</linearGradient>
      </defs>
      <polygon points={pts} fill={`url(#${id})`} style={{ filter: `drop-shadow(0 0 26px ${hz.glow})` }} />
      {Array.from({ length: 9 }).map((_, k) => {
        const y = 420 + ((k * 97 + f * 3) % 860), r0 = 70 + (k % 3) * 26;
        return <circle key={k} cx={front - 60 - (k % 4) * 50 + 20 * Math.sin(f / 9 + k)} cy={y} r={r0} fill={hz.smoke} opacity={0.55} style={{ filter: "blur(14px)" }} />;
      })}
      {Array.from({ length: 22 }).map((_, k) => {
        const LIFE = 26, age = (f + k * 5) % LIFE, ph = age / LIFE;
        const x = front + 10 + ph * (120 + (k % 5) * 30), y = 360 + ((k * 151) % 900) - ph * 40 + 10 * Math.sin(f / 6 + k);
        return <circle key={`e${k}`} cx={x} cy={y} r={2.5 + (k % 3)} fill={hz.sparks[k % 2]} opacity={(1 - ph) * 0.9} />;
      })}
    </g>
  );
};

// the overdriven runner's torch (2× prop scale): it swings with the arm, flame flickering — smashed on the deck in rage at the fail
const Torch: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const fl = 1 + 0.15 * Math.sin(f / 1.6);
  return (
    <g>
      <line x1={x - 10} y1={y + 30} x2={x + 14} y2={y - 46} stroke="#6b4a2e" strokeWidth={12} strokeLinecap="round" />
      <rect x={x + 2} y={y - 62} width={26} height={22} rx={5} fill="#3a3d44" stroke="#c9ced6" strokeWidth={3} />
      <ellipse cx={x + 16} cy={y - 78} rx={14 * fl} ry={24 * fl} fill="#ffb347" style={{ filter: "drop-shadow(0 0 16px rgba(255,170,60,0.95))" }} />
      <ellipse cx={x + 16} cy={y - 72} rx={6} ry={12 * fl} fill="#fff4c8" />
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam();
  const fo = focusAt(r, f), w = winnerIndex(r), fin = fr(r.finish), EX = exitX(r);
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const runs = r.racers.map((_, i) => run(r, i, f));
  const pills = r.racers.map((_, i) => pillIn(r, i, t)), lift = pillLifts((tt) => r.racers.map((_, i) => stackIn(r, i, tt / TICK, cam)), f).map((v, i) => (pills[i].below ? 0 : v));
  const front = base(r, t) + waveOff(t);
  const x0 = cam.x - 700, x1 = cam.x + 700; // draw the repeating tunnel only around the camera
  const every = (step: number, off = 0) => { const a: number[] = []; for (let x = Math.floor((x0 - off) / step) * step + off; x < x1; x += step) a.push(x); return a; };
  const W = exitWorld(r).w, won = t >= r.finish ? smooth((t - r.finish) / 0.4) : 0;
  return (
    <svg viewBox={`0 0 ${W} 1920`} width={W} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="esWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d212c" /><stop offset="1" stopColor="#262b37" /></linearGradient>
        <linearGradient id="esFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#363a44" /><stop offset="0.3" stopColor="#23252b" /><stop offset="1" stopColor="#17181c" /></linearGradient>
        <radialGradient id="esDoor" cx="0.3" cy="0.55" r="0.85"><stop offset="0" stopColor="rgba(235,250,255,0.95)" /><stop offset="0.45" stopColor="rgba(160,220,255,0.55)" /><stop offset="1" stopColor="rgba(60,120,170,0.25)" /></radialGradient>
        <radialGradient id="esDoorGold" cx="0.3" cy="0.6" r="0.85"><stop offset="0" stopColor="rgba(255,246,200,0.95)" /><stop offset="0.5" stopColor={rgba(ACCENTS.gold, 0.55)} /><stop offset="1" stopColor={rgba(ACCENTS.gold, 0.12)} /></radialGradient>
        <linearGradient id="esExit" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="rgba(190,240,255,0)" /><stop offset="1" stopColor="rgba(190,240,255,0.22)" /></linearGradient>
      </defs>
      <rect x={x0} y={0} width={x1 - x0} height={GROUND} fill="url(#esWall)" />
      {/* tunnel wall: panel seams, two rails, the overhead pipes with brackets, amber hazard lamps */}
      {every(240).map((x) => <line key={`s${x}`} x1={x} y1={420} x2={x} y2={GROUND} stroke="#2e3340" strokeWidth={4} />)}
      <line x1={x0} y1={560} x2={x1} y2={560} stroke="#30353f" strokeWidth={10} />
      <line x1={x0} y1={1010} x2={x1} y2={1010} stroke="#30353f" strokeWidth={10} />
      <rect x={x0} y={440} width={x1 - x0} height={16} fill="#4b505b" /><rect x={x0} y={466} width={x1 - x0} height={10} fill="#3c414b" />
      {every(240, 120).map((x) => <rect key={`b${x}`} x={x - 8} y={432} width={16} height={50} rx={3} fill="#5a5f6a" />)}
      {every(480, 60).map((x) => { const on = Math.sin(f / 5 + x) > 0; return <g key={`l${x}`}><rect x={x - 16} y={500} width={32} height={18} rx={5} fill="#3a3326" /><ellipse cx={x} cy={520} rx={26} ry={9} fill={on ? "rgba(255,176,40,0.85)" : "rgba(255,176,40,0.25)"} /><polygon points={`${x - 14},524 ${x + 14},524 ${x + 90},780 ${x - 90},780`} fill={`rgba(255,176,40,${on ? 0.06 : 0.02})`} /></g>; })}
      {/* the catwalk (two decks, Codex QA Dec 9): a hand rail behind its runners, a steel grating deck on posts over the floor lane */}
      <rect x={x0} y={UPPER - 100} width={x1 - x0} height={6} fill="#3a3f4a" />
      {every(120, 30).map((x) => <rect key={`h${x}`} x={x - 3} y={UPPER - 100} width={6} height={100} fill="#30353f" />)}
      {every(480, 60).map((x) => <rect key={`r${x}`} x={x - 6} y={UPPER + 16} width={12} height={GROUND - UPPER - 16} fill="#2a2e37" />)}
      <rect x={x0} y={UPPER} width={x1 - x0} height={12} fill="#4f5560" />
      <rect x={x0} y={UPPER + 12} width={x1 - x0} height={4} fill="#22252c" />
      {every(40).map((x) => <line key={`d${x}`} x1={x} y1={UPPER + 2} x2={x} y2={UPPER + 10} stroke="#3a3f49" strokeWidth={3} />)}
      <rect x={x0} y={GROUND} width={x1 - x0} height={1920 - GROUND} fill="url(#esFloor)" />
      <line x1={x0} y1={GROUND} x2={x1} y2={GROUND} stroke="#62666f" strokeWidth={3} />
      {every(160).map((x) => <line key={`g${x}`} x1={x} y1={GROUND + 6} x2={x - 40} y2={GROUND + 40} stroke="#2c2f36" strokeWidth={5} />)}
      {/* EXIT markers stencilled on the floor, 21 px under the floor runner's name — no runner or label can ever cover them; they fade out in a push-in so the magnified floor never meets a callout */}
      {every(720, 360).filter((x) => x < EX - 300).map((x) => (
        <g key={`x${x}`} opacity={1 - clamp((cam.z - 1.04) / 0.12)}>
          <rect x={x - 78} y={GROUND + 70} width={156} height={34} rx={9} fill="#10131a" stroke="rgba(244,244,246,0.55)" strokeWidth={3} />
          <text x={x - 10} y={GROUND + 94} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={20} fill={OFF_WHITE}>{`EXIT ${Math.round((EX - x) / M)}M`}</text>
          <path d={`M ${x + 46} ${GROUND + 79} l 14 8 l -14 8 Z`} fill={OFF_WHITE} />
        </g>
      ))}
      {/* the EXIT gate at the end of the tunnel: cold light spilling toward the runners, gold once the winner is through */}
      {EX - x0 < 1800 && (
        <g>
          <rect x={EX - 900} y={420} width={900} height={GROUND - 420} fill="url(#esExit)" />
          <rect x={EX} y={520} width={260} height={GROUND - 520} fill="url(#esDoor)" />
          {won > 0 && <rect x={EX} y={520} width={260} height={GROUND - 520} fill="url(#esDoorGold)" opacity={won} />}
          <rect x={EX - 24} y={500} width={34} height={GROUND - 500} fill="#585d68" stroke="#2a2d34" strokeWidth={3} />
          <rect x={EX - 40} y={470} width={320} height={40} rx={6} fill="#585d68" />
          <rect x={EX + 30} y={540} width={150} height={56} rx={10} fill="#0f1a14" stroke={won > 0 ? `rgb(${ACCENTS.gold})` : "rgba(244,244,246,0.8)"} strokeWidth={3} />
          <text x={EX + 105} y={580} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={32} fill={OFF_WHITE}>EXIT</text>
        </g>
      )}
      <GoldenSpot x={base(r, r.finish) + 230} y={GROUND} at={fin} top={420} />
      {r.racers.map((x, i) => {
        const s = runs[i], j = joints(s.pose), down = s.out && x.role !== "caught";
        if (s.gone >= 1) return null;
        return (
          <g key={i} opacity={1 - s.gone}>
            {!s.out && !s.safe && chaosOf(r, i, f).speed === 0 && <SpeedLines x={j.hip[0] - 50} y={j.sh[1]} color={mute(x.color)} f={f} seed={i} />}
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} groundY={s.lane} glow={s.out ? (fo.i === i ? 0.6 : 0) : s.safe ? 1.7 : 0.9} dim={down ? lerp(1, 0.6, s.down) : 1}
              strain={strainOf(r, i, f)} prop={propFor(r, x)} rage={rageOf(r, i, f)} lost={s.out ? f - fr(x.out!) : -1}
              chaos={{ ...chaosOf(r, i, f), trail: [1, 0], dizzy: dizzyOf(r, i, f, 12), spin: s.spin, pivot: s.pivot }}
              hand={chaosKind(r, x) === "rage" && !s.out ? (h) => <Torch x={h[0]} y={h[1]} f={f} /> : undefined} />
            {s.out && chaosKind(r, x) === "rage" && (() => { const h = joints(run(r, i, fr(x.out!) - 1).pose).aF.h; return <><Shatter x={h[0]} y={h[1]} at={fr(x.out!)} kind="glass" scale={1.4} /><Impact x={h[0] + 20} y={h[1]} at={fr(x.out!) + 6} size={0.7} /></>; })()}
            {/* catwalk impacts stay above the deck (≤ 0.7×: the burst's reach ends before the floor runner's head) */}
            {s.out && <Impact x={j.hip[0]} y={j.hip[1]} at={fr(x.out!)} size={0.7} />}
            {down && <Smoke x={j.hip[0]} y={s.lane - 6} at={fr(x.out!) + 8} seed={i + 4} scale={0.9} />}
            {(x.bubbles ?? []).map((bb, k) => {
              const g = escBubblePlan(r, i, k);
              if (!g) return null;
              const pb = pillDrawn(cam, pills[i], lift[i]);
              return <Bubble key={k} x={j.head[0]} y={bubbleY(pills[i], lift[i]) + g.dy} text={bb.text} at={fr(bb.at)} hold={g.hold} side={g.side} beside={g.beside ? (g.side > 0 ? pb.x + pb.w : pb.x) : undefined} />;
            })}
          </g>
        );
      })}
      {/* the wave is drawn over the runners it swallows */}
      <Wave front={front} f={f} hazard={r.hazard} />
      {r.racers.map((x, i) => {
        const e = engulfAt(r, i);
        return e !== undefined ? <Impact key={`w${i}`} x={front + 30} y={runs[i].lane - 160} at={fr(e)} size={0.8} /> : null;
      })}
      {/* the celebration burst, centred on the winner — drawn UNDER the name pills, so no ray crosses HABIT SAFE (Codex QA Dec 9) */}
      {(() => { const j = joints(runs[w].pose); return <WinBurst x={(j.sh[0] + j.hip[0]) / 2} y={(j.sh[1] + j.hip[1]) / 2} at={fin} />; })()}
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} below={pills[i].below} belowGap={BELOW} fit={nameFit(r, i, f, cam)} shift={-pillShift(cam, pills[i].x, pills[i].w)} name={x.name} value={metres(r, i, t)}
          color={x.color} focus={accentOf(i)} out={runs[i].out} gone={Math.max(runs[i].gone, engulfAt(r, i) !== undefined && t >= engulfAt(r, i)! ? 1 : pillGone(x.out, r.finish, t))}
          popAge={runs[i].out ? undefined : popAgeOf((tt) => metres(r, i, tt / TICK), f)} />
      ))}
    </svg>
  );
};
const exitWorld = (r: RaceSpec) => ({ w: Math.ceil(exitX(r) + 900), h: 1920 });

export const escape: LayoutKit = {
  Scene,
  // a push-in holds its deck's own height (CAM_Y), so both decks stay inside Zone B and the close-up never bobs with the stride
  pos: (r, i, f) => {
    const s = run(r, i, f), j = joints(s.pose);
    // the caught runner's close-up frames it AND the live leader on its deck, so the leader never ends up cut at the frame edge
    // (Codex QA Dec 9: RUSH was clipped at x 1080 during 3.93–4.5 s)
    if (r.racers[i].role === "caught") {
      const lead = Math.max(...r.racers.map((y, k) => (k === i || laneOf(y, k) !== s.lane || (y.out !== undefined && f / TICK >= y.out) ? -Infinity : joints(run(r, k, f).pose).hip[0])));
      if (Number.isFinite(lead)) return { x: (j.hip[0] + lead) / 2, y: CAM_Y[s.lane] };
    }
    return { x: j.hip[0], y: CAM_Y[s.lane] };
  },
  // the camera rides with the chase (and leads toward the EXIT over the last 3 s)
  wide: (r, f) => glide((tt) => ({ x: base(r, tt / TICK) + VIEW_DX + leadOf(r, tt / TICK), y: STAGE_MID }), f, 12, 4),
  world: exitWorld,
  live: liveAt, // "SHORTCUT LEADS" → "GRIT ESCAPES"
  milestone: liveAt,
  impacts: (r) => [
    ...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)),
    ...r.racers.filter((x) => x.slip !== undefined).map((x) => fr(x.slip!)),
    ...r.racers.map((_, i) => engulfAt(r, i)).filter((e, i): e is number => e !== undefined && r.racers[i].role !== "caught" && e < r.finish - 0.9).map(fr),
  ],
  sfx: (r) => {
    const out: Sfx[] = [{ name: "thunder", at: 2, volume: 0.45 }];
    r.racers.forEach((x, i) => {
      // footfalls: one tap per stride while running
      let prev = Math.floor(stridePhase(r, i, 0) / Math.PI);
      const end = fr(x.out ?? r.finish);
      for (let f = 1; f < end; f++) { const k = Math.floor(stridePhase(r, i, f / TICK) / Math.PI); if (k !== prev) { out.push({ name: "tap", at: f, volume: 0.07 }); prev = k; } }
      if (x.out !== undefined && chaosKind(r, x) === "rage") out.push({ name: "clank", at: fr(x.out), volume: 0.8 });
      if (x.out !== undefined) {
        const t = fr(x.out);
        out.push({ name: "day100-drop", at: t, volume: 0.8 }, { name: x.role === "caught" ? "thunder" : "crash", at: x.role === "caught" ? t : t + 8, volume: 0.75 });
        if (x.role === "surge") out.push({ name: "air-whoosh", at: t - 6, volume: 0.5 });
      }
      if (x.slip !== undefined) out.push({ name: "air-whoosh", at: fr(x.slip) - 6, volume: 0.5 }, { name: "crash", at: fr(x.slip) + 8, volume: 0.6 });
      const e = engulfAt(r, i);
      if (e !== undefined && x.role !== "caught" && e < r.seconds) out.push({ name: "air-whoosh", at: fr(e) - 6, volume: 0.45 }, { name: "sub-drop", at: fr(e), volume: 0.65 });
    });
    for (let f = 150; f < fr(r.seconds); f += 160) out.push({ name: "thunder", at: f, volume: 0.25 });
    if (r.overtake !== undefined) out.push({ name: "air-whoosh", at: fr(r.overtake) - 6, volume: 0.6 }, { name: "sub-drop", at: fr(r.overtake), volume: 0.5 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.85 }, { name: "clank", at: fr(r.finish) + 10, volume: 0.7 }, { name: "chime", at: fr(r.finish) + 14, volume: 0.55 });
    return out;
  },
};

// geometry the tests and probes check (body contact, names, bubbles) — the same functions the Scene draws with
export const escapeGeo = { run, pillIn, stackIn, pillHidden, pillDrawn, popOf, bubbleY, bodyBox, nameFit, exitWorld };
