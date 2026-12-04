import React from "react";
import { joints, standY, walk, type Pose } from "../viral/rig";
import { Bubble, GoldenSpot, HeadPill, Impact, Racer, Smoke, measure, pillGone, pillLifts, popAgeOf, useCam, useTick } from "./fx";
import { ACCENTS, STAGE_MID, TICK, clamp, easeOut, focusAt, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceSpec, type Task } from "./spec";
import { GROUND, OFF_WHITE, PILL, PILL_H, mute, pillWidth } from "./zones";
import type { LayoutKit, Sfx } from "./kit";

// smart-vs-hard (user, 2026-12-04 — the mechanics of a 38.3M-view "work smart over hard" Short, original art): two colour-coded
// stickmen move the same heavy load (r.load KG) to the same FINISH line in two stacked lanes. HARD (racer 0, upper lane) goes
// all in from frame 0 — frantic legs, red-hot arms, dust — and leads; it mocks "LAZY?" as SMART (racer 1, lower lane) kneels and
// builds a tool, drawn as a cyan blueprint that fills in with every hammer strike: log rollers under a stone block, wheels and a
// push bar on a crate, or a mast and sail on a sled (r.task). At r.tool_at the tool snaps solid (impact + push-in), SMART glides
// off, overtakes at r.overtake, HARD gives out at its `out` (close-up, callout, crash), SMART crosses the line at r.finish.
// The whole race fits the wide shot (scene = screen), every figure and load stays inside the x 120–920 column.
const SCALE = 0.75;
const LANE = [770, GROUND]; // ground y of HARD's upper lane / SMART's lower lane
const X0 = 330, X1 = 760, FIN_X = 872, LOAD_W = 150; // load centre at the start / at the finish, the FINISH line
const UP_TOP = 430; // the finish posts / banner start below Zone A

// the stone-block wall: staggered rows of 64 px blocks from Zone A down to the floor, three shades picked by a fixed hash
const WALL = Array.from({ length: 13 }).flatMap((_, row) => {
  const y = 360 + row * 64, off = row % 2 ? -75 : 0;
  return Array.from({ length: 9 }).map((__, c) => ({ x: off + c * 150, y, w: 150, h: 64,
    fill: ["#1d222c", "#222835", "#1a1e27"][(row * 7 + c * 3) % 3] }));
}).filter((b) => b.y < GROUND);
const hardOf = (r: RaceSpec) => Math.max(0, r.racers.findIndex((x) => !x.winner));
const toolAt = (r: RaceSpec) => r.tool_at ?? 4.4;
const overAt = (r: RaceSpec) => r.overtake ?? 8.8;
const outAt = (r: RaceSpec) => r.racers[hardOf(r)].out ?? r.finish - 3.6;

// progress 0..1 of each load along its lane. HARD: already moving at frame 0, fast early, fading until it gives out.
const hardP = (r: RaceSpec, t: number) => { const u = clamp(Math.min(t, outAt(r)) / outAt(r)); return 0.08 + 0.5 * (1 - Math.pow(1 - u, 1.8)); };
// SMART: 0 while it builds, then a glide that meets HARD exactly at r.overtake and reaches the line at r.finish
const smartP = (r: RaceSpec, t: number) => {
  const T = toolAt(r), F = r.finish;
  if (t <= T) return 0;
  const v = clamp((t - T) / (F - T)), c = clamp((overAt(r) - T) / (F - T), 0.05, 0.95), P = hardP(r, overAt(r));
  const a = (P - c * c) / (c - c * c);
  return clamp((a * v + (1 - a) * v * v) * smooth(v / 0.05));
};
const progress = (r: RaceSpec, i: number, t: number) => (r.racers[i].winner ? smartP(r, t) : hardP(r, t));
const loadX = (r: RaceSpec, i: number, t: number) => lerp(X0, X1, progress(r, i, t));
const built = (r: RaceSpec, t: number) => clamp(t / toolAt(r)); // the blueprint fills in while SMART builds
const lifted = (r: RaceSpec, t: number) => smooth((t - toolAt(r) + 0.25) / 0.3); // the load drops onto its rollers / wheels

