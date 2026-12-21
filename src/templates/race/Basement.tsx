import React from "react";
import { serif } from "../../fonts";

// Option 7 basement interrogation room (owner mandate, Dec 21 2026, 2:46–2:50 PM PKT), the set for every CoachFlow
// two-stickman dialogue: one static wide shot, a worn rectangular desk seen side-on, a single green metal pendant casting warm
// light, a legible brass "CoachFlow" plaque on the back wall directly below the lamp, deep burgundy paint over aged cream
// tiles, exposed pipes, a vintage fan on a filing cabinet to the right, a paper folder and a plain mug on the desk.
// DarkLamp.tsx seats the two figures at the desk ends; this file draws only the room and the props that never move.

export const W = 1080;
export const H = 1920;
export const FLOOR7 = 1380; // where the wall meets the floor (the chair and desk feet)
export const TILE_TOP = 1050; // the dado rail: burgundy paint above, cream tiles below
export const PENDANT = { x: 540, top: 0, shade: 320, bottom: 412, half: 118 };
export const PLAQUE = { x: 540, y: 540, w: 344, h: 98 };
export const DESK = { x0: 392, x1: 688, back: 1076, top: 1110, face: 1128, apron: 1146 };
export const CABINET = { x0: 914, x1: 1064, top: 1106 };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const BasementDefs: React.FC<{ t: number }> = ({ t }) => {
  const flicker = 0.975 + 0.025 * Math.sin(t * 6.1) * Math.sin(t * 1.7 + 0.6);
  return (
    <defs>
      <filter id="b7Grit" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={11} result="fine" />
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.016" numOctaves={3} seed={5} result="blot" />
        <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.56  0 0 0 0 0.5  0 0 0 0.08 0" result="fineC" />
        <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0.03  0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 0.5 -0.12" result="blotC" />
        <feMerge><feMergeNode in="blotC" /><feMergeNode in="fineC" /></feMerge>
      </filter>
      <linearGradient id="b7Paint" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#240a0d" />
        <stop offset="0.6" stopColor="#4a1519" />
        <stop offset="1" stopColor="#3c1014" />
      </linearGradient>
      <linearGradient id="b7Tile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b9ab8b" />
        <stop offset="1" stopColor="#8a7d63" />
      </linearGradient>
      <linearGradient id="b7Floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c1916" />
        <stop offset="1" stopColor="#0a0908" />
      </linearGradient>
      <radialGradient id="b7WallGlow" cx="0.5" cy="0.27" r="0.55">
        <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.34 * flicker} />
        <stop offset="0.5" stopColor="#ffb766" stopOpacity={0.1 * flicker} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="b7Cone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffdca6" stopOpacity={0.3 * flicker} />
        <stop offset="0.6" stopColor="#ffcf8f" stopOpacity={0.09 * flicker} />
        <stop offset="1" stopColor="#ffcf8f" stopOpacity={0.015} />
      </linearGradient>
      <radialGradient id="b7Pool" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffd59a" stopOpacity={0.36 * flicker} />
        <stop offset="0.6" stopColor="#ffcf8f" stopOpacity={0.1 * flicker} />
        <stop offset="1" stopColor="#ffcf8f" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="b7Bulb" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fff3d6" stopOpacity={flicker} />
        <stop offset="0.35" stopColor="#ffd28a" stopOpacity={0.5 * flicker} />
        <stop offset="1" stopColor="#ffb85c" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="b7Shade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#15301f" />
        <stop offset="0.38" stopColor="#3f7a57" />
        <stop offset="0.55" stopColor="#2c5b40" />
        <stop offset="1" stopColor="#10251a" />
      </linearGradient>
      <linearGradient id="b7Brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e9c873" />
        <stop offset="0.45" stopColor="#c19a45" />
        <stop offset="1" stopColor="#7d5c22" />
      </linearGradient>
      <linearGradient id="b7BrassEdge" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6dc95" />
        <stop offset="1" stopColor="#5b4116" />
      </linearGradient>
      <linearGradient id="b7Wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b4529" />
        <stop offset="1" stopColor="#3b2414" />
      </linearGradient>
      <linearGradient id="b7Metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3a3f38" />
        <stop offset="0.5" stopColor="#4f554c" />
        <stop offset="1" stopColor="#2b2f2a" />
      </linearGradient>
      <linearGradient id="b7Pipe" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5b5650" />
        <stop offset="0.35" stopColor="#2e2b28" />
        <stop offset="1" stopColor="#141312" />
      </linearGradient>
      <linearGradient id="b7PipeV" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#141312" />
        <stop offset="0.6" stopColor="#3b3733" />
        <stop offset="1" stopColor="#191816" />
      </linearGradient>
      <radialGradient id="b7Vignette" cx="0.5" cy="0.42" r="0.78">
        <stop offset="0.5" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#000" stopOpacity={0.8} />
      </radialGradient>
      <filter id="b7Soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12" /></filter>
    </defs>
  );
};

