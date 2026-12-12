import React from "react";
import { noise2D } from "@remotion/noise";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { Impact, Racer, Shatter, Smoke, measure, pop, useTick } from "./fx";
import { shoulderOf, solvePose, type P2 } from "./ik";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// crushing-room (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Who Escapes The Crushing Room?",
// VRhF6urKiXs, 35.000 s at 60 fps; Codex Dec 12 6:32 AM [CODEX SOURCE MEASUREMENTS] + 1:49 PM [CODEX HANDOFF | TONIGHT +
// OVERNIGHT READINESS]; Gemini Dec 11 beat log; original CoachFlow art, sound and wording). Four stacked chambers, top to
// bottom MADNESS · OBSESSION · DISCIPLINE · MOTIVATION, hazard walls with spikes closing in on every one of them from frame 0:
//    0.0   four distinct reactions: MADNESS jabs at the spikes, OBSESSION shoulders the left wall, DISCIPLINE braces the right
//          wall, MOTIVATION pushes the left wall
//    6.75  the walls lurch in; every push fails · ~9 MOTIVATION gives up and sits
//   11.2   DISCIPLINE stops pushing, looks down, kneels at the floor seam (the hatch) · 14 MADNESS turns into INSANITY
//   16.3   DISCIPLINE works the hatch loose · 18.35 drops through; only DISCIPLINE's own panel slides down one room to the
//          escape corridor under it · 20.4 MADNESS charges the spikes and is thrown back · ~20–23 MOTIVATION greys out
//   23.2   DISCIPLINE reaches the light: 1ST · 24.5 OBSESSION turns into MANIA, cracks the left wall, 25.7 smashes through: 2ND
//   27.7   DISCIPLINE turns back · 29.2 opens the second hatch (the corridor floor = MOTIVATION's ceiling), reaches down, 30.55
//          the hands lock · 30.9 the lift · colour returns, SAVED · 32.3 the empty bottom chamber slams shut
//   32.0   both stand together above the opening, then walk to the light · 33.9 MADNESS jumps out through its ceiling hatch as
//          its spikes slam shut: 3RD · 34.55 "WOULD YOU GO BACK?"
// One fixed 1× wide: no global zoom, no cuts; the panel dividers never move. Hero contrast (project rule): DISCIPLINE is drawn
// bright off-white with a cyan rim, a headband and one calm tempo; the others are dark silhouettes with harsh coloured rims;
// MOTIVATION fades to grey and only gets its colour back once it is safe. No injury anywhere: the spikes stop short, pressure
// is shown with dust, sparks and the walls.
export const END = 35.5;
export const PANEL_TOP = [430, 761, 1092, 1423] as const;
export const PANEL_H = 315, FLOOR = 285, CEIL = 22, S = 0.6, SPIKE = 26;
export const G = (k: number) => PANEL_TOP[k] + FLOOR; // the floor line of chamber k (screen y)
export const HX = 490; // every hatch is centred on x 490 (the middle of the x 100–880 column)
export const HATCH_W = 80;
export const NAMES = ["MADNESS", "OBSESSION", "DISCIPLINE", "MOTIVATION"] as const;
export const COLORS = ["34, 197, 94", "239, 68, 68", "56, 189, 248", "250, 204, 21"] as const;
const HERO = "244, 244, 246", GREY = "128, 132, 140";
// DISCIPLINE's panel: world y = screen y + its view offset; the corridor under the crushing room is one room lower
export const GR = G(2), GC = G(2) + PANEL_H; // room floor / corridor floor in DISCIPLINE's world
export const BEAT = {
  lurch: 6.75, sit: 8.9, release: 11.24, look: 12.4, kneel: 12.8, seam: 13.2, madTf: 14.0, grip: 16.3, lid: [16.6, 17.8] as [number, number],
  edge: 18.0, drop: [18.35, 18.9] as [number, number], slide: [18.6, 19.4] as [number, number], walk: [19.7, 23.1] as [number, number],
  leap: 20.4, kick: 20.75, grey: [20.0, 23.0] as [number, number], first: 23.2, obsTf: 24.5, hit1: 25.25, burst: 25.7, second: 26.85,
  turn: 27.7, back: [28.2, 29.2] as [number, number], open2: [29.2, 29.6] as [number, number], prone: [29.6, 30.2] as [number, number],
  clasp: 30.55, lift: [30.9, 31.95] as [number, number], colour: [31.5, 32.1] as [number, number], saved: 32.1, slam4: 32.3,
  together: 32.0, leave: [32.8, 35.2] as [number, number], jump: 33.9, slam1: 34.3, third: 34.4, prompt: 34.55,
};
export const PROMPT = "WOULD YOU GO BACK?", BET = "WHO FINDS A WAY OUT?";

