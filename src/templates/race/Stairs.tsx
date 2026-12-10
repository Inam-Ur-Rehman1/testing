import React from "react";
import { HIP_H, type Pose } from "../viral/rig";
import { Racer, useTick } from "./fx";
import { solvePose } from "./ik";
import { STAGE_MID, TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// stair-climb (owner 1-to-1 reference rule; Gemini [SCRIPT APPROVED FOR CLAUDE CODE: DISCIPLINE DOESN'T NEGOTIATE], Dec 10
// 2026, on Codex's source-measured beat map; original CoachFlow art and wording). One continuous staircase from bottom-left
// to top-right, one fixed 1× wide shot. DISCIPLINE climbs from frame 0; DISTRACTION stands higher, on the lit landing, and
// conjures each obstacle on the step ahead, in the reference's exact order:
//   doorway lure (0.5, shut 3.0) → TV + controller (4.0, knocked down 5.0) → two figures pull him back (8.0, break free 11.5)
//   → phone + app tiles (13.0) → burger + drink (15.0) → FEAR and DOUBT (18.0, close in 20.0) → slot machine (23.5)
//   → bottles on a table (27.0) → bed + alarm (29.5) → the final clash (33.0) → DISTRACTION falls off into the dark (34.5)
//   → DISCIPLINE climbs alone into the light (36.0).
// Every beat is authored in SOURCE seconds (SRC = the reference's 36.9 s) and played on src = t · SRC / race.seconds, so the
// same order and spacing hold at any runtime. Everything conjured stays where it ends up (the trail of what he passed).
export const SRC = 36.9;
export const B = {
  door: 0.5, doorShut: 3.0, tv: 4.0, tvHit: 5.0, pull: 8.0, free: 11.5, phone: 13.0, food: 15.0, fear: 18.0, close: 20.0,
  slot: 23.5, bottles: 27.0, bed: 29.5, clash: 33.0, fall: 34.5, alone: 36.0,
} as const;

// ---- the staircase -----------------------------------------------------------------------------------------------------
export const ST = { X0: 40, Y0: 1545, W: 76, H: 60, N: 9 } as const; // step i: x X0+W·i … X0+W·(i+1), top at Y0−H·i; landing = step N
export const stepX = (i: number) => ST.X0 + ST.W * i;
export const stepTop = (i: number) => ST.Y0 - ST.H * Math.min(i, ST.N);
export const LANDING = { x0: stepX(ST.N), y: stepTop(ST.N) } as const; // the lit landing: x 724 → right edge at y 1005
export const surfaceY = (x: number) => stepTop(clamp(Math.floor((x - ST.X0) / ST.W), 0, ST.N));
const S = 0.92; // stickman scale (≈ 310 px tall)

// DISCIPLINE's progress in steps (his trailing foot's step): one steady climb with the reference's holds — slowed by the pull
// (dragged back a little, 8.0 → 10.5), slowed again under FEAR and DOUBT, onto the landing at 36.0
// (each obstacle appears one step ahead of his front foot: step ⌊p⌋ + 2)
const PROG: [number, number][] = [[-0.6, 0.6], [0, 0.75], [4.0, 1.3], [5.0, 1.62], [8.0, 2.3], [10.5, 2.0], [11.5, 2.05], [13.0, 2.5],
  [15.0, 3.2], [18.0, 3.85], [22.0, 4.15], [23.5, 4.4], [27.0, 5.3], [29.5, 6.1], [33.0, 7.0], [34.5, 7.25], [36.0, 8.0], [37.2, 8.4]];
// linear between keys (no stop at every key): one even climbing tempo that only changes at the reference's beats
const lin = (pts: [number, number][], t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
export const heroP = (s: number) => lin(PROG, s);

// ---- poses -------------------------------------------------------------------------------------------------------------
// feet on step tops: at progress p (n = ⌊p⌋, u = p − n) one foot is planted on step n+1; the other is on step n for u < 0.5,
// then swings up to step n+2 — so he always has one foot planted and climbs one step per unit
const footAt = (k: number) => [stepX(k) + ST.W * 0.42, stepTop(k)];
export const heroFeet = (p: number) => {
  const n = Math.floor(p), u = p - n, a = footAt(n + 1), b0 = footAt(n), b1 = footAt(n + 2), k = smooth((u - 0.5) / 0.5);
  const b = [lerp(b0[0], b1[0], k), lerp(b0[1], b1[1], k) - Math.sin(k * Math.PI) * 22];
  return n % 2 === 0 ? [a, b] : [b, a];
};
export const heroPose = (s: number): Pose => {
  const p = heroP(s), [fA, fB] = heroFeet(p);
  const mid = [(fA[0] + fB[0]) / 2, (Math.max(fA[1], fB[1]) + Math.min(fA[1], fB[1])) / 2];
  const pull = clamp((s - B.pull) / 0.5) * (1 - clamp((s - B.free) / 0.4)); // dragged back: leans hard into the climb
  const clash = clamp((s - B.clash) / 0.4) * (1 - clamp((s - B.fall) / 0.5)); // both hands on DISTRACTION
  const hip = [mid[0] + 6 + 14 * pull + 10 * clash, mid[1] - HIP_H * S * 0.9 + 8 * pull];
  const torso = 10 + 24 * pull + 18 * clash, ph = p * Math.PI;
  const sh = [hip[0] + Math.sin(((torso) * Math.PI) / 180) * 112 * S, hip[1] - Math.cos((torso * Math.PI) / 180) * 112 * S];
  const swing: number[][] = [[sh[0] + 22 * Math.sin(ph) + 8, sh[1] + 78], [sh[0] - 22 * Math.sin(ph) - 4, sh[1] + 80]];
  const back = [sh[0] - 86, sh[1] + 36]; // the arm the figures hold, stretched back down the stairs
  const push = [[sh[0] + 76, sh[1] + 6], [sh[0] + 72, sh[1] + 30]];
  const hands = swing.map((h, i) => {
    const w = i === 1 ? back : h, q = [lerp(h[0], w[0], pull), lerp(h[1], w[1], pull)];
    return [lerp(q[0], push[i][0], clash), lerp(q[1], push[i][1], clash)];
  });
  const lookDoor = s > 0.4 && s < 3.4 ? Math.sin(clamp((s - 0.4) / 3.0) * Math.PI) : 0; // a glance at the doorway, then eyes up
  const fearDown = clamp((s - B.close) / 0.5) * (1 - clamp((s - 22.4) / 0.8)); // head down through FEAR and DOUBT
  return solvePose(S, hip, torso, hands, [fA, fB], 1, -6 + 26 * fearDown - 30 * lookDoor);
};

// DISTRACTION: on the landing facing down the stairs, the orb in the front hand; it reaches out on every conjure, steps down
// for the clash, then loses its footing and falls off the side of the staircase into the dark
export const CONJURE = [B.door, B.tv, B.pull, B.phone, B.food, B.fear, B.slot, B.bottles, B.bed] as const;
export const foilBase = (s: number) => {
  const down = smooth((s - (B.clash - 0.9)) / 0.9); // steps down to meet him
  const x = lerp(LANDING.x0 + 92, LANDING.x0 + 30, down), G = LANDING.y;
  return { x, G };
};
export const foilPose = (s: number): Pose => {
  const { x, G } = foilBase(s), reach = Math.max(...CONJURE.map((c) => (s >= c - 0.25 && s < c + 0.9 ? Math.sin(clamp((s - c + 0.25) / 1.15) * Math.PI) : 0)));
  const clash = clamp((s - B.clash) / 0.4);
  const hip = [x + 8 * clash, G - HIP_H * S * 0.96], torso = 6 + 14 * reach - 16 * clash;
  const sh = [hip[0] - Math.sin((torso * Math.PI) / 180) * 112 * S, hip[1] - Math.cos((torso * Math.PI) / 180) * 112 * S];
  const orb = [lerp(sh[0] - 30, sh[0] - 88, reach), lerp(sh[1] + 70, sh[1] + 10, reach)];
  const hands = [[lerp(orb[0], sh[0] - 70, clash), lerp(orb[1], sh[1] + 20, clash)], [lerp(sh[0] + 14, sh[0] - 64, clash), lerp(sh[1] + 82, sh[1] + 40, clash)]];
  return solvePose(S, hip, torso, hands, [[x - 16, G], [x + 18, G]], -1, -8 + 10 * reach);
};
// the fall: loses its footing, tips back and drops straight down into the dark beside the landing, fading (stays inside x ≤ 880)
export const foilFall = (s: number) => {
  const u = s - B.fall; if (u <= 0) return { rot: 0, dx: 0, dy: 0, fade: 1 };
  return { rot: Math.min(15, u * 60), dx: 0, dy: u < 0.25 ? -18 * Math.sin((u / 0.25) * Math.PI) : 1400 * (u - 0.25) * (u - 0.25), fade: 1 - clamp((u - 0.9) / 0.5) };
};
export const orbAt = (s: number) => {
  const p = foilPose(s), sh = [p.x - Math.sin(((p.torso ?? 0) * Math.PI) / 180) * 112 * S, p.y - Math.cos(((p.torso ?? 0) * Math.PI) / 180) * 112 * S];
  const reach = Math.max(...CONJURE.map((c) => (s >= c - 0.25 && s < c + 0.9 ? Math.sin(clamp((s - c + 0.25) / 1.15) * Math.PI) : 0)));
  return [lerp(sh[0] - 30, sh[0] - 88, reach), lerp(sh[1] + 70, sh[1] + 10, reach)];
};

// the two figures who drag him back (8.0 → 11.5), on the steps below him; at 11.5 they lose their grip and tumble down
export const grabberPose = (s: number, k: 0 | 1): { pose: Pose; on: number; rot: number; dy: number } => {
  const on = clamp((s - B.pull) / 0.4);
  const hero = heroPose(Math.min(s, B.free));
  const p = heroP(Math.min(s, B.free)), st = Math.floor(p) - 1 - k, G = stepTop(st), x = stepX(st) + ST.W * 0.5 - k * 14;
  const hip = [x, G - HIP_H * S * 0.88], hand = [hero.x - 40 - 30 * k, hero.y - 40 + 14 * k];
  const pose = solvePose(S * 0.94, hip, 22, [hand, [hand[0] - 10, hand[1] + 12]], [[x - 18, G], [x + 16, G]], 1, -4);
  const u = s - B.free;
  return { pose, on, rot: u > 0 ? -Math.min(80, u * 220) : 0, dy: u > 0 ? Math.min(stepTop(st - 2) - G + 20, 700 * u * u) : 0 };
};

// ---- the props (scene px) ----------------------------------------------------------------------------------------------
const PURPLE = "168, 85, 247";
const spark = (s: number, at: number, x: number, y: number, key: string) => {
  const u = s - at; if (u < 0 || u > 0.6) return null;
  const k = u / 0.6;
  return (
    <g key={key} opacity={1 - k}>
      <circle cx={x} cy={y} r={14 + 46 * k} fill="none" stroke={`rgb(${PURPLE})`} strokeWidth={5 * (1 - k) + 1} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + 0.4; return <line key={i} x1={x + Math.cos(a) * (10 + 30 * k)} y1={y + Math.sin(a) * (10 + 30 * k)} x2={x + Math.cos(a) * (22 + 48 * k)} y2={y + Math.sin(a) * (22 + 48 * k)} stroke="#e9d5ff" strokeWidth={3} strokeLinecap="round" />; })}
    </g>
  );
};
export const PS = 1.25; // prop scale (props are drawn at 1 and scaled about their base)
const appear = (s: number, at: number) => PS * smooth((s - at) / 0.35); // conjured props scale up from the step

