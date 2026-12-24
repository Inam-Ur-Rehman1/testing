import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "gate" set (#10 cg-early-to-the-gate-claude, Gemini Live Sync Dec 22 2026, 11:10 PM PKT): an airport gate just before
// nine in the morning, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic
// light). The Option 7 seating, the small table, the plain cup and the warm pendant stay (DarkLamp.tsx Option7 draws them,
// here a gate-café table); this file swaps the room: a slate terminal wall over grey panels, a tall window on the left with a
// parked plane under a pale dawn and blinking runway lights, a departures board under the lamp that reads "CoachFlow" over
// "GATE 12 · ON TIME" (it flips to "BOARDING" in green just as B says boarding could start any minute), a wall clock three
// hours before a noon flight, and the stranger's big roller suitcase by his chair.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const GATE = {
  window: { x0: 40, x1: 330, y0: 440, y1: 900 },
  clock: { x: 846, y: 600, r: 70 },
  board: { x: 548, y: 568, w: 420, h: 150 },
  case: { x0: 916, x1: 1046, top: 1150 },
};

export const GateDefs: React.FC = () => (
  <defs>
    <linearGradient id="gtWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0a0f17" />
      <stop offset="0.55" stopColor="#1a2433" />
      <stop offset="1" stopColor="#141c28" />
    </linearGradient>
    <linearGradient id="gtPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2a3039" />
      <stop offset="1" stopColor="#181c22" />
    </linearGradient>
    <linearGradient id="gtSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0d1a33" />
      <stop offset="0.65" stopColor="#2d3f63" />
      <stop offset="1" stopColor="#c98a5a" />
    </linearGradient>
    <linearGradient id="gtCase" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#7a1f24" />
      <stop offset="1" stopColor="#4a1216" />
    </linearGradient>
    <radialGradient id="gtGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.28} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the board flips to BOARDING as the last line starts ("Boarding could start any minute") and the gate chime rings
export const boardingAt = (lines: { at: number; dur: number }[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur * 0.62 : 1e9;
};

export const GateRoom: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const panelTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={panelTop} fill="url(#gtWall)" />
      {/* brushed grey panels below the rail, a dark terrazzo floor */}
      <rect x={0} y={panelTop} width={W} height={FLOOR7 - panelTop} fill="url(#gtPanel)" />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={i * 180 + 90} y1={panelTop} x2={i * 180 + 90} y2={FLOOR7} stroke="#0e1116" strokeWidth={4} opacity={0.8} />
      ))}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#3a414b" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#6b7480" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#0c0d10" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 97) % W} cy={FLOOR7 + 30 + ((i * 53) % 400)} r={2 + (i % 3)} fill="#2a2d33" opacity={0.6} />
      ))}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#14161a" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#gtGlow)" />
      <GateWindow t={t} />
      <WallClock t={t} />
      <Departures t={t} lines={lines} />
      <Suitcase />
    </>
  );
};

// a tall terminal window: dawn over the apron, a parked plane (fuselage, tail, a blinking red beacon), runway lights pulsing
const GateWindow: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, y0, y1 } = GATE.window;
  const w = x1 - x0, h = y1 - y0, ground = y0 + h * 0.74;
  const beacon = Math.floor(t * 1.2) % 2 === 0;
  return (
    <g>
      <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} rx={4} fill="#2c333c" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#gtSky)" />
      <circle cx={x0 + w * 0.22} cy={y0 + 64} r={3} fill="#e9eef8" opacity={0.7} />
      <circle cx={x0 + w * 0.6} cy={y0 + 40} r={2} fill="#e9eef8" opacity={0.5} />
      {/* the apron */}
      <rect x={x0} y={ground} width={w} height={y1 - ground} fill="#151a22" />
      {Array.from({ length: 7 }, (_, i) => {
        const on = (Math.floor(t * 2) + i) % 7 === 0;
        return <circle key={i} cx={x0 + 16 + i * (w - 32) / 6} cy={ground + 34} r={on ? 6 : 4} fill={on ? "#fde68a" : "#8a6d2e"} opacity={on ? 0.95 : 0.6} />;
      })}
      {/* the parked plane, nose to the right, seen side-on */}
      <g>
        <rect x={x0 + 20} y={ground - 54} width={w - 30} height={40} rx={20} fill="#c9ced6" />
        <polygon points={`${x0 + 20},${ground - 50} ${x0 + 6},${ground - 130} ${x0 + 46},${ground - 130} ${x0 + 84},${ground - 50}`} fill="#b7bdc7" />
        <rect x={x0 + 100} y={ground - 22} width={110} height={10} rx={5} fill="#8b929d" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={x0 + 96 + i * 18} y={ground - 44} width={8} height={9} rx={2} fill="#33404f" />)}
        <circle cx={x0 + 24} cy={ground - 128} r={5} fill={beacon ? "#ef4444" : "#5c1a1a"} />
        {beacon && <circle cx={x0 + 24} cy={ground - 128} r={14} fill="#ef4444" opacity={0.25} />}
      </g>
      {/* mullions */}
      <rect x={x0 + w / 2 - 4} y={y0} width={8} height={h} fill="#2c333c" />
      <rect x={x0} y={y0 + h * 0.4} width={w} height={8} fill="#2c333c" />
    </g>
  );
};