const sec = (f: number) => f / TICK;
const P1 = (x: number) => Math.round(x * 10) / 10;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));
type K = [number, number][];
const kf = (keys: K, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, smooth((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
};

// ── the walls ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// each wall face starts at x 100 / 880 and closes 8 px/s from frame 0, plus a 28 px lurch at 6.75 s; the bottom chamber and
// the top chamber slam shut (the spike tips meet at x 490) once they are empty
const V_CLOSE = 8, LURCH = 28;
const SHUT = SPIKE - 4; // half the gap left when two spike rows meet (tips 4 px apart, never overlapping)
export const closeOf = (k: number, t: number) => {
  let c = V_CLOSE * t + LURCH * smooth(win(t, BEAT.lurch, BEAT.lurch + 0.3));
  if (k === 3) c = lerp(c, HX - 100 - SHUT, Math.pow(win(t, BEAT.slam4 - 0.4, BEAT.slam4), 2));
  if (k === 0) c = lerp(c, HX - 100 - SHUT, Math.pow(win(t, BEAT.slam1 - 0.45, BEAT.slam1), 2));
  if (k === 2) c = lerp(c, HX - 100 - SHUT, Math.pow(win(t, 20.5, 21.5), 2)); // out of view by then (the panel shows the corridor)
  return c;
};
export const faceL = (k: number, t: number) => 100 + closeOf(k, t);
export const faceR = (k: number, t: number) => 880 - closeOf(k, t);
// grinding: the walls shiver a little while they move
const grind = (k: number, t: number) => 1.6 * noise2D("crgrind", k * 3.1, t * 9);

// ── pose helpers ───────────────────────────────────────────────────────────────────────────────────────────────────────
const LEG = (48 + 45.6); // thigh + shin at scale 0.6
const pose = (hip: P2, torso: number, hands: P2[], feet: P2[], facing: 1 | -1, head = 0): Pose => solvePose(S, hip, torso, hands, feet, facing, head);
// distance-driven walk: no skating — each foot is planted while the body passes over it, then swings one stride ahead
const STRIDE = 72;
const feetOf = (x: number, x0: number, dir: number, g: number, stride = STRIDE, lift = 14): P2[] => {
  const d = Math.abs(x - x0);
  return [0, 1].map((i) => {
    const p = d / stride + i * 0.5, n = Math.floor(p), u = p - n;
    const sw = u < 0.5 ? 0 : smooth((u - 0.5) / 0.5);
    const fx = x0 + dir * ((n + sw) * stride + (0.25 - 0.5 * i) * stride);
    return [fx, g - lift * Math.sin(Math.PI * (u < 0.5 ? 0 : (u - 0.5) / 0.5))];
  });
};
const walkPose = (x: number, x0: number, dir: 1 | -1, g: number, torso = 6, stride = STRIDE, armSwing = 18): Pose => {
  const d = Math.abs(x - x0), ph = (d / stride) * 2 * Math.PI;
  const hip: P2 = [x, g - LEG + 6 + 3 * Math.abs(Math.sin(ph))];
  const sh = shoulderOf(hip, torso, dir, S);
  const hands: P2[] = [[sh[0] + dir * armSwing * Math.sin(ph), sh[1] + 66], [sh[0] - dir * armSwing * Math.sin(ph), sh[1] + 66]];
  return pose(hip, torso, hands, feetOf(x, x0, dir, g, stride), dir);
};
const stand = (x: number, g: number, dir: 1 | -1, torso = 0, head = 0, armsDown = 0): Pose => {
  const hip: P2 = [x, g - LEG + 4];
  const sh = shoulderOf(hip, torso, dir, S);
  return pose(hip, torso, [[sh[0] + dir * (8 + armsDown), sh[1] + 68], [sh[0] - dir * 6, sh[1] + 68]], [[x + dir * 14, g], [x - dir * 12, g]], dir, head);
};
// a planted two-palm push on a wall face (dir = the side the wall is on); hands on the flat plate between the spike rows
export const PLATE: [number, number] = [-178, -118]; // plate band, relative to the floor line
const pushPose = (wall: number, g: number, dir: 1 | -1, lean: number, shove = 0, trem = 0, t = 0): Pose => {
  const reach = 110 - 14 * shove; // hip distance from the wall face (the head stays clear of the upper spike row)
  const hip: P2 = [wall - dir * reach, g - 80 + 4 * shove];
  const j = trem ? (a: number) => trem * Math.sin(t * 47 + a) : () => 0;
  const hands: P2[] = [[wall - dir * 2, g - 146 + j(1)], [wall - dir * 2, g - 128 + j(2)]];
  const feet: P2[] = [[hip[0] - dir * 20, g], [hip[0] - dir * 58, g]];
  return pose(hip, lean + j(3), hands, feet, dir, -8);
};

type Fig = { pose: Pose; dim?: number; hide?: boolean; fury?: number; strain?: number; dizzy?: number; ground?: number; rage?: number };

// ── MADNESS (chamber 1): jabs at the right spikes from frame 0 (fists stop short of the tips), turns into INSANITY (14 s),
// a flying kick into the spikes is thrown back in sparks (20.4–21.4), sprawls, gets up, ends under its ceiling hatch and
// jumps out through it as the spikes slam shut (33.9 → 3RD)
const madnessRaw = (t: number): Fig => {
  const g = G(0), dir = 1 as const;
  const tip = faceR(0, t) - SPIKE;
  const hz = t < BEAT.madTf ? 3.0 : 4.4;
  const base = t < 31 ? tip - 96 : lerp(tip - 96, HX, smooth(win(t, 31, 33.4)));
  if (t >= BEAT.jump + 0.42) return { pose: stand(HX, g - 400, 1), hide: true };
  if (t >= BEAT.jump - 0.15) { // crouch, then straight up through the hatch (hands first)
    const u = win(t, BEAT.jump, BEAT.jump + 0.42), cr = smooth(win(t, BEAT.jump - 0.15, BEAT.jump));
    const hipY = lerp(g - LEG + 4 + 30 * cr, PANEL_TOP[0] - 40, u * u);
    const sh = shoulderOf([HX, hipY], 0, dir, S);
    const feet: P2[] = u > 0 ? [[HX + 10, hipY + LEG - 4], [HX - 10, hipY + LEG - 2]] : [[HX + 22, g], [HX - 20, g]];
    return { pose: pose([HX, hipY], 4, [[HX + 6, sh[1] - 66], [HX - 6, sh[1] - 66]], feet, dir, -20), fury: 1 };
  }
  if (t >= BEAT.leap - 0.2 && t < 23.0) { // the flying kick and the throw-back
    const x0 = tip - 96;
    if (t < BEAT.leap) { const c = smooth(win(t, BEAT.leap - 0.2, BEAT.leap)); return { pose: pose([x0 - 10 * c, g - 80 + 26 * c], 20, [[x0 + 30, g - 150], [x0 - 10, g - 120]], [[x0 + 20, g], [x0 - 24, g]], dir, -10), fury: 1 }; }
    if (t < BEAT.kick) { // airborne, feet first toward the spike plate
      const u = win(t, BEAT.leap, BEAT.kick), x = lerp(x0 - 10, tip - 70, u), y = g - 80 - 70 * Math.sin(Math.PI * 0.5 * u) - 26 * (1 - u);
      return { pose: pose([x, y], -28, [[x - 40, y - 60], [x - 10, y - 80]], [[tip - 4 - 4 * (1 - u), y + 20], [x + 30, y + 44]], dir, -6), fury: 1 };
    }
    if (t < 21.45) { // thrown back on an arc, lands sitting
      const u = win(t, BEAT.kick, 21.45), x = lerp(tip - 70, x0 - 110, smooth(u)), y = lerp(g - 150, g - 30, u * u);
      return { pose: pose([x, y], -40 + 20 * u, [[x - 60, y + 10], [x - 40, y + 30]], [[x + 50, y + 40], [x + 40, y + 50]], dir, 10), fury: 1, dizzy: u };
    }
    const up = smooth(win(t, 22.3, 23.0)), x = lerp(x0 - 110, x0, smooth(win(t, 22.3, 23.0)));
    const sit = pose([x, g - 30], -10, [[x - 40, g - 2], [x - 30, g]], [[x + 56, g], [x + 46, g]], dir, 12);
    const st = stand(x, g, dir, 14, -8);
    return { pose: up < 0.02 ? sit : up > 0.98 ? st : mixPose(sit, st, up), fury: 1, dizzy: 1 - win(t, 21.45, 22.6), ground: g };
  }
  // jabbing: alternate fists punch toward the spike tips and pull back; the stance bounces
  const ph = 2 * Math.PI * hz * t, jitter = 3 * noise2D("crmad", 1, t * 6);
  const hip: P2 = [base + jitter, g - 80 + 3 * Math.abs(Math.sin(ph))];
  const sh = shoulderOf(hip, 16, dir, S);
  const e0 = Math.max(0, Math.sin(ph)), e1 = Math.max(0, Math.sin(ph + Math.PI));
  const fist = (e: number, dy: number): P2 => [Math.min(tip - 10, sh[0] + 18 + 50 * e), sh[1] + 10 + dy - 10 * e];
  return { pose: pose(hip, 16, [fist(e0, 4), fist(e1, 16)], [[base + 22, g], [base - 24, g]], dir, -10), fury: t < BEAT.madTf ? 0.45 : 0.9, ground: g };
};

// the same body drawn with the other facing (every angle negated draws identical geometry), so a blend across a turn is
// continuous instead of popping to the mirror image half way
const flip = (p: Pose): Pose => {
  const l = (v?: [number, number]): [number, number] | undefined => (v ? [-v[0], -v[1]] : v);
  return { ...p, facing: (p.facing === -1 ? 1 : -1), torso: -(p.torso ?? 0), head: -(p.head ?? 0), armF: l(p.armF ?? [8, 16]), armB: l(p.armB ?? [-8, 16]), legF: l(p.legF ?? [3, 0]), legB: l(p.legB ?? [-3, 0]) };
};
const mixPose = (a0: Pose, b: Pose, k: number): Pose => {
  const a = (a0.facing ?? 1) === (b.facing ?? 1) ? a0 : flip(a0);
  const n = (x?: number, y?: number) => lerp(x ?? 0, y ?? 0, k);
  const l = (x?: [number, number], y?: [number, number]): [number, number] => [n(x?.[0], y?.[0]), n(x?.[1], y?.[1])];
  return { x: n(a.x, b.x), y: n(a.y, b.y), scale: S, facing: b.facing, torso: n(a.torso, b.torso), head: n(a.head, b.head),
    armF: l(a.armF, b.armF), armB: l(a.armB, b.armB), legF: l(a.legF, b.legF), legB: l(a.legB, b.legB) };
};

// ── OBSESSION (chamber 2): shoulders the left wall from frame 0 (straining), MANIA at 24.5, two body-slams crack the wall,
// the third (25.7) smashes a hole through it and it runs out into the light: 2ND
const obsessionRaw = (t: number): Fig => {
  const g = G(1), dir = -1 as const, wall = faceL(1, t);
  if (t < BEAT.obsTf + 0.35) {
    const shove = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.3 * t);
    return { pose: pushPose(wall, g, dir, 38, shove, 1.4, t), strain: 0.5, rage: 0.45 + 0.5 * win(t, 18, BEAT.obsTf), ground: g };
  }
  const W = faceL(1, BEAT.burst);
  if (t < BEAT.burst + 0.2) { // back off, slam (25.25), back off, slam (25.7)
    const back = (a: number, b: number) => bump(t, a, b);
    const off = 60 * Math.max(back(BEAT.obsTf + 0.35, BEAT.hit1), back(BEAT.hit1 + 0.05, BEAT.burst));
    const x = W + 84 + off;
    const hip: P2 = [x, g - 80];
    const sh = shoulderOf(hip, 30, dir, S);
    return { pose: pose(hip, 30 - 10 * off / 60, [[sh[0] - 30, sh[1] + 30], [sh[0] - 10, sh[1] + 44]], [[x + 16, g], [x + 52, g]], dir, -10), rage: 1, fury: 1, ground: g };
  }
  // through the hole and out to the left (gone by 26.8)
  const x = lerp(W + 84, -80, smooth(win(t, BEAT.burst + 0.2, 26.8)));
  return { pose: walkPose(x, W + 84, dir, g, 24, 110, 30), rage: 1, fury: 0.8, hide: t > 26.8, dim: 1 - win(t, 26.4, 26.8), ground: g };
};

// ── DISCIPLINE (chamber 3, the hero), in its own world (screen y + view offset): braces the right wall, lets go, looks down,
// kneels at the seam, works the hatch loose, drops through to the corridor, walks to the light (1ST), turns back, opens the
// second hatch, reaches down, hauls MOTIVATION up, stands beside it and walks out with it
export const HATCH1_HINGE = HX - HATCH_W / 2, HATCH2_HINGE = HX - HATCH_W / 2;
export const lidAngle1 = (t: number) => 118 * smooth(win(t, BEAT.lid[0], BEAT.lid[1]));
export const lidAngle2 = (t: number) => 118 * smooth(win(t, BEAT.open2[0], BEAT.open2[1]));
const lidEdge = (hinge: number, g: number, a: number): P2 => [hinge + HATCH_W * Math.cos((a * Math.PI) / 180), g - HATCH_W * Math.sin((a * Math.PI) / 180)];
export const CONTACT: P2 = [492, 1460]; // where the hands lock (screen): just under MOTIVATION's ceiling hatch
export const VIEW = (t: number) => PANEL_H * smooth(win(t, BEAT.slide[0], BEAT.slide[1]));
// the hero's (screen) hand during the lift — MOTIVATION's hand stays locked to it until it lets go at 31.35
export const liftHand = (t: number): P2 => {
  const u = smooth(win(t, BEAT.lift[0], 31.35));
  return [lerp(CONTACT[0], 506, u), lerp(CONTACT[1], 1352, u)];
};
const disciplineRaw = (t: number): Fig => {
  const dirR = 1 as const, dirL = -1 as const;
  if (t < BEAT.release) { // the brace: both palms on the right wall's plate, calm
    return { pose: pushPose(faceR(2, t), GR, dirR, 28, 0.3 + 0.1 * Math.sin(2 * Math.PI * 0.6 * t)), ground: GR };
  }
  const wall = faceR(2, BEAT.release);
  const xB = wall - 100; // where the brace left the hip
  if (t < BEAT.look) { // lets go, steps back from the wall
    const u = smooth(win(t, BEAT.release, 11.9)), x = lerp(xB, xB - 60, u);
    const p0 = pushPose(wall, GR, dirR, 28, 0.3), p1 = walkPose(x, xB, dirL, GR, 2, 60, 6);
    return { pose: t < 11.9 ? mixPose(p0, { ...p1, facing: 1 }, u) : stand(x, GR, dirR, 0, 0), ground: GR };
  }
  const xK = HX + 64; // kneels right of the hatch, facing it
  if (t < BEAT.kneel) { // looks down, turns to the seam
    const u = smooth(win(t, BEAT.look, BEAT.kneel)), x = lerp(xB - 60, xK, u);
    return { pose: u < 0.5 ? stand(x, GR, dirR, 6 * u, 30 * u) : walkPose(x, xB - 60, dirL, GR, 10, 60, 6), ground: GR };
  }
  if (t < BEAT.edge) { // kneeling at the hatch; the palm on the seam, then both hands work the ring and lift the lid
    const k = smooth(win(t, BEAT.kneel, BEAT.kneel + 0.7));
    const a = lidAngle1(t), edge = lidEdge(HATCH1_HINGE, GR, Math.min(a, 62));
    const onLid = t > BEAT.grip - 0.15 && a < 62;
    const pull = smooth(win(t, BEAT.lid[0], BEAT.lid[0] + 0.6));
    const hip: P2 = [lerp(xK, xK + 8, pull), lerp(GR - LEG + 4, GR - 50, k)];
    const torso = lerp(4, 34, k) - 24 * pull * (onLid ? 1 : 0.4);
    const hands: P2[] = onLid ? [[edge[0], edge[1] - 2], [edge[0] + 8, edge[1] + 2]]
      : t < BEAT.grip - 0.15 && k > 0.6 ? [[HX + 26, GR - 2], [HX + 40, GR - 1]] // palm flat on the seam
        : (() => { const sh = shoulderOf(hip, torso, dirL, S); return [[sh[0] - 14, sh[1] + 62], [sh[0] - 4, sh[1] + 64]] as P2[]; })();
    const feet: P2[] = [[hip[0] - 20 * k - 6, GR], [hip[0] + 60 * k + 10, GR - 4 * k]];
    return { pose: pose(hip, torso, hands, feet, dirL, 22 * k), ground: GR };
  }
  if (t < BEAT.drop[0]) { // sits on the rim, legs into the opening
    const u = smooth(win(t, BEAT.edge, BEAT.drop[0]));
    const hip: P2 = [lerp(xK + 8, HX + 34, u), lerp(GR - 50, GR - 12, u)];
    return { pose: pose(hip, lerp(10, -6, u), [[HX + 56, GR - 2], [HX + 66, GR - 2]], [[HX + 4, GR + 60 * u], [HX + 14, GR + 56 * u]], dirL, 18), ground: GR };
  }
  if (t < BEAT.walk[0]) { // the drop (body through the opening) → crouched landing → stands up
    const u = win(t, BEAT.drop[0], BEAT.drop[1]);
    if (t < BEAT.drop[1]) {
      const x = lerp(HX + 34, HX, smooth(u * 2)), hipY = lerp(GR - 12, GC - LEG + 2, u * u);
      const sh = shoulderOf([x, hipY], 0, dirL, S);
      return { pose: pose([x, hipY], 0, [[x + 4, sh[1] - 64 * (1 - u) + 30 * u], [x - 6, sh[1] - 60 * (1 - u) + 34 * u]], [[x - 8, hipY + LEG - 2], [x + 8, hipY + LEG]], dirL, 0) };
    }
    const c = 1 - smooth(win(t, BEAT.drop[1] + 0.25, BEAT.walk[0])); // landing crouch then up (turns to the light as it walks off)
    const hip: P2 = [HX, GC - LEG + 4 + 36 * c];
    const sh = shoulderOf(hip, 20 * c, dirL, S);
    return { pose: pose(hip, 20 * c, [[sh[0] - 20, sh[1] + 50], [sh[0] - 4, sh[1] + 60]], [[HX - 22, GC], [HX + 22, GC]], dirL, 0), ground: GC };
  }
  const XM = 800; // the corridor's lit mouth
  if (t < BEAT.turn) { // one calm, even walk to the light; stands in it (1ST)
    const x = lerp(HX, XM, win(t, BEAT.walk[0], BEAT.walk[1]));
    if (t < BEAT.walk[1]) return { pose: walkPose(x, HX, dirR, GC, 4), ground: GC };
    return { pose: stand(XM, GC, dirR, 0, -6), ground: GC };
  }
  const XK = HX + 72; // kneeling spot beside the second hatch
  if (t < BEAT.open2[0]) { // turns back (looks down toward the bottom chamber), then jogs back
    if (t < BEAT.back[0]) return { pose: stand(XM, GC, dirL, 6, 28 * smooth(win(t, BEAT.turn, BEAT.turn + 0.3))), ground: GC };
    const x = lerp(XM, XK, smooth(win(t, BEAT.back[0], BEAT.back[1])));
    return { pose: walkPose(x, XM, dirL, GC, 12, 84, 22), ground: GC };
  }
  if (t < BEAT.prone[0]) { // kneels and opens the second hatch
    const k = smooth(win(t, BEAT.open2[0], BEAT.open2[0] + 0.25)), a = lidAngle2(t), edge = lidEdge(HATCH2_HINGE, GC, Math.min(a, 62));
    const hip: P2 = [XK, lerp(GC - LEG + 4, GC - 50, k)];
    const hands: P2[] = a < 62 ? [[edge[0], edge[1] - 2], [edge[0] + 8, edge[1] + 2]] : [[HX + 50, GC - 2], [HX + 62, GC - 2]];
    return { pose: pose(hip, lerp(10, 34, k), hands, [[XK - 18, GC], [XK + 56 * k + 4, GC - 4 * k]], dirL, 24), ground: GC };
  }
  return heroRescue(t);
};
// prone over the opening (head and shoulders in it, one hand down to MOTIVATION), the haul, standing up, walking out together
const heroRescue = (t: number): Fig => {
  const dirL = -1 as const, dirR = 1 as const, off = PANEL_H; // world = screen + off (the view has slid by now)
  const W = (p: P2): P2 => [p[0], p[1] + off];
  if (t < BEAT.lift[0]) {
    const u = smooth(win(t, BEAT.prone[0], BEAT.prone[1]));
    const hip: P2 = [lerp(HX + 72, HX + 80, u), lerp(GC - 50, GC - 6, u)];
    const torso = lerp(34, 112, u); // head and shoulders down into the opening
    const reach: P2 = t < BEAT.clasp ? W([lerp(HX + 20, CONTACT[0], u), lerp(1360, CONTACT[1] - 2 * (1 - win(t, 30.2, BEAT.clasp)), u)]) : W(CONTACT);
    return { pose: pose(hip, torso, [reach, [HX + 52, GC - 2]], [[hip[0] + 56, GC], [hip[0] + 60 + 8 * u, GC - 2]], dirL, -10 * u) };
  }
  if (t < BEAT.together) { // the haul: rises from prone to kneeling, then stands, the hand pulling up and back
    const u = smooth(win(t, BEAT.lift[0], BEAT.together));
    const hip: P2 = [lerp(HX + 80, HX + 70, u), lerp(GC - 6, GC - LEG + 4, smooth(win(t, 31.35, BEAT.together)))];
    const torso = lerp(112, 10, smooth(win(t, BEAT.lift[0], 31.6)));
    const h = t < 31.35 ? W(liftHand(t)) : (() => { const sh = shoulderOf(hip, torso, dirL, S); return [sh[0] + 4, sh[1] + 64] as P2; })();
    const kneel = 1 - smooth(win(t, 31.35, BEAT.together));
    return { pose: pose(hip, torso, [h, [HX + 60 + 10 * (1 - kneel), GC - 2 - 60 * (1 - kneel)]], [[hip[0] - 8, GC], [hip[0] + 40 * kneel + 12, GC - 2 * kneel]], dirL, -10 + 10 * u), ground: GC };
  }
  if (t < BEAT.leave[0]) { // standing together above the opening; turns toward the light, a hand on MOTIVATION's shoulder
    const turn = smooth(win(t, BEAT.together, BEAT.together + 0.35));
    const x = HX + 70;
    const hip: P2 = [x, GC - LEG + 4];
    const mot = motivation(t).pose, mj = joints(mot);
    const sh = shoulderOf(hip, 0, turn > 0.5 ? dirR : dirL, S);
    return { pose: pose(hip, 0, [[mj.sh[0] + 6, mj.sh[1] + off - 4], [sh[0] + 4, sh[1] + 66]], [[x + 14, GC], [x - 12, GC]], turn > 0.5 ? dirR : dirL, 0), ground: GC };
  }
  const x = lerp(HX + 70, 640, smooth(win(t, BEAT.leave[0], BEAT.leave[1])));
  return { pose: walkPose(x, HX + 70, dirR, GC, 4), ground: GC };
};

// ── MOTIVATION (chamber 4), in screen coordinates: pushes the left wall with big shoves from frame 0, gives up and sits
// (8.9), fades to grey (20–23), looks up as its ceiling hatch opens, stands and reaches, the hands lock (30.55), hauled up
// through the opening, colour back (SAVED), stands beside DISCIPLINE and walks out with it
const motivationRaw = (t: number): Fig => {
  const g = G(3);
  if (t < BEAT.sit) {
    const shove = Math.max(0, Math.sin(2 * Math.PI * 1.6 * t));
    return { pose: pushPose(faceL(3, t), g, -1, 30, shove, 0.6, t), strain: 0.3, ground: g };
  }
  const xP = faceL(3, BEAT.sit) + 100;
  if (t < 9.8) { // stops, turns away from the wall, stumbles back to the middle and sits
    const u = smooth(win(t, BEAT.sit, 9.5)), x = lerp(xP, HX, u);
    if (t < 9.5) return { pose: walkPose(x, xP, 1, g, 18, 70, 4), ground: g };
    const k = smooth(win(t, 9.5, 9.8));
    return { pose: mixPose(stand(HX, g, 1, 18, 20), sitPose(g, 0), k), ground: g };
  }
  const look = smooth(win(t, 29.2, 29.5)); // looks up at the light
  if (t < 29.6) return { pose: sitPose(g, look), ground: g, dim: 1 };
  if (t < BEAT.clasp) { // stands under the hatch, reaches up (on tiptoe) to the hand coming down
    const up = smooth(win(t, 29.6, 30.05)), reach = smooth(win(t, 30.0, BEAT.clasp));
    const hip: P2 = [HX + 2, lerp(g - 22, g - LEG + 4, up) - 12 * reach];
    const target: P2 = [lerp(HX + 20, CONTACT[0], reach), lerp(hip[1] - 60, CONTACT[1] + 2, reach)];
    const sh = shoulderOf(hip, 0, 1, S);
    return { pose: pose(hip, lerp(30, 0, up), [up > 0.5 ? target : [HX + 30, g - 40], [sh[0] - 8, sh[1] + 60]], [[HX + 10, g - 4 * reach], [HX - 12, g - 6 * reach]], 1, -40 * look), ground: g };
  }
  // hauled up: the right hand locked in the hero's until 31.35, then both hands on the corridor rim, then stands up
  const rim = G(2); // the corridor floor on screen (the view has slid)
  const KEYS: [number, number, number][] = [[BEAT.lift[0], HX + 2, g - LEG + 4 - 12], [31.35, HX, 1480], [31.75, HX - 20, rim - 20], [BEAT.together + 0.05, HX - 50, rim - LEG + 4]];
  const at = () => { // hip path
    if (t <= KEYS[0][0]) return [KEYS[0][1], KEYS[0][2]];
    for (let n = 1; n < KEYS.length; n++) if (t <= KEYS[n][0]) { const a = KEYS[n - 1], b = KEYS[n], u = smooth((t - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; }
    return [KEYS[KEYS.length - 1][1], KEYS[KEYS.length - 1][2]];
  };
  const hp = at() as P2;
  if (t < BEAT.together) {
    const h = t < 31.35 ? liftHand(Math.max(t, BEAT.lift[0])) : ([HX - 40, rim - 2] as P2);
    const other: P2 = t < 31.35 ? [h[0] + 14, h[1] + 4] : [HX - 70, rim - 2];
    const climbing = t >= 31.35;
    const feet: P2[] = t < BEAT.lift[0] + 0.1 ? [[HX + 10, g], [HX - 12, g]]
      : climbing ? [[hp[0] + 30, Math.min(rim, hp[1] + 70)], [hp[0] - 4, hp[1] + 86]] : [[hp[0] + 4, hp[1] + LEG - 4], [hp[0] - 8, hp[1] + LEG]];
    return { pose: pose(hp, climbing ? 30 * (1 - win(t, 31.7, BEAT.together)) : 0, [h, other], feet, 1, -30 * (1 - win(t, 31.0, 31.6))), ground: climbing && t > 31.7 ? rim : undefined };
  }
  if (t < BEAT.leave[0]) return { pose: stand(HX - 50, rim, 1, 0, -4), ground: rim };
  const x = lerp(HX - 50, 520, smooth(win(t, BEAT.leave[0], BEAT.leave[1])));
  return { pose: walkPose(x, HX - 50, 1, rim, 4), ground: rim };
};
const sitPose = (g: number, look: number): Pose => {
  const hip: P2 = [HX, g - 22];
  const torso = lerp(34, 6, look);
  const sh = shoulderOf(hip, torso, 1, S);
  return pose(hip, torso, [[sh[0] + 34, g - 36], [sh[0] + 26, g - 30]], [[HX + 52, g], [HX + 44, g]], 1, lerp(34, -40, look));
};
// MOTIVATION's colour: yellow → grey (20–23 s) → yellow again once it is safe (31.5–32.1)
export const motColour = (t: number) => {
  const k = win(t, BEAT.grey[0], BEAT.grey[1]) * (1 - win(t, BEAT.colour[0], BEAT.colour[1]));
  const a = COLORS[3].split(",").map(Number), b = GREY.split(",").map(Number);
  return { c: a.map((v, i) => Math.round(lerp(v, b[i], k))).join(", "), k };
};

// ── continuity: a phase change in any figure never pops ───────────────────────────────────────────────────────────────
// Each figure is authored in phases; wherever two neighbouring phases don't line up (found once by scanning the figure at
// 1/120 s), the new phase is blended in from the old one's last pose over CUT_BLEND s, so no joint ever jumps between frames
const CUT_BLEND = 0.18, CUT_STEP = 1 / 120, CUT_PX = 16;
const jointsOf = (p: Pose) => { const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; };
const cutsOf = (raw: (t: number) => Fig) => {
  const cuts: number[] = [];
  let prev: number[][] | null = null, last = 0;
  for (let i = 0; i * CUT_STEP <= END; i++) {
    const t = i * CUT_STEP, fig = raw(t);
    if (fig.hide) { prev = null; continue; }
    const cur = jointsOf(fig.pose);
    const m = prev ? Math.max(...cur.map((q, n) => Math.hypot(q[0] - prev![n][0], q[1] - prev![n][1]))) : 0;
    if (m > CUT_PX && m > 3 * last) cuts.push(t - CUT_STEP); // a discontinuity, not just fast motion
    prev = cur; last = m;
  }
  return cuts;
};
const continuous = (raw: (t: number) => Fig) => {
  let cuts: number[] | null = null;
  return (t: number): Fig => {
    cuts ??= cutsOf(raw);
    const fig = raw(t);
    if (fig.hide) return fig;
    let b = -1;
    for (const c of cuts) if (c <= t && t < c + CUT_BLEND) b = c;
    if (b < 0) return fig;
    const before = raw(b - 0.002);
    if (before.hide) return fig;
    return { ...fig, pose: mixPose(before.pose, fig.pose, smooth((t - b) / CUT_BLEND)) };
  };
};
export const madness = continuous(madnessRaw), obsession = continuous(obsessionRaw), discipline = continuous(disciplineRaw), motivation = continuous(motivationRaw);
export const CUTS = () => ({ madness: cutsOf(madnessRaw), obsession: cutsOf(obsessionRaw), discipline: cutsOf(disciplineRaw), motivation: cutsOf(motivationRaw) });

// ── art ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const unmute = (c: string) => { const a = c.split(",").map(Number), b = [150, 156, 170]; return a.map((v, i) => Math.round(clamp((v - b[i] * 0.38) / 0.62, 0, 255))).join(", "); };

const Torch: React.FC<{ x: number; y: number; t: number; seed: number }> = ({ x, y, t, seed }) => {
  const fl = 0.75 + 0.25 * noise2D("crtorch", seed, t * 7);
  return (
    <g>
      <ellipse cx={x} cy={y - 6} rx={70 * fl} ry={56 * fl} fill="#F59E0B" opacity={0.09} />
      <rect x={x - 4} y={y} width={8} height={26} fill="#3A2A1C" />
      <path d={`M ${x - 8} ${y} Q ${x} ${P1(y - 30 * fl)} ${x + 8} ${y} Z`} fill="#FBBF24" opacity={0.9} />
      <path d={`M ${x - 4} ${y} Q ${x} ${P1(y - 16 * fl)} ${x + 4} ${y} Z`} fill="#FEF3C7" />
    </g>
  );
};
// the room's back wall: stone blocks, two torches
const Room: React.FC<{ k: number; t: number; top: number; tone: string }> = ({ k, t, top, tone }) => (
  <g>
    <rect x={0} y={top} width={1080} height={PANEL_H} fill={tone} />
    {Array.from({ length: 6 }, (_, r) => Array.from({ length: 9 }, (_, c) => (
      <rect key={`${r}-${c}`} x={(r % 2 ? -60 : 0) + c * 124} y={top + CEIL + r * 44} width={120} height={40} rx={3} fill="#FFFFFF" opacity={0.03} />
    )))}
    <Torch x={300} y={top + 70} t={t} seed={k * 2} />
    <Torch x={680} y={top + 70} t={t} seed={k * 2 + 1} />
    <rect x={0} y={top} width={1080} height={CEIL} fill="#1A1C22" />
    <rect x={0} y={top + FLOOR} width={1080} height={PANEL_H - FLOOR} fill="#14161B" />
    <rect x={0} y={top + FLOOR} width={1080} height={4} fill="#4B515D" />
  </g>
);
// a hazard wall (left or right): hazard stripes, a steel face, spike rows above and below the flat push plate
const Wall: React.FC<{ k: number; side: -1 | 1; face: number; top: number; floor: number; hole?: number; t: number }> = ({ k, side, face, top, floor, hole = 0, t }) => {
  const x0 = side < 0 ? -40 : face, x1 = side < 0 ? face : 1120, gx = grind(k, t);
  const spikes: number[] = [];
  for (let y = top + CEIL + 14; y < floor - 8; y += 30) if (y < floor + PLATE[0] - 6 || y > floor + PLATE[1] + 6) spikes.push(y);
  const id = `crHaz${k}${side < 0 ? "L" : "R"}`;
  return (
    <g transform={`translate(${P1(gx)} 0)`}>
      <defs>
        <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="44" height="44" fill="#151515" /><rect width="22" height="44" fill="#E2B007" />
        </pattern>
      </defs>
      <rect x={x0} y={top + CEIL} width={Math.max(0, x1 - x0)} height={floor - top - CEIL} fill={`url(#${id})`} />
      <rect x={side < 0 ? face - 14 : face} y={top + CEIL} width={14} height={floor - top - CEIL} fill="#5B616C" stroke="#9AA1AD" strokeWidth={2} />
      {/* the flat push plate between the spike rows */}
      <rect x={side < 0 ? face - 4 : face - 6} y={floor + PLATE[0]} width={10} height={PLATE[1] - PLATE[0]} rx={3} fill="#8C939E" />
      {spikes.map((y) => (
        <polygon key={y} points={`${P1(face)},${y - 10} ${P1(face - side * SPIKE)},${y} ${P1(face)},${y + 10}`} fill="#C9CED6" stroke="#5B616C" strokeWidth={1.5} />
      ))}
      {hole > 0 && <WallHole face={face} top={top} floor={floor} k={hole} />}
    </g>
  );
};
// the hole OBSESSION smashes through the left wall (25.7): a jagged opening with light behind it
const WallHole: React.FC<{ face: number; top: number; floor: number; k: number }> = ({ face, top, floor, k }) => {
  const y0 = floor - 230, pts = [[face + 2, floor], [face + 2, y0 + 30], [face - 30, y0], [face - 90, y0 + 18], [-50, y0 - 6], [-50, floor]];
  return (
    <g opacity={k}>
      <polygon points={pts.map((p) => `${P1(p[0])},${P1(p[1])}`).join(" ")} fill="#FFF7E0" style={{ filter: "drop-shadow(0 0 22px rgba(255,236,180,0.9))" }} />
      <polygon points={pts.map((p) => `${P1(p[0])},${P1(p[1])}`).join(" ")} fill="none" stroke="#2A2A2A" strokeWidth={6} />
      <rect x={-50} y={top + CEIL} width={face + 50} height={1} fill="none" />
    </g>
  );
};
// a floor hatch (lid hinged on its left edge, opening up and over to the left); `glow` = the seam lights cyan
const Hatch: React.FC<{ g: number; angle: number; glow?: number; dark?: boolean }> = ({ g, angle, glow = 0, dark = true }) => {
  const x0 = HX - HATCH_W / 2, e = lidEdge(x0, g, angle);
  return (
    <g>
      {angle > 1 && <rect x={x0} y={g} width={HATCH_W} height={PANEL_H - FLOOR} fill={dark ? "#020203" : "#FFF7E0"} />}
      {glow > 0 && <rect x={x0 - 3} y={g - 3} width={HATCH_W + 6} height={9} rx={3} fill="none" stroke="#38BDF8" strokeWidth={3} opacity={glow} style={{ filter: "drop-shadow(0 0 8px #38BDF8)" }} />}
      <line x1={x0} y1={g + 3} x2={P1(e[0])} y2={P1(e[1] + 3)} stroke="#6B5A45" strokeWidth={9} strokeLinecap="round" />
      <line x1={x0} y1={g + 3} x2={P1(e[0])} y2={P1(e[1] + 3)} stroke="#A68A66" strokeWidth={3} strokeLinecap="round" />
      {angle < 60 && <circle cx={P1(lerp(x0, e[0], 0.88))} cy={P1(lerp(g, e[1], 0.88) - 4)} r={5} fill="none" stroke="#D6C3A2" strokeWidth={2.5} />}
      <circle cx={x0} cy={g + 3} r={4} fill="#3A3F4A" />
    </g>
  );
};

// one name pill over a head (x clamped to the 100–880 column); a temporary state under it; a rank tag beside it
const TAG = 34;
const NameTag: React.FC<{ name: string; color: string; head: P2; t: number; hero?: boolean; state?: string; stateK?: number; rank?: string; rankAt?: number; pulse?: number; minY?: number; dim?: number; side?: number; dx?: number }> = ({ name, color, head, t, hero, state, stateK = 0, rank, rankAt = 1e9, pulse = 0, minY = 0, dim = 1, side = 0, dx = 0 }) => {
  const w = measure(name, TAG) + 34, rw = rank ? measure(rank, 26) + 24 : 0, gap = rank && t >= rankAt ? 10 : 0;
  const total = w + (t >= rankAt ? rw + gap : 0);
  // side −1: the tag's right edge at head x + dx (it extends left) · side 1: its left edge at head x + dx · 0: centred
  const want = side < 0 ? head[0] + dx - total / 2 : side > 0 ? head[0] + dx + total / 2 : head[0];
  const cx = Math.min(880 - total / 2, Math.max(100 + total / 2, want));
  const y = Math.max(minY, head[1] - 46 - 18);
  const s = 1 + 0.16 * pulse;
  const x0 = cx - total / 2;
  const rk = t >= rankAt ? Math.min(1, 0.85 + pop((t - rankAt) * TICK) * 0.15) : 0;
  return (
    <g fontFamily={sans} fontWeight={800} opacity={dim}>
      <g transform={`translate(${P1(x0 + w / 2)} ${P1(y + 23)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-(x0 + w / 2))} ${P1(-(y + 23))})`}>
        <rect x={P1(x0)} y={P1(y)} width={P1(w)} height={46} rx={16} fill="rgba(6,8,14,0.86)" stroke={`rgb(${color})`} strokeWidth={hero ? 4 : 3.5}
          style={hero || pulse > 0.05 ? { filter: `drop-shadow(0 0 ${P1(8 + 14 * pulse)}px rgba(${color},0.9))` } : undefined} />
        <text x={P1(x0 + w / 2)} y={P1(y + 35)} textAnchor="middle" fontSize={TAG} fill={hero ? "#FFFFFF" : "#F4F4F6"} letterSpacing={1}>{name}</text>
      </g>
      {state && stateK > 0.02 && (
        <g opacity={P1(stateK)}>
          <rect x={P1(x0 + w / 2 - (measure(state, 22) + 22) / 2)} y={P1(y + 50)} width={P1(measure(state, 22) + 22)} height={30} rx={10} fill={`rgba(${color},0.9)`} />
          <text x={P1(x0 + w / 2)} y={P1(y + 72)} textAnchor="middle" fontSize={22} fill="#0B0B0F">{state}</text>
        </g>
      )}
      {rank && t >= rankAt && (
        <g transform={`translate(${P1(x0 + w + gap + rw / 2)} ${P1(y + 23)}) scale(${P1(rk * 1000) / 1000})`}>
          <rect x={P1(-rw / 2)} y={-23} width={P1(rw)} height={46} rx={12} fill="rgba(8,9,12,0.94)" stroke={rank === "1ST" ? "#FACC15" : rank === "SAVED" ? "#38BDF8" : "#E5E7EB"} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontSize={26} fill={rank === "1ST" ? "#FACC15" : rank === "SAVED" ? "#7DD3FC" : "#F4F4F6"}>{rank}</text>
        </g>
      )}
    </g>
  );
};

// the glowing outline of a transformed racer (INSANITY / MANIA), drawn over its silhouette
const Glow: React.FC<{ p: Pose; color: string; k: number; t: number }> = ({ p, color, k, t }) => {
  const j = joints(p), s = p.scale ?? S;
  const seg = (a: number[], b: number[], c: number[]) => `M ${P1(a[0])} ${P1(a[1])} L ${P1(b[0])} ${P1(b[1])} L ${P1(c[0])} ${P1(c[1])}`;
  const pulse = 0.75 + 0.25 * Math.sin(t * 14);
  return (
    <g opacity={P1(k)} style={{ filter: `drop-shadow(0 0 ${P1(12 * pulse)}px rgb(${color})) drop-shadow(0 0 26px rgba(${color},0.8))` }} fill="none" stroke="#F4FFF4" strokeWidth={5 * s} strokeLinecap="round" strokeLinejoin="round">
      <path d={seg(j.sh, j.aB.e, j.aB.h)} /><path d={seg(j.hip, j.lB.k, j.lB.ft)} /><path d={`M ${P1(j.hip[0])} ${P1(j.hip[1])} L ${P1(j.sh[0])} ${P1(j.sh[1])}`} />
      <path d={seg(j.hip, j.lF.k, j.lF.ft)} /><path d={seg(j.sh, j.aF.e, j.aF.h)} /><circle cx={P1(j.head[0])} cy={P1(j.head[1])} r={22 * s} />
    </g>
  );
};

// the roll call (line 2): each name pill pulses on its own word
export const NAME_AT = [2.2, 3.35, 4.52, 5.62];
const pulseOf = (i: number, t: number) => bump(t, NAME_AT[i] - 0.05, NAME_AT[i] + 0.75);

const Dust: React.FC<{ x: number; y: number; at: number; seed: number; scale?: number }> = ({ x, y, at, seed, scale = 0.7 }) => <Smoke x={x} y={y} at={fr(at)} seed={seed} n={7} life={32} scale={scale} />;

// ── the chambers ────────────────────────────────────────────────────────────────────────────────────────────────────────
const TONES = ["#0B130E", "#150B0D", "#0A111C", "#14120A"];
const Chamber: React.FC<{ k: number; t: number; children?: React.ReactNode }> = ({ k, t, children }) => {
  const top = PANEL_TOP[k], g = G(k);
  const hole = k === 1 ? smooth(win(t, BEAT.burst, BEAT.burst + 0.12)) : 0;
  return (
    <g>
      <Room k={k} t={t} top={top} tone={TONES[k]} />
      <Wall k={k} side={-1} face={faceL(k, t)} top={top} floor={g} hole={hole} t={t} />
      <Wall k={k} side={1} face={faceR(k, t)} top={top} floor={g} t={t} />
      {children}
    </g>
  );
};
// the escape corridor under DISCIPLINE's room (its world y = one room lower): torch-lit stone, a warm light at the mouth (x 840+)
const Corridor: React.FC<{ t: number }> = ({ t }) => {
  const top = PANEL_TOP[2] + PANEL_H, g = GC;
  return (
    <g>
      <defs>
        <linearGradient id="crMouth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFE8B0" stopOpacity="0" /><stop offset="0.7" stopColor="#FFE8B0" stopOpacity="0.45" /><stop offset="1" stopColor="#FFF7E0" stopOpacity="1" /></linearGradient>
      </defs>
      <rect x={0} y={top} width={1080} height={PANEL_H} fill="#0E1320" />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 9 }, (_, c) => (
        <rect key={`${r}-${c}`} x={(r % 2 ? -60 : 0) + c * 124} y={top + CEIL + r * 44} width={120} height={40} rx={3} fill="#FFFFFF" opacity={0.035} />
      )))}
      <Torch x={250} y={top + 80} t={t} seed={11} />
      <rect x={560} y={top} width={520} height={PANEL_H} fill="url(#crMouth)" />
      <rect x={860} y={top + CEIL} width={220} height={FLOOR - CEIL} fill="#FFF7E0" style={{ filter: "drop-shadow(0 0 30px rgba(255,240,200,0.95))" }} />
      <rect x={0} y={g} width={1080} height={PANEL_H - FLOOR} fill="#14161B" />
      <rect x={0} y={g} width={1080} height={4} fill="#4B515D" />
    </g>
  );
};

