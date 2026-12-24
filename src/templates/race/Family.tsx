import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "family" set (#17 cg-six-times-claude, Meta Muse's FOR CLAUDE CODE queue, Dec 23 2026; dispatch Gemini Live Sync Dec 22,
// 11:10 PM PKT): the family dining room after a birthday dinner, where a relative who has met the hero six times explains
// the hero to the hero. Chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark
// cinematic light). The Option 7 seating, the table, the plain mug and the warm pendant stay (DarkLamp.tsx Option7 draws
// them); this file swaps the room: warm floral-stripe wallpaper over white wainscoting, a gallery wall of framed family
// portraits on the left, a carved wooden house sign under the lamp that reads "The CoachFlow Family", and on the right a
// sideboard with the leftover birthday cake under three balloons. As the last line ends ("why are we even having this
// conversation?") the red balloon pops.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const FAMILY = {
  gallery: { x0: 36, x1: 262, y0: 470, y1: 960 },
  sign: { x: 540, y: 584, w: 420, h: 132 },
  sideboard: { x0: 890, x1: 1080, top: 1060 },
  balloons: [
    { x: 940, y: 690, c: "#3b82f6" },
    { x: 1000, y: 640, c: "#ef4444", pops: true },
    { x: 1046, y: 712, c: "#facc15" },
  ],
};

type Line = { at: number; dur: number };

export const FamilyDefs: React.FC = () => (
  <defs>
    <linearGradient id="fmWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#140c0a" />
      <stop offset="0.55" stopColor="#3b2622" />
      <stop offset="1" stopColor="#33201c" />
    </linearGradient>
    <linearGradient id="fmWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8a5a33" />
      <stop offset="1" stopColor="#5c3a1f" />
    </linearGradient>
    <radialGradient id="fmGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.27} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the red balloon pops as the last line ends
export const popAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

export const FamilyRoom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const railTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={railTop} fill="url(#fmWall)" />
      {/* floral-stripe wallpaper */}
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i}>
          <rect x={i * 80 + 30} y={0} width={4} height={TILE_TOP} fill="#7a4b3c" opacity={0.28} />
          {Array.from({ length: 9 }, (_, j) => (
            <circle key={j} cx={i * 80 + 70} cy={60 + j * 115 + (i % 2) * 55} r={6} fill="#a8735e" opacity={0.22} />
          ))}
        </g>
      ))}
      {/* white wainscoting under a rail */}
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="#cfc6b8" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 122 + 14} y={railTop + 30} width={96} height={FLOOR7 - railTop - 60} rx={4} fill="none" stroke="#a89f90" strokeWidth={4} />)}
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="#000" opacity={0.5} />
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#e7e0d4" opacity={0.55} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#2e1d12" />
      {Array.from({ length: 9 }, (_, r) => <line key={r} x1={0} y1={FLOOR7 + 40 + r * 58} x2={W} y2={FLOOR7 + 40 + r * 58} stroke="#1f130b" strokeWidth={3} />)}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#1a1009" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#fmGlow)" />
      <Gallery />
      <HouseSign />
      <Sideboard t={t} lines={lines} />
    </>
  );
};

// a stick-figure portrait in a frame
const Portrait: React.FC<{ x: number; y: number; w: number; h: number; n: number; frame: string }> = ({ x, y, w, h, n, frame }) => (
  <g>
    <rect x={x + 4} y={y + 6} width={w} height={h} fill="#000" opacity={0.4} />
    <rect x={x} y={y} width={w} height={h} fill={frame} />
    <rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} fill="#e9dfc9" />
    {Array.from({ length: n }, (_, i) => {
      const cx = x + 8 + ((i + 0.5) * (w - 16)) / n;
      const s = i % 2 ? 0.8 : 1;
      return (
        <g key={i}>
          <circle cx={cx} cy={y + h * 0.42} r={9 * s} fill="#4b3a2e" />
          <line x1={cx} y1={y + h * 0.42 + 9 * s} x2={cx} y2={y + h - 14} stroke="#4b3a2e" strokeWidth={4} />
        </g>
      );
    })}
  </g>
);

// the gallery wall of framed family portraits on the left
const Gallery: React.FC = () => {
  const { x0, y0 } = FAMILY.gallery;
  return (
    <g>
      <Portrait x={x0} y={y0} w={130} h={100} n={3} frame="#b8873b" />
      <Portrait x={x0 + 146} y={y0 + 16} w={80} h={104} n={1} frame="#3f2a1c" />
      <Portrait x={x0 + 10} y={y0 + 124} w={96} h={124} n={2} frame="#3f2a1c" />
      <Portrait x={x0 + 120} y={y0 + 138} w={106} h={86} n={4} frame="#b8873b" />
      <Portrait x={x0} y={y0 + 270} w={150} h={110} n={5} frame="#b8873b" />
      <Portrait x={x0 + 164} y={y0 + 250} w={62} h={80} n={1} frame="#3f2a1c" />
      <Portrait x={x0 + 40} y={y0 + 402} w={120} h={90} n={2} frame="#3f2a1c" />
    </g>
  );
};