// the wall, tiles, floor, pipes, plaque, cabinet + fan and the warm light (everything behind the figures)
export const BasementRoom: React.FC<{ t: number }> = ({ t }) => {
  const tiles: React.ReactNode[] = [];
  const TW = 76, TH = 54;
  for (let r = 0; TILE_TOP + 22 + r * TH < FLOOR7; r++) {
    for (let c = -1; c * TW < W; c++) {
      const x = c * TW + (r % 2 ? TW / 2 : 0);
      const y = TILE_TOP + 22 + r * TH;
      const k = ((c * 37 + r * 11) % 9) / 9; // aged: a few darker, stained tiles
      tiles.push(<rect key={`${r}-${c}`} x={x + 2} y={y + 2} width={TW - 4} height={Math.min(TH - 4, FLOOR7 - y - 2)} rx={3} fill="url(#b7Tile)" opacity={0.86 - 0.22 * k} />);
    }
  }
  return (
    <>
      {/* burgundy paint above the dado rail, cream tiles below, a dark concrete floor */}
      <rect x={0} y={0} width={W} height={TILE_TOP} fill="url(#b7Paint)" />
      <rect x={0} y={TILE_TOP} width={W} height={FLOOR7 - TILE_TOP} fill="#3d3628" />
      {tiles}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#7b6d52" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#a6976f" opacity={0.7} />
      <rect x={0} y={TILE_TOP + 18} width={W} height={4} fill="#2a2419" opacity={0.8} />
      {/* water stains running down the tiles */}
      {[[150, 70], [455, 46], [860, 60]].map(([x, w]) => <rect key={x} x={x} y={TILE_TOP + 22} width={w} height={150} fill="#4a3e28" opacity={0.18} />)}
      <rect x={0} y={FLOOR7} width={W} height={H - FLOOR7} fill="url(#b7Floor)" />
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#14110d" />
      <rect x={0} y={0} width={W} height={H} filter="url(#b7Grit)" />
      {/* exposed pipes: two runs along the ceiling, one riser on the left with a valve, a thin riser on the right */}
      <Pipes />
      {/* the warm light: glow on the wall around the lamp and plaque, the cone, pools on the desk and floor */}
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#b7WallGlow)" />
      <Plaque />
      <Cabinet t={t} />
    </>
  );
};

const Pipes: React.FC = () => (
  <g>
    <rect x={0} y={176} width={W} height={34} fill="url(#b7Pipe)" />
    <rect x={0} y={226} width={W} height={20} fill="url(#b7Pipe)" />
    {[150, 420, 690, 960].map((x) => (
      <g key={x}>
        <rect x={x - 9} y={170} width={18} height={46} rx={3} fill="#24211e" />
        <rect x={x - 6} y={222} width={12} height={28} rx={2} fill="#24211e" />
      </g>
    ))}
    {/* left riser + valve wheel */}
    <rect x={52} y={176} width={30} height={FLOOR7 - 176} fill="url(#b7PipeV)" />
    <rect x={46} y={168} width={42} height={18} rx={3} fill="#2a2724" />
    {[520, 980].map((y) => <rect key={y} x={46} y={y} width={42} height={14} rx={3} fill="#24211e" />)}
    <g transform="translate(67 700)">
      <rect x={-6} y={-30} width={26} height={12} fill="#2a2724" />
      <circle r={30} fill="none" stroke="#6a2a22" strokeWidth={7} />
      <line x1={-30} y1={0} x2={30} y2={0} stroke="#6a2a22" strokeWidth={5} />
      <line x1={0} y1={-30} x2={0} y2={30} stroke="#6a2a22" strokeWidth={5} />
      <circle r={7} fill="#8c3a2e" />
    </g>
    {/* thin right riser down to the cabinet */}
    <rect x={1030} y={246} width={16} height={CABINET.top - 246 - 140} fill="url(#b7PipeV)" />
  </g>
);

