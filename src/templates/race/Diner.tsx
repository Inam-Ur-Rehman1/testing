import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "diner" set (#15 cg-one-clear-sentence-claude, Meta Muse's FOR CLAUDE CODE queue, Dec 23 2026; dispatch Gemini Live Sync
// Dec 22, 11:10 PM PKT): a late-night diner booth where the friend who has been slowly pulling back finally talks, chosen
// for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic light). The Option 7
// seating, the table, the plain mug and the warm pendant stay (DarkLamp.tsx Option7 draws them); this file swaps the room:
// a dark teal wall over black-and-white checkered tiles, a menu board under the lamp that reads "CoachFlow" / DINER, a big
// window on the left onto an empty night street with a red neon OPEN sign, and the counter on the right with a pie case
// and an order bell. As the last line ends ("I have groceries to buy") the neon flips from OPEN to CLOSED with a soft pop:
// the hero got the one clear sentence and the evening is closed.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const DINER = {
  window: { x0: 34, x1: 258, y0: 470, y1: 1010 },
  neon: { x: 146, y: 560 },
  board: { x: 540, y: 586, w: 420, h: 176 },
  counter: { x0: 888, x1: 1080, top: 1040 },
};

type Line = { at: number; dur: number };

export const DinerDefs: React.FC = () => (
  <defs>
    <linearGradient id="dnWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#061113" />
      <stop offset="0.55" stopColor="#123236" />
      <stop offset="1" stopColor="#0f2a2d" />
    </linearGradient>
    <linearGradient id="dnNight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#050a18" />
      <stop offset="1" stopColor="#1b2a44" />
    </linearGradient>
    <linearGradient id="dnChrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#e5e7eb" />
      <stop offset="1" stopColor="#6b7280" />
    </linearGradient>
    <radialGradient id="dnGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.26} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="dnNeonGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#fb7185" stopOpacity={0.45} />
      <stop offset="1" stopColor="#fb7185" stopOpacity={0} />
    </radialGradient>
    <filter id="dnNeon" x="-30%" y="-60%" width="160%" height="220%">
      <feGaussianBlur stdDeviation="4" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

// the neon flips from OPEN to CLOSED as the last line ends
export const closedAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

export const DinerRoom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const railTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={railTop} fill="url(#dnWall)" />
      {/* black-and-white checkered tiles under a chrome rail */}
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 28 }, (_, c) => (
          <rect key={`${r}-${c}`} x={c * 40} y={railTop + r * 77} width={40} height={77} fill={(r + c) % 2 ? "#d6d3c4" : "#141414"} opacity={0.85} />
        )),
      )}
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="#000" opacity={0.35} />
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="url(#dnChrome)" opacity={0.75} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#1a1512" />
      {Array.from({ length: 8 }, (_, r) =>
        Array.from({ length: 14 }, (_, c) => (r + c) % 2 ? <rect key={`f${r}-${c}`} x={c * 80} y={FLOOR7 + r * 70} width={80} height={70} fill="#2b2420" /> : null),
      )}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#0c0a08" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#dnGlow)" />
      <NightWindow t={t} lines={lines} />
      <MenuBoard />
      <Counter t={t} />
    </>
  );
};

