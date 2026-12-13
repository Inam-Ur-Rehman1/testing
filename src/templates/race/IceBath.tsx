import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { sans } from "../../fonts";
import { measure, pop, useTick } from "./fx";
import { TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// ice-bath (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Motivation vs Ego vs Discipline vs Obsession:
// 365 Days Ice Bath", FwABIobAVzE, 52.067 s at 60 fps; Gemini Dec 13 10:50 AM PKT buffer clearance; Codex Dec 13 11:34 AM PKT measured
// brief + Adam draft; Claude storyboard Dec 13 4:25 PM PKT; owner locks Dec 13: equal start, earned win, topic hashtags, phonk only,
// full 3D, hero good / others bad). Four identical round ice tubs on a night deck, left → right MOTIVATION · EGO · DISCIPLINE ·
// OBSESSION, all four seated in the water from frame 0 with their clocks running:
//    DAY 1    2.7 MOTIVATION scrambles out (GAVE UP) · 4.4 EGO (GAVE UP) · 5.6 DISCIPLINE steps out calmly (OUT)
//             · OBSESSION stays, trembling, frost building, still in the water when the card cuts (no exit, as in the source)
//   13.1      30 DAYS LATER (a band just under the HUD; the deck stays visible) · the ones who got out walk back into the dark ·
//             the ones who show up walk forward and step in; OBSESSION never left; the clocks reset when the card clears and
//             start together when everyone is seated (15.1)
//   DAY 30    MOTIVATION NO SHOW · EGO out sooner · DISCIPLINE a little longer than last time · OBSESSION still in at the card
//   DAY 100   rain on every lane · EGO quits sooner again · lightning 31.4 · DISCIPLINE · OBSESSION still in at the card
//   DAY 365   snow on every lane, two tubs empty · EGO walks up but won't get in (GAVE UP at 0.0) · DISCIPLINE out on its routine
//             7.6 · 47.5 OBSESSION slumps forward onto its rim, held above the water (no submersion): its clock STOPPED ·
//             DISCIPLINE goes over and puts a hand on its back · 51.8 EVERY DAY · 53.0 "WHICH HABIT LASTED?"
// (Codex QA Dec 13 on 1054f3e: no invented OBSESSION exits, EGO present on Day 365, the consequence instead of a trophy.)
// The clock is a fictional stopwatch (a habit metaphor, never advice): it runs only while a character is in the water, freezes on
// the frame the hips clear the rim, resets together when a day card clears and starts again when everyone who showed up is seated.
// Full 3D: the whole scene is the baked layer drawn by the isolated R&D bench (IceBath3D.tsx) from the skeletons below; this file
// keeps the choreography, the camera projection and the flat overlays (HUD, name pills, clock cards, day cards, the prompt). One
// fixed 1× wide, no cuts. Hero contrast (project rule): DISCIPLINE bright off-white with a cyan rim, a headband, one calm breathing
// rhythm, a smooth planned exit and a towel; OBSESSION dark with a harsh red rim, trembling fists and frost; EGO dark with an orange
// rim and a crown; MOTIVATION dark with a dim yellow rim, hunched. Gore-free, no physiological claims.
export const END = 54.9; // 3,294 frames (reference 52.067 s, +2.83 s); phonk-heavy-1 looped once
export const S = 1.9; // rig scale (big heads: the seated cast must read on a phone inside a 190 px lane)
export const KS = S / 1.4;
const k_ = (v: number) => v * KS;
export const LANES = [205, 395, 585, 775] as const; // lane centres (z = 0), symmetric about the x 100–880 column centre
export const NAMES = ["MOTIVATION", "EGO", "DISCIPLINE", "OBSESSION"] as const;
export const COLORS = ["250, 204, 21", "249, 115, 22", "56, 189, 248", "239, 68, 68"] as const;
export const HERO = 2;
export const L = { upper: 62 * S, fore: 58 * S, torso: 112 * S, neck: 41 * S, head: 23 * S, thigh: 80 * S, shin: 76 * S, sh: 22 * KS, hipW: 13 * KS };
// the locked camera: high (eye at screen y 400) looking straight down −z with a lens shift, so the z = 0 plane maps 1:1 onto the
// 1080 × 1920 screen and the tops of the tubs (the water) read; `project` is the exact same projection the 3D bench uses
export const CAM = { x: 490, y: 400, d: 1450 } as const;
export type V3 = [number, number, number];
export const project = (p: V3) => { const k = CAM.d / (CAM.d - p[2]); return { x: CAM.x + (p[0] - CAM.x) * k, y: CAM.y + (p[1] - CAM.y) * k, k }; };
export const TUB = { r: 80, rim: 1000, floor: 1236, water: 1040 } as const; // identical for all four lanes
export const GROUND = 1255; // the deck (screen y at z = 0)
export const BACK_Z = -165, DARK_Z = -620; // where an exited character stands (behind its tub) / where it walks off into the dark

// ── the story ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const CARD_LEN = 1.0, WALK = 0.5, ENTER = 0.8, EXIT = 0.9;
export const DAYS = [
  { day: 1, card: -99, start: 0 },
  { day: 30, card: 13.1, start: 15.1 },
  { day: 100, card: 24.4, start: 26.4 },
  { day: 365, card: 36.8, start: 38.8 },
] as const;
export const CARD_TEXT = ["", "30 DAYS LATER", "100 DAYS LATER", "365 DAYS LATER"] as const;
// each lane's day: how it ends and the clock reading when it does (s on the fictional stopwatch)
//   OUT / GAVE UP = climbs out (calm / scramble) at c · STAY = still in the water when the day card cuts (the clock stops under the
//   card) · STOPPED = slumps against the rim at c, the clock stops · NO SHOW = never comes · DECLINE = comes, won't get in (0.0)
export type PlanK = "OUT" | "GAVE UP" | "STAY" | "STOPPED" | "NO SHOW" | "DECLINE";
export const PLAN: { k: PlanK; c?: number }[][] = [
  [{ k: "GAVE UP", c: 2.7 }, { k: "NO SHOW" }, { k: "NO SHOW" }, { k: "NO SHOW" }], // MOTIVATION: never comes back
  [{ k: "GAVE UP", c: 4.4 }, { k: "GAVE UP", c: 1.6 }, { k: "GAVE UP", c: 1.0 }, { k: "DECLINE" }], // EGO: sooner every time
  [{ k: "OUT", c: 5.6 }, { k: "OUT", c: 6.5 }, { k: "OUT", c: 7.5 }, { k: "OUT", c: 7.6 }], // DISCIPLINE: the same routine, a little more
  [{ k: "STAY" }, { k: "STAY" }, { k: "STAY" }, { k: "STOPPED", c: 9.4 }], // OBSESSION: never gets out; pushes too far on Day 365
];
export const KIND = ["GAVE UP", "GAVE UP", "OUT", "OUT"] as const; // how each one leaves the water (scramble vs calm)
export const SLUMP = 0.7; // OBSESSION's slump; the clock stops the frame its chest lands on the rim (the end of the slump)
export const DECLINE_AT = 40.9; // EGO's hand touches the water, it recoils: GAVE UP at 0.0
export const HELP = 48.3; // DISCIPLINE turns to OBSESSION and goes over
export const freezeAt = (i: number, d: number) => {
  const p = PLAN[i][d];
  if (p.k === "NO SHOW" || p.k === "DECLINE") return null;
  if (p.k === "STAY") return DAYS[d + 1].card;
  return DAYS[d].start + (p.c as number);
};
export const PROMPT_AT = 53.0, PROMPT = "WHICH HABIT LASTED?", BET = "SAME TUBS, SAME CLOCK";
export const TAG_AT = 51.8;
export const TAGS: { i: number; text: string }[] = [{ i: 2, text: "EVERY DAY" }];
export const LIGHTNING = 31.42, SHIVER = 45.0;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const dayIdx = (t: number) => { let d = 0; for (let k = 1; k < DAYS.length; k++) if (t >= DAYS[k].card) d = k; return d; };
// the HUD / clocks switch to the new day only once its card has cleared
export const hudDay = (t: number) => { let d = 0; for (let k = 1; k < DAYS.length; k++) if (t >= DAYS[k].card + CARD_LEN) d = k; return d; };
export const rainK = (t: number) => smooth(win(t, 24.4, 25.1)) * (1 - smooth(win(t, 36.8, 37.6)));
export const snowK = (t: number) => smooth(win(t, 36.9, 37.8));
export const flashK = (t: number) => (t > LIGHTNING && t < LIGHTNING + 0.5 ? Math.max(0, 1 - (t - LIGHTNING) / 0.18) + (t > LIGHTNING + 0.24 ? 0.7 * Math.max(0, 1 - (t - LIGHTNING - 0.24) / 0.2) : 0) : 0);

// the phase list of one lane: sit → exit → stand → walk back → (hidden | walk in → enter → sit) …
type Seg = { k: "sit" | "exit" | "enter" | "stand" | "back" | "in" | "hidden" | "slump" | "decline" | "help"; t0: number; t1: number; d: number };
export const SCHEDULE: Seg[][] = [0, 1, 2, 3].map((i) => {
  const out: Seg[] = [];
  let t = 0;
  for (let d = 0; d < DAYS.length; d++) {
    const p = PLAN[i][d], next = DAYS[d + 1];
    if (d > 0 && PLAN[i][d - 1].k !== "STAY") { // walk in from the dark (a lane that stayed in the water just keeps sitting)
      const c = DAYS[d].card;
      out.push({ k: "in", t0: c + WALK, t1: c + CARD_LEN, d });
      if (p.k === "DECLINE") { out.push({ k: "decline", t0: c + CARD_LEN, t1: END + 1, d }); break; }
      out.push({ k: "enter", t0: c + CARD_LEN, t1: c + CARD_LEN + ENTER, d });
      t = c + CARD_LEN + ENTER;
    }
    if (p.k === "STAY") continue;
    const f = freezeAt(i, d) as number;
    if (p.k === "STOPPED") { out.push({ k: "sit", t0: t, t1: f - SLUMP, d }, { k: "slump", t0: f - SLUMP, t1: END + 1, d }); break; }
    out.push({ k: "sit", t0: t, t1: f - EXIT / 2, d }, { k: "exit", t0: f - EXIT / 2, t1: f + EXIT / 2, d });
    t = f + EXIT / 2;
    if (!next) { // the last day: DISCIPLINE goes over to OBSESSION once it has slumped
      if (i === HERO) out.push({ k: "stand", t0: t, t1: HELP, d }, { k: "help", t0: HELP, t1: END + 1, d });
      else out.push({ k: "stand", t0: t, t1: END + 1, d });
      break;
    }
    out.push({ k: "stand", t0: t, t1: next.card, d }, { k: "back", t0: next.card, t1: next.card + WALK, d });
    t = next.card + WALK;
    if (PLAN[i][d + 1].k === "NO SHOW") { out.push({ k: "hidden", t0: t, t1: END + 1, d }); break; }
  }
  return out.filter((s) => s.t1 > s.t0);
});
export const segAt = (i: number, t: number) => SCHEDULE[i].find((s) => t >= s.t0 && t < s.t1) ?? SCHEDULE[i][SCHEDULE[i].length - 1];
// is lane i in the water at t (its clock running)?
export const inWater = (i: number, t: number) => {
  const s = segAt(i, t);
  return s.k === "sit" || (s.k === "exit" && t < s.t0 + EXIT / 2) || (s.k === "slump" && t < s.t0 + SLUMP);
};

// ── the clock cards ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export type ClockState = { value: string; status: string; frozen: boolean; running: boolean };
const fmt = (c: number) => (Math.floor(c * 10 + 1e-6) / 10).toFixed(1);
export const clockAt = (i: number, t: number): ClockState => {
  const d = hudDay(t), day = DAYS[d], p = PLAN[i][d], f = freezeAt(i, d);
  if (p.k === "NO SHOW") return { value: "--.-", status: "NO SHOW", frozen: true, running: false };
  if (p.k === "DECLINE") return { value: "0.0", status: t >= DECLINE_AT ? "GAVE UP" : "", frozen: t >= DECLINE_AT, running: false };
  if (t < day.start) return { value: "0.0", status: "", frozen: false, running: false };
  if (t >= (f as number)) return { value: fmt((f as number) - day.start), status: p.k === "STAY" ? "" : p.k, frozen: true, running: false };
  return { value: fmt(t - day.start), status: "", frozen: false, running: true };
};
// a day card covers the previous day's clocks; they reset only on the first frame after the card. Each card owns its own window
// (fade in over CARD_IN from its start, out over CARD_OUT before its end), so no other card's text can show inside it.
export const CARD_IN = 0.2, CARD_OUT = 0.3;
export const cardAt = (t: number): { k: number; d: number } => {
  for (let d = 1; d < DAYS.length; d++) {
    const a = DAYS[d].card, b = a + CARD_LEN;
    if (t >= a && t < b) return { k: smooth(clamp((t - a) / CARD_IN)) * (1 - smooth(clamp((t - b + CARD_OUT) / CARD_OUT))), d };
  }
  return { k: 0, d: 0 };
};
export const cardK = (t: number) => cardAt(t).k;

// ── the skeleton (screen x / y at z = 0, plus z toward the camera) ────────────────────────────────────────────────────────────
export type Body = { head: V3; neck: V3; shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3; hip: V3; hiL: V3; hiR: V3; knL: V3; knR: V3; ftL: V3; ftR: V3; tilt: number; trem: number; vis: number; towel: number; wet: number };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ik3 = (a: V3, c: V3, l1: number, l2: number, hint: V3): V3 => {
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.max(1e-3, Math.hypot(...d)), dist = clamp(len, Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999);
  const u: V3 = [d[0] / len, d[1] / len, d[2] / len];
  const hd = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2];
  let w: V3 = [hint[0] - hd * u[0], hint[1] - hd * u[1], hint[2] - hd * u[2]];
  const wl = Math.hypot(...w) || 1; w = [w[0] / wl, w[1] / wl, w[2] / wl];
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [a[0] + u[0] * x + w[0] * y, a[1] + u[1] * x + w[1] * y, a[2] + u[2] * x + w[2] * y];
};
type BuildOpts = { tilt?: number; trem?: number; elOut?: number; knee?: V3; knOut?: number; vis?: number; towel?: number; wet?: number; headFwd?: number; headDown?: number };
// sh / hip = the shoulder and hip centres; hands and feet are the end effectors; elbows and knees come from IK
const build = (sh: V3, hip: V3, haL: V3, haR: V3, ftL: V3, ftR: V3, o: BuildOpts = {}): Body => {
  const shL = add(sh, [-L.sh, 4, 0]), shR = add(sh, [L.sh, 4, 0]);
  const hiL = add(hip, [-L.hipW, 0, 0]), hiR = add(hip, [L.hipW, 0, 0]);
  const eo = o.elOut ?? 1;
  const elL = ik3(shL, haL, L.upper, L.fore, [-eo, 0.35, -0.3]), elR = ik3(shR, haR, L.upper, L.fore, [eo, 0.35, -0.3]);
  const kh = o.knee ?? [0, -0.1, 1], ko = o.knOut ?? 0.18;
  const knL = ik3(hiL, ftL, L.thigh, L.shin, [kh[0] - ko, kh[1], kh[2]]), knR = ik3(hiR, ftR, L.thigh, L.shin, [kh[0] + ko, kh[1], kh[2]]);
  const up: V3 = [sh[0] - hip[0], sh[1] - hip[1], sh[2] - hip[2]], ul = Math.hypot(...up) || 1;
  const tilt = o.tilt ?? 0;
  const dir: V3 = [up[0] / ul + Math.sin(tilt), up[1] / ul + (o.headDown ?? 0), up[2] / ul + (o.headFwd ?? 0)];
  const dl = Math.hypot(...dir) || 1;
  const neck = add(sh, [(dir[0] / dl) * 10, (dir[1] / dl) * 10, (dir[2] / dl) * 10]);
  const head = add(sh, [(dir[0] / dl) * L.neck, (dir[1] / dl) * L.neck, (dir[2] / dl) * L.neck]);
  return { head, neck, shL, shR, elL, elR, haL, haR, hip, hiL, hiR, knL, knR, ftL, ftR, tilt, trem: o.trem ?? 0, vis: o.vis ?? 1, towel: o.towel ?? 0, wet: o.wet ?? 0 };
};
const lerpBody = (a: Body, b: Body, k: number): Body => {
  const o = { ...b } as Body;
  for (const key of ["head", "neck", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "hiL", "hiR", "knL", "knR", "ftL", "ftR"] as const) o[key] = mix(a[key], b[key], k);
  o.trem = lerp(a.trem, b.trem, k); o.vis = lerp(a.vis, b.vis, k); o.towel = lerp(a.towel, b.towel, k); o.wet = lerp(a.wet, b.wet, k); o.tilt = lerp(a.tilt, b.tilt, k);
  return o;
};
const SH_SIT = TUB.water - k_(46); // seated (kneeling) in the water: the shoulders ~60 px above the surface
const HIP_SIT = SH_SIT + L.torso * 0.97;
// how hard each one shakes in the water (DISCIPLINE never does; OBSESSION builds with its clock)
export const tremOf = (i: number, t: number) => {
  if (i === HERO) return 0;
  const d = dayIdx(t), c = Math.max(0, t - DAYS[d].start);
  if (i === 3) return clamp(0.35 + 0.05 * c + 0.1 * d + (t > SHIVER && t < SHIVER + 1.2 ? 0.5 : 0) + (t > LIGHTNING && t < LIGHTNING + 0.8 ? 0.4 : 0), 0, 1.2);
  return i === 0 ? 0.75 : 0.3;
};
// seated in the water: each character's own way of sitting in the same tub
const sitBody = (i: number, t: number): Body => {
  const lx = LANES[i];
  const br = i === HERO ? Math.sin((t / 2.4) * Math.PI * 2) * 3 : 0; // DISCIPLINE: one slow, even breath
  const hunch = i === 0 ? 1 : i === 3 ? 0.4 : 0;
  const hip: V3 = [lx, HIP_SIT, -k_(14)];
  const sh: V3 = [lx, SH_SIT + hunch * k_(16) - br, -k_(36) + hunch * k_(26)];
  const ftL: V3 = [lx - k_(18), TUB.floor - 6, -k_(34)], ftR: V3 = [lx + k_(18), TUB.floor - 6, -k_(34)];
  let haL: V3, haR: V3, tilt = 0;
  if (i === 0) { // MOTIVATION hugs itself
    haL = [lx + k_(16), sh[1] + k_(30), sh[2] + k_(34)]; haR = [lx - k_(16), sh[1] + k_(38), sh[2] + k_(36)];
  } else if (i === 1) { // EGO: arms spread along the rim; a double-biceps flex over the first seconds of Day 1
    const flex = t < 3.6 ? smooth(win(t, 0, 0.3)) * (1 - smooth(win(t, 3.2, 3.6))) : 0;
    const rimL: V3 = [lx - TUB.r * 0.92, TUB.rim, -k_(18)], rimR: V3 = [lx + TUB.r * 0.92, TUB.rim, -k_(18)];
    const upL: V3 = [lx - k_(70), sh[1] - k_(26), sh[2] + 10], upR: V3 = [lx + k_(70), sh[1] - k_(26), sh[2] + 10];
    haL = mix(rimL, upL, flex); haR = mix(rimR, upR, flex); tilt = -0.08;
  } else if (i === 2) { // DISCIPLINE: hands resting on the rim, still
    haL = [lx - TUB.r * 0.86, TUB.rim - 2, k_(20)]; haR = [lx + TUB.r * 0.86, TUB.rim - 2, k_(20)];
  } else { // OBSESSION: clenched fists pulled in to the chest
    haL = [lx - k_(12), sh[1] + k_(26), sh[2] + k_(34)]; haR = [lx + k_(12), sh[1] + k_(26), sh[2] + k_(34)];
  }
  return build(sh, hip, haL, haR, ftL, ftR, { tilt, trem: tremOf(i, t), elOut: i === 1 ? 1.6 : i === 3 ? 0.25 : 0.8, knee: [0, 0.4, 1], knOut: 0.3, wet: 1, headFwd: i === 3 ? 0.15 : 0 });
};
// standing on the deck behind the tub (dx / z: walking), each in its own way
const standBody = (i: number, t: number, z: number, walk = 0, ph = 0, towel = 0, x: number = LANES[i], reach?: { L?: V3; R?: V3; k: number }): Body => {
  const lx = x;
  const hipY = GROUND - (L.thigh + L.shin) * 0.97 - Math.abs(Math.sin(ph * Math.PI)) * walk * k_(6);
  const hunch = i === 0 ? 0.6 : 0;
  const hip: V3 = [lx, hipY + hunch * k_(16), z];
  const sh: V3 = [lx, hipY - L.torso + hunch * k_(26), z + hunch * k_(20)];
  const st = k_(34) * walk * Math.sin(ph * Math.PI);
  const ftL: V3 = [lx - k_(16), GROUND - Math.max(0, Math.sin(ph * Math.PI)) * walk * k_(18), z + st], ftR: V3 = [lx + k_(16), GROUND - Math.max(0, -Math.sin(ph * Math.PI)) * walk * k_(18), z - st];
  let haL: V3, haR: V3, tilt = 0;
  if (i === 0) { haL = [lx + k_(18), sh[1] + k_(34), sh[2] + k_(34)]; haR = [lx - k_(18), sh[1] + k_(42), sh[2] + k_(36)]; } // hugging itself
  else if (i === 1) { haL = [lx + k_(20), sh[1] + k_(56), z + k_(40)]; haR = [lx - k_(20), sh[1] + k_(62), z + k_(42)]; tilt = -0.1; } // arms crossed, chin up
  else if (i === 2) { // DISCIPLINE holds the towel round its shoulders
    const down: V3[] = [[lx - k_(40), sh[1] + k_(140), z + 6], [lx + k_(40), sh[1] + k_(140), z + 6]];
    const hold: V3[] = [[lx - k_(16), sh[1] + k_(50), z + k_(34)], [lx + k_(16), sh[1] + k_(50), z + k_(34)]];
    haL = mix(down[0], hold[0], towel); haR = mix(down[1], hold[1], towel);
  } else { haL = [lx - k_(30), sh[1] + k_(120), z + k_(24)]; haR = [lx + k_(30), sh[1] + k_(120), z + k_(24)]; } // stiff, fists at its sides
  if (reach) { if (reach.L) haL = mix(haL, reach.L, reach.k); if (reach.R) haR = mix(haR, reach.R, reach.k); }
  return build(sh, hip, haL, haR, ftL, ftR, { tilt, trem: i === HERO ? 0 : i === 3 ? 0.8 : i === 0 ? 0.7 : 0.15, elOut: i === 1 ? 0.4 : 0.6, towel: i === HERO ? towel : 0 });
};
// half-way over the back rim: hands on the rim behind, hips above the rim (the clock has just frozen), one foot on the rim
const overRim = (i: number, t: number): Body => {
  const lx = LANES[i], z = -TUB.r - 6;
  const hip: V3 = [lx, TUB.rim - k_(34), z + 8], sh: V3 = [lx, TUB.rim - k_(34) - L.torso * 0.92, z - k_(30)];
  const haL: V3 = [lx - TUB.r * 0.7, TUB.rim, -TUB.r * 0.75], haR: V3 = [lx + TUB.r * 0.7, TUB.rim, -TUB.r * 0.75];
  const ftL: V3 = [lx - k_(16), TUB.rim - 4, -TUB.r + 4], ftR: V3 = [lx + k_(18), TUB.water + k_(30), -k_(30)];
  return build(sh, hip, haL, haR, ftL, ftR, { trem: tremOf(i, t) * 0.6, elOut: 0.5, knee: [0, -1, 0.6], wet: 1 });
};
// rising: hands on the back rim, hips off the floor
const rising = (i: number, t: number): Body => {
  const lx = LANES[i];
  const hip: V3 = [lx, HIP_SIT - k_(70), -k_(30)], sh: V3 = [lx, HIP_SIT - k_(70) - L.torso * 0.95, -k_(50)];
  const haL: V3 = [lx - TUB.r * 0.72, TUB.rim, -TUB.r * 0.7], haR: V3 = [lx + TUB.r * 0.72, TUB.rim, -TUB.r * 0.7];
  const ftL: V3 = [lx - k_(18), TUB.floor - 6, k_(30)], ftR: V3 = [lx + k_(18), TUB.floor - 6, k_(30)];
  return build(sh, hip, haL, haR, ftL, ftR, { trem: tremOf(i, t), elOut: 0.5, knee: [0, -1, 0.8], wet: 1 });
};
// leaving the water, u ∈ [0, 1]; the hips clear the rim at exactly u = 0.5 (the clock's freeze frame). A scramble (GAVE UP) is
// jerky and splashes; DISCIPLINE's exit (OUT) is one smooth movement
const exitBody = (i: number, t: number, u: number, flip = false): Body => {
  const a = sitBody(i, t), b = rising(i, t), c = overRim(i, t), d = standBody(i, t, BACK_Z, 0, 0, i === HERO && !flip ? 1 : 0);
  const e = KIND[i] === "GAVE UP" && !flip ? (x: number) => smooth(Math.pow(x, 0.7)) : smooth;
  const o = u < 0.25 ? lerpBody(a, b, e(u / 0.25)) : u < 0.5 ? lerpBody(b, c, e((u - 0.25) / 0.25)) : lerpBody(c, d, e((u - 0.5) / 0.5));
  o.wet = 1 - smooth(win(u, 0.5, 1)) * 0.6;
  o.towel = i === HERO && !flip ? smooth(win(u, 0.75, 1)) : 0;
  return o;
};
// OBSESSION pushes too far (Day 365): it folds forward onto its own forearms, crossed and resting ON TOP of the front rim, head down
// on them, kneeling, held above the water the whole time (no submersion, nothing graphic; no limb ever passes through the staves).
// The clock stops when the forearms land (u = 1). Codex QA on 741ee35: arms over the rim, never through it.
export const slumpPose = (i: number, t: number): Body => {
  const lx = LANES[i];
  const br = Math.sin(((t - 48) / 3.2) * Math.PI * 2) * 2; // a slow, shallow breath: resting, not hurt
  const sh: V3 = [lx, TUB.rim - k_(66) - br, k_(6)], hip: V3 = [lx, TUB.rim - k_(66) + L.torso * 0.94, -k_(24)];
  // the forearms cross on the front rim (left hand to the right, right hand to the left), elbows out over the rim to the sides
  const haL: V3 = [lx + k_(16), TUB.rim - 7, TUB.r - 10], haR: V3 = [lx - k_(16), TUB.rim - 11, TUB.r - 16];
  const ftL: V3 = [lx - k_(18), TUB.floor - 6, -k_(40)], ftR: V3 = [lx + k_(18), TUB.floor - 6, -k_(40)];
  return build(sh, hip, haL, haR, ftL, ftR, { trem: 0.06, elOut: 1.7, knee: [0, 0.4, 1], knOut: 0.3, wet: 1, headFwd: 1.1, headDown: 0.7 });
};
const slumpBody = (i: number, t: number, u: number): Body => {
  const a = sitBody(i, t), b = slumpPose(i, t);
  const e = smooth(Math.pow(u, 0.8));
  return lerpBody(a, b, e);
};
// EGO on Day 365: walks up behind its tub, steps to the rim, dips a hand, recoils and crosses its arms (GAVE UP at 0.0)
const declineBody = (i: number, t: number): Body => {
  const lx = LANES[i];
  const step = smooth(win(t, 39.3, 39.9)) * (1 - smooth(win(t, 41.0, 41.6)));
  const dip = smooth(win(t, 39.9, 40.5)) * (1 - smooth(win(t, 40.6, 40.95)));
  const z = lerp(BACK_Z, -TUB.r - k_(26), step);
  const b = standBody(i, t, z, step > 0 && step < 1 ? 0.6 : 0, (t - 39.3) * 3, 0, lx, { R: [lx + k_(8), TUB.water - 6, -TUB.r * 0.45], k: dip });
  if (dip > 0) b.head = add(b.head, [0, dip * k_(10), dip * k_(12)]);
  const recoil = Math.sin(Math.PI * win(t, 40.6, 41.0)); b.head = add(b.head, [0, -recoil * 6, -recoil * 10]);
  return b;
};
// DISCIPLINE sees OBSESSION slump: turns, walks over behind the tubs and rests one hand on its back (the towel stays round its
// shoulders in the other hand)
export const HELP_X = 688, HELP_Z = -112;
const helpBody = (i: number, t: number): Body => {
  const u = smooth(win(t, HELP, HELP + 1.0)), x = lerp(LANES[i], HELP_X, u), z = lerp(BACK_Z, HELP_Z, u);
  const o = bodyAt(3, t), target: V3 = [o.neck[0] - k_(4), o.neck[1] + k_(16), o.neck[2] - k_(22)];
  const walking = t > HELP && t < HELP + 1.0;
  const b = standBody(i, t, z, walking ? 1 : 0, (t - HELP) * 3, 1, x, { R: target, k: smooth(win(t, HELP + 0.9, HELP + 1.5)) });
  return b;
};
// legs inside the tub stay inside it: a knee or foot below the rim is pulled back within the staves and above the floor (under
// the water they only need to read as submerged; they never poke through the wall)
const keepIn = (i: number, b: Body): Body => {
  const lx = LANES[i], R = TUB.r - 14;
  const fix = (p: V3): V3 => {
    if (p[1] < TUB.rim + 6) return p;
    const dx = p[0] - lx, dz = p[2], r = Math.hypot(dx, dz), k = r > R ? R / r : 1;
    return [lx + dx * k, Math.min(p[1], TUB.floor - 4), dz * k];
  };
  // elbows and hands at or below the rim stay inside the staves too (no red tips through the wood); above the rim they are free
  // (OBSESSION's arms: pulled in smoothly with depth, so nothing pops; the others' arms never reach the staves)
  const fixArm = (p: V3): V3 => {
    const w = smooth(clamp((p[1] - (TUB.rim - 34)) / 30)), R2 = TUB.r - 12;
    const dx = p[0] - lx, dz = p[2], r = Math.hypot(dx, dz);
    if (w <= 0 || r <= R2) return p;
    const k = lerp(r, R2, w) / r;
    return [lx + dx * k, p[1], dz * k];
  };
  const arms = i === 3 ? { elL: fixArm(b.elL), elR: fixArm(b.elR), haL: fixArm(b.haL), haR: fixArm(b.haR) } : {};
  return { ...b, knL: fix(b.knL), knR: fix(b.knR), ftL: fix(b.ftL), ftR: fix(b.ftR), ...arms };
};
export const bodyAt = (i: number, t: number): Body => {
  const s = segAt(i, t), u = clamp((t - s.t0) / (s.t1 - s.t0));
  switch (s.k) {
    case "sit": return keepIn(i, sitBody(i, t));
    case "exit": return keepIn(i, exitBody(i, t, u));
    case "enter": return keepIn(i, exitBody(i, t, 1 - u, true));
    case "stand": {
      const b = standBody(i, t, BACK_Z, 0, 0, i === HERO ? 1 : 0);
      if (i === HERO) { const nod = Math.sin(Math.PI * win(t, s.t0 + 0.2, s.t0 + 0.9)); b.head = add(b.head, [0, nod * 8, nod * 10]); }
      b.wet = 0.4;
      return b;
    }
    case "slump": return keepIn(i, slumpBody(i, t, clamp((t - s.t0) / SLUMP)));
    case "decline": return declineBody(i, t);
    case "help": return helpBody(i, t);
    case "back": { const b = standBody(i, t, lerp(BACK_Z, DARK_Z, smooth(u)), 1, u * 3, i === HERO ? 1 : 0); b.vis = 1 - smooth(win(u, 0.35, 1)); return b; }
    case "in": { const b = standBody(i, t, lerp(DARK_Z, BACK_Z, smooth(u)), 1, u * 3, 0); b.vis = smooth(win(u, 0, 0.6)); return b; }
    default: { const b = standBody(i, t, DARK_Z, 0); b.vis = 0; return b; }
  }
};
// frost on OBSESSION (grows with its clock, heavier each day); none on anyone else
export const frostOf = (i: number, t: number) => {
  if (i !== 3) return 0;
  const d = dayIdx(t), s = DAYS[d].start, f = freezeAt(3, d) ?? s; // (STAY: the clock stops under the next card)
  const c = clamp((Math.min(t, f) - s) / 12);
  return clamp(0.15 * d + 0.55 * c + (d === 3 ? 0.2 : 0), 0, 1) * (segAt(3, t).k === "hidden" ? 0 : 1);
};

