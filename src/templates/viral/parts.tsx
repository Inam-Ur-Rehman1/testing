import React from "react";
import { useCurrentFrame } from "remotion";
import { rand } from "../../components/Draw";
import { sans } from "../../fonts";
import { Stickman, standY, type Pose } from "./rig";

export const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Rough square → smooth wheel. p: 0 = rough square, 1 = wheel
export const stoneGeometry = (cx: number, ground: number, size: number, p: number, seed: number) => {
  const N = 72, R = rand(seed), half = size / 2, rc = half * 1.1, e = ease(p);
  const noise = Array.from({ length: N }, () => R() * 2 - 1);
  const pts = Array.from({ length: N }, (_, k) => {
    const th = (k / N) * Math.PI * 2;
    const rsq = half / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
    return { th, r: lerp(rsq, rc, e) + noise[k] * (1 - e) * 10 };
  });
  const bottom = lerp(half, rc, e) + 4;
  return { pts, cy: ground - bottom, rc };
};
export const StoneShape: React.FC<{ cx: number; ground: number; size: number; p: number; seed: number; rot?: number; id: string; wheel?: number }> = ({ cx, ground, size, p, seed, rot = 0, id, wheel = 0 }) => {
  const g = stoneGeometry(cx, ground, size, p, seed);
  const d = g.pts.map((q, i) => `${i ? "L" : "M"} ${(cx + Math.cos(q.th) * q.r).toFixed(1)} ${(g.cy + Math.sin(q.th) * q.r).toFixed(1)}`).join(" ") + " Z";
  return (
    <g transform={`rotate(${rot} ${cx} ${g.cy})`}>
      <defs>
        <radialGradient id={`stone-${id}`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#E3DDD1" /><stop offset="0.55" stopColor="#A49D91" /><stop offset="1" stopColor="#57524b" />
        </radialGradient>
      </defs>
      <path d={d} fill={`url(#stone-${id})`} stroke="#2b2925" strokeWidth={2} />
      {wheel > 0 && (
        <g opacity={wheel} stroke="#3a3732" strokeWidth={6} strokeLinecap="round">
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <line key={i} x1={cx + Math.cos(a) * 18} y1={g.cy + Math.sin(a) * 18} x2={cx + Math.cos(a) * g.rc * 0.82} y2={g.cy + Math.sin(a) * g.rc * 0.82} />;
          })}
          <circle cx={cx} cy={g.cy} r={18} fill="#2f2c28" />
          <circle cx={cx} cy={g.cy} r={g.rc * 0.86} fill="none" />
        </g>
      )}
    </g>
  );
};

// Whiteboard easel with endless flowcharts, arrows and "??" that keep getting wiped and redrawn
export const Easel: React.FC<{ x: number; top: number; w: number; h: number; ground: number; frozen?: number }> = ({ x, top, w, h, ground, frozen }) => {
  const f0 = useCurrentFrame();
  const f = frozen !== undefined ? Math.min(f0, frozen) : f0;
  const CYCLE = 210, cyc = Math.floor(f / CYCLE), t = f % CYCLE;
  const R = rand(1000 + cyc * 17);
  const items = Array.from({ length: 9 }).map((_, i) => {
    const kind = Math.floor(R() * 5);
    const ix = x + 24 + R() * (w - 70), iy = top + 22 + R() * (h - 64), iw = 34 + R() * 46, ih = 22 + R() * 20;
    return { kind, ix, iy, iw, ih, at: 8 + i * 18 };
  });
  const wipe = t > CYCLE - 16 ? (t - (CYCLE - 16)) / 16 : 0;
  return (
    <g>
      <line x1={x + w * 0.2} y1={top + h} x2={x + w * 0.05} y2={ground} stroke="#8a8f97" strokeWidth={6} strokeLinecap="round" />
      <line x1={x + w * 0.8} y1={top + h} x2={x + w * 0.95} y2={ground} stroke="#8a8f97" strokeWidth={6} strokeLinecap="round" />
      <line x1={x + w * 0.5} y1={top + h} x2={x + w * 0.5} y2={ground + 4} stroke="#6b7078" strokeWidth={5} strokeLinecap="round" />
      <rect x={x} y={top} width={w} height={h} rx={6} fill="#EDEAE3" stroke="#B9BDC4" strokeWidth={5} />
      <g opacity={1 - wipe}>
        {items.map((it, i) => {
          const k = Math.min(1, Math.max(0, (t - it.at) / 10));
          if (k <= 0) return null;
          const ink = "#23262b", sw = 3.2;
          if (it.kind === 0) return <rect key={i} x={it.ix} y={it.iy} width={it.iw * k} height={it.ih} fill="none" stroke={ink} strokeWidth={sw} />;
          if (it.kind === 1) return <line key={i} x1={it.ix} y1={it.iy} x2={it.ix + it.iw * k} y2={it.iy + it.ih * 0.6 * k} stroke={ink} strokeWidth={sw} markerEnd="" />;
          if (it.kind === 2) return <circle key={i} cx={it.ix + 16} cy={it.iy + 12} r={14 * k} fill="none" stroke={ink} strokeWidth={sw} />;
          if (it.kind === 3) return <text key={i} x={it.ix} y={it.iy + 24} fontFamily={sans} fontWeight={700} fontSize={30} fill="#b3122e" opacity={k}>??</text>;
          return <path key={i} d={`M ${it.ix} ${it.iy + 10} q 10 -14 20 0 t 20 0 t 20 0`} fill="none" stroke={ink} strokeWidth={sw} strokeDasharray="90" strokeDashoffset={90 * (1 - k)} />;
        })}
      </g>
      {wipe > 0 && <rect x={x + 4} y={top + 4} width={(w - 8) * wipe} height={h - 8} fill="#EDEAE3" />}
    </g>
  );
};

