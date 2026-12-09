import React from "react";
import { joints, standY, walk, type Pose } from "../viral/rig";
import { Bubble, GoldenSpot, Impact, Racer, Smoke, WinBurst, popAgeOf, useTick } from "./fx";
import { ACCENTS, STAGE_MID, TICK, clamp, focusAt, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// timing-gates (owner + Gemini approval, Dec 9 2026; mechanics of reference 65JbnU2wZbQ only, original art and text):
// three colour-coded racers each wait in front of their own barred gate. A signal light over each gate shows when it is
// really open. REACT lunges on the first flicker of green and the gate slams back shut (GATE CLOSES, ~4.2 s); RESET plants
// its feet, waits, then gives up and turns away just before its chance (WRONG TURN, ~9.0 s); PLAN watches the light, refuses
// a fake flash by holding on one foot (HOLDS STEADY, ~13.4 s) and walks through first when the gate truly opens (~16.6 s).
// One fixed wide shot for the whole video (owner, Dec 9: no zoom at all): every racer, gate, light and the Zone A scoreboard
// are on screen from frame 0, and the gates already flicker at 0.00 s.
const SCALE = 0.84, G = 1120; // racer scale · the floor (feet)
const LANE = [{ l: 116, r: 355 }, { l: 380, r: 619 }, { l: 644, r: 875 }];
const cx = (k: number) => (LANE[k].l + LANE[k].r) / 2;
const GATE_W = 52, GATE_H = 430;
const gateX = (k: number) => LANE[k].r - 44; // the gate stands right of the lane's middle; the racer waits to its left
const startX = (k: number) => cx(k) - 30;
const throughX = (k: number) => gateX(k); // under the raised gate // just past the gate (inside the lane)
const laneOf = (r: RaceSpec, i: number) => i; // racer i runs in lane i (REACT left · RESET middle · PLAN right)

// how far gate k is open (0 shut … 1 open), by role: the eager racer's gate creeps up and slams; the waiting racer's gate
// flickers but never opens before they quit; the winner's gate flashes once (the fake) and then opens for real
const bump = (t: number, a: number, b: number, c: number, d: number) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
const gateOpen = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i];
  if (x.winner) {
    const fake = x.slip ?? 13.4, go = r.overtake ?? 16.6;
    return Math.max(0.12 * bump(t, 2.0, 2.2, 2.4, 2.6), 0.4 * bump(t, fake - 0.35, fake - 0.15, fake + 0.05, fake + 0.15), smooth((t - (go - 0.15)) / 0.35));
  }
  if (x.role === "surge") { const out = x.out ?? 4.2; return Math.max(0.1, 0.55 * smooth((t - 0.3) / (out - 0.6))) * (1 - smooth((t - out) / 0.08)); } // its light is green from frame 0 (the first flicker it jumps on)
  return Math.max(0.12 * bump(t, 0.2, 0.4, 0.6, 0.8), 0.18 * bump(t, 5.6, 5.8, 6.0, 6.2), 0.3 * smooth((t - ((x.out ?? 9) + 1.2)) / 0.4)); // opens just after they quit
};
const lightOn = (r: RaceSpec, i: number, t: number) => gateOpen(r, i, t) > 0.08;