const unmuted = COLORS.map(unmute);
const Fighter: React.FC<{ k: number; fig: Fig; t: number }> = ({ k, fig, t }) => {
  if (fig.hide) return null;
  if (k === 2) return <Racer pose={fig.pose} color={HERO} focus="cyan" glow={1.2} prop="headband" groundY={fig.ground} chaos={{ calm: 1 }} />;
  if (k === 3) {
    const mc = motColour(t);
    const restored = win(t, BEAT.colour[0], BEAT.colour[1]);
    return <Racer pose={fig.pose} color={restored > 0 ? COLORS[3] : unmute(mc.c)} focus={restored > 0.5 ? "gold" : null} mystery={restored < 0.5} glow={1.1 - 0.6 * mc.k} groundY={fig.ground} dim={1 - 0.3 * mc.k} strain={fig.strain ?? 0} />;
  }
  return <Racer pose={fig.pose} color={k === 1 ? COLORS[1] : unmuted[k]} focus={k === 1 ? "crimson" : null} mystery glow={1.1} groundY={fig.ground}
    strain={fig.strain ?? 0} prop={k === 1 ? "aura" : undefined} rage={fig.rage ?? 0} chaos={{ fury: fig.fury, dizzy: fig.dizzy }} />;
};

export const madTfK = (t: number) => smooth(win(t, BEAT.madTf, BEAT.madTf + 0.6));
export const obsTfK = (t: number) => smooth(win(t, BEAT.obsTf, BEAT.obsTf + 0.5));

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f);
  const mad = madness(t), obs = obsession(t), dis = discipline(t), mot = motivation(t);
  const view = VIEW(t);
  const rescue = t >= BEAT.prone[0]; // from here both rescue figures draw in the shared clip (corridor + shaft + bottom chamber)
  const motInRescue = t >= 29.6;
  const lit2 = smooth(win(t, BEAT.open2[0] + 0.15, BEAT.open2[1])); // light through the second hatch into the bottom chamber
  const shaftTop = G(2) + 0, shaftBot = PANEL_TOP[3] + CEIL;
  const headOf = (p: Pose): P2 => { const j = joints(p); return [j.head[0], j.head[1] - 13]; };
  const disHead = headOf(dis.pose), disHeadS: P2 = [disHead[0], disHead[1] - view];
  const motHead = headOf(mot.pose);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        {PANEL_TOP.map((y, k) => <clipPath key={k} id={`crClip${k}`}><rect x={0} y={y} width={1080} height={PANEL_H} /></clipPath>)}
        <clipPath id="crRescue"><rect x={0} y={PANEL_TOP[2]} width={1080} height={PANEL_H} /><rect x={HX - HATCH_W / 2} y={PANEL_TOP[2] + PANEL_H - 4} width={HATCH_W} height={PANEL_TOP[3] - PANEL_TOP[2] - PANEL_H + 8} /><rect x={0} y={PANEL_TOP[3]} width={1080} height={PANEL_H} /></clipPath>
        <linearGradient id="crBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF2C8" stopOpacity="0.55" /><stop offset="1" stopColor="#FFF2C8" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x={-200} y={-200} width={1480} height={2320} fill="#050608" />
      {/* chamber 1 — MADNESS */}
      <g clipPath="url(#crClip0)">
        <Chamber k={0} t={t}>
          <CeilHatch t={t} />
          <Fighter k={0} fig={mad} t={t} />
          {!mad.hide && <Glow p={mad.pose} color={COLORS[0]} k={madTfK(t)} t={t} />}
          <Impact x={faceR(0, BEAT.kick) - SPIKE} y={G(0) - 120} at={fr(BEAT.kick)} size={0.7} />
          <Shatter x={faceR(0, BEAT.kick) - SPIKE} y={G(0) - 120} at={fr(BEAT.kick)} kind="steel" scale={0.6} dir={-1} />
          <Dust x={HX} y={G(0)} at={BEAT.slam1} seed={21} scale={0.9} />
        </Chamber>
      </g>
      {/* chamber 2 — OBSESSION */}
      <g clipPath="url(#crClip1)">
        <Chamber k={1} t={t}>
          <Cracks t={t} />
          <Fighter k={1} fig={obs} t={t} />
          {!obs.hide && <Glow p={obs.pose} color={COLORS[1]} k={obsTfK(t)} t={t} />}
          <Impact x={faceL(1, BEAT.hit1) + 4} y={G(1) - 140} at={fr(BEAT.hit1)} size={0.55} />
          <Impact x={faceL(1, BEAT.burst) + 4} y={G(1) - 120} at={fr(BEAT.burst)} size={0.9} />
          <Debris t={t} />
          <Dust x={faceL(1, BEAT.burst) + 30} y={G(1)} at={BEAT.burst} seed={9} scale={0.9} />
        </Chamber>
      </g>
      {/* chamber 3 — DISCIPLINE: its own view slides down one room to the corridor (18.6–19.4); the dividers never move */}
      <g clipPath="url(#crClip2)">
        <g transform={`translate(0 ${P1(-view)})`}>
          <Chamber k={2} t={t}>
            <Hatch g={GR} angle={lidAngle1(t)} glow={smooth(win(t, BEAT.seam, BEAT.seam + 0.3)) * (1 - win(t, BEAT.grip, BEAT.grip + 0.3)) * (0.7 + 0.3 * Math.sin(t * 6))} />
          </Chamber>
          <Corridor t={t} />
          <Hatch g={GC} angle={lidAngle2(t)} dark={false} />
          {!rescue && <Fighter k={2} fig={dis} t={t} />}
          {/* the floor slab in front of the falling hero, either side of the opening */}
          {t < BEAT.walk[0] && <>
            <rect x={0} y={GR + 4} width={HX - HATCH_W / 2} height={PANEL_H - FLOOR - 4} fill="#14161B" />
            <rect x={HX + HATCH_W / 2} y={GR + 4} width={1080} height={PANEL_H - FLOOR - 4} fill="#14161B" />
          </>}
          <Dust x={HX} y={GC} at={BEAT.drop[1]} seed={5} scale={0.6} />
        </g>
      </g>
      {/* chamber 4 — MOTIVATION */}
      <g clipPath="url(#crClip3)">
        <Chamber k={3} t={t}>
          <CeilHatch4 t={t} />
          {lit2 > 0 && <polygon points={`${HX - 40},${PANEL_TOP[3] + CEIL} ${HX + 40},${PANEL_TOP[3] + CEIL} ${HX + 120},${G(3)} ${HX - 120},${G(3)}`} fill="url(#crBeam)" opacity={P1(lit2)} />}
          {!motInRescue && <Fighter k={3} fig={mot} t={t} />}
          <Dust x={HX} y={G(3)} at={BEAT.slam4} seed={14} scale={1} />
          <Dust x={faceL(3, BEAT.lurch) + 40} y={G(3)} at={BEAT.lurch} seed={3} />
        </Chamber>
      </g>
      {/* the shaft between the corridor floor and the bottom chamber's ceiling, once the second hatch is open */}
      {lit2 > 0 && <rect x={HX - HATCH_W / 2} y={shaftTop + 4} width={HATCH_W} height={shaftBot - shaftTop - 4} fill="#FFF2C8" opacity={P1(0.25 + 0.5 * lit2)} />}
      {rescue && (
        <g clipPath="url(#crRescue)">
          {motInRescue && <Fighter k={3} fig={mot} t={t} />}
          <g transform={`translate(0 ${-PANEL_H})`}><Fighter k={2} fig={dis} t={t} /></g>
          {t >= BEAT.clasp && t < 31.5 && <circle cx={CONTACT[0]} cy={liftHand(t)[1]} r={P1(16 + 10 * Math.sin(t * 10))} fill="none" stroke="#7DD3FC" strokeWidth={4} opacity={P1(1 - win(t, 31.2, 31.5))} style={{ filter: "drop-shadow(0 0 10px #38BDF8)" }} />}
          <Impact x={CONTACT[0]} y={CONTACT[1]} at={fr(BEAT.clasp)} size={0.35} />
        </g>
      )}
      {/* dividers (fixed) */}
      {PANEL_TOP.map((y, k) => <rect key={k} x={0} y={y} width={1080} height={PANEL_H} fill="none" stroke={k === 2 ? "rgba(56,189,248,0.55)" : "rgba(255,255,255,0.12)"} strokeWidth={k === 2 ? 4 : 2} />)}
      {/* name pills above the heads */}
      <NameTag name="MADNESS" color={COLORS[0]} head={mad.hide ? [HX, PANEL_TOP[0] + 120] : headOf(mad.pose)} t={t} state="INSANITY" stateK={madTfK(t)} rank="3RD" rankAt={BEAT.third} pulse={pulseOf(0, t)} minY={PANEL_TOP[0] + 6} />
      <NameTag name="OBSESSION" color={COLORS[1]} head={obs.hide ? [170, G(1) - 200] : headOf(obs.pose)} t={t} state="MANIA" stateK={obsTfK(t)} rank="2ND" rankAt={BEAT.second} pulse={pulseOf(1, t)} minY={PANEL_TOP[1] + 6} />
      <NameTag name="DISCIPLINE" color={COLORS[2]} head={disHeadS} t={t} hero rank="1ST" rankAt={BEAT.first} pulse={pulseOf(2, t)} side={t >= 31.4 ? 1 : 0} dx={-40} minY={PANEL_TOP[2] + 6} />
      <NameTag name="MOTIVATION" color={win(t, BEAT.colour[0], BEAT.colour[1]) > 0 ? COLORS[3] : motColour(t).c} head={motHead} t={t} rank="SAVED" rankAt={BEAT.saved} pulse={pulseOf(3, t)} side={t >= 29.4 ? -1 : 0} dx={t >= 31.4 ? 40 : -50} minY={motInRescue ? PANEL_TOP[2] + 6 : PANEL_TOP[3] + 6} />
      <Hud t={t} />
    </svg>
  );
};