// a legible brass "CoachFlow" plaque on the back wall, directly below the lamp
const Plaque: React.FC = () => {
  const { x, y, w, h } = PLAQUE;
  const x0 = x - w / 2, y0 = y - h / 2;
  return (
    <g>
      <rect x={x0 + 6} y={y0 + 10} width={w} height={h} rx={10} fill="#000" opacity={0.45} filter="url(#b7Soft)" />
      <rect x={x0} y={y0} width={w} height={h} rx={10} fill="url(#b7BrassEdge)" />
      <rect x={x0 + 7} y={y0 + 7} width={w - 14} height={h - 14} rx={6} fill="url(#b7Brass)" />
      <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx={4} fill="none" stroke="#6e5019" strokeWidth={2} opacity={0.7} />
      {[[x0 + 22, y0 + 22], [x0 + w - 22, y0 + 22], [x0 + 22, y0 + h - 22], [x0 + w - 22, y0 + h - 22]].map(([sx, sy], i) => (
        <g key={i}>
          <circle cx={sx} cy={sy} r={5.5} fill="#8a6a2c" />
          <line x1={sx - 4} y1={sy} x2={sx + 4} y2={sy} stroke="#4a3510" strokeWidth={1.6} />
        </g>
      ))}
      {/* engraved lettering: a light lower lip, then the dark cut */}
      <text x={x} y={y + 19} textAnchor="middle" fontFamily={serif} fontWeight={600} fontSize={60} fill="#f7e3a8" opacity={0.55}>CoachFlow</text>
      <text x={x} y={y + 17} textAnchor="middle" fontFamily={serif} fontWeight={600} fontSize={60} fill="#3a2608">CoachFlow</text>
      {/* the lamp's highlight sliding across the brass */}
      <rect x={x0 + 7} y={y0 + 7} width={w - 14} height={(h - 14) * 0.42} rx={6} fill="#fff6d8" opacity={0.12} />
    </g>
  );
};

// the filing cabinet on the right with a vintage fan on top (cage oscillating slowly, blades spinning)
const Cabinet: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, top } = CABINET;
  const h = FLOOR7 - top;
  const dh = (h - 16) / 3;
  const fx = (x0 + x1) / 2;
  const turn = 0.62 + 0.26 * Math.sin(t * 0.45); // the head swings side to side: cage width
  const spin = t * 540;
  const cy = top - 112;
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={h} fill="url(#b7Metal)" />
      <rect x={x0} y={top} width={x1 - x0} height={8} fill="#5c6359" />
      {[0, 1, 2].map((i) => {
        const y = top + 12 + i * dh;
        return (
          <g key={i}>
            <rect x={x0 + 10} y={y} width={x1 - x0 - 20} height={dh - 10} rx={3} fill="#414840" stroke="#252923" strokeWidth={2} />
            <rect x={fx - 22} y={y + 18} width={44} height={16} rx={2} fill="#c8bd9b" opacity={0.75} />
            <rect x={fx - 26} y={y + 44} width={52} height={10} rx={5} fill="#8f8a74" />
          </g>
        );
      })}
      {/* the fan: round base, stem, motor, a caged three-blade rotor */}
      <ellipse cx={fx} cy={top - 6} rx={50} ry={11} fill="#3c4a3d" />
      <rect x={fx - 7} y={cy + 30} width={14} height={top - cy - 36} fill="#2e3a30" />
      <g transform={`translate(${fx} ${cy}) scale(${turn} 1)`}>
        <ellipse cx={18} cy={0} rx={30} ry={26} fill="#3f5144" />
        <circle r={64} fill="#1c241e" opacity={0.55} />
        <g transform={`rotate(${spin})`} opacity={0.85}>
          {[0, 120, 240].map((a) => <ellipse key={a} cx={0} cy={-30} rx={17} ry={30} fill="#7d8f80" transform={`rotate(${a})`} />)}
        </g>
        <circle r={12} fill="#b89a52" />
        <circle r={64} fill="none" stroke="#8c9a8c" strokeWidth={4} />
        {[0, 30, 60, 90, 120, 150].map((a) => <line key={a} x1={-64} y1={0} x2={64} y2={0} stroke="#8c9a8c" strokeWidth={1.6} opacity={0.7} transform={`rotate(${a})`} />)}
        <circle r={34} fill="none" stroke="#8c9a8c" strokeWidth={1.6} opacity={0.7} />
      </g>
    </g>
  );
};

// the warm cone + pools, drawn after the set and the chairs, before the figures' front layer
export const BasementLight: React.FC = () => (
  <>
    <polygon points={`${PENDANT.x - PENDANT.half + 12},${PENDANT.bottom} ${PENDANT.x + PENDANT.half - 12},${PENDANT.bottom} ${DESK.x1 + 300},${FLOOR7 + 120} ${DESK.x0 - 300},${FLOOR7 + 120}`} fill="url(#b7Cone)" style={{ mixBlendMode: "screen" }} />
    <ellipse cx={540} cy={DESK.top - 6} rx={300} ry={60} fill="url(#b7Pool)" style={{ mixBlendMode: "screen" }} />
    <ellipse cx={540} cy={FLOOR7 + 70} rx={470} ry={120} fill="url(#b7Pool)" style={{ mixBlendMode: "screen" }} />
  </>
);

