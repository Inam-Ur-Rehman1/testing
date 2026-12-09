import React from "react";
import { standY, type Pose } from "../viral/rig";
import { Callout, GoldenSpot, Impact, Racer, WinBurst, popAgeOf, useTick } from "./fx";
import { ACCENTS, STAGE_MID, TICK, clamp, focusAt, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// puck-target (owner, Dec 9 2026: Codex script + the 6-panel storyboard; original art and text): three tabletop lanes seen
// from above, one shooter at the foot of each. Every lane has its own target (3-point centre, 1-point outer ring). POWER
// slams, ANGLE banks off its own rail, TOUCH slides a soft straight shot. Score 3–1–1 by 3 s → POWER overshoots (TOO HARD,
// 4.2 s) → ANGLE's bank shot lands centre (BANK SHOT, 7.6 s) → 3–4–2 → POWER short + ANGLE banks wide (TOO WIDE, 12.6 s) →
// TOUCH's straight shot stops dead centre at 16.6 s → 3–4–5 → TOUCH wins at 18.3 s. One fixed wide shot, no zoom, no cuts:
// every puck, path, target, counter and shooter is on screen from frame 0, and the first three pucks are already sliding.
const LANE = [{ l: 116, r: 355 }, { l: 380, r: 619 }, { l: 644, r: 875 }];
const cx = (k: number) => (LANE[k].l + LANE[k].r) / 2;
export const TABLE = { top: 450, bottom: 1060 }, TY = 570, R_OUT = 70, R_IN = 28, PR = 20, LAUNCH = 1020;
const G = 1295, SCALE = 0.62; // feet clear of the end stamp (top ~y 1320) by ≥ 16 px

type Shot = { t0: number; t1: number; pts: [number, number][]; pts_: number };
// per lane (POWER, ANGLE, TOUCH): launch time, stop time, the path (scene px) and the points it scores
const SHOTS = (k: number): Shot[] => {
  const c = cx(k), L = LANE[k];
  if (k === 0) return [
    { t0: -0.6, t1: 1.6, pts: [[c, LAUNCH], [c, TY]], pts_: 3 },
    { t0: 3.0, t1: 4.2, pts: [[c, LAUNCH], [c + 6, TABLE.top + PR + 6]], pts_: 0 },
    { t0: 10.0, t1: 11.2, pts: [[c, LAUNCH], [c, 900]], pts_: 0 },
  ];
  if (k === 1) return [
    { t0: -0.5, t1: 1.8, pts: [[c, LAUNCH], [c + 24, TY + 46]], pts_: 1 },
    { t0: 5.5, t1: 7.6, pts: [[c - 40, LAUNCH], [L.r - PR - 2, 840], [c, TY]], pts_: 3 },
    { t0: 11.4, t1: 12.6, pts: [[c - 40, LAUNCH], [L.r - PR - 2, 840], [L.l + PR + 10, TABLE.top + PR + 30]], pts_: 0 },
  ];
  return [
    { t0: -0.4, t1: 2.0, pts: [[c, LAUNCH], [c - 26, TY + 44]], pts_: 1 },
    { t0: 7.8, t1: 9.0, pts: [[c, LAUNCH], [c + 42, TY - 34]], pts_: 1 },
    { t0: 15.2, t1: 16.6, pts: [[c, LAUNCH], [c, TY]], pts_: 3 },
  ];
};
export const shotsOf = SHOTS;

// where a shot's puck is at time t (eases out along its polyline; waits at the launch spot before, rests where it stopped after)
export const puckAt = (s: Shot, t: number): [number, number] => {
  const u = clamp((t - s.t0) / (s.t1 - s.t0)), e = 1 - (1 - u) * (1 - u);
  const seg = s.pts.slice(1).map((p, i) => Math.hypot(p[0] - s.pts[i][0], p[1] - s.pts[i][1])), tot = seg.reduce((a, b) => a + b, 0);
  let d = e * tot;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) { const q = seg[i] ? Math.min(1, d / seg[i]) : 1; return [lerp(s.pts[i][0], s.pts[i + 1][0], q), lerp(s.pts[i][1], s.pts[i + 1][1], q)]; }
    d -= seg[i];
  }
  return s.pts[s.pts.length - 1];
};
export const scoreAt = (k: number, t: number) => SHOTS(k).reduce((a, s) => a + (t >= s.t1 ? s.pts_ : 0), 0);
// the leader, or -1 while the top score is tied (the HUD then says TIED, never one name)
export const leaderAt = (t: number, n = 3) => { const sc = Array.from({ length: n }, (_, k) => scoreAt(k, t)), m = Math.max(...sc); return sc.filter((v) => v === m).length > 1 ? -1 : sc.indexOf(m); };

