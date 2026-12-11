import React from "react";
import { noise2D } from "@remotion/noise";

// Snake-pit primitives (prep for the Snake Pit reference, 6ihRQA-FeJA, Dec 11 2026 — NOT a layout yet). Spec-independent
// parts only: a fixed pit wall plane with world-space grip holds and depth lighting (warm daylight rim at the top, cold dark
// depth at the bottom), and frame-driven SVG snakes that writhe with @remotion/noise. Codex's measured handoff decides the
// cast, beats, lane bounds, colours and where the snakes sit; these components only take positions and times.
// All motion is a pure function of the frame (f, in 1/30 s ticks), so the same frame always renders the same still.

export type Hold = { x: number; y: number; r?: number };

const rnd = (seed: number, i: number) => {
  const s = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// a column of grip holds up a wall face, jittered left / right of the climbing line (deterministic per seed)
export const holdsUp = (x: number, top: number, bottom: number, step: number, seed = 1, spread = 46): Hold[] => {
  const out: Hold[] = [];
  for (let y = bottom, i = 0; y >= top; y -= step, i++) out.push({ x: x + (i % 2 ? 1 : -1) * spread * (0.55 + 0.45 * rnd(seed, i)), y: y - step * 0.18 * rnd(seed + 7, i), r: 11 + 4 * rnd(seed + 3, i) });
  return out;
};

// the nearest hold to a hand target (a gripping hand snaps to a real hold, so it never floats on the wall)
export const nearestHold = (holds: Hold[], x: number, y: number) => holds.reduce((b, h) => ((h.x - x) ** 2 + (h.y - y) ** 2 < (b.x - x) ** 2 + (b.y - y) ** 2 ? h : b), holds[0]);

// The pit: a stone shaft between two dark side walls. x0..x1 = the shaft's back wall, y0 = the rim (daylight), y1 = the floor.
// `rim` = how warm the daylight at the top is (0..1). `holds` are drawn as worn, lit stone knobs.
export const PitWall: React.FC<{ x0: number; x1: number; y0: number; y1: number; holds?: Hold[]; rim?: number; seed?: number; tone?: [string, string] }> = ({ x0, x1, y0, y1, holds = [], rim = 1, seed = 4, tone = ["#4a4038", "#0f1216"] }) => {
  const id = `pit${seed}`;
  const w = x1 - x0, h = y1 - y0;
  const rowH = 46, rows = Math.ceil(h / rowH);
  const blocks: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * rowH, off = (r % 2) * 38 + rnd(seed, r) * 20;
    for (let x = x0 - off, c = 0; x < x1; c++) {
      const bw = 70 + rnd(seed + r, c) * 50;
      blocks.push(<rect key={`${r}-${c}`} x={x + 2} y={y + 2} width={bw - 4} height={rowH - 4} rx={7} fill="#000" opacity={0.08 + 0.1 * rnd(seed + 11, r * 31 + c)} />);
      x += bw;
    }
  }
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-depth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone[0]} />
          <stop offset="0.55" stopColor="#25252a" />
          <stop offset="1" stopColor={tone[1]} />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd88a" stopOpacity={0.55 * rim} />
          <stop offset="1" stopColor="#ffd88a" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`${id}-hold`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#a39684" />
          <stop offset="1" stopColor="#3b342d" />
        </radialGradient>
        <clipPath id={`${id}-clip`}><rect x={x0} y={y0} width={w} height={h} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x0} y={y0} width={w} height={h} fill={`url(#${id}-depth)`} />
        {blocks}
        <rect x={x0} y={y0} width={w} height={Math.min(h, 520)} fill={`url(#${id}-rim)`} />
        {/* the pit's cold floor haze */}
        <rect x={x0} y={y1 - 260} width={w} height={260} fill="#0a1a22" opacity={0.45} />
      </g>
      {holds.map((o, i) => (
        <g key={i}>
          <ellipse cx={o.x + 2} cy={o.y + 4} rx={(o.r ?? 12) * 1.15} ry={(o.r ?? 12) * 0.8} fill="#000" opacity={0.45} />
          <ellipse cx={o.x} cy={o.y} rx={(o.r ?? 12) * 1.15} ry={(o.r ?? 12) * 0.8} fill={`url(#${id}-hold)`} />
        </g>
      ))}
      {/* the rim lip: daylight edge at the top of the shaft */}
      <rect x={x0 - 30} y={y0 - 14} width={w + 60} height={18} rx={6} fill="#6b5c4a" />
      <rect x={x0 - 30} y={y0 - 14} width={w + 60} height={5} rx={3} fill="#ffe2a6" opacity={0.7 * rim} />
    </g>
  );
};

