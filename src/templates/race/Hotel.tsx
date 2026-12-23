import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "hotel" set (#13 cg-simple-until-the-hotel-claude, Gemini Live Sync Dec 22 2026, 11:10 PM PKT): the tired budget hotel
// room the friend booked, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark
// cinematic light). The Option 7 seating, the table, the plain mug and the warm pendant stay (DarkLamp.tsx Option7 draws
// them, here the room's little table); this file swaps the room: dated striped wallpaper over a veneer rail, a brown
// patterned carpet, the open bathroom door on the left with pool-blue tiles and a drain under a buzzing tube light, an old
// wall TV under the lamp whose welcome screen reads "CoachFlow", and the bed on the right under a faded floral bedspread.
// The tube light flickers on the lines about it (a soft tick each time) and dies with a pop as the last line ends.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const HOTEL = {
  bath: { x0: 34, x1: 214, top: 600 },
  tube: { x0: 44, x1: 204, y: 556 },
  tv: { x: 548, y: 586, w: 400, h: 214 },
  bed: { x0: 884, x1: 1080, top: 1170 },
};

type Line = { at: number; dur: number };

export const HotelDefs: React.FC = () => (
  <defs>
    <linearGradient id="htWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#14120b" />
      <stop offset="0.55" stopColor="#3a3523" />
      <stop offset="1" stopColor="#2e2a1c" />
    </linearGradient>
    <linearGradient id="htScreen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1d4ed8" />
      <stop offset="1" stopColor="#1e3a8a" />
    </linearGradient>
    <linearGradient id="htTile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7fd3dc" />
      <stop offset="1" stopColor="#3e8f9a" />
    </linearGradient>
    <radialGradient id="htGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.26} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="htTubeGlow" cx="0.5" cy="0.2" r="0.7">
      <stop offset="0" stopColor="#dff7f0" stopOpacity={0.55} />
      <stop offset="1" stopColor="#dff7f0" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the tube light dies as the last line ends ("not a place they hide me while everyone searches")
export const lightsOutAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

// when the tube flickers: on "buzzing lights" (turn 6), the bathroom (turns 13 and 14) and three quiet moments
export const flickers = (lines: Line[]) => {
  const at = (i: number, d: number) => (lines[i] ? lines[i].at + d : null);
  return [8.0, at(5, 0.9), at(12, 0.6), at(13, 0.3), 47.0, 92.0]
    .filter((x): x is number => x !== null && x < lightsOutAt(lines) - 1)
    .sort((a, b) => a - b);
};

// 0 (off) … 1 (on): each flicker is three quick dips over 0.3 s
const tubeLevel = (t: number, lines: Line[]) => {
  if (t >= lightsOutAt(lines)) return 0;
  for (const f of flickers(lines)) {
    const d = t - f;
    if (d >= 0 && d < 0.3) return Math.floor(d / 0.05) % 2 === 0 ? 0.15 : 0.8;
  }
  return 1;
};

export const HotelRoom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const railTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={railTop} fill="url(#htWall)" />
      {/* dated wallpaper stripes */}
      {Array.from({ length: 28 }, (_, i) => (
        <rect key={i} x={i * 40 + 12} y={0} width={10} height={TILE_TOP} fill="#5a5236" opacity={0.18} />
      ))}
      {/* a veneer panel under the rail, then the brown patterned carpet */}
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="#4a3826" />
      {Array.from({ length: 22 }, (_, i) => <line key={i} x1={i * 52} y1={railTop} x2={i * 52} y2={FLOOR7} stroke="#3a2b1c" strokeWidth={3} />)}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#5c4630" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#86694a" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#3b2817" />
      {Array.from({ length: 10 }, (_, r) => (
        <g key={r}>
          {Array.from({ length: 12 }, (_, c) => (
            <path key={c} d={`M${c * 96 + (r % 2) * 48},${FLOOR7 + 30 + r * 52} l14,-12 l14,12 l-14,12 Z`} fill="#4c3320" opacity={0.9} />
          ))}
        </g>
      ))}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#24180d" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#htGlow)" />
      <Bathroom t={t} lines={lines} />
      <WallTv t={t} />
      <Bed />
    </>
  );
};