// MADNESS's ceiling hatch (chamber 1): shut until it is punched open on the jump (33.9), light behind it
const CeilHatch: React.FC<{ t: number }> = ({ t }) => {
  const top = PANEL_TOP[0], open = smooth(win(t, BEAT.jump + 0.08, BEAT.jump + 0.25));
  return (
    <g>
      <rect x={HX - HATCH_W / 2} y={top} width={HATCH_W} height={CEIL} fill={open > 0 ? "#FFF2C8" : "#2A2E36"} opacity={1} />
      {open < 1 && <rect x={HX - HATCH_W / 2} y={top + CEIL - 6} width={HATCH_W * (1 - open)} height={6} fill="#6B5A45" />}
      <rect x={HX - HATCH_W / 2 - 2} y={top + CEIL - 2} width={HATCH_W + 4} height={3} fill="#9AA1AD" />
    </g>
  );
};
// MOTIVATION's ceiling hatch = the corridor floor's second hatch, seen from below
const CeilHatch4: React.FC<{ t: number }> = ({ t }) => {
  const top = PANEL_TOP[3], open = smooth(win(t, BEAT.open2[0] + 0.1, BEAT.open2[1]));
  return (
    <g>
      <rect x={HX - HATCH_W / 2} y={top} width={HATCH_W} height={CEIL} fill={open > 0.05 ? "#FFF2C8" : "#2A2E36"} />
      {open < 1 && <rect x={HX - HATCH_W / 2} y={top + CEIL - 6} width={HATCH_W * (1 - open)} height={6} fill="#6B5A45" />}
      <rect x={HX - HATCH_W / 2 - 2} y={top + CEIL - 2} width={HATCH_W + 4} height={3} fill="#9AA1AD" />
    </g>
  );
};
// cracks spreading on OBSESSION's left wall from the first slam (25.25)
const Cracks: React.FC<{ t: number }> = ({ t }) => {
  const k = smooth(win(t, BEAT.hit1, BEAT.hit1 + 0.2)) * (1 - win(t, BEAT.burst, BEAT.burst + 0.05));
  if (k <= 0) return null;
  const x = faceL(1, BEAT.hit1), y = G(1) - 140;
  return (
    <g stroke="#0A0A0A" strokeWidth={4} fill="none" opacity={k} strokeLinecap="round">
      <path d={`M ${x} ${y} l -26 -34 l -16 -40 M ${x} ${y} l -34 12 l -30 -6 M ${x} ${y} l -18 40 l -26 30`} />
    </g>
  );
};
// chunks of OBSESSION's wall flying out at the burst (25.7)
const Debris: React.FC<{ t: number }> = ({ t }) => {
  const u = t - BEAT.burst;
  if (u < 0 || u > 1.4) return null;
  const x0 = faceL(1, BEAT.burst), g = G(1);
  return (
    <g>
      {[[-1, 120, 30], [-1, 60, 22], [1, 40, 18], [-1, 180, 26], [1, 80, 14]].map(([dir, dist, sz], i) => {
        const k = clamp(u / 0.8), x = x0 + dir * dist * k, y = Math.min(g - sz / 2, g - 160 - 120 * Math.sin(Math.PI * Math.min(1, k * 1.1)) * 0.5 + 160 * k * k);
        return <rect key={i} x={P1(x - sz / 2)} y={P1(y - sz / 2)} width={sz} height={sz * 0.8} rx={3} fill={i % 2 ? "#E2B007" : "#2A2A2A"} transform={`rotate(${P1(dir * 300 * k)} ${P1(x)} ${P1(y)})`} />;
      })}
    </g>
  );
};

