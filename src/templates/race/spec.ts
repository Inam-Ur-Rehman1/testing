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
};

export const FPS = 30;
export const fr = (s: number) => Math.round(s * FPS);
export const raceOf = (v: VideoSpec) => (v as VideoSpec & { race: RaceSpec }).race;
export const isRace = (v: VideoSpec) => v.template === ("race" as VideoSpec["template"]) && !!raceOf(v);
export const raceFrames = (v: VideoSpec) => fr(raceOf(v).seconds);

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
// and for the finale: wide → close-up on the winner → back out wide for the debate prompt.
export type Focus = { x: number; y: number };
export type Cam = { x: number; y: number; z: number };
type Key = { f: number; target: "wide" | number; z: number };
export const CLOSE = 1.85, WIN_CLOSE = 1.55;
export const cameraKeys = (r: RaceSpec): Key[] => {
  const keys: Key[] = [{ f: 0, target: "wide", z: 1 }];
  const os = outs(r);
  os.forEach((o, k) => {
    const t = fr(o.at);
    const alive = r.racers.map((_, i) => i).filter((i) => i !== o.i && !os.slice(0, k + 1).some((p) => p.i === i));
    const next = os[k + 1] ? os[k + 1].i : alive.includes(winnerIndex(r)) ? winnerIndex(r) : alive[0];
    keys.push({ f: t - 34, target: "wide", z: 1 }, { f: t - 8, target: o.i, z: CLOSE }, { f: t + 24, target: o.i, z: CLOSE });
    if (next !== undefined) keys.push({ f: t + 44, target: next, z: CLOSE * 0.92 });
    keys.push({ f: t + 66, target: "wide", z: 1 });
  });
  const fin = fr(r.finish), w = winnerIndex(r);
  keys.push({ f: fin - 26, target: "wide", z: 1 }, { f: fin + 4, target: w, z: WIN_CLOSE }, { f: fin + 34, target: w, z: WIN_CLOSE }, { f: fr(r.prompt_at), target: "wide", z: 1 });
  // keep keys strictly increasing (layouts space their beats ≥ 4 s apart; this only guards odd specs)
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
  // keep the view inside the 1080 × 1920 stage
  const x = clamp(lerp(A.x, B.x, u), 540 / z, 1080 - 540 / z), y = clamp(lerp(A.y, B.y, u), 875 / z, 1920 - 1045 / z);
  return { x, y, z };
};
// is the camera on a close-up of racer i right now (the fail beat)?
export const closeOn = (r: RaceSpec, f: number): number | null => {
  for (const o of outs(r)) { const t = fr(o.at); if (f >= t - 8 && f <= t + 24) return o.i; }
  return null;
};

// strain 0..1 of racer i at frame f: builds over the 2.5 s before their fail (trembling, red arms, sweat), 0 after it
export const strainOf = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i];
  if (x.out === undefined) return 0;
  const out = fr(x.out);
  return f >= out ? 0 : clamp((f - (out - 75)) / 60);
};
export const impactsOf = (r: RaceSpec) => [...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)), ...(r.events ?? []).map((e) => fr(e.at))];