// load geometry per task: body height, how far the tool lifts it, the sled's runners
const BODY: Record<Task, { h: number; lift: number }> = { rollers: { h: 112, lift: 30 }, wheels: { h: 118, lift: 52 }, sail: { h: 60, lift: 0 } };
const taskOf = (r: RaceSpec): Task => r.task ?? "rollers";

type Act = { pose: Pose; out: boolean; down: number; safe: boolean; hammer?: number[] };
const act = (r: RaceSpec, i: number, f: number): Act => {
  const x = r.racers[i], t = f / TICK, G = LANE[i], X = loadX(r, i, t), stand = standY(G, SCALE), task = taskOf(r);
  if (!x.winner) {
    const out = outAt(r);
    if (t < out) { // frantic: legs churn faster than the load moves, low lean, both arms locked on the load
      const ph = t * 8.5, w = walk(ph, 1.15), bob = Math.abs(Math.sin(ph)) * 7;
      const lean = 40 + 4 * Math.sin(t * 6);
      return { pose: { x: X - LOAD_W / 2 - 62, y: stand + 18 - bob, scale: SCALE, torso: lean, head: -22, legF: w.legF, legB: w.legB, armF: [96, -12], armB: [84, -4] }, out: false, down: 0, safe: false };
    }
    const k = smooth((t - out) / 0.5), breathe = Math.sin(t * 5) * 3 * k; // gives out: drops to the knees, slumps, pants
    return { pose: { x: X - LOAD_W / 2 - 70, y: lerp(stand + 18, stand + 62, k) + breathe, scale: SCALE, torso: lerp(40, 58, k), head: lerp(-22, 18, k),
      armF: [lerp(96, 12, k), lerp(-12, 10, k)], armB: [lerp(84, -6, k), lerp(-4, 14, k)], legF: [lerp(20, 84, k), lerp(10, 118, k)], legB: [lerp(-20, 8, k), lerp(10, 112, k)] }, out: true, down: k, safe: false };
  }
  // SMART
  if (t >= r.finish) { // arms up at the line (on the sled for the sail)
    const v = smooth((t - r.finish) / 0.35);
    if (task === "sail") return { pose: { x: X - 30, y: G - BODY.sail.h - 14 - 59, scale: SCALE, torso: -2, head: -10, legF: [84, 118], legB: [6, 110], armF: [lerp(36, 165, v), lerp(118, 8, v)], armB: [lerp(-28, -165, v), lerp(128, -8, v)] }, out: false, down: 0, safe: true };
    return { pose: { x: X - LOAD_W / 2 - 60, y: stand, scale: SCALE, torso: -2, head: -10, armF: [lerp(40, 165, v), 8], armB: [lerp(-30, -165, v), -8], legF: [8, 0], legB: [-8, 0] }, out: false, down: 0, safe: true };
  }
  if (t < toolAt(r)) { // kneels behind the load and builds: a hammer swing every 0.42 s
    const sw = Math.sin((t / 0.42) * Math.PI * 2), arm = 92 + 46 * sw;
    const pose: Pose = { x: X - LOAD_W / 2 - 78, y: stand + 58, scale: SCALE, torso: 26, head: 8, legF: [84, 118], legB: [6, 110], armF: [arm, -18 - 20 * sw], armB: [40, 30] };
    return { pose, out: false, down: 0, safe: false, hammer: joints(pose).aF.h };
  }
  const glide = clamp((t - toolAt(r)) / 0.6);
  if (task === "sail") { // hops onto the sled and kneels there, arms crossed, swaying with the gusts (low: its pill stays clear of the upper deck)
    const top = G - BODY.sail.h - 14, sway = Math.sin(t * 2.4) * 3, k = smooth(glide);
    return { pose: { x: lerp(X - LOAD_W / 2 - 78, X - 30, k), y: lerp(stand + 58, top - 59, k) - Math.sin(k * Math.PI) * 30, scale: SCALE, torso: lerp(26, -4 + sway, k), head: -6,
      legF: [84, 118], legB: [6, 110], armF: [36, 118], armB: [-28, 128] }, out: false, down: 0, safe: false };
  }
  // rollers: one relaxed hand on the block · wheels: both hands on the push bar — an easy upright stride
  const ph = (X - X0) / 30, w = walk(ph, 0.9), bob = Math.abs(Math.sin(ph)) * 5;
  const behind = task === "wheels" ? LOAD_W / 2 + 92 : LOAD_W / 2 + 62;
  return { pose: { x: X - behind, y: lerp(stand + 58, stand, smooth(glide)) - bob, scale: SCALE, torso: 8, head: -6, legF: w.legF, legB: w.legB,
    armF: task === "wheels" ? [74, 4] : [82, 0], armB: task === "wheels" ? [66, 10] : [-14, 24] }, out: false, down: 0, safe: false };
};