// ── the HUD (Zone A, y 220–360, x 100–880): the bet, the callouts, then the one-line prompt ──────────────────────────────
const fit = (text: string, size: number, min: number, w = 760) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const CALLOUTS: [string, number, number][] = [["FIND A WAY", BEAT.release, BEAT.walk[0]], ["GO BACK", BEAT.turn, BEAT.lift[0]], ["BOTH SAFE", BEAT.saved, BEAT.prompt]];
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  if (t >= BEAT.prompt) {
    const age = (t - BEAT.prompt) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 64, 44);
    return (
      <g fontFamily={sans} fontWeight={800}>
        <rect x={110} y={226} width={780} height={120} rx={24} fill="rgba(4,5,8,0.78)" stroke="rgba(250,204,21,0.8)" strokeWidth={3} />
        <text x={490} y={308} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
          transform={`translate(490 286) scale(${P1(s * 1000) / 1000}) translate(-490 -286)`} style={shadow}>{PROMPT}</text>
      </g>
    );
  }
  const call = CALLOUTS.find(([, a, b]) => t >= a && t < b);
  const size = fit(BET, 50, 36);
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={110} y={222} width={780} height={70} rx={20} fill="rgba(4,5,8,0.7)" />
      <text x={490} y={275} textAnchor="middle" fontSize={size} fill="#F4F4F6" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" style={shadow}>{BET}</text>
      {call && (() => {
        const age = (t - call[1]) * TICK, s = 0.8 + 0.2 * Math.min(1, pop(age)), w = measure(call[0], 44) + 56;
        return (
          <g transform={`translate(490 330) scale(${P1(s * 1000) / 1000})`}>
            <rect x={P1(-w / 2)} y={-30} width={P1(w)} height={58} rx={18} fill="rgba(56,189,248,0.95)" />
            <text x={0} y={15} textAnchor="middle" fontSize={44} fill="#06111C">{call[0]}</text>
          </g>
        );
      })()}
    </g>
  );
};

