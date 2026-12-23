import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "runner" set (#12 cg-not-a-runner-claude, Gemini Live Sync Dec 22 2026, 11:10 PM PKT): the runner friend's flat before
// dawn, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic light).
// The Option 7 seating, the table, the plain mug and the warm pendant stay (DarkLamp.tsx Option7 draws them, here the
// dining table); this file swaps the room: a slate-blue wall over painted wood panelling, a window on the left with rain
// streaking past a sleeping street before sunrise ("eight miles in the rain"), a cork board under the lamp with the friend's
// race bib that reads "CoachFlow" / HALF MARATHON, three finisher medals hanging on the right, and the front door behind B
// with running shoes on the mat. As the last line ends the hero's food delivery arrives: the porch light comes on behind
// the frosted glass, a courier's silhouette with a bag appears and the doorbell rings (two soft tones).

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const RUNNER = {
  window: { x0: 50, x1: 320, y0: 450, y1: 820 },
  medals: { x: 822, y: 520 },
  board: { x: 548, y: 568, w: 400, h: 170 },
  door: { x0: 912, x1: 1080, top: 600 },
};

export const RunnerDefs: React.FC = () => (
  <defs>
    <linearGradient id="rnWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0b0f16" />
      <stop offset="0.55" stopColor="#1f2836" />
      <stop offset="1" stopColor="#18202b" />
    </linearGradient>
    <linearGradient id="rnPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3b4656" />
      <stop offset="1" stopColor="#202833" />
    </linearGradient>
    <linearGradient id="rnSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0c1226" />
      <stop offset="0.65" stopColor="#1e2f4a" />
      <stop offset="1" stopColor="#3d5a70" />
    </linearGradient>
    <linearGradient id="rnFrost" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3a4352" />
      <stop offset="1" stopColor="#262d38" />
    </linearGradient>
    <radialGradient id="rnGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.28} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <filter id="rnBlur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
  </defs>
);

// the food delivery arrives as the last line ends ("check what's chasing me"): the hero's way of healing
export const doorbellAt = (lines: { at: number; dur: number }[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

export const RunnerRoom: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const panelTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={panelTop} fill="url(#rnWall)" />
      {/* painted wood panelling below the rail, a dark wood floor */}
      <rect x={0} y={panelTop} width={W} height={FLOOR7 - panelTop} fill="url(#rnPanel)" />
      {Array.from({ length: 10 }, (_, c) => (
        <rect key={c} x={c * 110 + 16} y={panelTop + 26} width={82} height={FLOOR7 - panelTop - 52} rx={4} fill="none" stroke="#1a212b" strokeWidth={4} opacity={0.8} />
      ))}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#2c3542" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#55637a" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#110d0a" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={0} y1={FLOOR7 + 40 + i * 52} x2={W} y2={FLOOR7 + 40 + i * 52} stroke="#1b140f" strokeWidth={3} />)}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#19120d" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#rnGlow)" />
      <RainWindow t={t} />
      <Medals t={t} />
      <BibBoard />
      <FrontDoor t={t} lines={lines} />
    </>
  );
};

// a window on a sleeping street before sunrise: rooftops, one street lamp, rain streaking past and drops on the glass
const RainWindow: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, y0, y1 } = RUNNER.window;
  const w = x1 - x0, h = y1 - y0;
  const roofs = [[0, 0.28], [0.22, 0.36], [0.46, 0.24], [0.66, 0.32], [0.84, 0.27]];
  return (
    <g>
      <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} rx={4} fill="#26211b" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#rnSky)" />
      {roofs.map(([fx, fh], i) => {
        const bx = x0 + fx * w, bw = w * 0.2, bh = h * fh;
        return (
          <g key={i}>
            <path d={`M${bx},${y1 - bh} l${bw / 2},-26 l${bw / 2},26 V${y1} H${bx} Z`} fill="#0a0e1a" />
            {i % 2 === 0 ? <rect x={bx + bw / 2 - 7} y={y1 - bh + 22} width={14} height={16} fill="#f5c76a" opacity={0.7} /> : null}
          </g>
        );
      })}
      {/* the street lamp and its halo */}
      <rect x={x0 + w * 0.62} y={y1 - h * 0.62} width={5} height={h * 0.62} fill="#0a0e1a" />
      <circle cx={x0 + w * 0.62 + 2} cy={y1 - h * 0.62} r={26} fill="#ffd58a" opacity={0.18} />
      <circle cx={x0 + w * 0.62 + 2} cy={y1 - h * 0.62} r={7} fill="#ffe2a8" />
      {/* rain: thin slanted streaks falling on a loop */}
      <g opacity={0.5}>
        {Array.from({ length: 26 }, (_, i) => {
          const fx = ((i * 37) % 100) / 100;
          const ph = (t * 1.6 + i * 0.137) % 1;
          const sx = x0 + fx * w, sy = y0 + ph * (h + 60) - 40;
          return sy > y0 && sy < y1 - 30 ? <line key={i} x1={sx} y1={sy} x2={sx - 8} y2={sy + 30} stroke="#b9cbe0" strokeWidth={2} strokeLinecap="round" /> : null;
        })}
      </g>
      {/* drops sliding down the glass */}
      {[0.15, 0.38, 0.7, 0.88].map((fx, i) => {
        const ph = (t * 0.12 + i * 0.29) % 1;
        return <circle key={i} cx={x0 + fx * w} cy={y0 + 20 + ph * (h - 40)} r={4} fill="#d7e4f2" opacity={0.45} />;
      })}
      <rect x={x0 + w / 2 - 4} y={y0} width={8} height={h} fill="#26211b" />
      <rect x={x0 - 24} y={y1 + 12} width={w + 48} height={16} rx={3} fill="#3a3226" />
    </g>
  );
};