const pct = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i];
  if (x.out !== undefined && t >= x.out) return "OUT";
  return `${Math.round(progress(r, i, t) * 100)}%`;
};
const pillIn = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i], s = act(r, i, t * TICK), j = joints(s.pose), R = 22 * j.s;
  const top = Math.min(j.head[1] - R * 1.05, j.aF.h[1] - 8, j.aB.h[1] - 8);
  const prio = focusAt(r, t * TICK).i === i ? 3 : s.out ? 0 : 2;
  return { x: j.head[0], headTop: top, feetY: LANE[i] + 4, w: pillWidth(x.name, pct(r, i, t), measure), prio };
};
const liveAt = (r: RaceSpec, f: number) => {
  const t = f / TICK, h = hardOf(r), w = winnerIndex(r);
  if (t >= r.finish) return `${r.racers[w].name} WINS`;
  return `${r.racers[t >= overAt(r) ? w : h].name} LEADS`;
};

// ── the loads and the tools ──────────────────────────────────────────────────────────────────────────────────────────
const KgText: React.FC<{ x: number; y: number; kg: number; size?: number }> = ({ x, y, kg, size = 26 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={size} fill={OFF_WHITE} stroke="rgba(0,0,0,0.55)" strokeWidth={1.5} paintOrder="stroke">{`${kg} KG`}</text>
);
const blue = (k: number) => `rgba(${ACCENTS.cyan},${0.35 + 0.55 * k})`;
// a blueprint part: dashed cyan while it is drawn in (k 0..1 = how far), solid once the tool is built (solid 0..1)
const Part: React.FC<{ k: number; solid: number; children: (stroke: string, dash?: string) => React.ReactNode }> = ({ k, solid, children }) =>
  k <= 0 ? null : <g opacity={Math.min(1, k * 1.6)}>{solid < 1 && <g opacity={1 - solid}>{children(blue(k), "10 8")}</g>}{solid > 0 && <g opacity={solid}>{children("#2a2c31")}</g>}</g>;

const Load: React.FC<{ r: RaceSpec; i: number; f: number }> = ({ r, i, f }) => {
  const t = f / TICK, x = r.racers[i], G = LANE[i], X = loadX(r, i, t), task = taskOf(r), kg = r.load ?? 600;
  const smart = !!x.winner, bp = smart ? built(r, t) : 0, solid = smart ? clamp((t - toolAt(r)) / 0.2) : 0, lift = smart ? lifted(r, t) * BODY[task].lift : 0;
  const L = X - LOAD_W / 2, B = G - lift, H = BODY[task].h, dist = X - X0;
  const moving = smart ? t > toolAt(r) && t < r.finish : t < outAt(r);
  const dust = !smart && moving ? (
    <g>{Array.from({ length: 4 }).map((_, k) => { const ph = ((f + k * 6) % 24) / 24; return <circle key={k} cx={L - 6 - ph * 50} cy={G - 6 - ph * 18} r={8 + ph * 16} fill="rgba(170,160,140,0.35)" opacity={1 - ph} />; })}</g>
  ) : null;
  if (task === "rollers") {
    const logs = [-48, 0, 48];
    return (
      <g>
        {dust}
        {smart && logs.map((dx, k) => {
          const kk = clamp((bp - k * 0.28) / 0.3), cx = X + dx, cy = G - 15, a = dist / 15;
          return <Part key={k} k={kk} solid={solid}>{(s, d) => <g>
            <circle cx={cx} cy={cy} r={15} fill={d ? "none" : "#7a5230"} stroke={s} strokeWidth={4} strokeDasharray={d} />
            {!d && <><circle cx={cx} cy={cy} r={7} fill="none" stroke="#5a3a1f" strokeWidth={2.5} /><line x1={cx} y1={cy} x2={cx + Math.cos(a) * 13} y2={cy + Math.sin(a) * 13} stroke="#3b2612" strokeWidth={3} /></>}
          </g>}</Part>;
        })}
        <rect x={L} y={B - H} width={LOAD_W} height={H} rx={8} fill="url(#lvStone)" stroke="#24262b" strokeWidth={3} />
        <path d={`M ${L + 22} ${B - H + 18} l 18 26 l -8 20 M ${L + LOAD_W - 30} ${B - 18} l -14 -24`} fill="none" stroke="#2c2e33" strokeWidth={3} />
        <KgText x={X} y={B - H / 2 + 9} kg={kg} />
      </g>
    );
  }
  if (task === "wheels") {
    const wr = 30, wheels = [-46, 46], a = dist / wr;
    return (
      <g>
        {dust}
        <rect x={L} y={B - H} width={LOAD_W} height={H} rx={5} fill="url(#lvWood)" stroke="#3a2412" strokeWidth={3} />
        {[0.33, 0.66].map((k) => <line key={k} x1={L} y1={B - H * k} x2={L + LOAD_W} y2={B - H * k} stroke="#5a3a1f" strokeWidth={3} />)}
        <path d={`M ${L + 8} ${B - 8} L ${L + LOAD_W - 8} ${B - H + 8}`} stroke="#5a3a1f" strokeWidth={5} />
        <KgText x={X} y={B - H / 2 + 9} kg={kg} />
        {smart && <Part k={clamp((bp - 0.62) / 0.3)} solid={solid}>{(s, d) => <path d={`M ${L} ${B - H + 26} L ${L - 92} ${B - H - 20}`} stroke={d ? s : "#9aa1ad"} strokeWidth={8} strokeLinecap="round" strokeDasharray={d} />}</Part>}
        {smart && wheels.map((dx, k) => (
          <Part key={k} k={clamp((bp - k * 0.3) / 0.32)} solid={solid}>{(s, d) => {
            const cx = X + dx, cy = G - wr;
            return <g>
              <circle cx={cx} cy={cy} r={wr} fill={d ? "none" : "#1c1d22"} stroke={d ? s : "#8d939e"} strokeWidth={d ? 4 : 7} strokeDasharray={d} />
              {!d && [0, 1, 2].map((q) => { const aa = a + (q * Math.PI) / 3; return <line key={q} x1={cx - Math.cos(aa) * (wr - 4)} y1={cy - Math.sin(aa) * (wr - 4)} x2={cx + Math.cos(aa) * (wr - 4)} y2={cy + Math.sin(aa) * (wr - 4)} stroke="#8d939e" strokeWidth={3} />; })}
            </g>;
          }}</Part>
        ))}
      </g>
    );
  }
  // sail: a steel sled on two runners; SMART's grows a mast and a sail that fills with wind
  const top = G - H - 14, mx = X + 38, mh = 236, gust = Math.sin(t * 3.1) * 8 + 10;
  return (
    <g>
      {dust}
      <path d={`M ${L - 18} ${G - 22} Q ${L - 30} ${G - 2} ${L - 4} ${G - 2} L ${L + LOAD_W} ${G - 2}`} fill="none" stroke="#9aa1ad" strokeWidth={6} strokeLinecap="round" />
      {[L + 26, L + LOAD_W - 26].map((sx) => <line key={sx} x1={sx} y1={G - 2} x2={sx} y2={G - 14} stroke="#6b7180" strokeWidth={6} />)}
      <rect x={L} y={top} width={LOAD_W} height={H} rx={6} fill="url(#lvSteel)" stroke="#23252a" strokeWidth={3} />
      {[0.3, 0.7].map((k) => <circle key={k} cx={L + LOAD_W * k} cy={top + 14} r={4} fill="#2a2c31" />)}
      <KgText x={X} y={top + H / 2 + 9} kg={kg} size={24} />
      {smart && <Part k={clamp(bp / 0.45)} solid={solid}>{(s, d) => <line x1={mx} y1={top} x2={mx} y2={top - mh * clamp(bp / 0.45)} stroke={d ? s : "#b9a27a"} strokeWidth={8} strokeLinecap="round" strokeDasharray={d} />}</Part>}
      {smart && <Part k={clamp((bp - 0.45) / 0.5)} solid={solid}>{(s, d) => (
        <path d={`M ${mx + 4} ${top - mh} Q ${mx + 70 + (d ? 0 : gust)} ${top - mh * 0.55} ${mx + 4} ${top - 18} L ${mx + 128 + (d ? 0 : gust)} ${top - 30} Z`}
          fill={d ? "none" : "rgba(236,242,250,0.92)"} stroke={d ? s : "#c9d2de"} strokeWidth={d ? 4 : 3} strokeDasharray={d} />
      )}</Part>}
    </g>
  );
};

// hammer + a spark on every strike while SMART builds
const Hammer: React.FC<{ at: number[]; f: number; t: number }> = ({ at, f, t }) => {
  const strike = Math.sin((t / 0.42) * Math.PI * 2) < -0.9;
  return (
    <g>
      <line x1={at[0]} y1={at[1]} x2={at[0] + 10} y2={at[1] - 30} stroke="#c8a46a" strokeWidth={6} strokeLinecap="round" />
      <rect x={at[0] - 4} y={at[1] - 44} width={30} height={16} rx={3} fill="#9aa1ad" stroke="#3a3d44" strokeWidth={2} transform={`rotate(-20 ${at[0] + 10} ${at[1] - 36})`} />
      {strike && Array.from({ length: 6 }).map((_, k) => { const a = (k / 6) * Math.PI * 2 + f; return <line key={k} x1={at[0] + 20} y1={at[1] + 6} x2={at[0] + 20 + Math.cos(a) * 22} y2={at[1] + 6 + Math.sin(a) * 22} stroke={`rgb(${ACCENTS.cyan})`} strokeWidth={3} strokeLinecap="round" />; })}
    </g>
  );
};

const SpeedLines: React.FC<{ x: number; y: number; color: string; f: number; k: number }> = ({ x, y, color, f, k }) => (
  <g opacity={k}>
    {Array.from({ length: 4 }).map((_, n) => {
      const LIFE = 14, ph = ((f + n * 3.5) % LIFE) / LIFE, yy = y + (n - 1.5) * 26;
      return <line key={n} x1={x - ph * 70} y1={yy} x2={x - ph * 70 - 40 - (n % 2) * 18} y2={yy} stroke={rgba(color, 0.7)} strokeWidth={4} strokeLinecap="round" opacity={1 - ph} />;
    })}
  </g>
);

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam();
  const fo = focusAt(r, f), w = winnerIndex(r), h = hardOf(r), fin = fr(r.finish);
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const acts = r.racers.map((_, i) => act(r, i, f));
  const pills = r.racers.map((_, i) => pillIn(r, i, t)), lift = pillLifts((tt) => r.racers.map((_, i) => pillIn(r, i, tt / TICK)), f, cam);
  const won = t >= r.finish ? smooth((t - r.finish) / 0.4) : 0, snap = fr(toolAt(r));
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="lvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141822" /><stop offset="0.6" stopColor="#1d2230" /><stop offset="1" stopColor="#262b39" /></linearGradient>
        <linearGradient id="lvStone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a8e97" /><stop offset="1" stopColor="#4a4e57" /></linearGradient>
        <linearGradient id="lvWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8723c" /><stop offset="1" stopColor="#6e4521" /></linearGradient>
        <linearGradient id="lvSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7d8594" /><stop offset="1" stopColor="#434957" /></linearGradient>
        <linearGradient id="lvDeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4f5b" /><stop offset="1" stopColor="#2a2e37" /></linearGradient>
        <linearGradient id="lvFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#363a44" /><stop offset="0.3" stopColor="#23252b" /><stop offset="1" stopColor="#17181c" /></linearGradient>
        <pattern id="lvChecker" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#f4f4f6" /><rect width="12" height="12" fill="#15171c" /><rect x="12" y="12" width="12" height="12" fill="#15171c" /></pattern>
      </defs>
      <rect x={0} y={0} width={1080} height={GROUND} fill="url(#lvSky)" />
      {/* the quarry yard's stacked stone-block wall behind both lanes (real depth: every joint reads at frame 0) */}
      {WALL.map((b, k) => <rect key={k} x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill={b.fill} stroke="#3a4152" strokeWidth={3} />)}
      {WALL.filter((_, k) => k % 3 === 0).map((b, k) => <path key={`c${k}`} d={`M ${b.x + b.w * 0.3} ${b.y + 8} l 14 ${b.h * 0.4} l -6 ${b.h * 0.35}`} fill="none" stroke="#151922" strokeWidth={2.5} />)}
      {/* lane lamps: warm over HARD, cool over SMART */}
      <polygon points={`470,${LANE[0] - 330} 530,${LANE[0] - 330} 760,${LANE[0]} 240,${LANE[0]}`} fill="rgba(255,150,90,0.05)" />
      <polygon points={`470,${LANE[1] - 330} 530,${LANE[1] - 330} 760,${LANE[1]} 240,${LANE[1]}`} fill="rgba(90,200,255,0.05)" />
      {/* HARD's lane: a raised gantry deck; SMART's lane: the yard floor */}
      <rect x={0} y={LANE[0]} width={1080} height={28} fill="url(#lvDeck)" stroke="#20232a" strokeWidth={2} />
      {[60, 300, 540, 780, 1020].map((x) => <line key={x} x1={x} y1={LANE[0] + 28} x2={x} y2={LANE[1] - 80} stroke="#262a33" strokeWidth={10} />)}
      <rect x={0} y={GROUND} width={1080} height={1920 - GROUND} fill="url(#lvFloor)" />
      <line x1={0} y1={GROUND} x2={1080} y2={GROUND} stroke="#62666f" strokeWidth={3} />
      {[1204, 1240, 1288, 1350].map((y) => <line key={y} x1={0} y1={y} x2={1080} y2={y} stroke="#3e434e" strokeWidth={3} />)}
      {Array.from({ length: 11 }).map((_, k) => { const x = 40 + k * 100; return <line key={`v${k}`} x1={x} y1={GROUND} x2={540 + (x - 540) * 1.6} y2={1420} stroke="#3a3f4a" strokeWidth={3} />; })}
      {/* distance ticks along both lanes (no text: the % rides on the head pills) */}
      {LANE.map((G, li) => Array.from({ length: 9 }).map((_, k) => { const x = X0 + ((X1 + LOAD_W / 2 - X0) * k) / 8; return <line key={`${li}-${k}`} x1={x} y1={G + 4} x2={x} y2={G + 14} stroke="rgba(244,244,246,0.25)" strokeWidth={3} />; }))}
      {/* the FINISH line across both lanes: checkered posts + banner, gold once SMART crosses */}
      <rect x={FIN_X - 9} y={UP_TOP + 60} width={18} height={LANE[1] - UP_TOP - 60} fill="url(#lvChecker)" opacity={0.9} />
      <rect x={FIN_X - 118} y={UP_TOP} width={236} height={50} rx={8} fill="#11141b" stroke={won > 0 ? `rgb(${ACCENTS.gold})` : "rgba(244,244,246,0.75)"} strokeWidth={3} />
      <text x={FIN_X} y={UP_TOP + 35} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={28} letterSpacing={3} fill={won > 0 ? `rgb(${ACCENTS.gold})` : OFF_WHITE}>FINISH</text>
      {won > 0 && <rect x={FIN_X - 9} y={UP_TOP + 60} width={18} height={LANE[1] - UP_TOP - 60} fill={rgba(ACCENTS.gold, 0.6 * won)} />}
      <GoldenSpot x={X1 - 40} y={LANE[1]} at={fin} top={UP_TOP} />
      {r.racers.map((x, i) => {
        const s = acts[i], j = joints(s.pose), smart = !!x.winner;
        const gliding = smart && t > toolAt(r) + 0.2 && t < r.finish;
        return (
          <g key={i}>
            <Load r={r} i={i} f={f} />
            {gliding && <SpeedLines x={j.hip[0] - 40} y={j.sh[1] + 20} color={mute(x.color)} f={f} k={clamp((t - toolAt(r)) / 0.6)} />}
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} groundY={LANE[i]} glow={s.out ? (fo.i === i ? 0.6 : 0) : s.safe ? 1.7 : 0.9} dim={s.out ? lerp(1, 0.65, s.down) : 1}
              strain={smart ? 0 : s.out ? 0 : Math.max(0.3, strainOf(r, i, f))} lost={s.out ? f - fr(x.out!) : -1} />
            {s.hammer && <Hammer at={s.hammer} f={f} t={t} />}
            {s.out && <Impact x={j.hip[0]} y={j.hip[1]} at={fr(x.out!)} size={0.8} />}
            {s.out && <Smoke x={j.hip[0]} y={LANE[i] - 6} at={fr(x.out!) + 8} seed={i + 4} scale={0.8} />}
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={j.head[0]} y={pills[i].headTop - PILL.above - PILL_H - lift[i] - 4} text={bb.text} at={fr(bb.at)} side={bb.at >= r.finish ? -1 : 1} />)}
          </g>
        );
      })}
      {/* the tool snaps solid: a cyan ring + impact on SMART's load */}
      <Impact x={loadX(r, w, t)} y={LANE[w] - 60} at={snap} size={0.9} />
      {f >= snap && f < snap + 24 && <circle cx={loadX(r, w, t)} cy={LANE[w] - 60} r={lerp(40, 200, easeOut((f - snap) / 24))} fill="none" stroke={rgba(ACCENTS.cyan, 0.85)} strokeWidth={6} opacity={1 - (f - snap) / 24} />}
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} name={x.name} value={pct(r, i, t)}
          color={x.color} focus={accentOf(i)} out={acts[i].out} gone={pillGone(x.out, r.finish, t)} popAge={acts[i].out ? undefined : popAgeOf((tt) => Math.floor(progress(r, i, tt / TICK) * 10), f)} />
      ))}
      {won > 0 && <circle cx={FIN_X} cy={LANE[w] - 120} r={lerp(60, 230, easeOut((t - r.finish) / 0.8))} fill="none" stroke={rgba(ACCENTS.gold, 0.8)} strokeWidth={5} opacity={1 - clamp((t - r.finish) / 1.3)} />}
      {void h}
    </svg>
  );
};

