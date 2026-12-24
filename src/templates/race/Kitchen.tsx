import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "kitchen" set (#11 cg-choosing-carefully-claude, Gemini Live Sync Dec 22 2026, 11:10 PM PKT): a small apartment kitchen in
// the evening, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic light).
// The Option 7 seating, the table, the plain mug and the warm pendant stay (DarkLamp.tsx Option7 draws them, here the
// kitchen table); this file swaps the room: a deep olive wall over subway tiles, a window on the left with a dusky city and
// a trailing plant on the sill, a framed small painting (the hero's new hobby), a chalkboard under the lamp that reads
// "CoachFlow" over "dinner for one", and a stove on the right with a simmering pot (steam curls) and a kitchen timer whose
// dial runs down through the video and rings as the last line ends.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const KITCHEN = {
  window: { x0: 50, x1: 320, y0: 450, y1: 820 },
  painting: { x: 846, y: 560, w: 150, h: 120 },
  board: { x: 548, y: 568, w: 400, h: 150 },
  stove: { x0: 900, x1: 1080, top: 1110 },
};

export const KitchenDefs: React.FC = () => (
  <defs>
    <linearGradient id="ktWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0e110b" />
      <stop offset="0.55" stopColor="#262c1c" />
      <stop offset="1" stopColor="#1d2216" />
    </linearGradient>
    <linearGradient id="ktTile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4a4a44" />
      <stop offset="1" stopColor="#26261f" />
    </linearGradient>
    <linearGradient id="ktSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#141b33" />
      <stop offset="0.7" stopColor="#3a3456" />
      <stop offset="1" stopColor="#7a4a52" />
    </linearGradient>
    <radialGradient id="ktGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.3} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.08} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the timer rings as the last line ends ("this time, I choose carefully"): dinner for one is ready
export const timerAt = (lines: { at: number; dur: number }[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

export const KitchenRoom: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const tileTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={tileTop} fill="url(#ktWall)" />
      {/* subway tiles below the rail, a dark wood floor */}
      <rect x={0} y={tileTop} width={W} height={FLOOR7 - tileTop} fill="url(#ktTile)" />
      {Array.from({ length: Math.ceil((FLOOR7 - tileTop) / 34) }, (_, r) => (
        <g key={r}>
          <line x1={0} y1={tileTop + r * 34} x2={W} y2={tileTop + r * 34} stroke="#1a1a15" strokeWidth={3} />
          {Array.from({ length: 13 }, (_, c) => (
            <line key={c} x1={c * 90 + (r % 2) * 45} y1={tileTop + r * 34} x2={c * 90 + (r % 2) * 45} y2={tileTop + r * 34 + 34} stroke="#1a1a15" strokeWidth={3} />
          ))}
        </g>
      ))}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#3b3a2a" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#6d6a4c" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#120d09" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={0} y1={FLOOR7 + 40 + i * 52} x2={W} y2={FLOOR7 + 40 + i * 52} stroke="#1c140e" strokeWidth={3} />)}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#1a120c" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#ktGlow)" />
      <DuskWindow t={t} />
      <Painting />
      <Chalkboard />
      <Stove t={t} lines={lines} />
    </>
  );
};

// a window on a dusky city with a few lit windows, a trailing plant on the sill (rediscovered hobbies)
const DuskWindow: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, y0, y1 } = KITCHEN.window;
  const w = x1 - x0, h = y1 - y0;
  const towers = [[0, 0.42], [0.18, 0.3], [0.34, 0.5], [0.52, 0.26], [0.7, 0.44], [0.86, 0.34]];
  const sway = Math.sin(t * 0.9) * 3;
  return (
    <g>
      <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} rx={4} fill="#2b261c" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#ktSky)" />
      {towers.map(([fx, fh], i) => {
        const bx = x0 + fx * w, bw = w * 0.15, bh = h * fh;
        return (
          <g key={i}>
            <rect x={bx} y={y1 - bh} width={bw} height={bh} fill="#0b0d18" />
            {Array.from({ length: Math.floor(bh / 30) }, (_, r) => ((i * 5 + r * 3) % 3 === 0 ? <rect key={r} x={bx + 10} y={y1 - bh + 10 + r * 30} width={10} height={12} fill="#f5c76a" opacity={0.75} /> : null))}
          </g>
        );
      })}
      <rect x={x0 + w / 2 - 4} y={y0} width={8} height={h} fill="#2b261c" />
      <rect x={x0 - 24} y={y1 + 12} width={w + 48} height={16} rx={3} fill="#3d3424" />
      {/* the plant on the sill, leaves trailing over the edge */}
      <rect x={x0 + 14} y={y1 - 34} width={60} height={46} rx={6} fill="#a0583a" />
      {[[-40, -60], [-10, -78], [20, -64], [42, -30], [-48, 30], [36, 46]].map(([dx, dy], i) => (
        <ellipse key={i} cx={x0 + 44 + dx * 0.6 + (i > 3 ? sway : 0)} cy={y1 - 30 + dy} rx={18} ry={9} transform={`rotate(${dx * 0.8} ${x0 + 44 + dx * 0.6} ${y1 - 30 + dy})`} fill={i % 2 ? "#3f7a3a" : "#4e9446"} />
      ))}
    </g>
  );
};

