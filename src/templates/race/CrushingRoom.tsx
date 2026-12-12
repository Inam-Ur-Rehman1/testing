import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { noise2D } from "@remotion/noise";
import { sans } from "../../fonts";
import { joints, type Pose } from "../viral/rig";
import { measure, pop, useTick } from "./fx";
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
//          the hands lock · 30.9 the lift · 32.1 both feet on the corridor floor: colour returns with SAVED · 32.3 the empty
//          bottom chamber slams shut
//   32.0   both stand together above the opening, then walk to the light · 33.35 MADNESS jumps out through its ceiling hatch
//          as its spikes slam shut: 3RD (33.85) · 34.55 "WOULD YOU GO BACK?"
// Full 3D since Codex's Dec 12 QA (owner rule: every character and the whole set in 3D): the scene is the baked layer drawn by
// the isolated R&D bench (CrushingRoom3D.tsx) from the pose functions below; this file keeps the choreography + flat overlays.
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
  edge: 18.0, drop: [18.35, 18.9] as [number, number], slide: [18.3, 18.95] as [number, number], walk: [19.7, 23.1] as [number, number],
  leap: 20.4, kick: 20.75, grey: [20.0, 23.0] as [number, number], first: 23.2, obsTf: 24.5, hit1: 25.25, burst: 25.7, second: 26.85,
  turn: 27.7, back: [28.2, 29.2] as [number, number], open2: [29.2, 29.6] as [number, number], prone: [29.6, 30.2] as [number, number],
  clasp: 30.55, lift: [30.9, 31.95] as [number, number], colour: [32.1, 32.45] as [number, number], saved: 32.1, slam4: 32.3,
  together: 32.0, leave: [32.8, 35.2] as [number, number], jump: 33.35, slam1: 33.75, third: 33.85, prompt: 34.55,
};
// the roll call (line 2): each fighter makes its own visible brace on its spoken name (Codex Dec 12: no flat roll call)
export const NAME_AT = [2.2, 3.35, 4.52, 5.62];
export const rollCall = (i: number, t: number) => Math.sin(Math.PI * clamp((t - NAME_AT[i] + 0.05) / 0.7));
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
export const grind = (k: number, t: number) => 1.6 * noise2D("crgrind", k * 3.1, t * 9);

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

export type Fig = { pose: Pose; dim?: number; hide?: boolean; fury?: number; strain?: number; dizzy?: number; ground?: number; rage?: number };