// the worn desk, seen side-on (a shallow top plane, the front edge, the apron and four legs)
export const Desk: React.FC = () => {
  const { x0, x1, back, top, face, apron } = DESK;
  return (
    <g>
      {/* back legs (darker, behind) */}
      {[x0 + 30, x1 - 46].map((x) => <rect key={x} x={x} y={back} width={16} height={FLOOR7 - 10 - back} fill="#24170d" />)}
      {/* top plane */}
      <polygon points={`${x0 + 12},${back} ${x1 - 12},${back} ${x1},${top} ${x0},${top}`} fill="#7c5536" />
      <polygon points={`${x0 + 12},${back} ${x1 - 12},${back} ${x1},${top} ${x0},${top}`} fill="#ffcf8f" opacity={0.12} />
      {/* scratches and worn spots on the top */}
      <path d={`M ${x0 + 60} ${back + 8} l 70 4 M ${x0 + 190} ${back + 12} l 48 -3 M ${x1 - 120} ${back + 6} l 60 5`} stroke="#4c3220" strokeWidth={2} opacity={0.6} />
      <ellipse cx={(x0 + x1) / 2 + 30} cy={(back + top) / 2} rx={60} ry={5} fill="#a77a50" opacity={0.25} />
      {/* front edge + apron */}
      <rect x={x0} y={top} width={x1 - x0} height={face - top} fill="url(#b7Wood)" />
      <rect x={x0} y={top} width={x1 - x0} height={3} fill="#b4875a" opacity={0.55} />
      <rect x={x0 + 18} y={face} width={x1 - x0 - 36} height={apron - face} fill="#3a2414" />
      {[[x0 + 40, 0.5], [x1 - 90, 0.4]].map(([x, o]) => <rect key={x} x={x} y={top + 6} width={30} height={2} fill="#2a1a0e" opacity={o} />)}
      {/* front legs */}
      {[x0 + 10, x1 - 30].map((x) => (
        <g key={x}>
          <rect x={x} y={face} width={20} height={FLOOR7 - face} fill="#4a2f1b" />
          <rect x={x} y={face} width={5} height={FLOOR7 - face} fill="#7a5233" opacity={0.6} />
        </g>
      ))}
    </g>
  );
};

// a manila paper folder lying on the desk, a sheet peeking out
export const Folder: React.FC<{ x: number }> = ({ x }) => {
  const { back, top } = DESK;
  const y0 = back + 4, y1 = top - 4;
  return (
    <g>
      <polygon points={`${x + 6},${y0 + 1} ${x + 104},${y0 + 1} ${x + 110},${y1 - 3} ${x},${y1 - 3}`} fill="#ede6d4" />
      <polygon points={`${x + 10},${y0 + 4} ${x + 100},${y0 + 4} ${x + 104},${y1} ${x + 2},${y1}`} fill="#c9a362" />
      <rect x={x + 2} y={y1 - 2} width={102} height={3} fill="#8d6c35" />
      <rect x={x + 60} y={y0 + 1} width={26} height={4} fill="#b38e50" />
    </g>
  );
};

// the pendant: a green enamel metal dome on a cord, warm bulb glow below (drawn last, over everything but the subtitles)
export const Pendant: React.FC<{ t: number }> = ({ t }) => {
  const sway = 0.4 * Math.sin(t * 0.5) + 0.15 * Math.sin(t * 1.2 + 0.4);
  const { x, shade, bottom, half } = PENDANT;
  const k = clamp(1);
  return (
    <g transform={`rotate(${sway} ${x} 0)`}>
      <ellipse cx={x} cy={bottom + 10} rx={230} ry={110} fill="url(#b7Bulb)" opacity={0.7 * k} />
      <rect x={x - 3} y={0} width={6} height={shade - 22} fill="#121212" />
      <rect x={x - 14} y={shade - 34} width={28} height={22} rx={4} fill="#1d3a28" />
      <path d={`M ${x - 30} ${shade - 14} Q ${x} ${shade - 30} ${x + 30} ${shade - 14} L ${x + half - 20} ${bottom - 18} Q ${x + half} ${bottom - 8} ${x + half} ${bottom} L ${x - half} ${bottom} Q ${x - half} ${bottom - 8} ${x - half + 20} ${bottom - 18} Z`} fill="url(#b7Shade)" />
      <path d={`M ${x - 22} ${shade - 12} Q ${x - 40} ${shade + 40} ${x - half + 34} ${bottom - 14}`} stroke="#7fb593" strokeWidth={4} fill="none" opacity={0.45} strokeLinecap="round" />
      <rect x={x - half} y={bottom - 4} width={2 * half} height={6} rx={3} fill="#0f1f15" />
      <ellipse cx={x} cy={bottom + 1} rx={half - 6} ry={14} fill="#ffe2b0" />
      <ellipse cx={x} cy={bottom + 3} rx={46} ry={10} fill="#fff6e2" />
    </g>
  );
};
