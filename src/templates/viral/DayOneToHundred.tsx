import React from "react";
import { useCurrentFrame } from "remotion";
import { Debris, Ground, Label, Spotlight } from "./stage";
import { Easel, Overthinker, Staircase, StoneShape, ease, lerp, stoneGeometry } from "./parts";
import { RigDefs, Stickman, joints, standY, walk, type Pose } from "./rig";
import { dayAt, progressAt, viralBeats } from "./beats";
import type { VideoSpec } from "../../types";
import { sans } from "../../fonts";

export const TOP_GROUND = 800, BAR_TOP = 850, BAR_BOT = 1050, BOT_GROUND = 1650;
export const HAMMER_CYCLE = 24, HAMMER_STRIKE = 16, BRICK_CYCLE = 28, BRICK_TAP = 20;

const Hammer: React.FC<{ hand: number[]; elbow: number[] }> = ({ hand, elbow }) => {
  const dx = hand[0] - elbow[0], dy = hand[1] - elbow[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const ex = hand[0] + ux * 46, ey = hand[1] + uy * 46;
  return (
    <g>
      <line x1={hand[0]} y1={hand[1]} x2={ex} y2={ey} stroke="#8b6a45" strokeWidth={7} strokeLinecap="round" />
      <rect x={ex - 15} y={ey - 9} width={30} height={18} rx={3} fill="#9da3ab" stroke="#3b3f45" strokeWidth={2} transform={`rotate(${(Math.atan2(uy, ux) * 180) / Math.PI} ${ex} ${ey})`} />
    </g>
  );
};

// Top stage (DOER) — the metaphor evolves with the counter
const DoerStone: React.FC<{ f: number; p: number; payoff: number }> = ({ f, p, payoff }) => {
  const after = f >= payoff, ta = f - payoff;
  const size = 220, cx0 = 650;
  const roll = after ? Math.max(0, ta - 14) : 0;
  const dx = roll > 0 ? 0.9 * roll * roll / 2 / 10 + roll * 3 : 0; // accelerates away
  const g = stoneGeometry(cx0, TOP_GROUND, size, p, 7);
  const rot = (dx / g.rc) * (180 / Math.PI);
  const u = (f % HAMMER_CYCLE) / HAMMER_CYCLE;
  const raise = u < 0.6 ? lerp(70, 168, ease(u / 0.6)) : u < 0.7 ? lerp(168, 62, (u - 0.6) / 0.1) : 62;
  const scale = 0.82, x = cx0 - g.rc - 118;
  const victory = after ? Math.min(1, ta / 10) : 0;
  const pose: Pose = after
    ? { x, y: standY(TOP_GROUND, scale), scale, torso: lerp(14, -4, victory), head: -8 * victory, armF: [lerp(62, 168, victory), 8], armB: [lerp(70, -168, victory), -8], legF: [6, 0], legB: [-6, 0] }
    : { x, y: standY(TOP_GROUND, scale) + (u > 0.6 && u < 0.75 ? 3 : 0), scale, torso: u > 0.6 && u < 0.75 ? 22 : 12, armF: [raise, 14], armB: [70, 38], legF: [14, 4], legB: [-12, 6] };
  const j = joints(pose);
  const strikeT = (f % HAMMER_CYCLE - HAMMER_STRIKE) / 14;
  return (
    <g>
      <StoneShape cx={cx0 + dx} ground={TOP_GROUND} size={size} p={p} seed={7} rot={rot} id="top" wheel={Math.max(0, (p - 0.88) / 0.12)} />
      <Stickman pose={pose} groundY={TOP_GROUND} hand={after ? undefined : () => <Hammer hand={j.aF.h} elbow={j.aF.e} />} />
      {!after && <Debris x={cx0 - g.rc + 6} y={g.cy - 20} t={strikeT} seed={Math.floor(f / HAMMER_CYCLE)} />}
    </g>
  );
};

const DoerStairs: React.FC<{ f: number; p: number; payoff: number }> = ({ f, p, payoff }) => {
  const x0 = 470, colW = 52, levelH = 26, scale = 0.72;
  const after = f >= payoff, ta = f - payoff;
  const built = p * 10, k = Math.min(9, Math.floor(built));
  const standOn = (lvl: number) => ({ x: lvl <= 0 ? x0 - 40 : x0 + (lvl - 1) * colW + colW / 2, gy: TOP_GROUND - lvl * levelH });
  const cur = standOn(after ? 10 : k);
  const u = (f % BRICK_CYCLE) / BRICK_CYCLE;
  const bend = u < 0.35 ? ease(u / 0.35) : u < 0.6 ? 1 - ease((u - 0.35) / 0.25) : 0;
  const victory = after ? Math.min(1, ta / 12) : 0;
  const pose: Pose = after
    ? { x: cur.x, y: standY(cur.gy, scale), scale, torso: -4 * victory, armF: [lerp(60, 168, victory), 8], armB: [lerp(-10, -168, victory), -8] }
    : { x: cur.x, y: standY(cur.gy, scale) + bend * 10, scale, torso: 8 + bend * 48, armF: [lerp(10, 86, u > 0.45 && u < 0.8 ? 1 : 0) + bend * 0, 20], armB: [-6 + bend * 20, 20], legF: [8, bend * 30], legB: [-8, bend * 30] };
  return (
    <g>
      <Staircase x0={x0} ground={TOP_GROUND} p={after ? 1 : p} colW={colW} levelH={levelH} />
      <Stickman pose={pose} groundY={cur.gy} />
    </g>
  );
};

export const DayOneToHundredScene: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const b = viralBeats(video);
  const p = progressAt(video, f);
  const day = Math.round(dayAt(video, f));
  const after = f >= b.payoffStart;
  const metaphor = video.metaphor ?? "stone-wheel";
  const prevDay = Math.round(dayAt(video, Math.max(0, f - 1)));
  const pulse = day !== prevDay ? 1 : 0;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RigDefs />
      {/* top stage */}
      <Spotlight cx={600} top={265} ground={TOP_GROUND} id="t" spread={300} power={after ? 1.25 : 1} />
      <Ground y={TOP_GROUND} id="t" />
      {metaphor === "staircase" ? <DoerStairs f={f} p={p} payoff={b.payoffStart} /> : <DoerStone f={f} p={p} payoff={b.payoffStart} />}
      {/* centre bar */}
      <line x1={70} y1={BAR_TOP} x2={1010} y2={BAR_TOP} stroke="#fff" strokeWidth={3} opacity={0.9} />
      <line x1={70} y1={BAR_BOT} x2={1010} y2={BAR_BOT} stroke="#fff" strokeWidth={3} opacity={0.9} />
      <Label text={video.title ?? "SAME CHALLENGE"} x={540} y={922} size={42} />
      <text x={540} y={1022} textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={104} fill="#FFFFFF" letterSpacing={6}
        style={{ filter: after ? "drop-shadow(0 0 18px rgba(255,214,160,0.9))" : undefined }}
        transform={`translate(540 990) scale(${1 + pulse * 0.05}) translate(-540 -990)`}>{`DAY ${day}`}</text>
      {/* bottom stage */}
      <Label text={video.bottom_label ?? "OVERTHINKER"} x={540} y={1128} size={38} opacity={0.85} />
      <Spotlight cx={540} top={1160} ground={BOT_GROUND} id="b" spread={330} power={after ? 0.55 : 0.95} />
      <Ground y={BOT_GROUND} id="b" />
      {metaphor === "staircase" ? (
        <g>{Array.from({ length: 6 }).map((_, i) => <rect key={i} x={120 + (i % 3) * 54} y={BOT_GROUND - 13 * (1 + Math.floor(i / 3))} width={52} height={11} rx={2} fill="#bdb4a6" stroke="#3b3631" />)}</g>
      ) : (
        <StoneShape cx={190} ground={BOT_GROUND} size={170} p={0} seed={7} id="bot" />
      )}
      <Easel x={520} top={1330} w={300} h={200} ground={BOT_GROUND} frozen={b.payoffStart} />
      <Overthinker x={420} ground={BOT_GROUND} scale={0.72} objectSide={-1} payoffAt={b.payoffStart} />
    </svg>
  );
};