export const leverage: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(act(r, i, f).pose), X = loadX(r, i, f / TICK); return { x: (j.hip[0] + X) / 2, y: LANE[i] - 120 }; },
  wide: () => ({ x: 540, y: STAGE_MID }),
  live: liveAt, // "HARD WORK LEADS" → "SMART WORK LEADS" → "SMART WORK WINS"
  milestone: liveAt,
  impacts: (r) => [fr(toolAt(r)), ...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!))],
  sfx: (r) => {
    const out: Sfx[] = [];
    const T = toolAt(r), H = outAt(r);
    for (let k = 0; ; k++) { const at = 0.105 + 0.42 * k + 0.21; if (at >= T - 0.1) break; out.push({ name: "tap", at: fr(at), volume: 0.2 }); } // hammer strikes
    for (let f = 4; f < fr(H); f += 11) out.push({ name: "tap", at: f, volume: 0.06 }); // HARD's frantic footfalls
    out.push({ name: "clank", at: fr(T), volume: 0.85 }, { name: "chime", at: fr(T) + 4, volume: 0.45 }, { name: "air-whoosh", at: fr(T) + 6, volume: 0.4 });
    out.push({ name: "air-whoosh", at: fr(overAt(r)) - 6, volume: 0.55 }, { name: "sub-drop", at: fr(overAt(r)), volume: 0.55 });
    out.push({ name: "day100-drop", at: fr(H), volume: 0.8 }, { name: "crash", at: fr(H) + 8, volume: 0.7 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.85 }, { name: "chime", at: fr(r.finish) + 12, volume: 0.55 });
    return out;
  },
};
