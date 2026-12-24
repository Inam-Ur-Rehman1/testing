import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP, CABINET } from "./Basement";

// "printer" set (#9 cg-one-page-by-eight-claude, Gemini dispatch Dec 22 2026, 11:10 PM PKT): the friend's home office at
// midnight, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic light).
// The Option 7 seating, desk, mug and green pendant stay (DarkLamp.tsx Option7 draws them); this file swaps the room:
// a deep teal wall over dark wood panelling, a rainy night window on the left, a wall clock just before midnight on the
// right, a felt letter board that reads "CoachFlow" under the lamp, and — the story's object — the friend's inkjet printer on
// the filing cabinet behind B: its amber light blinks while A explains, then it wakes, turns green and prints THE page,
// which lies on the output tray until the end ("One page, still warm").

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

export const OFFICE = {
  window: { x0: 66, x1: 318, y0: 452, y1: 880 },
  clock: { x: 846, y: 610, r: 74 },
  board: { x: 548, y: 560, w: 404, h: 118 },
  printer: { x0: 896, x1: 1072, top: 1022 }, // sits on the cabinet top (CABINET.top 1106)
};

export const OfficeDefs: React.FC = () => (
  <defs>
    <linearGradient id="ofWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0b1418" />
      <stop offset="0.55" stopColor="#163038" />
      <stop offset="1" stopColor="#11252b" />
    </linearGradient>
    <linearGradient id="ofPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3a2617" />
      <stop offset="1" stopColor="#21150c" />
    </linearGradient>
    <linearGradient id="ofSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0a1426" />
      <stop offset="1" stopColor="#1b2b45" />
    </linearGradient>
    <linearGradient id="ofPrinter" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#d8d6d0" />
      <stop offset="1" stopColor="#9d9a92" />
    </linearGradient>
    <radialGradient id="ofGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.3} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.08} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the page prints while A's second-to-last line runs, and lands on the tray before B's "One page, still warm"
export const printWindow = (lines: { at: number; dur: number }[]) => {
  const last = lines[lines.length - 1];
  const prev = lines[lines.length - 2];
  return prev && last ? { wake: prev.at - 1.2, start: prev.at + 0.4, done: last.at - 0.4 } : { wake: 1e9, start: 1e9, done: 1e9 };
};

export const OfficeRoom: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const panelTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={panelTop} fill="url(#ofWall)" />
      {/* dark wood panelling below the rail, a dark floor */}
      <rect x={0} y={panelTop} width={W} height={FLOOR7 - panelTop} fill="url(#ofPanel)" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={18 + i * 136} y={panelTop + 26} width={112} height={FLOOR7 - panelTop - 52} rx={4} fill="none" stroke="#130b05" strokeWidth={4} opacity={0.7} />
      ))}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#4a301c" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#7a5533" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#0b0908" />
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#120c08" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#ofGlow)" />
      <NightWindow t={t} />
      <Clock t={t} />
      <LetterBoard />
      <Cabinet />
      <Printer t={t} lines={lines} />
    </>
  );
};

// a tall window: a dark city skyline with a few lit windows, rain streaks sliding down the glass
const NightWindow: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, y0, y1 } = OFFICE.window;
  const w = x1 - x0, h = y1 - y0;
  const towers = [[0, 0.52], [0.13, 0.34], [0.3, 0.6], [0.46, 0.28], [0.62, 0.48], [0.78, 0.38], [0.9, 0.56]];
  return (
    <g>
      <rect x={x0 - 16} y={y0 - 16} width={w + 32} height={h + 32} rx={6} fill="#2a1c12" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#ofSky)" />
      <circle cx={x0 + w * 0.78} cy={y0 + 70} r={26} fill="#dfe6f2" opacity={0.5} />
      {towers.map(([fx, fh], i) => {
        const bx = x0 + fx * w, bw = w * 0.15, bh = h * fh;
        return (
          <g key={i}>
            <rect x={bx} y={y1 - bh} width={bw} height={bh} fill="#070c16" />
            {Array.from({ length: Math.floor(bh / 34) }, (_, r) => [0, 1].map((c) => {
              const on = (i * 7 + r * 3 + c * 5) % 4 === 0;
              return on ? <rect key={`${r}-${c}`} x={bx + 8 + c * (bw / 2)} y={y1 - bh + 12 + r * 34} width={10} height={12} fill="#f5c76a" opacity={0.75} /> : null;
            }))}
          </g>
        );
      })}
      {/* rain on the glass */}
      {Array.from({ length: 22 }, (_, i) => {
        const sx = x0 + 10 + ((i * 53) % (w - 20));
        const ph = ((t * (0.55 + (i % 5) * 0.12) + i * 0.37) % 1);
        const sy = y0 + ph * (h + 60) - 60;
        return <line key={i} x1={sx} y1={sy} x2={sx - 4} y2={sy + 46} stroke="#9fb6d6" strokeWidth={2} opacity={0.35} />;
      })}
      {/* frame bars */}
      <rect x={x0 + w / 2 - 5} y={y0} width={10} height={h} fill="#2a1c12" />
      <rect x={x0} y={y0 + h * 0.46} width={w} height={10} fill="#2a1c12" />
      <rect x={x0 - 26} y={y1 + 12} width={w + 52} height={16} rx={3} fill="#3b2818" />
    </g>
  );
};