// the shooter at the foot of its lane: idle breathing, a forward push for 0.35 s at each launch, arms up when TOUCH wins
const shooter = (r: RaceSpec, k: number, t: number): Pose => {
  const sh = SHOTS(k), push = Math.max(0, ...sh.map((s) => (t >= s.t0 - 0.15 && t < s.t0 + 0.5 ? Math.sin(clamp((t - s.t0 + 0.15) / 0.65) * Math.PI) : 0)));
  const win = r.racers[k].winner && t >= r.finish ? smooth((t - r.finish) / 0.35) : 0, b = Math.sin(t * 2.4 + k) * 3;
  return { x: cx(k), y: standY(G, SCALE) + b * 0.4, scale: SCALE, torso: 10 * push, head: -10 - 8 * push,
    armF: [lerp(lerp(30, 160, push), 170, win), lerp(30, 0, push)], armB: [lerp(lerp(-20, 140, push), -170, win), lerp(40, 10, push)], legF: [10 + 10 * push, 4], legB: [-8 - 8 * push, 6] };
};

const Target: React.FC<{ k: number; lit: number; focus: string | null }> = ({ k, lit, focus }) => {
  const c = cx(k);
  return (
    <g>
      <circle cx={c} cy={TY} r={R_OUT} fill="#39415a" stroke={focus ?? "#e6e8f0"} strokeWidth={focus ? 5 : 3} />
      <circle cx={c} cy={TY} r={R_IN} fill="#d9433f" stroke="#f4f4f6" strokeWidth={3} style={{ filter: lit ? `drop-shadow(0 0 ${18 * lit}px ${rgba(ACCENTS.gold, 0.95)})` : undefined }} />
      <text x={c} y={TY + 7} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={20} fill="#ffffff">3</text>
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, fo = focusAt(r, f), w = winnerIndex(r), fin = fr(r.finish);
  const accentOf = (i: number) => (fo.i === i ? rgba(ACCENTS[fo.accent], 1) : null);
  return (
    <>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="pkBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101322" /><stop offset="0.6" stopColor="#1b1f33" /><stop offset="1" stopColor="#262036" /></linearGradient>
          <linearGradient id="pkFelt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f3a44" /><stop offset="1" stopColor="#16282f" /></linearGradient>
        </defs>
        <rect x={0} y={0} width={1080} height={1920} fill="url(#pkBg)" />
        {/* the table: a wooden frame round three felt lanes, each lane edged in its racer's colour */}
        <rect x={LANE[0].l - 24} y={TABLE.top - 24} width={LANE[2].r - LANE[0].l + 48} height={TABLE.bottom - TABLE.top + 48} rx={22} fill="#5b3f2b" stroke="#3a281b" strokeWidth={4} />
        {LANE.map((L, k) => (
          <g key={k}>
            <rect x={L.l} y={TABLE.top} width={L.r - L.l} height={TABLE.bottom - TABLE.top} fill="url(#pkFelt)" stroke={rgba(r.racers[k]?.color ?? "200,200,200", 0.9)} strokeWidth={4} />
            <line x1={L.l + 10} y1={LAUNCH + 26} x2={L.r - 10} y2={LAUNCH + 26} stroke="#f4f4f6" strokeOpacity={0.35} strokeWidth={3} strokeDasharray="10 8" />
          </g>
        ))}
        {/* the scoring key, clear of every puck: CENTER 3 · RING 1 */}
        <g fontFamily="Inter" fontWeight={800} fontSize={26} fill="#f4f4f6">
          <circle cx={360} cy={398} r={11} fill="#d9433f" stroke="#f4f4f6" strokeWidth={2} /><text x={380} y={407}>CENTER 3</text>
          <circle cx={570} cy={398} r={11} fill="#39415a" stroke="#e6e8f0" strokeWidth={3} /><text x={590} y={407}>RING 1</text>
        </g>
        {LANE.map((_, k) => {
          const hit = SHOTS(k).filter((s) => s.pts_ === 3).map((s) => (t >= s.t1 ? clamp(1 - (t - s.t1) / 1.2) : 0));
          return <Target key={k} k={k} lit={Math.max(0, ...hit)} focus={accentOf(k)} />;
        })}
        {/* the paths: a faint guide while a puck slides, kept faintly after it stops */}
        {LANE.map((_, k) => SHOTS(k).map((s, n) => {
          if (t < s.t0) return null;
          const p = puckAt(s, t), done = t >= s.t1, col = r.racers[k].color;
          const pts = [...s.pts.slice(0, 1), ...s.pts.slice(1).filter((q, i) => { const seg = s.pts.slice(0, i + 2); return Math.hypot(...([q[0] - seg[0][0], q[1] - seg[0][1]] as [number, number])) <= Math.hypot(p[0] - seg[0][0], p[1] - seg[0][1]) + 1; }), p];
          return <polyline key={`p${k}${n}`} points={pts.map((q) => q.join(",")).join(" ")} fill="none" stroke={rgba(col, done ? 0.22 : 0.7)} strokeWidth={done ? 3 : 5} strokeDasharray={done ? "6 8" : undefined} />;
        }))}
        {/* pucks: the next one waits at the launch line, sliding ones glow, stopped ones stay where they landed */}
        {LANE.map((_, k) => SHOTS(k).map((s, n) => {
          const prev = SHOTS(k)[n - 1], waiting = t < s.t0 && (!prev || t >= prev.t1);
          if (t < s.t0 && !waiting) return null;
          const [x, y] = waiting ? s.pts[0] : puckAt(s, t), moving = t >= s.t0 && t < s.t1, done = t >= s.t1, col = r.racers[k].color;
          const miss = done && s.pts_ === 0;
          return (
            <g key={`k${k}${n}`} opacity={done ? (miss ? 0.45 : 0.85) : 1}>
              <circle cx={x} cy={y} r={PR} fill={`rgb(${col})`} stroke="#ffffff" strokeWidth={4} style={{ filter: moving ? `drop-shadow(0 0 14px ${rgba(col, 0.95)})` : undefined }} />
              <circle cx={x} cy={y} r={PR * 0.45} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
            </g>
          );
        }))}
        {/* the score pops above the target as each puck stops */}
        {LANE.map((_, k) => SHOTS(k).map((s, n) => {
          const a = t - s.t1;
          if (a < 0 || a > 1.1) return null;
          const p = puckAt(s, s.t1), txt = s.pts_ ? `+${s.pts_}` : "0";
          return <text key={`s${k}${n}`} x={p[0]} y={p[1] - 34 - 30 * a} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={40} fill={s.pts_ ? "#ffffff" : "#ef4444"} stroke="#0b0d16" strokeWidth={6} paintOrder="stroke" opacity={1 - clamp((a - 0.7) / 0.4)}>{txt}</text>;
        }))}
        <GoldenSpot x={cx(w)} y={G} at={fin} top={TABLE.top} />
        {r.racers.map((x, k) => (
          <Racer key={k} pose={shooter(r, k, t)} color={x.color} focus={fo.i === k ? fo.accent : null} glow={k === w && f >= fin ? 1.6 : 0.9} groundY={G} strain={strainOf(r, k, f)} />
        ))}
        {r.racers.map((x, k) => (x.slip !== undefined ? <Impact key={`i${k}`} x={puckAt(SHOTS(k)[k === 0 ? 1 : 2], x.slip)[0]} y={puckAt(SHOTS(k)[k === 0 ? 1 : 2], x.slip)[1]} at={fr(x.slip)} size={0.6} /> : null))}
        <WinBurst x={cx(w)} y={TY} at={fin} size={0.55} />
      </svg>
      <Callout text="BANK SHOT" at={fr(7.6) + 2} />
    </>
  );
};

export const puck: LayoutKit = {
  Scene,
  pos: (r, i) => ({ x: cx(i), y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }), // one fixed wide shot (CAM_STYLE fixed)
  board: (r, f) => {
    const t = f / TICK, fo = focusAt(r, f), w = winnerIndex(r);
    return {
      hub: (() => { const L = leaderAt(t, r.racers.length); return { label: L < 0 ? "SCORE" : "LEADS", value: L < 0 ? "TIED" : r.racers[L].name }; })(), // no pop: the name keeps to its own tile
      cells: r.racers.map((x, i) => ({ name: x.name, value: String(scoreAt(i, t)), color: x.color, focus: fo.i === i ? fo.accent : null,
        out: false, win: i === w && t >= r.finish, popAge: popAgeOf((tt) => String(scoreAt(i, tt / TICK)), f) })),
    };
  },
  impacts: (r) => [...r.racers.filter((x) => x.slip !== undefined).map((x) => fr(x.slip!)), fr(7.6), fr(16.6), fr(r.finish)],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((_, k) => SHOTS(k).forEach((s) => {
      if (s.t0 > 0) out.push({ name: "whoosh", at: fr(s.t0), volume: 0.4 });
      out.push({ name: s.pts_ === 3 ? "deep-hit" : s.pts_ ? "tap" : "clank", at: fr(s.t1), volume: s.pts_ === 3 ? 0.8 : 0.6 });
    }));
    out.push({ name: "day100-drop", at: fr(4.2), volume: 0.55 }, { name: "chime", at: fr(7.6), volume: 0.6 }, { name: "day100-drop", at: fr(12.6), volume: 0.55 },
      { name: "chime", at: fr(16.6), volume: 0.7 }, { name: "deep-hit", at: fr(r.finish), volume: 0.9 }, { name: "chime", at: fr(r.finish) + 4, volume: 0.7 });
    return out.filter((s) => s.at >= 0);
  },
};