// the cork board under the lamp: the friend's race bib, pinned at the corners, "CoachFlow" / HALF MARATHON
const BibBoard: React.FC = () => {
  const { x, y, w, h } = RUNNER.board;
  const bw = w - 60, bh = h - 46;
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={6} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill="#5a3f26" />
      <rect x={x - w / 2 + 10} y={y - h / 2 + 10} width={w - 20} height={h - 20} rx={3} fill="#a77d4f" />
      <g transform={`rotate(-1.5 ${x} ${y})`}>
        <rect x={x - bw / 2} y={y - bh / 2} width={bw} height={bh} rx={6} fill="#f4f1ea" />
        <rect x={x - bw / 2} y={y - bh / 2} width={bw} height={18} rx={6} fill="#dc2626" />
        <rect x={x - bw / 2} y={y - bh / 2 + 10} width={bw} height={8} fill="#dc2626" />
        <text x={x} y={y + 18} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={58} letterSpacing={1} fill="#141414">CoachFlow</text>
        <text x={x} y={y + 50} textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={18} letterSpacing={2} fill="#b91c1c">HALF MARATHON · 1402</text>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
          <circle key={i} cx={x + sx * (bw / 2 - 14)} cy={y + sy * (bh / 2 - 12)} r={5} fill="#c0c4c8" stroke="#6b7076" strokeWidth={2} />
        ))}
      </g>
    </g>
  );
};

// three finisher medals on ribbons from one hook, swaying a little
const Medals: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = RUNNER.medals;
  const ribbons = ["#2563eb", "#dc2626", "#16a34a"];
  return (
    <g>
      <rect x={x - 54} y={y - 14} width={108} height={12} rx={6} fill="#6b5a44" />
      {ribbons.map((c, i) => {
        const hx = x - 34 + i * 34;
        const sw = Math.sin(t * 1.1 + i * 1.7) * 2.2;
        const len = 120 + i * 16;
        return (
          <g key={i} transform={`rotate(${sw} ${hx} ${y})`}>
            <path d={`M${hx - 10},${y} L${hx},${y + len} L${hx + 10},${y} Z`} fill={c} />
            <circle cx={hx} cy={y + len + 18} r={19} fill="#d4a72c" stroke="#8a6a12" strokeWidth={4} />
            <circle cx={hx} cy={y + len + 18} r={9} fill="none" stroke="#f3d26b" strokeWidth={3} opacity={0.8} />
          </g>
        );
      })}
    </g>
  );
};

// the front door behind B: frosted glass, running shoes on the mat; at the end the porch light comes on, a courier's
// silhouette with a bag appears behind the glass and the bell rings
const FrontDoor: React.FC<{ t: number; lines: { at: number; dur: number }[] }> = ({ t, lines }) => {
  const { x0, x1, top } = RUNNER.door;
  const ring = doorbellAt(lines);
  const on = clamp((t - (ring - 0.6)) / 0.5);
  const who = clamp((t - (ring - 0.3)) / 0.6);
  const gx0 = x0 + 30, gx1 = x1 - 18, gy0 = top + 40, gy1 = top + 320;
  const cx = (gx0 + gx1) / 2;
  return (
    <g>
      <rect x={x0 - 16} y={top - 16} width={x1 - x0 + 32} height={FLOOR7 - top + 16} fill="#2b231b" />
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top} fill="#3b2c20" />
      <rect x={gx0} y={gy0} width={gx1 - gx0} height={gy1 - gy0} rx={4} fill="url(#rnFrost)" />
      <rect x={gx0} y={gy0} width={gx1 - gx0} height={gy1 - gy0} rx={4} fill="#ffd08a" opacity={0.55 * on} />
      {who > 0 && (
        <g opacity={0.75 * who} filter="url(#rnBlur)">
          <circle cx={cx} cy={gy0 + 110} r={34} fill="#141010" />
          <path d={`M${cx - 62},${gy1} Q${cx - 58},${gy0 + 150} ${cx},${gy0 + 148} Q${cx + 58},${gy0 + 150} ${cx + 62},${gy1} Z`} fill="#141010" />
          <rect x={cx - 64} y={gy0 + 200} width={46} height={56} rx={6} fill="#141010" />
        </g>
      )}
      <rect x={x0 + 30} y={gy1 + 60} width={x1 - x0 - 48} height={FLOOR7 - gy1 - 110} rx={4} fill="none" stroke="#2a1f16" strokeWidth={5} />
      <circle cx={x0 + 18} cy={top + 470} r={9} fill="#c9a24a" />
      {/* the mat and the friend's running shoes */}
      <rect x={x0 - 20} y={FLOOR7 - 10} width={x1 - x0 + 20} height={22} rx={4} fill="#4a4036" />
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${x0 + 6 + i * 70} ${FLOOR7 - 34})`}>
          <path d="M0,24 Q2,4 22,4 L40,10 Q58,12 60,24 Z" fill="#f97316" />
          <rect x={0} y={20} width={62} height={8} rx={4} fill="#f4f1ea" />
        </g>
      ))}
    </g>
  );
};