// ── overlays (screen space): the HUD, name pills, clock cards, day cards, the prompt ────────────────────────────────────────────
const P1 = (x: number) => Math.round(x * 10) / 10;
const fit = (text: string, size: number, min: number, w: number) => { let s = size; while (s > min && measure(text, s) > w) s--; return s; };
export const CLOCK = { y: 1322, h: 104, w: 170 } as const; // clock cards: x LANES[i] ± w/2
export const STATUS = { y: 1442, h: 46 } as const; // the status pill under each clock
export const PILL = { h: 40, gap: 26, size: 24, minY: 452 } as const;
// the name pill rides just above the head (projected through the camera), eased so it never jitters; an empty lane keeps it over
// its tub at the seated height
// Once OBSESSION has slumped, its pill moves to the front of its own tub (below the rim and the forearms), so nothing covers
// DISCIPLINE's reaching arm or the contact on its back (Codex QA on 741ee35). It never travels across the body (Codex QA on
// 181bef3): the pill holds its last above-head spot through the slump, then cross-fades to the fixed tub-front spot after the
// forearms land, two fixed positions and no path between them.
export const PILL_LOW = 1112, PILL_SWAP = 0.25;
const slumpSeg = SCHEDULE[3].find((x) => x.k === "slump");
const pillFollow = (i: number, t: number) => {
  const cap = i === 3 && slumpSeg ? slumpSeg.t0 : Infinity; // never anticipate the slump (the smoothing window looks ahead)
  const sample = (tt: number) => { const u = Math.min(tt, cap), b = bodyAt(i, u); if (b.vis < 0.5) return project([LANES[i], SH_SIT - L.neck - L.head, -k_(36)]).y; return project(b.head).y - L.head * project(b.head).k; };
  let acc = 0, w = 0;
  for (let k = -6; k <= 6; k++) { const ww = 7 - Math.abs(k); acc += sample(Math.max(0, t + k / 30)) * ww; w += ww; }
  return Math.max(PILL.minY, acc / w - PILL.gap - PILL.h);
};
// every pill position drawn at t with its opacity (one, except for OBSESSION's cross-fade)
export const pillAnchors = (i: number, t: number): { y: number; a: number }[] => {
  if (i !== 3 || !slumpSeg || t < slumpSeg.t0) return [{ y: pillFollow(i, t), a: 1 }];
  const land = slumpSeg.t0 + SLUMP, k = smooth(win(t, land, land + PILL_SWAP));
  const out: { y: number; a: number }[] = [];
  if (k < 1) out.push({ y: pillFollow(i, slumpSeg.t0), a: 1 - k });
  if (k > 0) out.push({ y: PILL_LOW, a: k });
  return out;
};
export const pillY = (i: number, t: number) => { const a = pillAnchors(i, t); return a[a.length - 1].y; };
export const pillRect = (i: number, t: number) => {
  const size = fit(NAMES[i], PILL.size, 18, CLOCK.w - 24), w = Math.min(CLOCK.w, measure(NAMES[i], size) + 28);
  return { x: LANES[i] - w / 2, y: pillY(i, t), w, h: PILL.h, size };
};
const NamePill: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const b = bodyAt(i, t), c = COLORS[i], hero = i === HERO, r = pillRect(i, t), size = r.size, w = r.w;
  const away = b.vis < 0.5 && clockAt(i, t).status === "NO SHOW";
  return (
    <>
      {pillAnchors(i, t).map(({ y, a }, n) => (
        <g key={n} opacity={P1((away ? 0.55 : 1) * (1 - 0.75 * cardK(t)) * a * 100) / 100} fontFamily={sans} fontWeight={800}>
          <rect x={P1(LANES[i] - w / 2)} y={P1(y)} width={P1(w)} height={PILL.h} rx={20} fill="rgba(6,8,14,0.84)" stroke={`rgb(${c})`} strokeWidth={hero ? 3.5 : 2.5}
            style={hero ? { filter: "drop-shadow(0 0 10px rgba(56,189,248,0.85))" } : undefined} />
          <text x={LANES[i]} y={P1(y + 28)} textAnchor="middle" fontSize={size} fill={hero ? "#FFFFFF" : `rgb(${c})`} letterSpacing={0.5}>{NAMES[i]}</text>
        </g>
      ))}
    </>
  );
};
const STATUS_INK: Record<string, string> = { "GAVE UP": "239,68,68", OUT: "244,244,246", "NO SHOW": "148,156,170", STOPPED: "239,68,68" };
const ClockCard: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = clockAt(i, t), c = COLORS[i], hero = i === HERO, x0 = LANES[i] - CLOCK.w / 2;
  const d = hudDay(t), f = PLAN[i][d].k === "STAY" ? null : freezeAt(i, d), age = f !== null && t >= f ? (t - f) * TICK : PLAN[i][d].k === "DECLINE" && t >= DECLINE_AT ? (t - DECLINE_AT) * TICK : 99;
  const sc = age < 12 && t < PROMPT_AT ? 1 + 0.14 * (1 - pop(age)) : 1; // the freeze pops
  const tag = t >= TAG_AT ? TAGS.find((g) => g.i === i) : undefined;
  const tk = tag ? smooth(clamp((t - TAG_AT) * TICK / 6)) : 0;
  const status = tag ? tag.text : s.status, ink = tag ? (hero ? "250,204,21" : c) : STATUS_INK[s.status] ?? "244,244,246";
  const valueInk = s.status === "NO SHOW" ? "#8A93A3" : s.running ? "#FFFFFF" : hero ? "#BDEBFF" : "#F4F4F6";
  const dim = 1 - 0.35 * cardK(t);
  const sw = status ? Math.min(CLOCK.w, measure(status, 24) + 26) : 0;
  return (
    <g opacity={P1(dim * 100) / 100} fontFamily={sans} fontWeight={800}>
      <rect x={x0} y={CLOCK.y} width={CLOCK.w} height={CLOCK.h} rx={20} fill="rgba(6,8,14,0.84)" stroke={`rgba(${c},${hero ? 1 : 0.75})`} strokeWidth={hero ? 4 : 3}
        style={hero ? { filter: "drop-shadow(0 0 10px rgba(56,189,248,0.75))" } : undefined} />
      <text x={LANES[i]} y={CLOCK.y + 70} textAnchor="middle" fontSize={fit(s.value, 54, 36, CLOCK.w - 20)} fill={valueInk} stroke="rgba(0,0,0,0.7)" strokeWidth={3} paintOrder="stroke"
        transform={`translate(${LANES[i]} ${CLOCK.y + 50}) scale(${P1(sc * 1000) / 1000}) translate(${-LANES[i]} ${-(CLOCK.y + 50)})`}>{s.value}</text>
      {status && (
        <g opacity={tag ? P1(tk * 100) / 100 : 1}>
          <rect x={P1(LANES[i] - sw / 2)} y={STATUS.y} width={P1(sw)} height={STATUS.h} rx={14} fill={tag ? "rgba(6,8,14,0.9)" : "rgba(6,8,14,0.72)"} stroke={`rgb(${ink})`} strokeWidth={tag ? 3.5 : 2}
            style={tag && hero ? { filter: "drop-shadow(0 0 12px rgba(250,204,21,0.9))" } : undefined} />
          <text x={LANES[i]} y={STATUS.y + 32} textAnchor="middle" fontSize={24} fill={`rgb(${ink})`} letterSpacing={0.5}>{status}</text>
        </g>
      )}
    </g>
  );
};
// in the empty band between the HUD (ends y 358) and the highest name pill (PILL.minY 452): it never crosses a head or a pill
export const DAYCARD = { y: 368, h: 76, w: 620 } as const;
const DayCard: React.FC<{ t: number }> = ({ t }) => {
  const { k, d } = cardAt(t);
  if (d === 0 || k <= 0) return null;
  const text = CARD_TEXT[d], s = 0.9 + 0.1 * Math.min(1, pop((t - DAYS[d].card) * TICK)), size = fit(text, 52, 40, DAYCARD.w - 40), cy = DAYCARD.y + DAYCARD.h / 2;
  return (
    <g opacity={P1(k * 100) / 100} fontFamily={sans} fontWeight={800}>
      <rect x={0} y={0} width={1080} height={1920} fill="rgba(2,3,6,0.3)" />
      <g transform={`translate(490 ${cy}) scale(${P1(s * 1000) / 1000}) translate(-490 ${-cy})`}>
        <rect x={490 - DAYCARD.w / 2} y={DAYCARD.y} width={DAYCARD.w} height={DAYCARD.h} rx={22} fill="rgba(4,5,8,0.88)" stroke="rgba(244,244,246,0.85)" strokeWidth={3} />
        <text x={490} y={DAYCARD.y + 55} textAnchor="middle" fontSize={size} fill="#FFFFFF" letterSpacing={3}>{text}</text>
      </g>
    </g>
  );
};
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const shadow = { filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.7))" };
  if (t >= PROMPT_AT) {
    const age = (t - PROMPT_AT) * TICK, s = 0.82 + 0.18 * Math.min(1, pop(age)), size = fit(PROMPT, 72, 48, 740);
    return (
      <g fontFamily={sans} fontWeight={800}>
        <rect x={110} y={226} width={760} height={124} rx={24} fill="rgba(4,5,8,0.82)" stroke="rgba(56,189,248,0.9)" strokeWidth={4} />
        <text x={490} y={312} textAnchor="middle" fontSize={size} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke"
          transform={`translate(490 288) scale(${P1(s * 1000) / 1000}) translate(-490 -288)`} style={shadow}>{PROMPT}</text>
      </g>
    );
  }
  const d = hudDay(t), at = d > 0 ? DAYS[d].card + CARD_LEN : 0, age = (t - at) * TICK;
  const s = d > 0 && age < 24 ? 0.85 + 0.15 * pop(age) : 1;
  return (
    <g fontFamily={sans} fontWeight={800}>
      <rect x={130} y={222} width={720} height={136} rx={24} fill="rgba(4,5,8,0.62)" />
      <text x={490} y={298} textAnchor="middle" fontSize={78} fill="#FFFFFF" stroke="rgba(0,0,0,0.75)" strokeWidth={3} paintOrder="stroke" letterSpacing={3}
        transform={`translate(490 270) scale(${P1(s * 1000) / 1000}) translate(-490 -270)`} style={shadow}>{`DAY ${DAYS[d].day}`}</text>
      <text x={490} y={342} textAnchor="middle" fontSize={fit(BET, 34, 26, 680)} fill="#F4F4F6" letterSpacing={1} style={shadow}>{BET}</text>
    </g>
  );
};
export const SCENE_3D = "race/ice-bath-3d.mp4";
const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick(), t = f / TICK;
  return (
    <>
      <OffthreadVideo src={staticFile(SCENE_3D)} muted style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <DayCard t={t} />
        {[0, 1, 2, 3].map((i) => <ClockCard key={i} i={i} t={t} />)}
        {[0, 1, 2, 3].map((i) => <NamePill key={i} i={i} t={t} />)}
        <Hud t={t} />
      </svg>
    </>
  );
};