// a small framed painting: the hero's new hobby (a warm sunset over hills)
const Painting: React.FC = () => {
  const { x, y, w, h } = KITCHEN.painting;
  const x0 = x - w / 2, y0 = y - h / 2;
  return (
    <g>
      <rect x={x0 + 6} y={y0 + 10} width={w} height={h} fill="#000" opacity={0.4} />
      <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} fill="#6b4a2c" />
      <rect x={x0} y={y0} width={w} height={h} fill="#e9a35b" />
      <circle cx={x0 + w * 0.65} cy={y0 + h * 0.45} r={18} fill="#fbe3a3" />
      <path d={`M${x0},${y0 + h * 0.7} Q${x0 + w * 0.3},${y0 + h * 0.45} ${x0 + w * 0.55},${y0 + h * 0.68} T${x0 + w},${y0 + h * 0.6} V${y0 + h} H${x0} Z`} fill="#5a6b3a" />
      <path d={`M${x0},${y0 + h * 0.85} Q${x0 + w * 0.5},${y0 + h * 0.7} ${x0 + w},${y0 + h * 0.86} V${y0 + h} H${x0} Z`} fill="#3d4a28" />
    </g>
  );
};

// the chalkboard under the lamp: "CoachFlow" in white chalk, "dinner for one" underneath
const Chalkboard: React.FC = () => {
  const { x, y, w, h } = KITCHEN.board;
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={6} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill="#7a5532" />
      <rect x={x - w / 2 + 12} y={y - h / 2 + 12} width={w - 24} height={h - 24} rx={3} fill="#1e2a22" />
      <text x={x} y={y + 2} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={58} letterSpacing={1} fill="#f1efe6">CoachFlow</text>
      <text x={x} y={y + 46} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={26} letterSpacing={4} fill="#c9d3c4" opacity={0.85}>DINNER FOR ONE</text>
    </g>
  );
};

// the stove behind B: a dark range with a simmering pot (lid rattles a little, steam curls) and a round kitchen timer on the
// splashback whose red sector runs down through the video and rings (shakes, flashes) when the last line ends
const Stove: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const { x0, x1, top } = KITCHEN.stove;
  const cx = (x0 + x1) / 2;
  const ring = timerAt(lines);
  const left = clamp(1 - t / ring);
  const ringing = t >= ring;
  const shake = ringing ? Math.sin(t * 60) * 4 * Math.max(0, 1 - (t - ring) / 1.6) : 0;
  const tx = x1 - 44 + shake, ty = top - 250, tr = 30;
  const end = (-90 + 360 * left) * (Math.PI / 180);
  const arc = left > 0.001
    ? `M${tx},${ty} L${tx},${ty - tr + 6} A${tr - 6},${tr - 6} 0 ${left > 0.5 ? 1 : 0} 1 ${tx + Math.cos(end) * (tr - 6)},${ty + Math.sin(end) * (tr - 6)} Z`
    : "";
  return (
    <g>
      {/* the range */}
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top} fill="#1f2225" />
      <rect x={x0} y={top} width={x1 - x0} height={14} fill="#3a3f44" />
      <rect x={x0 + 18} y={top + 60} width={x1 - x0 - 36} height={150} rx={6} fill="#121416" stroke="#3a3f44" strokeWidth={4} />
      <rect x={x0 + 30} y={top + 34} width={x1 - x0 - 60} height={8} rx={4} fill="#6b7178" />
      {/* the pot on the front burner */}
      <rect x={cx - 64} y={top - 74} width={118} height={72} rx={10} fill="#8f969e" />
      <rect x={cx - 72} y={top - 82 + Math.sin(t * 7) * 1.2} width={134} height={12} rx={5} fill="#a9b0b8" />
      <rect x={cx - 12} y={top - 96 + Math.sin(t * 7) * 1.2} width={24} height={14} rx={5} fill="#2a2d31" />
      <rect x={cx - 92} y={top - 50} width={30} height={8} rx={4} fill="#2a2d31" />
      {[0, 1, 2].map((i) => {
        const ph = (t * 0.35 + i / 3) % 1;
        const sx = cx - 20 + i * 20 + Math.sin(ph * 6 + i) * 10;
        const sy = top - 100 - ph * 140;
        return <path key={i} d={`M${sx},${sy} q 12,-18 0,-36 q -12,-18 0,-36`} stroke="#d9dde2" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.28 * (1 - ph)} />;
      })}
      {/* the kitchen timer on the splashback */}
      <circle cx={tx} cy={ty} r={tr + 6} fill={ringing && Math.floor(t * 8) % 2 === 0 ? "#fde68a" : "#e8e4da"} opacity={0.95} />
      <circle cx={tx} cy={ty} r={tr - 6} fill="#f6f3ec" />
      {left > 0.999 ? <circle cx={tx} cy={ty} r={tr - 6} fill="#ef4444" opacity={0.85} /> : arc && <path d={arc} fill="#ef4444" opacity={0.85} />}
      <circle cx={tx} cy={ty} r={5} fill="#2a2a2a" />
      <rect x={tx - 8} y={ty - tr - 14} width={16} height={10} rx={3} fill="#c9c4b6" />
    </g>
  );
};