type St = { pose: Pose; out: boolean; after: number; gone: number };
const stand = SCALE ? standY(G, SCALE) : 0;
const racerRaw = (r: RaceSpec, i: number, f: number): St => {
  const x = r.racers[i], t = f / TICK, k = laneOf(r, i), X0 = startX(k);
  const breathe = Math.sin(t * 2.6) * 3;
  if (x.winner) {
    const go = r.overtake ?? 16.6, fin = r.finish, fake = x.slip ?? 13.4;
    if (t >= fin) { // through the gate: both arms up
      const v = smooth((t - fin) / 0.35);
      return { pose: { x: throughX(k), y: stand, scale: SCALE, torso: -2, head: -10, armF: [lerp(40, 165, v), 8], armB: [lerp(-30, -165, v), -8], legF: [8, 0], legB: [-8, 0] }, out: false, after: -1, gone: 0 };
    }
    if (t >= go) { // walks calmly through at one even pace
      const u = clamp((t - go) / (fin - go)), X = lerp(X0, throughX(k), smooth(u)), w = walk(u * 9, 1.1);
      return { pose: { x: X, y: stand - Math.abs(Math.sin(u * 9)) * 5, scale: SCALE, torso: 8, head: -4, ...w }, out: false, after: -1, gone: 0 };
    }
    const hold = bump(t, fake - 0.3, fake, fake + 0.5, fake + 0.9), ready = bump(t, -0.01, 0.0, 0.25, 0.6); // frame 0: a ready step / lean toward the gate // the fake flash: up on one foot, arms out — and stays put
    return { pose: { x: X0 + 6 * hold, y: stand + breathe * 0.4 - 10 * hold, scale: SCALE, torso: lerp(10, 4, hold) + 8 * ready, head: lerp(-14, -6, hold) + 4 * Math.sin(t * 1.3),
      armF: [lerp(24, 70, hold), lerp(70, 50, hold)], armB: [lerp(-10, -40, hold), lerp(60, 80, hold)], legF: [lerp(10, 55, hold) + 10 * ready, lerp(4, 95, hold) + 20 * ready], legB: [-6 - 4 * ready, 0] }, out: false, after: -1, gone: 0 };
  }
  const out = x.out !== undefined && t >= x.out, after = out ? t - x.out! : -1;
  if (x.role === "surge") { // REACT: lunges at the gate from frame 0, pushes as it creeps up, recoils when it slams
    if (!out) {
      const push = smooth(t / 0.35), creep = gateOpen(r, i, t), jab = Math.sin(t * 9) * 6;
      return { pose: { x: X0 + 26 * push + 20 * creep, y: stand + 8, scale: SCALE, torso: 10 + jab * 0.3 + 4 * (1 - push), head: -24, armF: [56 + jab, 84], armB: [48 - jab, 88], legF: [14, 8], legB: [-8, 18] }, out: false, after: -1, gone: 0 };
    }
    const k2 = smooth(after / 0.35); // knocked back onto the floor, sitting, head down
    const p: Pose = { x: X0 + 30 - 40 * k2, y: lerp(stand + 8, G - 52 * SCALE, k2), scale: SCALE, torso: lerp(4, -10, k2), head: lerp(-24, 26, k2), armF: [lerp(40, 30, k2), lerp(100, 60, k2)], armB: [lerp(30, -20, k2), 70], legF: [lerp(14, 70, k2), lerp(8, 110, k2)], legB: [lerp(-8, 60, k2), lerp(18, 112, k2)] };
    return { pose: p, out: true, after, gone: 0 };
  }
  // RESET: feet planted, shifting weight and glancing at the light; then turns round and walks away just before its gate opens
  if (!out) {
    const sway = Math.sin(t * 1.7) * 6, glance = Math.sin(t * 0.9) * 10, plant = bump(t, -0.01, 0.0, 0.3, 0.6); // frame 0: shifts its weight back and plants
    return { pose: { x: X0 + sway * 0.5 - 12 * plant, y: stand + breathe * 0.5 + 10 * plant, scale: SCALE, torso: 4 + sway * 0.3 - 12 * plant, head: -6 + glance, armF: [-14 + 30 * plant, 40], armB: [-20 - 20 * plant, 44], legF: [8 + 14 * plant, 10 * plant], legB: [-10 - 10 * plant, 22 * plant] }, out: false, after: -1, gone: 0 };
  }
  const turn = smooth(after / 0.35), u = clamp(after - 0.3, 0, 0.8), walking = after - 0.3 < 0.8, ph = u * 8; // a few steps away, then it stands with its back to the gate
  const w = walk(ph, 1);
  return { pose: { x: X0 - Math.min(58, 70 * u), y: stand - Math.abs(Math.sin(ph)) * 4, scale: SCALE, torso: 10 * turn, head: 12 * turn, facing: turn > 0.5 ? -1 : 1, ...(u > 0 && walking ? w : {}) }, out: true, after, gone: 0 };
};