// the terminal clock: 8:58 at frame 0, creeping on with the scene (three hours before the noon flight)
const WallClock: React.FC<{ t: number }> = ({ t }) => {
  const { x, y, r } = GATE.clock;
  const minutes = 58 + t / 60;
  const ma = (minutes / 60) * 360;
  const ha = ((8 + minutes / 60) / 12) * 360;
  const sa = (t % 60) * 6;
  const hand = (deg: number, len: number, wdt: number, col: string) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={x - Math.cos(a) * 12} y1={y - Math.sin(a) * 12} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len} stroke={col} strokeWidth={wdt} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={x + 6} cy={y + 10} r={r + 6} fill="#000" opacity={0.4} />
      <circle cx={x} cy={y} r={r + 8} fill="#3b424c" />
      <circle cx={x} cy={y} r={r} fill="#eef0f2" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const k = i % 3 === 0 ? 14 : 8;
        return <line key={i} x1={x + Math.sin(a) * (r - 6)} y1={y - Math.cos(a) * (r - 6)} x2={x + Math.sin(a) * (r - 6 - k)} y2={y - Math.cos(a) * (r - 6 - k)} stroke="#2a2a2a" strokeWidth={i % 3 === 0 ? 5 : 3} />;
      })}
      {hand(ha, r * 0.5, 8, "#1c1c1c")}
      {hand(ma, r * 0.78, 5, "#1c1c1c")}
      {hand(sa, r * 0.82, 2, "#d97706")}
      <circle cx={x} cy={y} r={6} fill="#1c1c1c" />
    </g>
  );
};

// the departures board under the lamp: "CoachFlow" in white (legible at phone size) over the gate line in amber, which
// flips to a green, gently pulsing BOARDING at the payoff
const Departures: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const { x, y, w, h } = GATE.board;
  const b = boardingAt(lines);
  const flip = clamp((t - b) / 0.25);
  const pulse = t >= b ? 0.75 + 0.25 * Math.sin((t - b) * 5) : 1;
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={8} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#2c323a" />
      <rect x={x - w / 2 + 10} y={y - h / 2 + 10} width={w - 20} height={h - 20} rx={4} fill="#07090c" />
      <text x={x} y={y - 6} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={54} letterSpacing={1} fill="#f4f1ea">CoachFlow</text>
      <line x1={x - w / 2 + 24} y1={y + 12} x2={x + w / 2 - 24} y2={y + 12} stroke="#1f252d" strokeWidth={2} />
      <g opacity={1 - flip}>
        <text x={x} y={y + 50} textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={30} letterSpacing={3} fill="#fbbf24">GATE 12 · ON TIME</text>
      </g>
      <g opacity={flip * pulse}>
        <text x={x} y={y + 50} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={30} letterSpacing={3} fill="#4ade80">GATE 12 · BOARDING</text>
      </g>
    </g>
  );
};

// the stranger's big red roller suitcase standing behind his chair, handle up (packed for the whole family)
const Suitcase: React.FC = () => {
  const { x0, x1, top } = GATE.case;
  const h = FLOOR7 - 18 - top, cx = (x0 + x1) / 2;
  return (
    <g>
      <rect x={cx - 34} y={top - 120} width={10} height={124} fill="#2a2d33" />
      <rect x={cx + 24} y={top - 120} width={10} height={124} fill="#2a2d33" />
      <rect x={cx - 40} y={top - 132} width={80} height={16} rx={6} fill="#1c1f24" />
      <rect x={x0} y={top} width={x1 - x0} height={h} rx={16} fill="url(#gtCase)" />
      {[0.25, 0.5, 0.75].map((k) => <rect key={k} x={x0 + 10} y={top + h * k - 3} width={x1 - x0 - 20} height={6} rx={3} fill="#3a0c10" opacity={0.7} />)}
      <rect x={x0 + 22} y={top + 26} width={40} height={26} rx={3} fill="#e8e2d0" opacity={0.85} />
      <circle cx={x0 + 22} cy={FLOOR7 - 10} r={10} fill="#111" />
      <circle cx={x1 - 22} cy={FLOOR7 - 10} r={10} fill="#111" />
    </g>
  );
};