// the fourteen Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.14, 1.87], [2.18, 6.62], [6.93, 8.9], [9.21, 10.97], [11.28, 14.04], [14.35, 16.39], [16.7, 18.35], [19.05, 20.31], [20.62, 22.92], [23.23, 24.69], [25.0, 27.53], [27.84, 29.79], [30.1, 31.37], [32.4, 34.47]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const crushingRoom: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    q("clank", BEAT.lurch, 0.5), q("deep-hit", BEAT.lurch, 0.4), // the walls lurch in
    q("soft-pop", 9.75, 0.2), // MOTIVATION sits down
    q("chime", BEAT.seam, 0.18), // the seam lights up
    q("sub-drop", BEAT.madTf, 0.3), // INSANITY
    q("tap", BEAT.grip, 0.25), q("clank", 17.5, 0.35), // the ring, the lid flips open
    q("whoosh", BEAT.drop[0], 0.3), q("tap", BEAT.drop[1], 0.3), // the drop, the landing
    q("crash", BEAT.kick, 0.4), // MADNESS hits the spikes
    q("chime", BEAT.first, 0.35), // 1ST
    q("sub-drop", BEAT.obsTf, 0.3), q("clank", BEAT.hit1, 0.4), // MANIA, the first slam
    q("crash", BEAT.burst, 0.55), q("thunder", BEAT.burst, 0.35), // the wall bursts
    q("chime", BEAT.second, 0.3), // 2ND
    q("whoosh", BEAT.turn, 0.25), q("clank", BEAT.open2[1] - 0.1, 0.3), // turns back · the second hatch
    q("tap", BEAT.clasp, 0.35), q("chime", BEAT.clasp + 0.05, 0.2), // the hands lock
    q("air-whoosh", BEAT.lift[0], 0.25), q("chime", BEAT.saved, 0.3), // the lift · SAVED
    q("crash", BEAT.slam4, 0.4), q("deep-hit", BEAT.slam4, 0.35), // the empty bottom chamber slams shut
    q("air-whoosh", BEAT.jump, 0.3), q("crash", BEAT.slam1, 0.45), q("chime", BEAT.third, 0.3), // MADNESS out · slam · 3RD
    q("soft-pop", BEAT.prompt, 0.25),
  ],
};