// every drawn body (limb capsules + head) stays inside its own lane, and on the near side of its gate until it walks through
export const bodyBox = (p: Pose) => {
  const j = joints(p), L = 12 * j.s, H = 26.5 * j.s;
  const xs = [j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft].map((q) => q[0]);
  return { l: Math.min(...xs, j.head[0] - H + L) - L, r: Math.max(...xs, j.head[0] + H - L) + L };
};
export const gateBarL = (k: number) => gateX(k) - GATE_W / 2 - 10;
export const racer = (r: RaceSpec, i: number, f: number): St => {
  const s = racerRaw(r, i, f), k = laneOf(r, i), t = f / TICK, x = r.racers[i];
  const through = !!x.winner && t >= (r.overtake ?? 16.6);
  const lo = LANE[k].l + 4, hi = through ? LANE[k].r - 4 : gateBarL(k) - 2, b = bodyBox(s.pose);
  const dx = b.l < lo ? lo - b.l : b.r > hi ? Math.max(hi - b.r, lo - b.l) : 0;
  return dx ? { ...s, pose: { ...s.pose, x: s.pose.x + dx } } : s;
};
export const LANES = LANE;

const statusOf = (r: RaceSpec, i: number, t: number) => {
  const x = r.racers[i];
  if (x.winner) return t >= r.finish ? "THROUGH" : t >= (r.overtake ?? 16.6) ? "GO" : t >= (x.slip ?? 13.4) - 0.3 ? "HOLD" : "WATCH";
  if (x.out !== undefined && t >= x.out) return "OUT";
  return x.role === "surge" ? "GO!" : "WAIT";
};

const Gate: React.FC<{ k: number; open: number; lit: boolean; f: number; focus: string | null }> = ({ k, open, lit, f, focus }) => {
  const X = gateX(k), top = G - GATE_H, lift = (GATE_H - 30) * open, col = lit ? "74, 222, 128" : "239, 68, 68";
  const glow = focus ?? col;
  return (
    <g>
      {/* posts + beam */}
      <rect x={X - GATE_W / 2 - 10} y={top - 26} width={10} height={GATE_H + 26} fill="#3a3f55" />
      <rect x={X + GATE_W / 2} y={top - 26} width={10} height={GATE_H + 26} fill="#3a3f55" />
      <rect x={X - GATE_W / 2 - 16} y={top - 40} width={GATE_W + 32} height={18} rx={4} fill="#4b516b" />
      {/* the bars (lift into the beam as the gate opens) */}
      <clipPath id={`tgClip${k}`}><rect x={X - GATE_W / 2} y={top - 22} width={GATE_W} height={GATE_H + 22} /></clipPath>
      <g clipPath={`url(#tgClip${k})`}><g transform={`translate(0 ${-lift.toFixed(1)})`}>
        {[0, 1, 2, 3].map((b) => <rect key={b} x={X - GATE_W / 2 + 4 + b * 12.5} y={top} width={7} height={GATE_H} rx={2} fill="#c9ccd8" stroke="#2a2e40" strokeWidth={1.5} />)}
        <rect x={X - GATE_W / 2} y={top + GATE_H * 0.45} width={GATE_W} height={9} fill="#9aa0b6" />
      </g></g>
      {/* the signal light over the gate: red = shut, green = open */}
      <circle cx={X} cy={top - 70} r={22} fill={`rgb(${col})`} style={{ filter: `drop-shadow(0 0 ${lit ? 26 : 12}px ${rgba(col, 0.95)})` }} />
      <circle cx={X} cy={top - 70} r={30} fill="none" stroke={rgba(glow, 0.55 + 0.25 * Math.sin(f / 6))} strokeWidth={4} />
      <rect x={X - 3} y={top - 48} width={6} height={10} fill="#3a3f55" />
    </g>
  );
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, fo = focusAt(r, f), w = winnerIndex(r), fin = fr(r.finish);
  const st = r.racers.map((_, i) => racer(r, i, f));
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="tgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101322" /><stop offset="0.6" stopColor="#1b1f33" /><stop offset="1" stopColor="#262036" /></linearGradient>
        <linearGradient id="tgFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f3347" /><stop offset="1" stopColor="#14161f" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#tgBg)" />
      {/* a back wall of panels with lane numbers, the lanes' floor strips and dividers */}
      {Array.from({ length: 9 }).map((_, m) => <rect key={m} x={m * 124 - 18} y={520} width={112} height={G - 520} fill="#1f2438" stroke="#2b3150" strokeWidth={2} />)}
      {LANE.map((L, k) => (
        <g key={k}>
          <rect x={L.l} y={G} width={L.r - L.l} height={14} fill={rgba(r.racers[k]?.color ?? "200,200,200", 0.55)} />
          <text x={cx(k)} y={560} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={44} fill="#ffffff" opacity={0.12}>{k + 1}</text>
        </g>
      ))}
      {[367, 631].map((x) => <rect key={x} x={x - 3} y={520} width={6} height={G - 520 + 14} fill="#3a4060" />)}
      <rect x={0} y={G + 14} width={1080} height={1920 - G - 14} fill="url(#tgFloor)" />
      <line x1={0} y1={G} x2={1080} y2={G} stroke="#5a6180" strokeWidth={3} />
      {r.racers.map((_, i) => <Gate key={`g${i}`} k={laneOf(r, i)} open={gateOpen(r, i, t)} lit={lightOn(r, i, t)} f={f} focus={accentOf(i) ? ACCENTS[accentOf(i)!] : null} />)}
      <GoldenSpot x={throughX(laneOf(r, w))} y={G} at={fin} top={G - 640} />
      {r.racers.map((x, i) => {
        const s = st[i], k = laneOf(r, i), j = joints(s.pose);
        return (
          <g key={i}>
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} glow={i === w && f >= fin ? 1.6 : s.out ? 0 : 0.9} dim={s.out ? lerp(1, 0.6, smooth(s.after / 0.6)) : 1} groundY={G}
              strain={strainOf(r, i, f)} lost={s.out ? s.after : -1} />
            {s.out && x.role === "surge" && <Smoke x={gateX(k) - 30} y={G - 8} at={fr(x.out!)} seed={i + 5} n={5} scale={0.6} />}
            {(x.bubbles ?? []).map((bb, n) => <Bubble key={n} x={j.head[0] + 16} y={j.head[1] - 30} text={bb.text} at={fr(bb.at)} side={1} />)}
          </g>
        );
      })}
      {r.racers.map((x, i) => (x.out !== undefined && x.role === "surge" ? <Impact key={`i${i}`} x={gateX(laneOf(r, i)) - 20} y={G - 210} at={fr(x.out)} size={0.8} /> : null))}
      {(() => { const j = joints(st[w].pose); return <WinBurst x={(j.sh[0] + j.hip[0]) / 2} y={(j.sh[1] + j.hip[1]) / 2} at={fin} size={0.5} />; })()}
    </svg>
  );
};

