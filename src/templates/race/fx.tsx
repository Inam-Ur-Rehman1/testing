import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { rand } from "../../components/Draw";
import { joints, type Pose } from "../viral/rig";
import { fitCaption, fitLabel, textWidth } from "../viral/textfit";
import { SAFE } from "../viral/layout";
import { clamp, easeOut, fr, lerp, rgba, shade, smooth, type RaceSpec, type Weather } from "./spec";

const P = (x: number) => Math.round(x * 10) / 10;

// ── racers ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Colour-coded glowing stickman on the shared rig skeleton. `mystery` = dark silhouette with a glowing rim (the ??? racer).
// `strain` 0..1 (the last seconds before a fail): trembling limbs, red-glowing straining arms and sweat drops.
export const Racer: React.FC<{ pose: Pose; color: string; glow?: number; dim?: number; mystery?: boolean; groundY?: number; hand?: (h: number[]) => React.ReactNode; strain?: number }> = ({ pose, color, glow = 1, dim = 1, mystery = false, groundY, hand, strain = 0 }) => {
  const f = useCurrentFrame();
  const tr = 5 * strain, jit = (a: number, b: number) => (tr > 0.05 ? Math.sin(f * a + b) * tr : 0);
  const shake = (v: [number, number] | undefined, k: number): [number, number] | undefined => (v ? [v[0] + jit(2.9, k), v[1] + jit(3.7, k + 1)] : v);
  const j = joints(tr > 0.05 ? { ...pose, armF: shake(pose.armF, 1), armB: shake(pose.armB, 2), legF: shake(pose.legF, 3), legB: shake(pose.legB, 4) } : pose);
  const w = 15 * j.s, wt = 19 * j.s;
  const front = mystery ? "rgb(16,17,22)" : `rgb(${color})`, back = mystery ? "rgb(9,10,13)" : `rgb(${shade(color, 0.55)})`;
  const seg = (a: number[], b: number[], c: number[], stroke: string, width: number) => (
    <path d={`M ${P(a[0])} ${P(a[1])} L ${P(b[0])} ${P(b[1])} L ${P(c[0])} ${P(c[1])}`} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  );
  const body = (rim: boolean) => {
    const e = rim ? 7 * j.s : 0, cF = rim ? rgba(color, 0.95) : front, cB = rim ? rgba(color, 0.7) : back;
    return (
      <g>
        {seg(j.sh, j.aB.e, j.aB.h, cB, w + e)}
        {seg(j.hip, j.lB.k, j.lB.ft, cB, w + e)}
        <line x1={P(j.hip[0])} y1={P(j.hip[1])} x2={P(j.sh[0])} y2={P(j.sh[1])} stroke={cF} strokeWidth={wt + e} strokeLinecap="round" />
        {seg(j.hip, j.lF.k, j.lF.ft, cF, w + e)}
        {seg(j.sh, j.aF.e, j.aF.h, cF, w + e)}
        <circle cx={P(j.head[0])} cy={P(j.head[1])} r={22 * j.s + e / 2} fill={cF} />
      </g>
    );
  };
  return (
    <g opacity={dim} style={{ filter: glow > 0.02 ? `drop-shadow(0 0 ${P(14 * glow * j.s)}px ${rgba(color, 0.85)})` : undefined }}>
      {groundY !== undefined && <ellipse cx={P(j.hip[0])} cy={groundY + 3} rx={62 * j.s} ry={10 * j.s} fill="#000" opacity={0.55} />}
      {mystery && body(true)}
      {body(false)}
      {!mystery && <circle cx={P(j.head[0] - 6 * j.s)} cy={P(j.head[1] - 7 * j.s)} r={7 * j.s} fill="#fff" opacity={0.35} />}
      {strain > 0.05 && (
        <g style={{ filter: `drop-shadow(0 0 ${P(10 * j.s)}px rgba(255,60,40,0.95))` }} opacity={strain * (0.65 + 0.35 * Math.sin(f / 2.2))}>
          {seg(j.sh, j.aF.e, j.aF.h, "rgb(255,72,48)", w * 0.62)}
          {seg(j.sh, j.aB.e, j.aB.h, "rgb(255,72,48)", w * 0.62)}
        </g>
      )}
      {strain > 0.3 && [0, 1, 2].map((k) => {
        const life = 16, t = ((f + k * 6) % life) / life, side = k % 2 ? 1 : -1;
        const x = j.head[0] + side * (16 + 10 * t) * j.s, y = j.head[1] + (4 + 46 * t * t) * j.s;
        return <path key={k} d={`M ${P(x)} ${P(y - 7 * j.s)} q ${P(5 * j.s)} ${P(7 * j.s)} 0 ${P(10 * j.s)} q ${P(-5 * j.s)} ${P(-3 * j.s)} 0 ${P(-10 * j.s)} Z`} fill="#9fd8ff" opacity={(1 - t) * Math.min(1, strain * 1.4)} />;
      })}
      {hand ? hand(j.aF.h) : null}
    </g>
  );
};

