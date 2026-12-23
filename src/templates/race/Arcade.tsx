import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "arcade" set (#14 cg-none-of-my-business-claude, Meta Muse's FOR CLAUDE CODE queue, Dec 23 2026; dispatch Gemini Live
// Sync Dec 22, 11:10 PM PKT): the hero's own den at night, chosen for the script's tone (owner, Dec 21 2026, 5:11 PM PKT:
// 2–3 prominent elements, dark cinematic light). The Option 7 seating, the table, the plain mug and the warm pendant stay
// (DarkLamp.tsx Option7 draws them); this file swaps the room: a deep plum wall over dark wood panelling, a neon "CoachFlow"
// sign under the lamp, a tall record shelf on the left with a plant on top, and on the right the retro arcade cabinet the
// friend can't believe the hero bought, its screen in attract mode ("INSERT COIN"). On "player two" in the last line the
// screen asks "PLAYER 2 JOIN?", and as the line ends a coin drops (a soft clank) and it flashes READY with a chime.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const ARCADE = {
  shelf: { x0: 30, x1: 214, top: 560 },
  sign: { x: 540, y: 590 },
  cab: { x0: 892, x1: 1072, top: 598 },
  screen: { x: 982, y: 790, w: 150, h: 128 },
};

type Line = { at: number; dur: number };

export const ArcadeDefs: React.FC = () => (
  <defs>
    <linearGradient id="arWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0d0812" />
      <stop offset="0.55" stopColor="#2a1730" />
      <stop offset="1" stopColor="#22132a" />
    </linearGradient>
    <linearGradient id="arPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3a2a22" />
      <stop offset="1" stopColor="#201610" />
    </linearGradient>
    <linearGradient id="arScreen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0b1840" />
      <stop offset="1" stopColor="#06102a" />
    </linearGradient>
    <linearGradient id="arCab" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#5b1f8a" />
      <stop offset="1" stopColor="#2f0f4a" />
    </linearGradient>
    <radialGradient id="arGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.24} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.06} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="arNeonGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#f472b6" stopOpacity={0.34} />
      <stop offset="1" stopColor="#f472b6" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="arScreenGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#38bdf8" stopOpacity={0.3} />
      <stop offset="1" stopColor="#38bdf8" stopOpacity={0} />
    </radialGradient>
    <filter id="arNeon" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="5" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

// "player two" is said about 60 % into the last line; the coin drops as the line ends
export const playerTwoAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + 0.6 * last.dur : 1e9;
};
export const coinAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};

export const ArcadeRoom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const railTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={railTop} fill="url(#arWall)" />
      {/* dark wood panelling under a rail, then the floorboards */}
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="url(#arPanel)" />
      {Array.from({ length: 14 }, (_, i) => <line key={i} x1={i * 80 + 40} y1={railTop} x2={i * 80 + 40} y2={FLOOR7} stroke="#160e09" strokeWidth={3} />)}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#4a3427" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#7a5a44" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#24170f" />
      {Array.from({ length: 9 }, (_, r) => (
        <line key={r} x1={0} y1={FLOOR7 + 40 + r * 58} x2={W} y2={FLOOR7 + 40 + r * 58} stroke="#1a100a" strokeWidth={3} />
      ))}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#140c07" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#arGlow)" />
      <RecordShelf />
      <NeonSign t={t} />
      <Cabinet t={t} lines={lines} />
    </>
  );
};

// the neon "CoachFlow" sign on the wall under the lamp, with a slow, soft hum in its glow
const NeonSign: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = ARCADE.sign;
  const hum = 0.92 + 0.08 * Math.sin(t * 2.1);
  return (
    <g>
      <ellipse cx={x} cy={y} rx={300} ry={110} fill="url(#arNeonGlow)" opacity={hum} />
      <rect x={x - 214} y={y - 64} width={428} height={128} rx={18} fill="#120a16" opacity={0.6} stroke="#3b2442" strokeWidth={3} />
      <text x={x} y={y + 22} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={70} letterSpacing={1} fill="#ffe4f1" stroke="#f472b6" strokeWidth={3} paintOrder="stroke" filter="url(#arNeon)" opacity={hum}>
        CoachFlow
      </text>
      <line x1={x - 150} y1={y + 46} x2={x + 150} y2={y + 46} stroke="#67e8f9" strokeWidth={4} strokeLinecap="round" filter="url(#arNeon)" opacity={0.85 * hum} />
    </g>
  );
};

