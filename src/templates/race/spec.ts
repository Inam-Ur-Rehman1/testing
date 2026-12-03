// Multi-competitor race & elimination studio (user, 2026-12-03): zero voiceover, driving synth music + SFX, colour-coded
// stickmen, live counters, dynamic close-up camera on every fail, a debate prompt on the final frame — no brand end card.
import type { VideoSpec } from "../../types";

export const RACE_LAYOUTS = ["pullup-bar-endurance", "rope-climb-race", "barbell-elimination", "mountain-climb-race"] as const;
export type RaceLayout = (typeof RACE_LAYOUTS)[number];

export type RaceRacer = {
  name: string; // "FEAR" — colour-coded tag under / above the racer
  color: string; // "r, g, b"
  out?: number; // seconds: the fail beat (cracks, drops, falls, burns out) — absent for finishers
  callout?: string; // 2–3 words shown on the close-up of the fail ("FEAR FOLDS")
  winner?: boolean;
  mystery?: boolean; // dark silhouette with a ??? tag (barbell)
  role?: "steady" | "surge" | "burnout" | "quitter" | "rookie" | "comeback" | "falsepeak" | "storm";
  bubbles?: { at: number; text: string }[]; // tiny 2–3 word speech bubbles
};
export type RaceEvent = { at: number; card: string; weather?: Weather; day?: number }; // time-jump title card
export type Weather = "clear" | "rain" | "snow" | "storm" | "dawn";
export type RaceSpec = {
  layout: RaceLayout;
  seconds: number; // 25–35 s
  header: string; // the bet, on screen from frame 0
  racers: RaceRacer[];
  counter?: { from: number; to: number; unit: string }; // barbell KG
  events?: RaceEvent[]; // pull-up: 30 / 100 / 365 DAYS LATER
  finish: number; // seconds: the winner's moment (last one holding / reaches the top)
  prompt_at: number; // seconds: the debate prompt appears and holds to the last frame
  end_prompt: string; // "WHICH ONE ARE YOU?"
  false_peak?: number; // mountain: seconds when the leader hits the false peak
  weather?: Weather; // base weather
  resets?: RaceReset[]; // attention resets between the beats (the generator keeps a reset at least every 4 s)
};
// an attention reset: the camera pushes in on one racer (at = seconds, focus = racer index), holds, and pulls back out wide
export type RaceReset = { at: number; focus: number; z?: number };

// Timing (user, 2026-12-03: 60 fps): race videos render at 60 fps, but every beat, camera key and effect is authored in ticks
// of 1/30 s (fr = seconds → ticks). The studio reads a continuous tick clock (frame × TICK / fps), so 60 fps samples the same
// motion twice as often — smoother zooms and limbs, identical timing.
export const FPS = 60;
export const TICK = 30;
export const fr = (s: number) => Math.round(s * TICK);
export const raceOf = (v: VideoSpec) => (v as VideoSpec & { race: RaceSpec }).race;
export const isRace = (v: VideoSpec) => v.template === ("race" as VideoSpec["template"]) && !!raceOf(v);
export const raceFrames = (v: VideoSpec) => Math.round(raceOf(v).seconds * FPS);

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const rgba = (c: string, a: number) => `rgba(${c},${a})`;
export const shade = (c: string, k: number) => c.split(",").map((x) => Math.round(Number(x) * k)).join(", ");

// eliminations in time order
export const outs = (r: RaceSpec) => r.racers.map((x, i) => ({ i, at: x.out })).filter((o): o is { i: number; at: number } => o.at !== undefined).sort((a, b) => a.at - b.at);
export const winnerIndex = (r: RaceSpec) => Math.max(0, r.racers.findIndex((x) => x.winner));
export const isOut = (r: RaceSpec, i: number, f: number) => r.racers[i].out !== undefined && f >= fr(r.racers[i].out!);