// the instant of a fail: a white snap ring + sparks bursting from the racer (scene coordinates)
export const Impact: React.FC<{ x: number; y: number; at: number; color: string; size?: number }> = ({ x, y, at, color, size = 1 }) => {
  const f = useCurrentFrame();
  const t = (f - at) / 14;
  if (t < 0 || t > 1) return null;
  const k = easeOut(t);
  return (
    <g opacity={1 - t}>
      <circle cx={x} cy={y} r={(20 + 110 * k) * size} fill="none" stroke="#fff" strokeWidth={(9 - 6 * t) * size} />
      <circle cx={x} cy={y} r={(10 + 70 * k) * size} fill="#fff" opacity={0.35 * (1 - t) * (1 - t)} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3, r0 = (30 + 60 * k) * size, r1 = (54 + 120 * k) * size;
        return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={y + Math.sin(a) * r1} stroke={i % 2 ? "#fff" : `rgb(${color})`} strokeWidth={5 * size} strokeLinecap="round" />;
      })}
    </g>
  );
};

// warm golden spotlight on the winner from the finish on (scene coordinates: x = racer, y = their feet)
export const GoldenSpot: React.FC<{ x: number; y: number; at: number; top?: number }> = ({ x, y, at, top = 200 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const k = smooth((f - at) / 18), pulse = 0.9 + 0.1 * Math.sin(f / 9);
  return (
    <g opacity={k * pulse} style={{ mixBlendMode: "screen" }}>
      <defs>
        <linearGradient id="goldCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD27A" stopOpacity="0.05" /><stop offset="1" stopColor="#FFC24A" stopOpacity="0.34" /></linearGradient>
        <radialGradient id="goldPool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFD27A" stopOpacity="0.55" /><stop offset="1" stopColor="#FFB030" stopOpacity="0" /></radialGradient>
      </defs>
      <polygon points={`${x - 40},${top} ${x + 40},${top} ${x + 190},${y} ${x - 190},${y}`} fill="url(#goldCone)" />
      <ellipse cx={x} cy={y} rx={230} ry={60} fill="url(#goldPool)" />
    </g>
  );
};

// name tag: tracked caps on a tinted pill in the racer's colour
export const Tag: React.FC<{ x: number; y: number; text: string; color: string; size?: number; dim?: number; maxW?: number }> = ({ x, y, text, color, size = 26, dim = 1, maxW = 230 }) => {
  const fit = fitLabel(text, size, 0.12, maxW - 28);
  const w = textWidth(text, fit.size, fit.spacing) + 28, h = fit.size * 1.45;
  return (
    <g opacity={dim}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={rgba(color, 0.2)} stroke={`rgb(${color})`} strokeWidth={2.5} />
      <text x={x + fit.spacing / 2} y={y + fit.size * 0.36} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={fit.size} letterSpacing={fit.spacing} fill="#fff">{text}</text>
    </g>
  );
};

// live counter above a racer (reps / % / height)
export const Count: React.FC<{ x: number; y: number; value: string; color: string; size?: number; pop?: number; dim?: number }> = ({ x, y, value, color, size = 44, pop = 0, dim = 1 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={size * (1 + 0.18 * pop)} fill="#fff" opacity={dim}
    style={{ filter: `drop-shadow(0 0 10px ${rgba(color, 0.9)})` }}>{value}</text>
);

// tiny 2–3 word speech bubble (pops in, holds ~1.6 s)
export const Bubble: React.FC<{ x: number; y: number; text: string; at: number; hold?: number; side?: 1 | -1 }> = ({ x, y, text, at, hold = 48, side = 1 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f > at + hold + 8) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 11, stiffness: 190 } });
  const out = f > at + hold ? 1 - (f - at - hold) / 8 : 1;
  const size = 30, w = textWidth(text, size, 0.5) + 36, h = 58;
  const bx = x + side * 30 - (side < 0 ? w : 0), by = y - h - 24;
  return (
    <g opacity={clamp(out)} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * s}) translate(${-x} ${-y})`}>
      <rect x={bx} y={by} width={w} height={h} rx={18} fill="#F6F6F2" stroke="#111" strokeWidth={3} />
      <path d={`M ${x + side * 30} ${by + h - 2} L ${x + side * 8} ${y - 4} L ${x + side * 58} ${by + h - 2} Z`} fill="#F6F6F2" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
      <rect x={x + side * 30 - (side < 0 ? 28 : 0)} y={by + h - 6} width={28} height={6} fill="#F6F6F2" />
      <text x={bx + w / 2} y={by + h / 2 + size * 0.36} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={size} fill="#111">{text}</text>
    </g>
  );
};

// smoke / dust puff after a crash or a burnout
export const Smoke: React.FC<{ x: number; y: number; at: number; seed?: number; n?: number; life?: number; scale?: number }> = ({ x, y, at, seed = 3, n = 9, life = 42, scale = 1 }) => {
  const f = useCurrentFrame();
  const t = (f - at) / life;
  if (t < 0 || t > 1) return null;
  const R = rand(seed + 11);
  return (
    <g style={{ filter: "blur(3px)" }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = -Math.PI * (0.1 + R() * 0.8), v = (50 + R() * 110) * scale, r0 = (14 + R() * 18) * scale;
        const px = x + Math.cos(a) * v * smooth(t) * (R() > 0.5 ? 1 : -1), py = y - 20 * scale + Math.sin(a) * v * smooth(t) * 0.7 - 40 * t * scale;
        return <circle key={i} cx={px} cy={py} r={r0 * (0.6 + 1.6 * t)} fill={i % 3 ? "#7d7f86" : "#a3a6ad"} opacity={0.55 * (1 - t)} />;
      })}
    </g>
  );
};

// embers + heat glow while a racer is "burning" (obsession), cooling to smoke when they burn out
export const Embers: React.FC<{ x: number; y: number; k: number; seed?: number }> = ({ x, y, k, seed = 9 }) => {
  const f = useCurrentFrame();
  if (k <= 0.02) return null;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={70} ry={110} fill="rgba(255,120,40,0.16)" opacity={k * (0.7 + 0.3 * Math.sin(f / 3))} />
      {Array.from({ length: 12 }).map((_, i) => {
        const LIFE = 20, age = (f + i * 7) % LIFE, ph = age / LIFE, R = rand(seed * 31 + i * 13 + Math.floor((f + i * 7) / LIFE) * 3);
        const px = x + (R() - 0.5) * 90 + Math.sin(ph * 6 + i) * 8, py = y + 60 - ph * (120 + R() * 80);
        return <circle key={i} cx={px} cy={py} r={(2 + R() * 3) * (1 - ph * 0.6)} fill={i % 2 ? "#FFB347" : "#FF6A2B"} opacity={k * (1 - ph)} />;
      })}
    </g>
  );
};

// small speed / effort particles (climbers, reps): streaks streaming away from a point
export const Streaks: React.FC<{ x: number; y: number; color: string; k: number; dir?: number; seed?: number }> = ({ x, y, color, k, dir = 1, seed = 5 }) => {
  const f = useCurrentFrame();
  if (k <= 0.02) return null;
  return (
    <g>
      {Array.from({ length: 8 }).map((_, i) => {
        const LIFE = 14, age = (f + i * 2) % LIFE, ph = age / LIFE, R = rand(seed * 17 + i * 5 + Math.floor((f + i * 2) / LIFE) * 7);
        const ox = (R() - 0.5) * 60, len = 18 + R() * 30;
        return <line key={i} x1={x + ox} y1={y + dir * ph * 70} x2={x + ox} y2={y + dir * (ph * 70 + len)} stroke={rgba(color, 0.8)} strokeWidth={3} strokeLinecap="round" opacity={k * (1 - ph)} />;
      })}
    </g>
  );
};

// ── weather (screen layer, inside the safe window) ───────────────────────────────────────────────────────────────────
export const WeatherLayer: React.FC<{ kind: Weather; k?: number }> = ({ kind, k = 1 }) => {
  const f = useCurrentFrame();
  if (k <= 0.02 || kind === "clear") return null;
  const W = 1080, H = SAFE.bottom - SAFE.top;
  if (kind === "snow")
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: SAFE.top, opacity: k }}>
        {Array.from({ length: 70 }).map((_, i) => {
          const R = rand(400 + i * 7), sp = 1.2 + R() * 2.2, x0 = R() * W, y = ((R() * H + f * sp) % (H + 20)) - 10;
          return <circle key={i} cx={x0 + Math.sin(f / 24 + i) * 16} cy={y} r={2 + R() * 3.5} fill="#fff" opacity={0.75} />;
        })}
        {Array.from({ length: 16 }).map((_, i) => {
          const R = rand(700 + i * 13), sp = 1.4 + R() * 1.6, x0 = R() * W, y = H - ((R() * H + f * sp) % (H + 20));
          return <circle key={`e${i}`} cx={x0 + Math.sin(f / 15 + i) * 22} cy={y} r={2 + R() * 2.5} fill={i % 2 ? "#FFB347" : "#FF7A2B"} opacity={0.55 + 0.35 * Math.sin(f / 4 + i)} />;
        })}
      </svg>
    );
  if (kind === "dawn")
    return <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: H, opacity: 0.55 * k,
      background: "radial-gradient(ellipse at 50% 18%, rgba(255,190,120,0.55) 0%, rgba(255,140,90,0.18) 35%, rgba(0,0,0,0) 65%)" }} />;
  // rain / storm
  const flash = kind === "storm" && f % 150 > 136 ? (f % 150 < 140 ? 0.55 : 0.18) : 0;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: SAFE.top, opacity: k }}>
        {Array.from({ length: 90 }).map((_, i) => {
          const R = rand(900 + i * 11), sp = 26 + R() * 18, x0 = R() * (W + 200), y = ((R() * H + f * sp) % (H + 120)) - 60;
          return <line key={i} x1={x0 - y * 0.25} y1={y} x2={x0 - y * 0.25 - 9} y2={y + 34} stroke="#9fb3c8" strokeWidth={2} opacity={0.55} />;
        })}
      </svg>
      {flash > 0 && <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: H, background: `rgba(220,230,255,${flash * k})` }} />}
    </>
  );
};
export const isLightning = (f: number) => f % 150 === 137;

// ── HUD (screen layer: never moved by the camera) ────────────────────────────────────────────────────────────────────
const shadow = "0 0 24px rgba(0,0,0,0.85), 0 4px 14px rgba(0,0,0,0.95)";
// the bet header — on screen at frame 0 (no fade): an optional big live counter line + the bet
export const Header: React.FC<{ live?: string; bet: string; glow: string; hide?: number }> = ({ live, bet, glow, hide = 0 }) => {
  const betFit = fitCaption(bet, 50, 42);
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: 200, textAlign: "center", fontFamily: sans, color: "#fff", opacity: 1 - hide }}>
      {live && <div style={{ fontWeight: 800, fontSize: 92, lineHeight: 1.0, letterSpacing: 2, textShadow: `0 0 28px ${rgba(glow, 0.9)}, ${shadow}` }}>{live}</div>}
      <div style={{ fontWeight: 800, fontSize: betFit.size, lineHeight: 1.1, marginTop: live ? 6 : 0, letterSpacing: 1, textShadow: shadow }}>
        {betFit.lines.map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </div>
  );
};

// 2–3 word callout on the close-up of a fail
export const Callout: React.FC<{ text: string; color: string; at: number; hold?: number }> = ({ text, color, at, hold = 34 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f > at + hold + 6) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 9, stiffness: 210 } });
  const out = f > at + hold ? 1 - (f - at - hold) / 6 : 1;
  const fit = fitCaption(text, 84, 64);
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: 404, textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: fit.size, lineHeight: 1.05,
      color: `rgb(${color})`, opacity: clamp(out) * Math.min(1, s * 1.4), transform: `scale(${0.7 + 0.3 * Math.min(1.1, s)}) rotate(${(1 - Math.min(1, s)) * -4}deg)`,
      textShadow: `0 0 26px ${rgba(color, 0.75)}, ${shadow}`, WebkitTextStroke: "2px rgba(0,0,0,0.6)" }}>
      {fit.lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
};

// time-jump title card ("30 DAYS LATER") — a flash and a band across the middle for ~1 s; the race keeps going under it
export const JumpCard: React.FC<{ text: string; at: number; hold?: number }> = ({ text, at, hold = 30 }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0 || t > hold + 8) return null;
  const inK = smooth(t / 5), out = t > hold ? 1 - (t - hold) / 8 : 1, flash = t < 4 ? 1 - t / 4 : 0;
  return (
    <>
      {flash > 0 && <div style={{ position: "absolute", left: 0, top: SAFE.top, width: 1080, height: SAFE.bottom - SAFE.top, background: `rgba(255,255,255,${0.45 * flash})` }} />}
      <div style={{ position: "absolute", left: 0, width: 1080, top: SAFE.mid - 78, height: 156, background: "rgba(0,0,0,0.72)", opacity: clamp(out),
        borderTop: "3px solid rgba(255,255,255,0.85)", borderBottom: "3px solid rgba(255,255,255,0.85)", transform: `scaleX(${inK})` }} />
      <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: SAFE.mid - 46, textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: 80,
        letterSpacing: lerp(18, 6, inK), color: "#fff", opacity: clamp(out) * inK, textShadow: shadow, whiteSpace: "nowrap" }}>{text}</div>
    </>
  );
};

// the debate / comment prompt — replaces the bet header and holds to the very last frame (no brand card)
export const EndPrompt: React.FC<{ text: string; at: number; glow: string }> = ({ text, at, glow }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 12, stiffness: 170 } });
  // one clean line: the largest size (78 → 56 px) at which the whole prompt fits the 800 px column
  let size = 78;
  while (size > 56 && textWidth(text, size) > SAFE.textW - 16) size--;
  const fit = { lines: [text], size };
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.textW, top: 206, whiteSpace: "nowrap", textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: fit.size, lineHeight: 1.08,
      color: "#fff", opacity: Math.min(1, s * 1.3), transform: `scale(${0.85 + 0.15 * Math.min(1, s)})`,
      textShadow: `0 0 30px ${rgba(glow, 0.95)}, ${shadow}` }}>
      {fit.lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
};

// subtle camera shake (≤ 5 px, decaying over 12 frames) on every impact: fails, drops, time-jump bass drops
export const shakeAt = (impacts: number[], f: number) => {
  let k = 0;
  for (const t0 of impacts) { const t = f - t0; if (t >= 0 && t < 12) k = Math.max(k, Math.pow(1 - t / 12, 1.6)); }
  return { x: Math.sin(f * 2.7) * 5 * k, y: Math.cos(f * 3.1) * 3.5 * k };
};