// the carved wooden house sign under the lamp
const HouseSign: React.FC = () => {
  const { x, y, w, h } = FAMILY.sign;
  return (
    <g>
      <line x1={x - 150} y1={y - h / 2 - 40} x2={x - 120} y2={y - h / 2} stroke="#3b2a1d" strokeWidth={3} />
      <line x1={x + 150} y1={y - h / 2 - 40} x2={x + 120} y2={y - h / 2} stroke="#3b2a1d" strokeWidth={3} />
      <circle cx={x} cy={y - h / 2 - 42} r={6} fill="#a3a3a3" />
      <line x1={x - 150} y1={y - h / 2 - 40} x2={x} y2={y - h / 2 - 42} stroke="#3b2a1d" strokeWidth={3} />
      <line x1={x + 150} y1={y - h / 2 - 40} x2={x} y2={y - h / 2 - 42} stroke="#3b2a1d" strokeWidth={3} />
      <rect x={x - w / 2 + 8} y={y - h / 2 + 10} width={w} height={h} rx={16} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill="url(#fmWood)" stroke="#3b2414" strokeWidth={5} />
      <text x={x} y={y - 22} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={22} letterSpacing={8} fill="#f3e3c3">THE</text>
      <text x={x} y={y + 32} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={62} letterSpacing={1} fill="#fff5e1" stroke="#3b2414" strokeWidth={2} paintOrder="stroke">CoachFlow</text>
      <text x={x} y={y + 56} textAnchor="middle" fontFamily={sans} fontWeight={600} fontSize={18} letterSpacing={8} fill="#f3e3c3">FAMILY</text>
    </g>
  );
};

// the sideboard on the right: the leftover birthday cake under three balloons; the red one pops at the end
const Sideboard: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const { x0, x1, top } = FAMILY.sideboard;
  const pop = popAt(lines);
  const k = t >= pop ? clamp((t - pop) / 0.35) : 0;
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top - 40} fill="#4a2e1a" />
      <rect x={x0 - 8} y={top - 10} width={x1 - x0 + 16} height={14} fill="#5e3b22" />
      <rect x={x0 + 14} y={top + 26} width={(x1 - x0) / 2 - 20} height={FLOOR7 - top - 100} rx={4} fill="none" stroke="#2e1c10" strokeWidth={3} />
      <rect x={(x0 + x1) / 2 + 6} y={top + 26} width={(x1 - x0) / 2 - 20} height={FLOOR7 - top - 100} rx={4} fill="none" stroke="#2e1c10" strokeWidth={3} />
      {/* the cake: one slice gone, a single candle */}
      <ellipse cx={x0 + 74} cy={top - 10} rx={66} ry={10} fill="#d1d5db" />
      <path d={`M${x0 + 20},${top - 70} h108 v56 h-108 Z`} fill="#fbcfe8" />
      <path d={`M${x0 + 20},${top - 70} h108 v14 h-108 Z`} fill="#f9a8d4" />
      <path d={`M${x0 + 96},${top - 70} h32 v56 h-32 Z`} fill="#7c2d12" opacity={0.85} />
      <rect x={x0 + 54} y={top - 100} width={6} height={30} fill="#60a5fa" />
      {/* the balloons */}
      {FAMILY.balloons.map((b, i) => {
        const bob = Math.sin(t * 0.9 + i * 1.7) * 5;
        if (b.pops && k > 0) {
          return (
            <g key={i} opacity={1 - k}>
              {Array.from({ length: 8 }, (_, j) => {
                const a = (j / 8) * Math.PI * 2;
                const r = 20 + 70 * k;
                return <path key={j} d={`M${b.x + Math.cos(a) * r},${b.y + Math.sin(a) * r} l${Math.cos(a) * 14},${Math.sin(a) * 14}`} stroke={b.c} strokeWidth={6} strokeLinecap="round" />;
              })}
            </g>
          );
        }
        return (
          <g key={i}>
            <path d={`M${b.x},${b.y + 50 + bob} Q${b.x - 12},${(b.y + top) / 2} ${x0 + 150 + i * 10},${top - 10}`} stroke="#d4d4d8" strokeWidth={2} fill="none" opacity={0.7} />
            <ellipse cx={b.x} cy={b.y + bob} rx={34} ry={42} fill={b.c} />
            <ellipse cx={b.x - 11} cy={b.y - 14 + bob} rx={8} ry={12} fill="#fff" opacity={0.35} />
            <path d={`M${b.x - 5},${b.y + 42 + bob} l5,8 l5,-8 Z`} fill={b.c} />
          </g>
        );
      })}
    </g>
  );
};
