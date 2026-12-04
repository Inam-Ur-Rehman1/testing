import React from "react";
import { useCurrentFrame } from "remotion";
import { joints, type Pose } from "../viral/rig";
import { Bubble, Count, Embers, GoldenSpot, Impact, Racer, Smoke, Tag } from "./fx";
import { clamp, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceRacer, type RaceSpec, type Weather } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// pullup-bar-endurance: 3 colour-coded racers hang on one bar doing reps; time-jump cards (30 / 100 / 365 DAYS LATER)
// shift the weather and the counters; the quitter lets go early, the obsessive burns out, the steady one is still there.
const BAR_Y = 740, GROUND = 1430, SCALE = 1.04, XS = [290, 540, 790];
const PER_DAY: Record<string, number> = { steady: 20, burnout: 45, quitter: 8 };

// reps per frame for each personality (steady 0.75/s; burnout accelerates; quitter fades)
const rate = (x: RaceRacer, f: number) => {
  const out = x.out !== undefined ? fr(x.out) : Infinity;
  if (f >= out) return 0;
  if (x.role === "burnout") return 1 / lerp(24, 15, clamp(f / out));
  if (x.role === "quitter") return 1 / lerp(26, 72, clamp(f / out));
  return 1 / 40;
};
const tables = new Map<string, number[][]>();
const cycles = (r: RaceSpec, i: number, f: number) => {
  const key = JSON.stringify(r.racers.map((x) => [x.role, x.out])) + r.seconds;
  let t = tables.get(key);
  if (!t) {
    const n = fr(r.seconds) + 2;
    t = r.racers.map((x) => { const c = [0]; for (let k = 1; k < n; k++) c.push(c[k - 1] + rate(x, k - 1)); return c; });
    tables.set(key, t);
  }
  const c = t[i];
  return c[Math.min(c.length - 1, Math.max(0, Math.floor(f)))];
};
const liftOf = (c: number) => { const u = c % 1; return u < 0.45 ? smooth(u / 0.45) : u < 0.55 ? 1 : 1 - smooth((u - 0.55) / 0.45); };
const dayAt = (r: RaceSpec, f: number) => { let d = 1; for (const e of r.events ?? []) if (f >= fr(e.at)) d = e.day ?? d; return d; };
export const repsAt = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], done = Math.floor(cycles(r, i, f) + 0.55);
  let bonus = 0;
  for (const e of r.events ?? []) {
    const t = fr(e.at);
    if (x.out !== undefined && t >= fr(x.out)) continue;
    if (f >= t) bonus += Math.round((Math.max(1, e.day ?? 1) - 1) * (PER_DAY[x.role ?? "steady"] ?? 20) * smooth((f - t) / 24) / 10) * 10;
  }
  return done + bonus;
};

const hang = (xc: number, lift: number, legs: number): Pose => {
  const up = lerp(172, 98, lift), bend = lerp(0, 82, lift);
  const base: Pose = { x: 0, y: 0, scale: SCALE, torso: 0, head: -4 * lift, armF: [up, bend], armB: [-up, -bend], legF: [6 + legs * 34, legs * 70], legB: [-6 + legs * 22, legs * 80] };
  const j = joints(base);
  return { ...base, x: xc - (j.aF.h[0] + j.aB.h[0]) / 2, y: BAR_Y - (j.aF.h[1] + j.aB.h[1]) / 2 };
};
// where racer i is and how they look at frame f
const body = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], out = x.out !== undefined ? fr(x.out) : Infinity, after = f - out;
  const c = cycles(r, i, f), lift = liftOf(c);
  const swing = Math.sin(f / 13 + i) * 3;
  if (after < 0) {
    const p = hang(XS[i] + swing, lift, lift * 0.6);
    return { pose: p, fallen: 0, head: joints(p).head, burn: x.role === "burnout" ? clamp((f - (out - 150)) / 120) : 0 };
  }
  // let go: drop to the ground in 12 frames, then sit slumped
  const from = hang(XS[i], 0, 0), t = clamp(after / 12), k = smooth((after - 12) / 14);
  const sit: Pose = { x: XS[i], y: GROUND - 62, scale: SCALE, torso: 26, head: 30, armF: [56, 40], armB: [40, 50], legF: [84, 8], legB: [78, 14] };
  const pose: Pose = after < 12
    ? { ...from, y: from.y + (GROUND - 160 - from.y) * t * t, armF: [lerp(172, 150, t), 10], armB: [lerp(-172, -150, t), -10], legF: [10, 30 * t], legB: [-10, 30 * t] }
    : { x: XS[i], y: lerp(GROUND - 150, sit.y, k), scale: SCALE, torso: lerp(4, sit.torso!, k), head: lerp(0, sit.head!, k), armF: [lerp(150, 56, k), 40 * k], armB: [lerp(-150, 40, k), 50 * k], legF: [lerp(10, 84, k), lerp(30, 8, k)], legB: [lerp(-10, 78, k), lerp(30, 14, k)] };
  return { pose, fallen: k, head: joints(pose).head, burn: 0 };
};