// the tall record shelf on the left, a plant on top
const RecordShelf: React.FC = () => {
  const { x0, x1, top } = ARCADE.shelf;
  const spines = ["#e11d48", "#f59e0b", "#0ea5e9", "#a3e635", "#f8fafc", "#8b5cf6", "#14b8a6", "#f97316", "#ec4899", "#facc15"];
  const rows = [top + 60, top + 250, top + 440, top + 630];
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={FLOOR7 - top} fill="#2c1d14" />
      <rect x={x0 + 10} y={top + 10} width={x1 - x0 - 20} height={FLOOR7 - top - 20} fill="#130c08" />
      {rows.map((ry, r) => (
        <g key={r}>
          {Array.from({ length: 13 }, (_, i) => {
            const h = 140 + ((i * 7 + r * 3) % 5) * 6;
            return <rect key={i} x={x0 + 16 + i * 12.4} y={ry + 160 - h} width={10} height={h} fill={spines[(i + r * 3) % spines.length]} opacity={0.55} />;
          })}
          <rect x={x0} y={ry + 160} width={x1 - x0} height={12} fill="#3a271b" />
        </g>
      ))}
      {/* a leafy plant in a pot on top of the shelf */}
      <rect x={x0 + 62} y={top - 58} width={60} height={58} rx={6} fill="#9a5b3a" />
      {[-60, -30, 0, 30, 60].map((a, i) => (
        <ellipse key={i} cx={x0 + 92 + Math.sin((a * Math.PI) / 180) * 54} cy={top - 96 - Math.cos((a * Math.PI) / 180) * 30} rx={20} ry={46}
          transform={`rotate(${a} ${x0 + 92 + Math.sin((a * Math.PI) / 180) * 54} ${top - 96 - Math.cos((a * Math.PI) / 180) * 30})`} fill="#2f6b3a" />
      ))}
    </g>
  );
};

// the retro arcade cabinet on the right: marquee, glowing screen, joystick panel, coin door
const Cabinet: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const { x0, x1, top } = ARCADE.cab;
  const s = ARCADE.screen;
  const p2 = t >= playerTwoAt(lines);
  const coin = coinAt(lines);
  const ready = t >= coin;
  const flash = ready ? clamp(1 - (t - coin) / 0.6) : 0;
  const blink = Math.floor(t * 1.6) % 2 === 0;
  const sx = s.x - s.w / 2, sy = s.y - s.h / 2;
  // a little ship drifting across the attract screen
  const ship = (t * 38) % (s.w - 40);
  return (
    <g>
      <ellipse cx={s.x} cy={s.y} rx={170} ry={150} fill="url(#arScreenGlow)" opacity={0.8 + 0.6 * flash} />
      {/* body */}
      <path d={`M${x0},${top + 40} L${x1},${top + 40} L${x1},${FLOOR7} L${x0},${FLOOR7} Z`} fill="url(#arCab)" />
      <rect x={x0 - 6} y={top} width={x1 - x0 + 12} height={70} rx={6} fill="#1b0b2a" />
      {/* the marquee, an original game name */}
      <rect x={x0 + 8} y={top + 10} width={x1 - x0 - 16} height={50} rx={4} fill="#facc15" opacity={0.92} />
      <text x={(x0 + x1) / 2} y={top + 45} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={26} letterSpacing={2} fill="#3b0764">STAR RUN</text>
      {/* screen bezel and screen */}
      <rect x={sx - 12} y={sy - 12} width={s.w + 24} height={s.h + 24} rx={8} fill="#0b0612" />
      <rect x={sx} y={sy} width={s.w} height={s.h} rx={4} fill="url(#arScreen)" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={sx + ((i * 37) % s.w)} cy={sy + 10 + ((i * 23) % (s.h - 20))} r={1.6} fill="#e0f2fe" opacity={0.7} />
      ))}
      {!p2 && <path d={`M${sx + 10 + ship},${sy + 52} l16,8 l-16,8 l4,-8 Z`} fill="#67e8f9" />}
      {!p2 && blink && <text x={s.x} y={sy + s.h - 18} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={16} letterSpacing={2} fill="#fde047">INSERT COIN</text>}
      {p2 && !ready && (
        <>
          <text x={s.x} y={s.y - 6} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={22} letterSpacing={1} fill="#f9a8d4">PLAYER 2</text>
          {blink && <text x={s.x} y={s.y + 26} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={20} letterSpacing={2} fill="#fde047">JOIN?</text>}
        </>
      )}
      {ready && <text x={s.x} y={s.y + 10} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={30} letterSpacing={2} fill="#86efac">READY!</text>}
      <rect x={sx} y={sy} width={s.w} height={s.h} rx={4} fill="#fff" opacity={0.5 * flash} />
      {/* control panel: joystick and buttons */}
      <path d={`M${x0 - 8},${sy + s.h + 40} L${x1 + 8},${sy + s.h + 40} L${x1 + 8},${sy + s.h + 92} L${x0 - 8},${sy + s.h + 92} Z`} fill="#1b0b2a" />
      <line x1={x0 + 46} y1={sy + s.h + 62} x2={x0 + 40} y2={sy + s.h + 28} stroke="#111" strokeWidth={7} strokeLinecap="round" />
      <circle cx={x0 + 40} cy={sy + s.h + 26} r={12} fill="#ef4444" />
      {[0, 1, 2].map((i) => <circle key={i} cx={x0 + 100 + i * 26} cy={sy + s.h + 64} r={9} fill={["#38bdf8", "#facc15", "#22c55e"][i]} />)}
      {/* coin door with two lit slots */}
      <rect x={(x0 + x1) / 2 - 40} y={FLOOR7 - 260} width={80} height={110} rx={6} fill="#170a24" />
      {[0, 1].map((i) => <rect key={i} x={(x0 + x1) / 2 - 26 + i * 32} y={FLOOR7 - 236} width={20} height={34} rx={3} fill={ready && i === 1 ? "#86efac" : "#f97316"} opacity={0.85} />)}
      <rect x={x0} y={FLOOR7 - 24} width={x1 - x0} height={24} fill="#12081c" />
    </g>
  );
};