// the open bathroom door on the left: pool-blue tiles, a floor drain, a chrome rail, under a buzzing tube light
const Bathroom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const { x0, x1, top } = HOTEL.bath;
  const tube = HOTEL.tube;
  const lvl = tubeLevel(t, lines);
  const h = FLOOR7 - top;
  return (
    <g>
      <rect x={x0 - 16} y={top - 16} width={x1 - x0 + 32} height={h + 16} fill="#d8cfb8" opacity={0.9} />
      <rect x={x0} y={top} width={x1 - x0} height={h} fill="url(#htTile)" />
      {Array.from({ length: Math.ceil(h / 40) }, (_, r) => <line key={`r${r}`} x1={x0} y1={top + r * 40} x2={x1} y2={top + r * 40} stroke="#2f6f78" strokeWidth={2} />)}
      {Array.from({ length: 5 }, (_, c) => <line key={`c${c}`} x1={x0 + c * 40} y1={top} x2={x0 + c * 40} y2={FLOOR7} stroke="#2f6f78" strokeWidth={2} />)}
      {/* a pool-style chrome rail and a floor drain */}
      <path d={`M${x0 + 120},${top + 300} v-60 q0,-30 30,-30 q30,0 30,30`} stroke="#d1d9de" strokeWidth={8} fill="none" />
      <ellipse cx={x0 + 90} cy={FLOOR7 - 30} rx={22} ry={8} fill="#24555c" />
      {/* the dark inside of the room fades the tiles toward the floor */}
      <rect x={x0} y={top} width={x1 - x0} height={h} fill="#000" opacity={0.55 - 0.35 * lvl} />
      {/* the door itself, swung open against the wall */}
      <path d={`M${x1},${top} L${x1 + 46},${top + 30} L${x1 + 46},${FLOOR7 - 10} L${x1},${FLOOR7}`} fill="#6b5235" />
      {/* the tube light and its cold glow */}
      <rect x={tube.x0 - 6} y={tube.y - 10} width={tube.x1 - tube.x0 + 12} height={20} rx={4} fill="#9aa0a3" />
      <rect x={tube.x0} y={tube.y - 5} width={tube.x1 - tube.x0} height={10} rx={5} fill={lvl > 0.5 ? "#f2fffb" : "#7d8a88"} />
      <rect x={tube.x0 - 70} y={tube.y} width={tube.x1 - tube.x0 + 140} height={300} fill="url(#htTubeGlow)" opacity={0.6 * lvl} />
    </g>
  );
};

// the old wall TV under the lamp, on the hotel's blue welcome screen: "CoachFlow"
const WallTv: React.FC<{ t: number }> = ({ t }) => {
  const { x, y, w, h } = HOTEL.tv;
  const x0 = x - w / 2, y0 = y - h / 2;
  const scan = (t * 40) % (h - 28);
  return (
    <g>
      <rect x={x0 + 8} y={y0 + 12} width={w} height={h} rx={10} fill="#000" opacity={0.45} />
      <rect x={x0} y={y0} width={w} height={h} rx={10} fill="#1b1b1d" />
      <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx={4} fill="url(#htScreen)" />
      <rect x={x0 + 14} y={y0 + 14 + scan} width={w - 28} height={3} fill="#fff" opacity={0.06} />
      <text x={x} y={y - 30} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={22} letterSpacing={5} fill="#dbeafe">WELCOME TO</text>
      <text x={x} y={y + 28} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={60} letterSpacing={1} fill="#ffffff">CoachFlow</text>
      <text x={x} y={y + 66} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={20} letterSpacing={4} fill="#bfdbfe">CHANNEL 3 · ROOM 214</text>
      <circle cx={x0 + w - 26} cy={y0 + h - 8} r={3} fill="#ef4444" />
    </g>
  );
};

// the bed on the right, under a faded floral bedspread
const Bed: React.FC = () => {
  const { x0, x1, top } = HOTEL.bed;
  return (
    <g>
      <rect x={x0 + 10} y={top - 170} width={x1 - x0} height={190} rx={8} fill="#4a3320" />
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top - 30} rx={10} fill="#8a5a6e" />
      {Array.from({ length: 9 }, (_, i) => {
        const fx = x0 + 26 + (i % 3) * 62 + (Math.floor(i / 3) % 2) * 28;
        const fy = top + 30 + Math.floor(i / 3) * 52;
        return (
          <g key={i}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={fx + Math.cos((a * Math.PI) / 180) * 10} cy={fy + Math.sin((a * Math.PI) / 180) * 10} r={8} fill="#c98a9e" opacity={0.75} />
            ))}
            <circle cx={fx} cy={fy} r={5} fill="#e7c46a" opacity={0.8} />
          </g>
        );
      })}
      <rect x={x0} y={FLOOR7 - 40} width={x1 - x0} height={40} fill="#3a2718" />
    </g>
  );
};

export const hotelClamp = clamp;