export const PROPS = { door: 3, tv: 3, phone: 4, food: 5, slot: 6, bottles: 7, bed: 8 } as const; // the step each sits on

const Door: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.door, x = stepX(i) + 8, G = stepTop(i) - 0, a = appear(s, B.door), shut = smooth((s - B.doorShut) / 0.35);
  if (a <= 0) return null;
  const w = 76, h = 150, hue = (s * 140) % 360;
  return (
    <g transform={`translate(${x + w / 2} ${G}) scale(${a}) translate(${-x - w / 2} ${-G})`}>
      <rect x={x - 8} y={G - h - 8} width={w + 16} height={h + 8} rx={6} fill="#1b1430" stroke="#6b5a9a" strokeWidth={4} />
      <rect x={x} y={G - h} width={w} height={h} fill={`hsl(${hue} 85% 58%)`} opacity={0.85 * (1 - shut)} />
      {(1 - shut) > 0.02 && [0, 1, 2, 3].map((k) => <circle key={k} cx={x + 14 + ((k * 23 + s * 90) % (w - 20))} cy={G - h + 26 + k * 30} r={7} fill={`hsl(${(hue + k * 80) % 360} 95% 70%)`} opacity={1 - shut} />)}
      <rect x={x} y={G - h} width={w * shut} height={h} fill="#2a2140" stroke="#6b5a9a" strokeWidth={3} />
      {shut > 0.98 && <circle cx={x + w - 12} cy={G - h / 2} r={4} fill="#9b8cc8" />}
    </g>
  );
};
// the TV + controller: placed on the step ahead at 4.0; at 5.0 he walks into it and it topples back down the stairs, cracked
const tvFall = (s: number) => { const u = clamp((s - B.tvHit) / 0.7); return { u, rot: -100 * smooth(u), dx: -2 * ST.W * smooth(u), dy: 2 * ST.H * smooth(u) - Math.sin(u * Math.PI) * 26 }; };
const TV: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.tv, a = appear(s, B.tv); if (a <= 0) return null;
  const x = stepX(i) + 20, G = stepTop(i), f = tvFall(s);
  return (
    <g>
      <g transform={`translate(${f.dx} ${f.dy}) rotate(${f.rot} ${x} ${G}) translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
        <rect x={x} y={G - 52} width={64} height={46} rx={5} fill="#0f172a" stroke="#94a3b8" strokeWidth={4} />
        <rect x={x + 6} y={G - 46} width={52} height={34} fill={f.u > 0.3 ? "#1e293b" : "#2563eb"} />
        {f.u <= 0.3 && <polygon points={`${x + 26},${G - 38} ${x + 26},${G - 20} ${x + 40},${G - 29}`} fill="#fff" />}
        {f.u > 0.3 && <path d={`M ${x + 14} ${G - 44} l 14 12 l -6 8 l 16 10 M ${x + 40} ${G - 46} l -8 14`} stroke="#cbd5e1" strokeWidth={2.5} fill="none" />}
        <rect x={x + 26} y={G - 6} width={12} height={6} fill="#475569" />
      </g>
      {/* the controller stays on the step */}
      <g transform={`translate(${x + 58} ${G}) scale(${a}) translate(${-x - 58} ${-G})`}>
        <rect x={x + 44} y={G - 12} width={30} height={12} rx={6} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
        <circle cx={x + 52} cy={G - 6} r={2.5} fill="#f87171" /><circle cx={x + 66} cy={G - 6} r={2.5} fill="#60a5fa" />
      </g>
    </g>
  );
};
const Phone: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.phone, a = appear(s, B.phone); if (a <= 0) return null;
  const x = stepX(i) + 16, G = stepTop(i), pass = clamp((s - (B.phone + 1.6)) / 0.8);
  const tiles = ["#ef4444", "#22c55e", "#3b82f6", "#f59e0b", "#ec4899"];
  return (
    <g>
      <g transform={`translate(${x + 18} ${G}) scale(${a}) translate(${-x - 18} ${-G})`}>
        <rect x={x} y={G - 70} width={38} height={70} rx={7} fill="#111827" stroke="#9ca3af" strokeWidth={3} />
        <rect x={x + 4} y={G - 62} width={30} height={52} rx={3} fill={pass > 0.9 ? "#1f2937" : "#93c5fd"} />
      </g>
      {/* the app tiles swarm around his head, then drop and lie on the steps */}
      {tiles.map((c, k) => {
        const ang = s * 2.2 + (k / tiles.length) * Math.PI * 2, h = heroPose(Math.min(s, B.phone + 1.6));
        const fx = h.x + 30 + Math.cos(ang) * 70, fy = h.y - 190 + Math.sin(ang) * 40;
        const rest = [stepX(i - 1 + (k % 3)) + 14 + k * 9, stepTop(i - 1 + (k % 3)) - 9];
        const px = lerp(fx, rest[0], smooth(pass)), py = lerp(fy, rest[1], smooth(pass)) - Math.sin(pass * Math.PI) * 30;
        return <rect key={k} x={px - 9} y={py - 9} width={18} height={18} rx={5} fill={c} opacity={a} stroke="#0b0d16" strokeWidth={1.5} transform={`rotate(${pass * (k % 2 ? 80 : -60)} ${px} ${py})`} />;
      })}
    </g>
  );
};
const Food: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.food, a = appear(s, B.food); if (a <= 0) return null;
  const x = stepX(i) + 10, G = stepTop(i);
  return (
    <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
      <path d={`M ${x} ${G - 18} q 20 -30 40 0 z`} fill="#d97706" stroke="#92400e" strokeWidth={2} />
      <rect x={x - 1} y={G - 18} width={42} height={6} fill="#65a30d" /><rect x={x - 1} y={G - 12} width={42} height={6} fill="#7c2d12" />
      <rect x={x} y={G - 6} width={40} height={6} rx={3} fill="#f59e0b" />
      <path d={`M ${x + 48} ${G} l -3 -40 h 20 l -3 40 z`} fill="#dc2626" stroke="#7f1d1d" strokeWidth={2} />
      <line x1={x + 58} y1={G - 40} x2={x + 62} y2={G - 54} stroke="#f8fafc" strokeWidth={3} />
    </g>
  );
};
const Slot: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.slot, a = appear(s, B.slot); if (a <= 0) return null;
  const x = stepX(i) + 6, G = stepTop(i), spin = s < B.slot + 1.2;
  const sym = (k: number) => (spin ? String((Math.floor(s * 14) + k * 3) % 9 + 1) : "7");
  return (
    <g>
      <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
        <rect x={x} y={G - 100} width={60} height={100} rx={8} fill="#b91c1c" stroke="#fca5a5" strokeWidth={3} />
        <rect x={x + 6} y={G - 86} width={48} height={26} rx={3} fill="#fef3c7" />
        {[0, 1, 2].map((k) => <text key={k} x={x + 14 + k * 16} y={G - 66} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={18} fill="#b91c1c">{sym(k)}</text>)}
        <line x1={x + 62} y1={G - 70} x2={x + 72} y2={G - 96} stroke="#e5e7eb" strokeWidth={4} /><circle cx={x + 72} cy={G - 98} r={6} fill="#facc15" />
        <rect x={x + 14} y={G - 30} width={32} height={8} rx={3} fill="#450a0a" />
      </g>
      {/* the coins it pours out stay scattered on the steps */}
      {Array.from({ length: 9 }, (_, k) => {
        const t0 = B.slot + 1.2 + k * 0.09, u = clamp((s - t0) / 0.6); if (s < t0) return null;
        const st = i - (k % 3 === 0 ? 1 : 0), ex = stepX(st) + 10 + ((k * 23) % 52), ey = stepTop(st) - 5;
        const sx = x + 30, sy = G - 26, cx = lerp(sx, ex, u), cy = lerp(sy, ey, u) - Math.sin(u * Math.PI) * 40;
        return <ellipse key={k} cx={cx} cy={cy} rx={7} ry={u >= 1 ? 3.5 : 7} fill="#facc15" stroke="#a16207" strokeWidth={1.5} />;
      })}
    </g>
  );
};
const Bottles: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.bottles, a = appear(s, B.bottles); if (a <= 0) return null;
  const x = stepX(i) + 6, G = stepTop(i);
  return (
    <g transform={`translate(${x + 30} ${G}) scale(${a}) translate(${-x - 30} ${-G})`}>
      <rect x={x} y={G - 34} width={60} height={6} fill="#78350f" /><rect x={x + 6} y={G - 28} width={5} height={28} fill="#78350f" /><rect x={x + 49} y={G - 28} width={5} height={28} fill="#78350f" />
      {[0, 1, 2].map((k) => <path key={k} d={`M ${x + 10 + k * 16} ${G - 34} v -26 q 0 -6 4 -8 v -10 h 6 v 10 q 4 2 4 8 v 26 z`} fill={["#15803d", "#a16207", "#1e40af"][k]} opacity={0.9} stroke="#0b0d16" strokeWidth={1.5} />)}
    </g>
  );
};
const Bed: React.FC<{ s: number }> = ({ s }) => {
  const i = PROPS.bed, a = appear(s, B.bed); if (a <= 0) return null;
  const x = stepX(i) + 2, G = stepTop(i), ring = s > B.bed + 0.4 && s < B.clash ? Math.sin(s * 40) * 3 : 0;
  return (
    <g transform={`translate(${x + 34} ${G}) scale(${a}) translate(${-x - 34} ${-G})`}>
      <rect x={x} y={G - 30} width={68} height={18} rx={4} fill="#e2e8f0" /><rect x={x} y={G - 36} width={22} height={10} rx={4} fill="#f8fafc" />
      <rect x={x + 18} y={G - 34} width={50} height={8} rx={3} fill="#6366f1" />
      <rect x={x - 4} y={G - 46} width={6} height={46} fill="#475569" /><rect x={x + 66} y={G - 30} width={6} height={30} fill="#475569" />
      <g transform={`translate(${ring} 0)`}>
        <circle cx={x + 34} cy={G - 58} r={12} fill="#f8fafc" stroke="#ef4444" strokeWidth={3} />
        <line x1={x + 34} y1={G - 58} x2={x + 34} y2={G - 66} stroke="#0f172a" strokeWidth={2.5} /><line x1={x + 34} y1={G - 58} x2={x + 40} y2={G - 58} stroke="#0f172a" strokeWidth={2.5} />
      </g>
      {s > B.bed + 0.4 && s < B.clash && [0, 1, 2].map((k) => { const u = ((s - B.bed) * 0.8 + k / 3) % 1; return <text key={k} x={x + 46 + u * 24} y={G - 70 - u * 50} fontFamily="Inter" fontWeight={800} fontSize={14 + 8 * u} fill="#c7d2fe" opacity={1 - u}>Z</text>; })}
    </g>
  );
};
// FEAR and DOUBT: two tall shadows rise from the stairs either side of him at 18.0, lean in close at 20.0, then sink back
// into the steps as he keeps climbing (dim shapes stay behind on the steps)
export const shadowAt = (s: number, k: 0 | 1) => {
  const rise = smooth((s - B.fear - k * 0.15) / 0.6), lean = smooth((s - B.close) / 0.5) * (1 - smooth((s - 22.6) / 0.8));
  const sink = smooth((s - 22.6) / 1.2), st = k ? 6 : 3, x = stepX(st) + 36 + (k ? -1 : 1) * 30 * lean, G = stepTop(st);
  return { x, G, h: 300 * rise * (1 - 0.82 * sink), lean: (k ? -1 : 1) * 12 * lean, alpha: rise * (1 - 0.6 * sink) };
};
const Shadow: React.FC<{ s: number; k: 0 | 1 }> = ({ s, k }) => {
  const { x, G, h, lean, alpha } = shadowAt(s, k); if (alpha <= 0.01) return null;
  const w = 110 * (h / 300);
  return (
    <g opacity={alpha} transform={`rotate(${lean} ${x} ${G})`}>
      <path d={`M ${x - w / 2} ${G} q ${-w * 0.1} ${-h * 0.6} ${w * 0.12} ${-h * 0.82} q ${w * 0.38} ${-h * 0.2} ${w * 0.76} 0 q ${w * 0.22} ${h * 0.22} ${w * 0.12} ${h * 0.82} z`} fill="#0a0812" stroke={`rgba(${PURPLE},0.9)`} strokeWidth={3} style={{ filter: `drop-shadow(0 0 14px rgba(${PURPLE},0.75))` }} />
      <circle cx={x - w * 0.12} cy={G - h * 0.74} r={4 * (h / 300) + 1} fill="#e9d5ff" /><circle cx={x + w * 0.12} cy={G - h * 0.74} r={4 * (h / 300) + 1} fill="#e9d5ff" />
      {h > 120 && <text x={x} y={G - h * 0.42} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={26} letterSpacing="0.06em" fill="#F4F4F6" stroke="#0b0d16" strokeWidth={1.5} paintOrder="stroke">{k ? "DOUBT" : "FEAR"}</text>}
    </g>
  );
};

// the name pill above a head
const Pill: React.FC<{ text: string; col: string; x: number; y: number; alpha?: number }> = ({ text, col, x, y, alpha = 1 }) => {
  const w = 30 + text.length * 16, cx = clamp(x, 100 + w / 2, 880 - w / 2);
  return (
    <g opacity={alpha}>
      <rect x={cx - w / 2} y={y - 40} width={w} height={38} rx={19} fill="#0b0d16" stroke={`rgb(${col})`} strokeWidth={3} />
      <text x={cx} y={y - 13} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={20} letterSpacing="0.04em" fill={`rgb(${col})`}>{text}</text>
    </g>
  );
};
// the two name pills (DISCIPLINE's never moves; DISTRACTION's lifts ≥ 20 px clear of it when they would touch)
export const pillW = (text: string) => 30 + text.length * 16;
export const pills = (r: RaceSpec, s: number) => {
  const hi = r.racers.findIndex((x) => x.winner), fo = 1 - hi, hero = heroPose(s), foil = foilPose(s), fall = foilFall(s);
  const h = { x: clamp(hero.x + 20, 100 + pillW(r.racers[hi].name) / 2, 880 - pillW(r.racers[hi].name) / 2), y: Math.max(470, headTop(hero) - 10) };
  const fx = clamp(foil.x + fall.dx, 100 + pillW(r.racers[fo].name) / 2, 880 - pillW(r.racers[fo].name) / 2);
  let fy = Math.max(470, headTop(foil) - 10);
  if (Math.abs(fx - h.x) < (pillW(r.racers[hi].name) + pillW(r.racers[fo].name)) / 2 + 20 && Math.abs(fy - h.y) < 38 + 20) fy = Math.min(fy, h.y - 38 - 20);
  return { hero: h, foil: { x: fx, y: Math.max(470, fy) } };
};
const headTop = (p: Pose) => p.y - (112 + 41 + 29) * (p.scale ?? 1) - 6;

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, s = t * (SRC / r.seconds);
  const hi = r.racers.findIndex((x) => x.winner), fo = 1 - hi;
  const hero = heroPose(s), foil = foilPose(s), fall = foilFall(s), orb = orbAt(s);
  const light = 0.55 + 0.45 * smooth((s - B.fall) / 1.4); // the landing light grows once he is alone
  const steps = Array.from({ length: ST.N }, (_, i) => i);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="scBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c0b18" /><stop offset="1" stopColor="#15132a" /></linearGradient>
        <radialGradient id="scLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff7d6" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde68a" stopOpacity="0.4" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
        {/* DISTRACTION drops behind the landing's edge into the dark (clipped at the landing line) */}
        <clipPath id="scAbove"><rect x={0} y={0} width={1080} height={LANDING.y + 3} /></clipPath>
        <linearGradient id="scStep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3f5c" /><stop offset="1" stopColor="#1d2036" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#scBg)" />
      {/* the light at the top of the stairs */}
      <ellipse cx={LANDING.x0 + 70} cy={LANDING.y - 170} rx={260 * light} ry={330 * light} fill="url(#scLight)" opacity={light} />
      <polygon points={`${LANDING.x0 + 10},${LANDING.y} ${LANDING.x0 + 120},${LANDING.y} ${LANDING.x0 + 150},430 ${LANDING.x0 - 20},430`} fill="#fff7d6" opacity={0.1 + 0.18 * light} />
      {/* the staircase: one continuous flight, bottom-left to the landing at top-right */}
      <path d={`M 0 1920 L 0 ${stepTop(0)} ${steps.map((i) => `L ${stepX(i)} ${stepTop(i)} L ${stepX(i + 1)} ${stepTop(i)} L ${stepX(i + 1)} ${stepTop(i + 1)}`).join(" ")} L 1080 ${LANDING.y} L 1080 1920 Z`} fill="url(#scStep)" />
      {steps.map((i) => <line key={i} x1={stepX(i)} y1={stepTop(i)} x2={stepX(i + 1)} y2={stepTop(i)} stroke="#8a90b8" strokeWidth={4} />)}
      <line x1={LANDING.x0} y1={LANDING.y} x2={1080} y2={LANDING.y} stroke="#fde68a" strokeOpacity={0.5 + 0.5 * light} strokeWidth={5} />
      {/* the dark drop under the landing that DISTRACTION falls into */}
      <rect x={LANDING.x0 + 4} y={LANDING.y + 8} width={1080 - LANDING.x0} height={1920} fill="#05040a" opacity={0.55} />

      {/* the conjured obstacles, in the reference's order; they stay where they end up */}
      <Door s={s} />
      <Shadow s={s} k={0} />
      <TV s={s} />
      <Phone s={s} />
      <Food s={s} />
      <Slot s={s} />
      <Bottles s={s} />
      <Bed s={s} />
      {CONJURE.map((c, k) => { const at = ({ [B.door]: [stepX(PROPS.door) + 46, stepTop(PROPS.door) - 80], [B.tv]: [stepX(PROPS.tv) + 50, stepTop(PROPS.tv) - 30], [B.pull]: [hero.x - 60, hero.y], [B.phone]: [stepX(PROPS.phone) + 34, stepTop(PROPS.phone) - 36],
        [B.food]: [stepX(PROPS.food) + 40, stepTop(PROPS.food) - 20], [B.fear]: [hero.x, hero.y - 120], [B.slot]: [stepX(PROPS.slot) + 36, stepTop(PROPS.slot) - 50], [B.bottles]: [stepX(PROPS.bottles) + 36, stepTop(PROPS.bottles) - 40],
        [B.bed]: [stepX(PROPS.bed) + 36, stepTop(PROPS.bed) - 30] } as Record<number, number[]>)[c]; return spark(s, c, at[0], at[1], `sp${k}`); })}

      {/* the two figures who drag him back */}
      {s >= B.pull && ([0, 1] as const).map((k) => { const g = grabberPose(s, k); return (
        <g key={k} opacity={g.on * (s > B.free + 0.9 ? 0.55 : 1)} transform={`translate(0 ${g.dy}) rotate(${g.rot} ${g.pose.x} ${g.pose.y})`}>
          <Racer pose={g.pose} color="120, 124, 140" glow={0.4} mystery />
        </g>); })}

      {/* DISCIPLINE */}
      <Racer pose={hero} color={r.racers[hi].color} glow={0.9} groundY={surfaceY(hero.x)} strain={s > B.pull && s < B.free ? 0.5 : s > B.clash && s < B.fall ? 0.4 : 0} />
      {/* his backpack */}
      {(() => { const a = (((hero.torso ?? 0) - 90) * Math.PI) / 180, bx = hero.x - Math.cos(a) * 0 - 18 * Math.cos(((hero.torso ?? 0) * Math.PI) / 180), by = hero.y - 64 * S - 10;
        return <rect x={bx - 16} y={by - 34} width={26} height={44} rx={8} fill="#475569" stroke="#cbd5e1" strokeWidth={2.5} transform={`rotate(${hero.torso ?? 0} ${bx} ${by})`} />; })()}
      <Shadow s={s} k={1} />

      {/* DISTRACTION + the orb (falls off the staircase into the dark at 34.5) */}
      {fall.fade > 0.01 && (
        <g clipPath="url(#scAbove)"><g opacity={fall.fade} transform={`translate(${fall.dx} ${fall.dy}) rotate(${fall.rot} ${foil.x} ${foil.y + 60})`}>
          <Racer pose={foil} color={PURPLE} glow={1.1} mystery />
          <circle cx={orb[0]} cy={orb[1]} r={15} fill={`rgb(${PURPLE})`} style={{ filter: `drop-shadow(0 0 16px rgba(${PURPLE},0.95))` }} />
        </g></g>
      )}
      {(() => { const L = pills(r, s); return (<>
        <Pill text={r.racers[hi].name} col={r.racers[hi].color} x={L.hero.x} y={L.hero.y} />
        <Pill text={r.racers[fo].name} col={PURPLE} x={L.foil.x} y={L.foil.y} alpha={s < B.fall ? 1 : 1 - clamp((s - B.fall) / 0.4)} />
      </>); })()}
    </svg>
  );
};

export const stairs: LayoutKit = {
  Scene,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }), // one fixed wide shot (CAM_STYLE fixed)
  impacts: () => [], // no shake: one calm fixed shot
  sfx: (r) => {
    const k = r.seconds / SRC, at = (src: number) => fr(src * k), out: Sfx[] = [];
    // a footstep every time a foot lands on a new step
    for (let n = 0, prev = Math.floor(heroP(0) * 2); n <= Math.round(SRC * 60); n++) {
      const s = n / 60, h = Math.floor(heroP(s) * 2 + 0.5); if (h !== prev && s > 0.05) out.push({ name: "tap", at: at(s), volume: 0.35 }); prev = h;
    }
    CONJURE.forEach((c) => out.push({ name: "soft-pop", at: at(c), volume: 0.4 }));
    out.push({ name: "clank", at: at(B.doorShut), volume: 0.35 }, { name: "crash", at: at(B.tvHit + 0.45), volume: 0.5 }, { name: "whoosh", at: at(B.pull), volume: 0.4 },
      { name: "deep-hit", at: at(B.free), volume: 0.5 }, { name: "tick", at: at(B.phone + 0.3), volume: 0.3 }, { name: "sub-drop", at: at(B.fear), volume: 0.45 },
      { name: "thunder", at: at(B.close), volume: 0.35 }, { name: "chime", at: at(B.slot + 1.2), volume: 0.4 }, { name: "clank", at: at(B.bottles + 0.2), volume: 0.3 },
      { name: "tick", at: at(B.bed + 0.4), volume: 0.35 }, { name: "tick", at: at(B.bed + 0.9), volume: 0.35 }, { name: "deep-hit", at: at(B.clash + 0.35), volume: 0.55 },
      { name: "air-whoosh", at: at(B.fall), volume: 0.45 }, { name: "day100-drop", at: at(B.alone), volume: 0.5 });
    return out.filter((x) => x.at >= 0);
  },
};
export const _stairsTest = { pills, pillW, heroP, heroPose, heroFeet, foilPose, foilFall, grabberPose, shadowAt, stepX, stepTop, surfaceY, ST, LANDING, B, SRC, PROPS, S };
