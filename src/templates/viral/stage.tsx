import React, { createContext, useContext } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { rand } from "../../components/Draw";
import { LINE_HEIGHT, TRACKING, fitCaption, fitLabel, fitLines } from "./textfit";
import { SAFE, SCENE_TEXT_W } from "./layout";
import { SafeDebug } from "./rig";
import { textWidth } from "./textfit";
const DBG: React.CSSProperties = { outline: "3px solid #00FF00" };

export const BLACK = "#000000";
export const WARM = "255, 214, 160";
// Spotlight colour accent of the current video (rotated per video for a varied channel grid)
export const PaletteCtx = createContext<string>(WARM);
export const usePalette = () => useContext(PaletteCtx);

// Warm overhead volumetric spotlight: lamp, cone and floor pool
export const Spotlight: React.FC<{ cx: number; top: number; ground: number; spread?: number; id: string; power?: number; cord?: number; poolRy?: number }> = ({ cx, top, ground, spread = 280, id, power = 1, cord = 60, poolRy = 30 }) => {
  const f = useCurrentFrame();
  const WARM = usePalette();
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
      <ellipse cx={cx} cy={ground + 6} rx={spread * 1.08} ry={poolRy} fill={`url(#pool-${id})`} />
      <path d={`M ${cx - 34} ${top + 18} L ${cx - 18} ${top} L ${cx + 18} ${top} L ${cx + 34} ${top + 18} Z`} fill="#2a2a2a" />
      <ellipse cx={cx} cy={top + 20} rx={22} ry={6} fill={`rgb(${WARM})`} opacity={0.95 * k} />
      {cord > 0 && <line x1={cx} y1={top - cord} x2={cx} y2={top} stroke="#333" strokeWidth={3} />}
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
export const Label: React.FC<{ text: string; x: number; y: number; size?: number; opacity?: number; anchor?: "middle" | "start"; maxWidth?: number; tracking?: number; fill?: string }> = ({ text, x, y, size = 40, opacity = 0.92, anchor = "middle", maxWidth = SCENE_TEXT_W, tracking = 0.32, fill = "#FFFFFF" }) => {
  const debug = useContext(SafeDebug);
  const fit = fitLabel(text, size, tracking, maxWidth);
  // SVG adds the letter-spacing after the last glyph too: shift centred labels by half of it so they stay optically centred
  const dx = anchor === "middle" ? fit.spacing / 2 : 0;
  const w = textWidth(text, fit.size, fit.spacing), x0 = anchor === "middle" ? x - w / 2 : x;
  return (
    <>
      <text x={x + dx} y={y} textAnchor={anchor} fontFamily={sans} fontWeight={700} fontSize={fit.size} letterSpacing={fit.spacing} fill={fill} opacity={opacity}>{text}</text>
      {debug && <rect x={x0} y={y - fit.size * 0.78} width={w} height={fit.size * 0.86} fill="none" stroke="#00FF00" strokeWidth={3} />}
    </>
  );
};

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

// Spoken caption / payoff text block (HTML) — ExtraBold, spring-in, soft glow.
// `wrap` = caption mode: lines[0] is laid out in at most 2 balanced lines (real font metrics, see textfit.ts).
// `anchor="bottom"` pins the block's bottom edge at `top`, so 1- and 2-line captions keep the same gap to what sits below.
export const BigText: React.FC<{ lines: string[]; at: number; until?: number; top: number; size?: number; minSize?: number; color?: string;
  wrap?: boolean; anchor?: "top" | "bottom"; weight?: number }> = ({ lines, at, until, top, size = 70, minSize, color = "#FFFFFF", wrap = false, anchor = "top", weight = 800 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const debug = useContext(SafeDebug);
  if (f < at || (until !== undefined && f >= until)) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 12, stiffness: 170 } });
  const laid = wrap ? fitCaption(lines.join(" "), size, minSize ?? Math.round(size * 0.9)) : { lines, size: fitLines(lines, size) };
  const y = anchor === "bottom" ? top - laid.lines.length * laid.size * LINE_HEIGHT : top;
  const out = until !== undefined ? interpolate(f, [until - 6, until], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: y, textAlign: "center", fontFamily: sans, fontWeight: weight, fontSize: laid.size, lineHeight: LINE_HEIGHT, color,
      letterSpacing: TRACKING, whiteSpace: "nowrap", opacity: Math.min(1, s * 1.3) * out, transform: `scale(${0.86 + 0.14 * Math.min(1, s)})`,
      textShadow: "0 0 26px rgba(255,255,255,0.32), 0 3px 14px rgba(0,0,0,0.95)" }}>
      {laid.lines.map((l, i) => <div key={i}><span style={debug ? DBG : undefined}>{l}</span></div>)}
    </div>
  );
};

// Final 1.5 s: dim + blur the scene (via the wrapper) and show FOLLOW / FOR MORE
export const EndCard: React.FC<{ from: number; text?: string }> = ({ from, text = "FOLLOW\nFOR MORE" }) => {
  const f = useCurrentFrame();
  const debug = useContext(SafeDebug);
  if (f < from) return null;
  const k = interpolate(f, [from, from + 10], [0, 1], { extrapolateRight: "clamp" });
  const lines = text.split("\n"), size = 96, lh = 1.1, h = lines.length * size * lh;
  return (
    <AbsoluteFill style={{ background: `rgba(0,0,0,${0.62 * k})` }}>
      {/* centred on the middle of the safe window (y 875), not the frame, so no platform overlay covers it */}
      <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: SAFE.mid - h / 2, fontFamily: sans, fontWeight: 800, fontSize: size, lineHeight: lh,
        letterSpacing: 10, color: "#FFFFFF", textAlign: "center", opacity: k, transform: `scale(${0.92 + 0.08 * k})`, textShadow: "0 0 30px rgba(255,255,255,0.35)" }}>
        {lines.map((l, i) => <div key={i}><span style={debug ? DBG : undefined}>{l}</span></div>)}
      </div>
    </AbsoluteFill>
  );
};
export const blurFor = (f: number, from: number) => (f < from ? 0 : interpolate(f, [from, from + 10], [0, 10], { extrapolateRight: "clamp" }));