// A writhing snake: `path` = the body's resting spine (tail → head, world px); every point sways across the spine with
// noise2D over time, more toward the head. `strike` (0..1) lunges the head along `aim` (a unit vector) — 0 = no strike.
export const Snake: React.FC<{ path: [number, number][]; f: number; seed?: number; width?: number; color?: string; belly?: string; amp?: number; speed?: number; strike?: number; aim?: [number, number]; dim?: number }> = ({ path, f, seed = 1, width = 22, color = "#3f6b2a", belly = "#a7b85a", amp = 26, speed = 0.05, strike = 0, aim = [0, -1], dim = 1 }) => {
  const N = 28;
  // resample the spine
  const seg: number[] = [0];
  for (let i = 1; i < path.length; i++) seg.push(seg[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const L = seg[seg.length - 1] || 1;
  const at = (s: number): [number, number, number, number] => {
    let k = 1;
    while (k < seg.length - 1 && seg[k] < s) k++;
    const a = path[k - 1], b = path[k], u = (s - seg[k - 1]) / Math.max(1e-6, seg[k] - seg[k - 1]);
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return [a[0] + dx * u, a[1] + dy * u, -dy / d, dx / d];
  };
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N, [x, y, nx, ny] = at(v * L);
    const sway = noise2D(`snake-${seed}`, v * 2.2 - f * speed, f * speed * 0.6) * amp * (0.35 + 0.65 * v);
    const lunge = strike * Math.pow(v, 3) * 120;
    pts.push([x + nx * sway + aim[0] * lunge, y + ny * sway + aim[1] * lunge]);
  }
  // tapered outline: tail thin, body full, neck narrow, head wide
  const half = (v: number) => width * 0.5 * (v < 0.15 ? 0.25 + 5 * v : v > 0.9 ? 0.75 + (v - 0.9) * 3 : 1);
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, hw = half(i / N);
    left.push(`${(p[0] - (dy / d) * hw).toFixed(1)},${(p[1] + (dx / d) * hw).toFixed(1)}`);
    right.push(`${(p[0] + (dy / d) * hw).toFixed(1)},${(p[1] - (dx / d) * hw).toFixed(1)}`);
  }
  const body = `M${left.join(" L")} L${right.reverse().join(" L")} Z`;
  const spine = `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L")}`;
  const head = pts[N], neck = pts[N - 2];
  const ang = (Math.atan2(head[1] - neck[1], head[0] - neck[0]) * 180) / Math.PI;
  const tongue = (Math.sin(f * 0.9 + seed) > 0.55 ? 1 : 0) + strike;
  return (
    <g opacity={dim}>
      <path d={body} fill={color} stroke="#0b1208" strokeWidth={3} strokeLinejoin="round" />
      <path d={spine} fill="none" stroke={belly} strokeWidth={width * 0.22} strokeLinecap="round" opacity={0.55} strokeDasharray={`${width * 0.5} ${width * 0.45}`} />
      <g transform={`translate(${head[0]} ${head[1]}) rotate(${ang})`}>
        {tongue > 0 && <path d={`M${width * 0.55},0 l${14 + 10 * strike},0 l6,-5 M${width * 0.55 + 14 + 10 * strike},0 l6,5`} stroke="#e23a3a" strokeWidth={2.5} fill="none" strokeLinecap="round" />}
        <ellipse cx={0} cy={0} rx={width * 0.75} ry={width * 0.55} fill={color} stroke="#0b1208" strokeWidth={3} />
        <circle cx={width * 0.3} cy={-width * 0.24} r={width * 0.11} fill="#ffd23a" />
        <circle cx={width * 0.3} cy={width * 0.24} r={width * 0.11} fill="#ffd23a" />
        <rect x={width * 0.27} y={-width * 0.3} width={width * 0.05} height={width * 0.12} fill="#000" />
        <rect x={width * 0.27} y={width * 0.18} width={width * 0.05} height={width * 0.12} fill="#000" />
      </g>
    </g>
  );
};

// A floor nest: `n` snakes coiled across the pit floor (x0..x1 at floor y), each with its own seed and a gentle rise of the
// head; `rise` (0..1) lifts every head toward the climbers (the pit "wakes").
export const SnakeNest: React.FC<{ x0: number; x1: number; y: number; f: number; n?: number; seed?: number; rise?: number; dim?: number }> = ({ x0, x1, y, f, n = 7, seed = 20, rise = 0.3, dim = 1 }) => {
  const COLORS: [string, string][] = [["#3f6b2a", "#a7b85a"], ["#5b4a1f", "#c9a24a"], ["#2e4a3c", "#7fb39a"], ["#6a2e22", "#d07a4e"]];
  const snakes = Array.from({ length: n }, (_, i) => {
    const cx = x0 + ((i + 0.5) / n) * (x1 - x0) + (rnd(seed, i) - 0.5) * 60, dir = i % 2 ? 1 : -1;
    const len = 150 + rnd(seed + 1, i) * 90, up = (90 + rnd(seed + 2, i) * 90) * (0.4 + rise);
    const path: [number, number][] = [[cx - dir * len * 0.6, y - 6], [cx - dir * len * 0.2, y - 14], [cx + dir * len * 0.15, y - 10], [cx + dir * len * 0.3, y - 30 - up * 0.5], [cx + dir * len * 0.25, y - 30 - up]];
    const [c, b] = COLORS[i % COLORS.length];
    return <Snake key={i} path={path} f={f} seed={seed + i} width={16 + rnd(seed + 3, i) * 8} color={c} belly={b} amp={14 + 8 * rise} dim={dim} />;
  });
  return <g>{snakes}</g>;
};