// the big window on the left: an empty night street, a far row of lit windows, the red neon sign
const NightWindow: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const { x0, x1, y0, y1 } = DINER.window;
  const n = DINER.neon;
  const closed = t >= closedAt(lines);
  const flick = closed ? clamp((t - closedAt(lines)) / 0.25) : 1;
  const word = closed ? "CLOSED" : "OPEN";
  const col = closed ? "#93c5fd" : "#fb7185";
  return (
    <g>
      <rect x={x0 - 14} y={y0 - 14} width={x1 - x0 + 28} height={y1 - y0 + 28} rx={6} fill="#9ca3af" opacity={0.55} />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#dnNight)" />
      {/* the street outside: a building row with a few lit windows, a streetlight */}
      <rect x={x0} y={y0 + 250} width={x1 - x0} height={y1 - y0 - 250} fill="#0b1220" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={x0 + 14 + (i % 4) * 52} y={y0 + 280 + Math.floor(i / 4) * 70} width={22} height={30} fill="#fcd34d" opacity={[0.7, 0.1, 0.5, 0.1, 0.1, 0.6, 0.1, 0.3, 0.5, 0.1, 0.1, 0.4][i]} />
      ))}
      <rect x={x0} y={y1 - 60} width={x1 - x0} height={60} fill="#111827" />
      <line x1={x1 - 40} y1={y1 - 60} x2={x1 - 40} y2={y0 + 160} stroke="#374151" strokeWidth={6} />
      <circle cx={x1 - 52} cy={y0 + 160} r={9} fill="#fde68a" />
      <line x1={(x0 + x1) / 2} y1={y0} x2={(x0 + x1) / 2} y2={y1} stroke="#9ca3af" strokeWidth={8} opacity={0.6} />
      {/* the neon sign hanging in the window */}
      <ellipse cx={n.x} cy={n.y} rx={120} ry={60} fill="url(#dnNeonGlow)" opacity={closed ? 0.4 * flick : 1} />
      <rect x={n.x - 92} y={n.y - 36} width={184} height={72} rx={14} fill="#0b0b10" opacity={0.75} stroke="#262626" strokeWidth={3} />
      <text x={n.x} y={n.y + 17} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={closed ? 40 : 50} letterSpacing={3} fill="#fff1f2" stroke={col} strokeWidth={3} paintOrder="stroke" filter="url(#dnNeon)" opacity={flick}>
        {word}
      </text>
    </g>
  );
};

// the menu board under the lamp: "CoachFlow" / DINER
const MenuBoard: React.FC = () => {
  const { x, y, w, h } = DINER.board;
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={10} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="#16120f" stroke="#c9a227" strokeWidth={5} />
      <text x={x} y={y - 14} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={66} letterSpacing={1} fill="#fff7e6">CoachFlow</text>
      <text x={x} y={y + 26} textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={22} letterSpacing={10} fill="#fbbf24">DINER</text>
      <text x={x} y={y + 64} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={19} letterSpacing={4} fill="#d6d3d1">PANCAKES · PIE · TOAST</text>
    </g>
  );
};

// the counter on the right: a pie case under a glass dome, the order bell
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, top } = DINER.counter;
  const steam = Math.sin(t * 1.4);
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top} fill="#7f1d1d" />
      <rect x={x0} y={top} width={x1 - x0} height={18} fill="url(#dnChrome)" />
      {Array.from({ length: 4 }, (_, i) => <rect key={i} x={x0} y={top + 60 + i * 70} width={x1 - x0} height={8} fill="url(#dnChrome)" opacity={0.55} />)}
      {/* the pie case */}
      <rect x={x0 + 24} y={top - 12} width={134} height={12} rx={4} fill="url(#dnChrome)" />
      <path d={`M${x0 + 30},${top - 12} q0,-120 61,-120 q61,0 61,120 Z`} fill="#bfdbfe" opacity={0.16} stroke="#e5e7eb" strokeWidth={3} />
      <ellipse cx={x0 + 91} cy={top - 34} rx={50} ry={14} fill="#c2410c" />
      <path d={`M${x0 + 41},${top - 34} a50,14 0 0 0 100,0 v-14 a50,14 0 0 1 -100,0 Z`} fill="#f59e0b" />
      <path d={`M${x0 + 91},${top - 48} l48,8 l-48,6 Z`} fill="#000" opacity={0.25} />
      <path d={`M${x0 + 60},${top - 70} q8,-14 0,-28`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.18 + 0.08 * steam} />
      {/* the order bell */}
      <ellipse cx={x1 - 40} cy={top - 4} rx={26} ry={6} fill="#4b5563" />
      <path d={`M${x1 - 62},${top - 6} q0,-30 22,-30 q22,0 22,30 Z`} fill="url(#dnChrome)" />
      <circle cx={x1 - 40} cy={top - 40} r={5} fill="#d1d5db" />
    </g>
  );
};