const weatherAt = (r: RaceSpec, f: number): { kind: Weather; k: number } => {
  let kind: Weather = r.weather ?? "clear", at = -999;
  for (const e of r.events ?? []) if (f >= fr(e.at) && e.weather) { kind = e.weather; at = fr(e.at); }
  return { kind, k: clamp((f - at) / 12) };
};
const SKY: Record<Weather, [string, string]> = { clear: ["#191c25", "#161a22"], rain: ["#18202b", "#1a232e"], snow: ["#1d2533", "#24323f"], storm: ["#15181f", "#171c24"], dawn: ["#3a2418", "#181a20"] };

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useCurrentFrame();
  const w = weatherAt(r, f), [top, bottom] = SKY[w.kind];
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="puSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <linearGradient id="puGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={w.kind === "snow" ? "#c9d3de" : "#22252b"} /><stop offset="1" stopColor="#1a1c21" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={GROUND} fill="url(#puSky)" />
      <ellipse cx={540} cy={300} rx={620} ry={260} fill="rgba(190,205,255,0.07)" />
      {/* Day 1: one cold overhead spotlight in the dark (rain on Day 100, snow + embers on Day 365, gold on the winner) */}
      {w.kind === "clear" && <polygon points={`470,0 610,0 960,${GROUND} 120,${GROUND}`} fill="rgba(215,225,255,0.06)" />}
      {/* the live day, huge and faint behind the bar */}
      <text x={540} y={1150} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={300} fill="#fff" opacity={0.05}>{`DAY ${dayAt(r, f)}`}</text>
      {/* posts + bar */}
      {[150, 930].map((x) => <rect key={x} x={x - 9} y={BAR_Y - 20} width={18} height={GROUND - BAR_Y + 20} rx={5} fill="#5b606a" stroke="#2c2f35" strokeWidth={2} />)}
      <rect x={140} y={BAR_Y - 7} width={800} height={14} rx={7} fill="#d0d4da" stroke="#4a4e56" strokeWidth={2} />
      <rect x={0} y={GROUND} width={1080} height={180} fill="url(#puGround)" />
      <GoldenSpot x={XS[winnerIndex(r)]} y={GROUND} at={fr(r.finish)} top={0} />
      {r.racers.map((x, i) => {
        const b = body(r, i, f), out = x.out !== undefined && f >= fr(x.out);
        const j = joints(b.pose);
        return (
          <g key={i}>
            <polygon points={`${XS[i] - 30},${BAR_Y + 12} ${XS[i] + 30},${BAR_Y + 12} ${XS[i] + 130},${GROUND} ${XS[i] - 130},${GROUND}`} fill={rgba(x.color, out ? 0.03 : 0.08)} />
            <Embers x={j.sh[0]} y={j.sh[1] + 40} k={b.burn} seed={i + 2} />
            <Racer pose={b.pose} color={x.color} groundY={out ? GROUND : undefined} glow={out ? 0 : 0.9} dim={out ? lerp(1, 0.45, b.fallen) : 1} strain={strainOf(r, i, f)} />
            {out && <Impact x={XS[i]} y={BAR_Y + 10} at={fr(x.out!)} color={x.color} size={0.8} />}
            {out && <Smoke x={XS[i]} y={GROUND - 8} at={fr(x.out!) + 12} seed={i + 5} />}
            {x.role === "burnout" && out && <Smoke x={XS[i]} y={BAR_Y + 160} at={fr(x.out!)} seed={i + 9} scale={0.8} />}
            <Count x={XS[i]} y={BAR_Y - 46} value={repsAt(r, i, f).toLocaleString("en-US")} color={x.color} size={46} pop={liftOf(cycles(r, i, f)) > 0.95 && !out ? 1 : 0} dim={out ? 0.45 : 1} />
            <Tag x={XS[i]} y={GROUND + 46} text={x.name} color={x.color} dim={out ? 0.45 : 1} maxW={236} />
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={b.head[0]} y={b.head[1] - 26} text={bb.text} at={fr(bb.at)} side={i === 2 ? -1 : 1} />)}
          </g>
        );
      })}
    </svg>
  );
};

export const pullup: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(body(r, i, f).pose); return { x: XS[i], y: (j.hip[1] + j.sh[1]) / 2 }; },
  wide: () => ({ x: 540, y: 940 }),
  live: (r, f) => `DAY ${dayAt(r, f)}`,
  weather: weatherAt,
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 12]), ...(r.events ?? []).map((e) => fr(e.at))],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      for (let f = 1; f < fr(r.seconds); f++) if (Math.floor(cycles(r, i, f) + 0.55) > Math.floor(cycles(r, i, f - 1) + 0.55)) out.push({ name: "rep", at: f, volume: 0.2 });
      if (x.out !== undefined) out.push({ name: "day100-drop", at: fr(x.out), volume: 0.75 }, { name: "crash", at: fr(x.out) + 12, volume: 0.8 });
    });
    for (const e of r.events ?? []) out.push({ name: "air-whoosh", at: fr(e.at) - 6, volume: 0.5 }, { name: "day100-drop", at: fr(e.at), volume: 0.85 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.8 });
    return out;
  },
};