// ── camera ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// The layout says where each racer is (racerPos) and what the wide shot looks at; the camera eases between keyframes:
// wide → close-up on the racer about to fail → hold through the fail + callout → pan to the next survivor → wide …
// and for the finale: wide → close-up on the winner → back out wide for the debate prompt. Attention resets (r.resets) add a
// push-in on one racer between the beats (the opening tease on the fake-out lead, any 40 % / 80 % runtime reset).
// The subject is centred on Zone B (y 850, see zones.ts); at z = 1 the scene maps 1:1 onto the screen.
export type Focus = { x: number; y: number };
export type Cam = { x: number; y: number; z: number };
type Key = { f: number; target: "wide" | number; z: number };
export const CLOSE = 1.85, WIN_CLOSE = 1.55, TEASE_Z = 1.35, STAGE_MID = 850;
// key offsets in ticks — scripts/race_studio.py (attention_moments) mirrors these numbers
export const KEY = { pre: 34, close: 8, hold: 24, pan: 44, wide: 66, finPre: 26, finClose: 4, finHold: 34, resetIn: 18, resetHold: 24, resetOut: 18 } as const;
export const cameraKeys = (r: RaceSpec): Key[] => {
  const keys: Key[] = [{ f: 0, target: "wide", z: 1 }];
  const os = outs(r);
  os.forEach((o, k) => {
    const t = fr(o.at);
    const alive = r.racers.map((_, i) => i).filter((i) => i !== o.i && !os.slice(0, k + 1).some((p) => p.i === i));
    const next = os[k + 1] ? os[k + 1].i : alive.includes(winnerIndex(r)) ? winnerIndex(r) : alive[0];
    keys.push({ f: t - KEY.pre, target: "wide", z: 1 }, { f: t - KEY.close, target: o.i, z: CLOSE }, { f: t + KEY.hold, target: o.i, z: CLOSE });
    if (next !== undefined) keys.push({ f: t + KEY.pan, target: next, z: CLOSE * 0.92 });
    keys.push({ f: t + KEY.wide, target: "wide", z: 1 });
  });
  for (const s of r.resets ?? []) {
    const t = fr(s.at), z = s.z ?? TEASE_Z, held = t + KEY.resetIn + KEY.resetHold;
    keys.push({ f: t, target: "wide", z: 1 }, { f: t + KEY.resetIn, target: s.focus, z }, { f: held, target: s.focus, z }, { f: held + KEY.resetOut, target: "wide", z: 1 });
  }
  const fin = fr(r.finish), w = winnerIndex(r);
  keys.push({ f: fin - KEY.finPre, target: "wide", z: 1 }, { f: fin + KEY.finClose, target: w, z: WIN_CLOSE }, { f: fin + KEY.finHold, target: w, z: WIN_CLOSE }, { f: fr(r.prompt_at), target: "wide", z: 1 });
  // keep keys strictly increasing (the generator spaces beats and resets apart; this only guards odd specs)
  return keys.sort((a, b) => a.f - b.f).filter((k, i, a) => i === 0 || k.f > a[i - 1].f);
};

export const cameraAt = (r: RaceSpec, f: number, pos: (i: number, f: number) => Focus, wide: (f: number) => Focus): Cam => {
  const keys = cameraKeys(r);
  const at = (k: Key) => (k.target === "wide" ? { ...wide(f), z: k.z } : { ...pos(k.target, f), z: k.z });
  let a = keys[0], b = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i].f <= f) { a = keys[i]; b = keys[Math.min(keys.length - 1, i + 1)]; } }
  const u = b.f > a.f ? smooth((f - a.f) / (b.f - a.f)) : 0;
  const A = at(a), B = at(b);
  const breathe = a.target === "wide" && b.target === "wide" ? 1 + 0.018 * Math.sin(f / 70) : 1;
  const z = lerp(A.z, B.z, u) * breathe;
  // keep the view inside the 1080 × 1920 stage (z = 1 → x 540, y 850: the scene maps 1:1 onto the screen)
  const x = clamp(lerp(A.x, B.x, u), 540 / z, 1080 - 540 / z), y = clamp(lerp(A.y, B.y, u), STAGE_MID / z, 1920 - (1920 - STAGE_MID) / z);
  return { x, y, z };
};
// is the camera on a close-up of racer i right now (the fail beat)?
export const closeOn = (r: RaceSpec, f: number): number | null => {
  for (const o of outs(r)) { const t = fr(o.at); if (f >= t - KEY.close && f <= t + KEY.hold) return o.i; }
  return null;
};