export const gates: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(racer(r, i, f).pose); return { x: j.hip[0], y: STAGE_MID }; },
  wide: () => ({ x: 540, y: STAGE_MID }), // one fixed wide shot (CAM_STYLE fixed): the camera never moves
  board: (r, f) => {
    const fo = focusAt(r, f), w = winnerIndex(r), t = f / TICK, lane = (ff: number) => focusAt(r, ff).i ?? w; // the hub reports the focal lane's own light
    const open = lightOn(r, lane(f), t);
    return {
      hub: { label: "SIGNAL", value: open ? "GREEN" : "RED", popAge: popAgeOf((tt) => String(lightOn(r, lane(tt), tt / TICK)), f) },
      cells: r.racers.map((x, i) => ({ name: x.name, value: statusOf(r, i, t), color: x.color, focus: fo.i === i ? fo.accent : null,
        out: x.out !== undefined && t >= x.out, win: i === w && t >= r.finish, popAge: popAgeOf((tt) => statusOf(r, i, tt / TICK), f) })),
    };
  },
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)), fr(r.finish)],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x) => {
      if (x.role === "surge" && x.out !== undefined) out.push({ name: "clank", at: fr(x.out), volume: 0.8 }, { name: "crash", at: fr(x.out), volume: 0.75 }, { name: "day100-drop", at: fr(x.out), volume: 0.6 });
      else if (x.out !== undefined) out.push({ name: "whoosh", at: fr(x.out), volume: 0.4 }, { name: "day100-drop", at: fr(x.out), volume: 0.55 });
      if (x.slip !== undefined) out.push({ name: "tick", at: fr(x.slip - 0.3), volume: 0.6 }, { name: "sub-drop", at: fr(x.slip), volume: 0.55 });
    });
    out.push({ name: "chime", at: fr((r.overtake ?? 16.6) - 0.1), volume: 0.6 }, { name: "deep-hit", at: fr(r.finish), volume: 0.9 }, { name: "chime", at: fr(r.finish) + 4, volume: 0.7 });
    return out;
  },
};