// The overthinker: draws at the easel, keeps scratching head and glancing at the untouched object
export const Overthinker: React.FC<{ x: number; ground: number; scale: number; objectSide: 1 | -1; payoffAt: number; dim?: number }> = ({ x, ground, scale, objectSide, payoffAt, dim = 1 }) => {
  const f = useCurrentFrame();
  const after = f >= payoffAt;
  const t = f % 180;
  const scratching = after || (t > 128 && t < 170);
  const glance = after ? Math.floor(f / 40) % 2 === 0 : t > 132 && t < 160;
  const facing: 1 | -1 = glance ? (objectSide as 1 | -1) : (objectSide === 1 ? -1 : 1);
  const osc = Math.sin(f / 2.6);
  const pose: Pose = {
    x, y: standY(ground, scale) + (after ? 6 : 0), scale, facing,
    torso: after ? 14 : 6, head: scratching ? -10 + osc * 4 : 4,
    armF: scratching ? [28, 30] : [104 + osc * 9, 16 + osc * 10],
    armB: scratching ? [170 + osc * 8, 150] : [-6, 18],
    legF: [4, 2], legB: [-4, 2],
  };
  return (
    <g>
      <Stickman pose={pose} groundY={ground} dim={dim} />
      {after && (
        <text x={x + 10} y={standY(ground, scale) - 250 * scale - 6 * Math.sin(f / 6)} textAnchor="middle" fontFamily={sans} fontWeight={700}
          fontSize={64} fill="#ffffff" opacity={Math.min(1, (f - payoffAt) / 12)}>??</text>
      )}
    </g>
  );
};

// Brick columns that rise level by level (staircase). Returns the SVG and the top of the last complete level.
export const Staircase: React.FC<{ x0: number; ground: number; p: number; levels?: number; colW?: number; levelH?: number }> = ({ x0, ground, p, levels = 10, colW = 52, levelH = 26 }) => {
  const built = p * levels; // fractional number of complete levels
  return (
    <g>
      <defs>
        <linearGradient id="brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E7DFD2" /><stop offset="1" stopColor="#9a9184" /></linearGradient>
      </defs>
      {Array.from({ length: levels }).map((_, k) => {
        const colFill = Math.min(1, Math.max(0, built - k)); // 0..1 fill of column k
        const rowsTotal = (k + 1) * 2, rows = Math.floor(colFill * rowsTotal + 1e-6);
        return Array.from({ length: rows }).map((__, r) => (
          <rect key={`${k}-${r}`} x={x0 + k * colW + 1} y={ground - (r + 1) * (levelH / 2) + 1} width={colW - 2} height={levelH / 2 - 2} rx={2}
            fill="url(#brick)" stroke="#3b3631" strokeWidth={1} />
        ));
      })}
    </g>
  );
};