// the wall clock: just before midnight (11:52) at frame 0, the minute hand creeping on with the scene
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const { x, y, r } = OFFICE.clock;
  const minutes = 52 + t / 60; // real time: two minutes over the two-minute video
  const ma = (minutes / 60) * 360;
  const ha = ((11 + minutes / 60) / 12) * 360;
  const sa = (t % 60) * 6;
  const hand = (deg: number, len: number, wdt: number, col: string) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={x - Math.cos(a) * 12} y1={y - Math.sin(a) * 12} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len} stroke={col} strokeWidth={wdt} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={x + 6} cy={y + 10} r={r + 6} fill="#000" opacity={0.4} />
      <circle cx={x} cy={y} r={r + 8} fill="#2b2b2b" />
      <circle cx={x} cy={y} r={r} fill="#ece6d8" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const k = i % 3 === 0 ? 14 : 8;
        return <line key={i} x1={x + Math.sin(a) * (r - 6)} y1={y - Math.cos(a) * (r - 6)} x2={x + Math.sin(a) * (r - 6 - k)} y2={y - Math.cos(a) * (r - 6 - k)} stroke="#2a2a2a" strokeWidth={i % 3 === 0 ? 5 : 3} />;
      })}
      {hand(ha, r * 0.5, 8, "#1c1c1c")}
      {hand(ma, r * 0.78, 5, "#1c1c1c")}
      {hand(sa, r * 0.82, 2, "#b23a2e")}
      <circle cx={x} cy={y} r={6} fill="#1c1c1c" />
    </g>
  );
};

// a black felt letter board under the lamp with white peg letters: "CoachFlow", legible at phone size
const LetterBoard: React.FC = () => {
  const { x, y, w, h } = OFFICE.board;
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={8} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#6b4a2c" />
      <rect x={x - w / 2 + 12} y={y - h / 2 + 12} width={w - 24} height={h - 24} rx={3} fill="#141414" />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={i} x1={x - w / 2 + 14} y1={y - h / 2 + 22 + i * 12.5} x2={x + w / 2 - 14} y2={y - h / 2 + 22 + i * 12.5} stroke="#262626" strokeWidth={2} />
      ))}
      <text x={x} y={y + 21} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={56} letterSpacing={1} fill="#f4f1ea">CoachFlow</text>
    </g>
  );
};

// the filing cabinet behind B (the printer stands on it)
const Cabinet: React.FC = () => {
  const { x0, x1, top } = CABINET;
  const h = FLOOR7 - top, dh = (h - 16) / 3, fx = (x0 + x1) / 2;
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={h} fill="#2f3431" />
      <rect x={x0} y={top} width={x1 - x0} height={8} fill="#4a524d" />
      {[0, 1, 2].map((i) => {
        const y = top + 12 + i * dh;
        return (
          <g key={i}>
            <rect x={x0 + 10} y={y} width={x1 - x0 - 20} height={dh - 10} rx={3} fill="#3a403c" stroke="#1e221f" strokeWidth={2} />
            <rect x={fx - 22} y={y + 18} width={44} height={16} rx={2} fill="#c8bd9b" opacity={0.7} />
            <rect x={fx - 26} y={y + 44} width={52} height={10} rx={5} fill="#8a8672" />
          </g>
        );
      })}
    </g>
  );
};

// the inkjet: paper in the back tray, a status light (amber, blinking: "no connection") until it wakes for the last scene,
// then green; the page feeds out of the front slot to the left and stays on the output tray
export const Printer: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const { x0, x1, top } = OFFICE.printer;
  const base = CABINET.top;
  const pw = printWindow(lines);
  const awake = t >= pw.wake;
  const out = ease((t - pw.start) / (pw.done - pw.start));
  const led = awake ? "#4ade80" : Math.floor(t * 1.6) % 2 ? "#f59e0b" : "#5a3a0a";
  const pageLen = 160;
  const slotY = base - 34;
  const px = (x0 + x1) / 2 - 18;
  return (
    <g>
      {/* the back paper tray with a stack of sheets */}
      <polygon points={`${x0 + 40},${top + 6} ${x1 - 30},${top + 6} ${x1 - 44},${top - 70} ${x0 + 56},${top - 70}`} fill="#3d3d3d" />
      <polygon points={`${x0 + 52},${top + 2} ${x1 - 42},${top + 2} ${x1 - 54},${top - 58} ${x0 + 64},${top - 58}`} fill="#f2efe6" />
      {/* body */}
      <rect x={x0} y={top} width={x1 - x0} height={base - top} rx={14} fill="url(#ofPrinter)" />
      <rect x={x0} y={top} width={x1 - x0} height={14} rx={7} fill="#eeece6" />
      <rect x={px - 70} y={slotY - 4} width={140} height={10} rx={4} fill="#3a3a3a" />
      <rect x={x1 - 40} y={top + 26} width={24} height={14} rx={3} fill="#2c2c2c" />
      <circle cx={x1 - 28} cy={top + 33} r={5} fill={led} />
      {awake && <circle cx={x1 - 28} cy={top + 33} r={14} fill="#4ade80" opacity={0.25} />}
      {/* the page feeds out of the front slot toward the viewer and hangs over the cabinet front, printed side out */}
      {out > 0 && (
        <g>
          <rect x={px - 62} y={slotY + 2} width={124} height={pageLen * out} fill="#faf8f2" />
          <rect x={px - 62} y={slotY + 2} width={124} height={pageLen * out} fill="none" stroke="#c9c4b6" strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5].map((i) => (slotY + 26 + i * 18 < slotY + 2 + pageLen * out - 8 ? (
            <rect key={i} x={px - 46} y={slotY + 22 + i * 18} width={i === 5 ? 46 : 92 - (i % 2) * 18} height={4} fill="#4a4a4a" opacity={0.55} />
          ) : null))}
        </g>
      )}
      <rect x={x0 - 6} y={base - 6} width={x1 - x0 + 12} height={8} rx={3} fill="#1b1b1b" opacity={0.6} />
    </g>
  );
};