// ── single-focus colour hierarchy (user, 2026-12-03) ─────────────────────────────────────────────────────────────────
// One racer carries a neon accent per beat, so the eye locks onto one subject: crimson while it strains and fails, gold for
// the winner from the finale push-in on, cyan for the active racer otherwise — the fake-out lead the opening tease is on,
// then the next racer to fail, then the winner. Everyone else keeps a muted version of their own colour.
export type Accent = "gold" | "cyan" | "crimson";
export const ACCENTS: Record<Accent, string> = { gold: "250, 204, 21", cyan: "56, 189, 248", crimson: "239, 68, 68" }; // #FACC15 #38BDF8 #EF4444
export const STRAIN = 75; // ticks of strain before a fail (trembling, red arms, sweat)
export const focusAt = (r: RaceSpec, f: number): { i: number; accent: Accent } => {
  const w = winnerIndex(r), os = outs(r);
  if (f >= fr(r.finish) - KEY.finPre) return { i: w, accent: "gold" };
  for (const o of os) { const t = fr(o.at); if (f >= t - STRAIN && f < t + KEY.hold + 6) return { i: o.i, accent: "crimson" }; }
  for (const s of r.resets ?? []) { const t = fr(s.at); if (f >= t && f < t + KEY.resetIn + KEY.resetHold + KEY.resetOut) return { i: s.focus, accent: "cyan" }; }
  const first = r.resets?.[0];
  if (first && os.length && f < fr(os[0].at) - STRAIN) return { i: first.focus, accent: "cyan" };
  const next = os.find((o) => fr(o.at) > f);
  return { i: next ? next.i : w, accent: "cyan" };
};

// the leader at tick f among the racers still in (the DAY 1 rookie never leads), with a little hysteresis so the header's
// "X LEADS" line never flickers between two close racers; `height` = progress 0..1 of racer i at tick f
const leaders = new WeakMap<RaceSpec, Map<string, number[]>>();
export const leaderAt = (r: RaceSpec, tag: string, height: (i: number, f: number) => number, f: number, margin = 0.02) => {
  let byTag = leaders.get(r);
  if (!byTag) leaders.set(r, (byTag = new Map()));
  let t = byTag.get(tag);
  if (!t) {
    t = [];
    let cur = -1;
    for (let k = 0; k <= fr(r.seconds) + 1; k++) {
      const alive = r.racers.map((_, i) => i).filter((i) => !isOut(r, i, k) && r.racers[i].role !== "rookie");
      if (!alive.length) { t.push(Math.max(0, cur)); continue; }
      const best = alive.reduce((a, b) => (height(b, k) > height(a, k) ? b : a));
      if (cur < 0 || !alive.includes(cur) || height(best, k) > height(cur, k) + margin) cur = best;
      t.push(cur);
    }
    byTag.set(tag, t);
  }
  return t[Math.max(0, Math.min(t.length - 1, Math.floor(f)))];
};

// strain 0..1 of racer i at frame f: builds over the 2.5 s before their fail (trembling, red arms, sweat), 0 after it
export const strainOf = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i];
  if (x.out === undefined) return 0;
  const out = fr(x.out);
  return f >= out ? 0 : clamp((f - (out - STRAIN)) / 60);
};
export const impactsOf = (r: RaceSpec) => [...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)), ...(r.events ?? []).map((e) => fr(e.at))];