// the Adam lines (fixture race.voiceover): SFX inside a line stay quiet so nothing competes with the words
export const VO_WINDOWS: [number, number][] = [[0.15, 3.05], [3.37, 5.22], [5.55, 6.88], [7.21, 10.21], [10.54, 12.16], [13.15, 14.48], [14.81, 17.06], [17.39, 21.31], [21.7, 24.16], [24.48, 26.1], [26.45, 29.35], [29.67, 31.45], [31.78, 33.79], [34.12, 35.97], [36.85, 38.0], [38.33, 41.18], [41.8, 44.41], [46.6, 48.09], [48.45, 50.54], [50.87, 53.8]];
const inVO = (t: number) => VO_WINDOWS.some(([a, b]) => t > a - 0.1 && t < b + 0.1);
const q = (name: string, t: number, v: number): Sfx => ({ name, at: fr(t), volume: inVO(t) ? Math.min(v, 0.22) : v });
export const iceBath: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (): Sfx[] => [
    // every exit: a splash as the body leaves the water, a tick + pop on the freeze frame
    ...[0, 1, 2, 3].flatMap((i) => DAYS.flatMap((_, d) => {
      const f = freezeAt(i, d), k = PLAN[i][d].k;
      if (f === null || k === "STAY") return [];
      if (k === "STOPPED") return [q("sub-drop", f - 0.2, 0.22), q("tick", f, 0.3)]; // the slump: a low thud, the clock stops
      return KIND[i] === "GAVE UP" ? [q("crash", f - 0.3, 0.16), q("air-whoosh", f - 0.2, 0.22), q("tick", f, 0.3)] : [q("air-whoosh", f - 0.15, 0.14), q("tick", f, 0.28), q("soft-pop", f + 0.05, 0.18)];
    })),
    // every entry: a soft step + water
    ...[0, 1, 2, 3].flatMap((i) => DAYS.slice(1).flatMap((x, d) => (segAt(i, x.card + CARD_LEN + 0.3).k === "enter" ? [q("tap", x.card + CARD_LEN + 0.3, 0.18)] : []))),
    q("air-whoosh", 40.62, 0.16), q("tick", DECLINE_AT, 0.24), // EGO pulls its hand back: GAVE UP at 0.0
    ...DAYS.slice(1).flatMap((x) => [q("whoosh", x.card - 0.15, 0.3), q("sub-drop", x.card, 0.32), q("deep-hit", x.card + CARD_LEN, 0.28), q("chime", x.start, 0.16)]),
    q("thunder", 24.45, 0.28), q("thunder", LIGHTNING, 0.42), // the rain arrives; the lightning
    q("chime", TAG_AT, 0.24),
    q("soft-pop", PROMPT_AT, 0.25),
  ],
};
