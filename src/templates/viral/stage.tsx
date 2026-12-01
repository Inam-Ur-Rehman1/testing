import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { rand } from "../../components/Draw";

export const BLACK = "#000000";
export const WARM = "255, 214, 160";

// Warm overhead volumetric spotlight: lamp, cone and floor pool
export const Spotlight: React.FC<{ cx: number; top: number; ground: number; spread?: number; id: string; power?: number }> = ({ cx, top, ground, spread = 280, id, power = 1 }) => {
  const f = useCurrentFrame();
  const flick = 0.96 + 0.04 * Math.sin(f / 7 + cx);
  const k = power * flick;
  return (
    <g>
      <defs>
        <linearGradient id={`cone-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`rgb(${WARM})`} stopOpacity={0.26 * k} />
          <stop offset="1" stopColor={`rgb(${WARM})`} stopOpacity={0.04 * k} />
        </linearGradient>
        <radialGradient id={`pool-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={`rgb(${WARM})`} stopOpacity={0.42 * k} />
          <stop offset="1" stopColor={`rgb(${WARM})`} stopOpacity="0" />
        </radialGradient>
        <filter id={`soft-${id}`} x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <polygon points={`${cx - 26},${top + 18} ${cx + 26},${top + 18} ${cx + spread},${ground} ${cx - spread},${ground}`} fill={`url(#cone-${id})`} filter={`url(#soft-${id})`} />
      <ellipse cx={cx} cy={ground + 6} rx={spread * 1.08} ry={46} fill={`url(#pool-${id})`} />
      <path d={`M ${cx - 34} ${top + 18} L ${cx - 18} ${top} L ${cx + 18} ${top} L ${cx + 34} ${top + 18} Z`} fill="#2a2a2a" />
      <ellipse cx={cx} cy={top + 20} rx={22} ry={6} fill={`rgb(${WARM})`} opacity={0.95 * k} />
      <line x1={cx} y1={top - 60} x2={cx} y2={top} stroke="#333" strokeWidth={3} />
    </g>
  );
};

export const Ground: React.FC<{ y: number; x1?: number; x2?: number; id: string }> = ({ y, x1 = 40, x2 = 1040, id }) => (
  <g>
    <defs>
      <linearGradient id={`gl-${id}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.2" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="0.8" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <line x1={x1} y1={y} x2={x2} y2={y} stroke={`url(#gl-${id})`} strokeWidth={3} />
  </g>
);

// Tracked uppercase label (SVG)
export const Label: React.FC<{ text: string; x: number; y: number; size?: number; opacity?: number; anchor?: "middle" | "start" }> = ({ text, x, y, size = 40, opacity = 0.92, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={sans} fontWeight={700} fontSize={size} letterSpacing={size * 0.32} fill="#FFFFFF" opacity={opacity}>{text}</text>
);

// Small debris / chips
export const Debris: React.FC<{ x: number; y: number; t: number; seed: number; n?: number }> = ({ x, y, t, seed, n = 7 }) => {
  if (t < 0 || t > 1) return null;
  const R = rand(seed);
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const a = -Math.PI * (0.15 + R() * 0.7), v = 120 + R() * 160, s = 3 + R() * 5;
        const px = x + Math.cos(a) * v * t * (R() > 0.5 ? 1 : -1), py = y + Math.sin(a) * v * t + 260 * t * t;
        return <rect key={i} x={px} y={py} width={s} height={s} fill="#D9D3C6" opacity={1 - t} transform={`rotate(${t * 400 + i * 40} ${px} ${py})`} />;
      })}
    </g>
  );
};

// Hook / payoff text block (HTML) — bold, spring-in, glow
export const BigText: React.FC<{ lines: string[]; at: number; until?: number; top: number; size?: number; color?: string }> = ({ lines, at, until, top, size = 70, color = "#FFFFFF" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || (until !== undefined && f >= until)) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 12, stiffness: 170 } });
  // auto-fit: keep every line on one line (Inter Bold ≈ 0.62 em per character, 1000px usable width)
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fit = lines.length > 1 ? Math.min(size, Math.floor(1000 / (longest * 0.62))) : size;
  const out = until !== undefined ? interpolate(f, [until - 6, until], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top, textAlign: "center", fontFamily: sans, fontWeight: 700, fontSize: fit, lineHeight: 1.12, color,
      letterSpacing: 1, opacity: Math.min(1, s * 1.3) * out, transform: `scale(${0.86 + 0.14 * s})`,
      textShadow: "0 0 26px rgba(255,255,255,0.35), 0 4px 18px rgba(0,0,0,0.9)" }}>
      {lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
};

// Final 1.5 s: dim + blur the scene (via the wrapper) and show FOLLOW / FOR MORE
export const EndCard: React.FC<{ from: number; text?: string }> = ({ from, text = "FOLLOW\nFOR MORE" }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const k = interpolate(f, [from, from + 10], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `rgba(0,0,0,${0.62 * k})`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 96, lineHeight: 1.1, letterSpacing: 10, color: "#FFFFFF", textAlign: "center",
        opacity: k, transform: `scale(${0.92 + 0.08 * k})`, textShadow: "0 0 30px rgba(255,255,255,0.35)" }}>
        {text.split("\n").map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};
export const blurFor = (f: number, from: number) => (f < from ? 0 : interpolate(f, [from, from + 10], [0, 10], { extrapolateRight: "clamp" }));