// ── MADNESS (chamber 1): jabs at the right spikes from frame 0 (fists stop short of the tips), turns into INSANITY (14 s),
// a flying kick into the spikes is thrown back in sparks (20.4–21.4), sprawls, gets up, ends under its ceiling hatch and
// jumps out through it as the spikes slam shut (33.9 → 3RD)
const madnessRaw = (t: number): Fig => {
  const g = G(0), dir = 1 as const;
  const tip = faceR(0, t) - SPIKE;
  const hz = t < BEAT.madTf ? 3.0 : 4.4;
  const base = (t < 31 ? tip - 96 : lerp(tip - 96, HX, smooth(win(t, 31, 32.95)))) + 22 * rollCall(0, t);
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
    const rc = rollCall(1, t), shove = Math.max(0.5 + 0.5 * Math.sin(2 * Math.PI * 1.3 * t), rc);
    return { pose: pushPose(wall, g, dir, 38 + 12 * rc, shove, 1.4, t), strain: 0.5, rage: 0.45 + 0.5 * win(t, 18, BEAT.obsTf), ground: g };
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
    const rc = rollCall(2, t);
    return { pose: pushPose(faceR(2, t), GR, dirR, 28 + 10 * rc, 0.3 + 0.1 * Math.sin(2 * Math.PI * 0.6 * t) + 0.6 * rc), ground: GR };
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
const legReach = (h: number) => Math.sqrt(Math.max(0, (LEG - 0.6) ** 2 - h * h)); // foot distance for a near-straight leg at hip height h
const heroRescue = (t: number): Fig => {
  const dirL = -1 as const, dirR = 1 as const, off = PANEL_H; // world = screen + off (the view has slid by now)
  const W = (p: P2): P2 => [p[0], p[1] + off];
  if (t < BEAT.lift[0]) {
    const u = smooth(win(t, BEAT.prone[0], BEAT.prone[1]));
    const hip: P2 = [lerp(HX + 72, HX + 80, u), lerp(GC - 50, GC - 11, u)];
    const torso = lerp(34, 112, u); // head and shoulders down into the opening
    const reach: P2 = t < BEAT.clasp ? W([lerp(HX + 20, CONTACT[0], u), lerp(1360, CONTACT[1] - 2 * (1 - win(t, 30.2, BEAT.clasp)), u)]) : W(CONTACT);
    const r = legReach(GC - hip[1]); // no knee ever dips into the slab (Codex Dec 12 QA)
    const XK = HX + 72; // the front foot stays where it knelt (knee up), the rear leg lies straight along the floor
    return { pose: pose(hip, torso, [reach, [HX + 52, GC - 2]], [[XK - 18, GC], [hip[0] + Math.max(12, r), GC]], dirL, -10 * u) };
  }
  if (t < BEAT.together) { // the haul: rises from prone to kneeling, then stands, the hand pulling up and back
    const u = smooth(win(t, BEAT.lift[0], BEAT.together));
    const hip: P2 = [lerp(HX + 80, HX + 70, u), lerp(GC - 11, GC - LEG + 4, smooth(win(t, 31.35, BEAT.together)))];
    const torso = lerp(112, 10, smooth(win(t, BEAT.lift[0], 31.6)));
    const h = t < 31.35 ? W(liftHand(t)) : (() => { const sh = shoulderOf(hip, torso, dirL, S); return [sh[0] + 4, sh[1] + 64] as P2; })();
    const kneel = 1 - smooth(win(t, 31.35, BEAT.together));
    const r = legReach(GC - hip[1]); // the legs draw in under the body as it rises; knees always above the floor
    return { pose: pose(hip, torso, [h, [HX + 60 + 10 * (1 - kneel), GC - 2 - 60 * (1 - kneel)]], [[HX + 54, GC], [hip[0] + Math.max(12, r), GC]], dirL, -10 + 10 * u), ground: GC };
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
    const rc = rollCall(3, t), shove = Math.max(0, Math.sin(2 * Math.PI * 1.6 * t), rc);
    return { pose: pushPose(faceL(3, t), g, -1, 30 + 12 * rc, shove, 0.6, t), strain: 0.3, ground: g };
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

// one name pill over a head (x clamped to the 100–880 column); a temporary state under it; a rank tag beside it
const TAG = 34;
// Codex Dec 12 QA: a pill never sits within 20 px of its own head (it moves beside the head instead), a state (INSANITY /
// MANIA) is mounted beside its name pill (never under it, across the head), the pulsing pill is clamped on its scaled box
// incl. stroke and glow, and during the rescue both pills move into fixed lanes at the top of the corridor (`lane`)
type Lane = { x: number; y: number; side: -1 | 1; k: number };
type TagIn = { name: string; head: P2; t: number; state?: string; stateK?: number; rank?: string; rankAt?: number; pulse?: number; minY?: number; lane?: Lane; dim?: number };
export const tagLayout = ({ name, head, t, state, stateK = 0, rank, rankAt = 1e9, pulse = 0, minY = 0, lane }: TagIn) => {
  const GAP = 10, w = measure(name, TAG) + 34, ranked = !!rank && t >= rankAt, rw = rank ? measure(rank, 26) + 24 : 0;
  const sw = state && stateK > 0.02 ? measure(state, 22) + 24 : 0;
  const total = (sw ? sw + GAP : 0) + w + (ranked ? rw + GAP : 0);
  const s = 1 + 0.16 * pulse, grow = (w * (s - 1)) / 2 + 4 + 14 * pulse; // the pulse's extra half-width + stroke + glow
  // follow the head: centred above it, or beside it when the pill would come within 20 px of the head
  let x0 = head[0] - total / 2, y = head[1] - 46 - 18;
  if (y < minY) {
    y = minY;
    if (y + 46 + 20 > head[1] - 2) x0 = head[0] < 490 ? head[0] + 18 + 20 : head[0] - 18 - 20 - total;
  }
  if (lane && lane.k > 0) {
    const lx = lane.side < 0 ? lane.x : lane.x - total;
    // sideways first, then up, so the pill never sweeps across the other fighter's head on its way into the lane
    x0 = lerp(x0, lx, Math.min(1, lane.k * 1.5)); y = lerp(y, lane.y, lane.k * lane.k);
  }
  x0 = Math.min(880 - grow - total, Math.max(100 + grow, x0));
  const nx = x0 + (sw ? sw + GAP : 0); // the name pill's left edge
  // a thin leader line from a lane pill down to its own head (stops 20 px short of the head)
  let leader: [P2, P2, number] | null = null;
  if (lane && lane.k > 0.05) {
    const a: P2 = [nx + w / 2, y + 46], hc: P2 = [head[0], head[1] + 13], d = Math.hypot(a[0] - hc[0], a[1] - hc[1]) || 1, r = 17 + 20;
    if (d > r + 12) leader = [a, [hc[0] + ((a[0] - hc[0]) / d) * r, hc[1] + ((a[1] - hc[1]) / d) * r], lane.k];
  }
  return { GAP, w, ranked, rw, sw, total, s, grow, x0, y, nx, leader };
};
const NameTag: React.FC<TagIn & { color: string; hero?: boolean }> = (props) => {
  const { name, color, t, hero, state, stateK = 0, rank, rankAt = 1e9, pulse = 0, dim = 1 } = props;
  const { GAP, w, ranked, rw, sw, s, x0, y, nx, leader } = tagLayout(props);
  const rk = ranked ? Math.min(1, 0.85 + pop((t - rankAt) * TICK) * 0.15) : 0;
  return (
    <g fontFamily={sans} fontWeight={800} opacity={dim}>
      {leader && <line x1={P1(leader[0][0])} y1={P1(leader[0][1])} x2={P1(leader[1][0])} y2={P1(leader[1][1])} stroke={`rgb(${color})`} strokeWidth={2.5} strokeLinecap="round" opacity={P1(0.85 * leader[2])} />}
      <g transform={`translate(${P1(nx + w / 2)} ${P1(y + 23)}) scale(${P1(s * 1000) / 1000}) translate(${P1(-(nx + w / 2))} ${P1(-(y + 23))})`}>
        <rect x={P1(nx)} y={P1(y)} width={P1(w)} height={46} rx={16} fill="rgba(6,8,14,0.86)" stroke={`rgb(${color})`} strokeWidth={hero ? 4 : 3.5}
          style={hero || pulse > 0.05 ? { filter: `drop-shadow(0 0 ${P1(6 + 8 * pulse)}px rgba(${color},0.9))` } : undefined} />
        <text x={P1(nx + w / 2)} y={P1(y + 35)} textAnchor="middle" fontSize={TAG} fill={hero ? "#FFFFFF" : "#F4F4F6"} letterSpacing={1}>{name}</text>
      </g>
      {sw > 0 && (
        <g opacity={P1(stateK)}>
          <rect x={P1(x0)} y={P1(y + 8)} width={P1(sw)} height={30} rx={10} fill={`rgba(${color},0.9)`} />
          <text x={P1(x0 + sw / 2)} y={P1(y + 30)} textAnchor="middle" fontSize={22} fill="#0B0B0F">{state}</text>
        </g>
      )}
      {ranked && (
        <g transform={`translate(${P1(nx + w + GAP + rw / 2)} ${P1(y + 23)}) scale(${P1(rk * 1000) / 1000})`}>
          <rect x={P1(-rw / 2)} y={-23} width={P1(rw)} height={46} rx={12} fill="rgba(8,9,12,0.94)" stroke={rank === "1ST" ? "#FACC15" : rank === "SAVED" ? "#38BDF8" : "#E5E7EB"} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontSize={26} fill={rank === "1ST" ? "#FACC15" : rank === "SAVED" ? "#7DD3FC" : "#F4F4F6"}>{rank}</text>
        </g>
      )}
    </g>
  );
};
// the rescue lanes (29.4 s on): MOTIVATION top-left, DISCIPLINE top-right of the corridor, clear of both heads and the hands
export const LANE_Y = PANEL_TOP[2] + 6;
const laneK = (t: number) => smooth(win(t, 29.4, 29.75));

// the roll call (line 2): each name pill pulses on its own word
const pulseOf = (i: number, t: number) => bump(t, NAME_AT[i] - 0.05, NAME_AT[i] + 0.75);

// MADNESS's pill clears while it leaps up through the hatch (no room beside its head for INSANITY + MADNESS), then comes back
// over the empty chamber with 3RD
export const madTagK = (t: number) => 1 - smooth(win(t, BEAT.jump - 0.1, BEAT.jump + 0.08)) + smooth(win(t, BEAT.third - 0.04, BEAT.third + 0.1));
export const madTfK = (t: number) => smooth(win(t, BEAT.madTf, BEAT.madTf + 0.6));
export const obsTfK = (t: number) => smooth(win(t, BEAT.obsTf, BEAT.obsTf + 0.5));

// the scene itself is the baked full-3D layer (owner Dec 12 11:57 AM PKT: full 3D cast and world; Codex [READY FOR CLAUDE
// CODE — FIX | PR #73]): the isolated R&D bench (CrushingRoom3D.tsx) draws every fighter, chamber, hazard wall, spike, hatch and
// the corridor as Three.js geometry from these same pose functions and beats under one locked camera whose z = 0 plane maps
// 1:1 onto the screen, and bake-crushing-room.sh bakes it to this file (WebGL never runs in the production bundle). Only the
// screen-space overlays stay flat: the name pills, rank tags and the HUD, placed on the same head positions.
// the four pills' inputs at time t (screen space: DISCIPLINE's world is shifted by its panel view)
const headOf = (p: Pose): P2 => { const j = joints(p); return [j.head[0], j.head[1] - 13]; };
export const screenOf = (k: number, t: number): { head: P2; hands: P2[]; hide: boolean } => {
  const fig = [madness, obsession, discipline, motivation][k](t), j = joints(fig.pose);
  const dy = k === 2 ? (t >= BEAT.prone[0] ? PANEL_H : VIEW(t)) : 0;
  return { head: [j.head[0], j.head[1] - dy], hands: [[j.aF.h[0], j.aF.h[1] - dy], [j.aB.h[0], j.aB.h[1] - dy]], hide: !!fig.hide };
};
export const tagsAt = (t: number): TagIn[] => {
  const mad = madness(t), obs = obsession(t), dis = discipline(t), mot = motivation(t), view = VIEW(t);
  const disHead = headOf(dis.pose), disHeadS: P2 = [disHead[0], disHead[1] - (t >= BEAT.prone[0] ? PANEL_H : view)];
  return [
    { name: "MADNESS", head: mad.hide ? [HX, PANEL_TOP[0] + 120] : headOf(mad.pose), t, state: "INSANITY", stateK: madTfK(t), rank: "3RD", rankAt: BEAT.third, pulse: pulseOf(0, t), minY: PANEL_TOP[0] + 6, dim: madTagK(t) },
    { name: "OBSESSION", head: obs.hide ? [170, G(1) - 200] : headOf(obs.pose), t, state: "MANIA", stateK: obsTfK(t), rank: "2ND", rankAt: BEAT.second, pulse: pulseOf(1, t), minY: PANEL_TOP[1] + 6 },
    { name: "DISCIPLINE", head: disHeadS, t, rank: "1ST", rankAt: BEAT.first, pulse: pulseOf(2, t), minY: PANEL_TOP[2] + 6, lane: { x: 870, y: LANE_Y, side: 1, k: laneK(t) } },
    { name: "MOTIVATION", head: headOf(mot.pose), t, rank: "SAVED", rankAt: BEAT.saved, pulse: pulseOf(3, t), minY: t >= 29.6 ? PANEL_TOP[2] + 6 : PANEL_TOP[3] + 6, lane: { x: 110, y: LANE_Y, side: -1, k: laneK(t) } },
  ];
};
export const SCENE_3D = "race/crushing-room-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = sec(f);
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {tagsAt(t).map((g, i) => <NameTag key={g.name} {...g} color={i === 3 ? (win(t, BEAT.colour[0], BEAT.colour[1]) > 0 ? COLORS[3] : motColour(t).c) : COLORS[i]} hero={i === 2} />)}
        <Hud t={t} />
      </svg>
    </>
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
export const VO_WINDOWS: [number, number][] = [[0.14, 1.87], [2.17, 3.48], [4.55, 6.39], [6.93, 8.9], [9.21, 10.97], [11.28, 14.04], [14.35, 16.39], [16.69, 19.71], [20.05, 22.35], [22.7, 24.46], [25.0, 27.53], [27.84, 30.08], [30.38, 32.79], [33.09, 34.37]];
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
