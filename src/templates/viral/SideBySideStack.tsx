import React from "react";
import { useCurrentFrame } from "remotion";
import { rand } from "../../components/Draw";
import { Ground, Label, Spotlight } from "./stage";
import { ease, lerp } from "./parts";
import { RigDefs, Stickman, joints, standY, type Pose } from "./rig";
import { progressAt, viralBeats } from "./beats";
import type { VideoSpec } from "../../types";

export const SBS_GROUND = 1650, SBS_BLOCKS = 15, BLOCK_H = 62;
const STACK_X = 760, GOAL_Y = SBS_GROUND - SBS_BLOCKS * BLOCK_H;
const R = rand(31);
const BLOCKS = Array.from({ length: SBS_BLOCKS }).map(() => ({ w: 120 + R() * 50, dx: (R() - 0.5) * 26, rot: (R() - 0.5) * 9, shade: 0.8 + R() * 0.2 }));
// frame (relative to video start) at which block i lands — used for thud SFX too
export const blockLandFrames = (video: VideoSpec) => {
  const b = viralBeats(video);
  return BLOCKS.map((_, i) => Math.round(((i + 1) / SBS_BLOCKS) * b.payoffStart));
};

const Block: React.FC<{ x: number; y: number; w: number; h: number; rot: number; shade: number; polish?: number }> = ({ x, y, w, h, rot, shade, polish = 0 }) => (
  <g transform={`rotate(${rot} ${x} ${y + h / 2})`}>
    <rect x={x - w / 2} y={y} width={w} height={h} rx={4} fill={`rgb(${Math.round(215 * shade)},${Math.round(205 * shade)},${Math.round(188 * shade)})`} stroke="#2e2a25" strokeWidth={2} />
    <rect x={x - w / 2 + 4} y={y + 4} width={w - 8} height={8} rx={3} fill="#fff" opacity={0.25 + polish * 0.5} />
  </g>
);

export const SideBySideStackScene: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const b = viralBeats(video);
  const p = progressAt(video, f);
  const after = f >= b.payoffStart, ta = f - b.payoffStart;
  const lands = blockLandFrames(video);
  const placed = after ? SBS_BLOCKS : lands.filter((t) => t <= f).length;
  // --- right: consistency stacks imperfect blocks
  let topY = SBS_GROUND;
  const stack = BLOCKS.slice(0, placed).map((bk, i) => { const y = SBS_GROUND - (i + 1) * BLOCK_H; topY = y; return <Block key={i} x={STACK_X + bk.dx} y={y} w={bk.w} h={BLOCK_H - 2} rot={bk.rot} shade={bk.shade} />; });
  const next = placed < SBS_BLOCKS && !after ? placed : -1;
  const period = b.payoffStart / SBS_BLOCKS;
  const tIn = next >= 0 ? (f - (next ? lands[next - 1] : 0)) / period : 0; // 0..1 inside the current throw
  const throwT = Math.min(1, Math.max(0, (tIn - 0.55) / 0.45));
  const scaleR = 0.66;
  const doerX = 965;
  const climb = after ? Math.min(1, ta / 16) : 0;
  const top = SBS_GROUND - SBS_BLOCKS * BLOCK_H;
  const rPose: Pose = after
    ? { x: lerp(doerX, STACK_X, ease(climb)), y: lerp(standY(SBS_GROUND, scaleR), standY(top, scaleR), ease(climb)) - Math.sin(climb * Math.PI) * 40, scale: scaleR, facing: -1,
        torso: -4, armF: [lerp(40, 168, climb), 6], armB: [lerp(-20, -168, climb), -6] }
    : { x: doerX, y: standY(SBS_GROUND, scaleR), scale: scaleR, facing: -1, torso: tIn < 0.55 ? lerp(0, -14, tIn / 0.55) : lerp(-14, 18, throwT * 3),
        armF: tIn < 0.55 ? [lerp(20, -60, tIn / 0.55), 40] : [lerp(-60, 150, Math.min(1, throwT * 3)), 10], armB: [10, 20], legF: [10, 6], legB: [-10, 6] };
  const rj = joints(rPose);
  let flying: React.ReactNode = null;
  if (next >= 0 && tIn < 0.55) flying = <Block x={rj.aF.h[0]} y={rj.aF.h[1] - 26} w={BLOCKS[next].w * 0.7} h={42} rot={0} shade={BLOCKS[next].shade} />;
  if (next >= 0 && throwT > 0) {
    const sx = rj.aF.h[0], sy = rj.aF.h[1] - 26, ex = STACK_X + BLOCKS[next].dx, ey = SBS_GROUND - (next + 1) * BLOCK_H;
    const x = lerp(sx, ex, throwT), y = lerp(sy, ey, throwT) - Math.sin(throwT * Math.PI) * 140;
    flying = <Block x={x} y={y} w={BLOCKS[next].w} h={BLOCK_H - 2} rot={BLOCKS[next].rot * throwT + throwT * 30 * (1 - throwT)} shade={BLOCKS[next].shade} />;
  }
  // --- left: perfectionism polishes, judges, knocks down, restarts
  const C = 150, t = after ? 60 : f % C;
  const count = t < 30 ? 1 : 2;
  const knocked = !after && t >= 112 ? Math.min(1, (t - 112) / 22) : 0;
  const polishing = after || (t > 36 && t < 100);
  const osc = Math.sin(f / 2.2);
  const scaleL = 0.66;
  const lPose: Pose = after
    ? { x: 140, y: standY(SBS_GROUND, scaleL) + 50, scale: scaleL, torso: 38, head: 20, armF: [30, 90], armB: [20, 100], legF: [70, 110], legB: [60, 100] }
    : { x: 140, y: standY(SBS_GROUND, scaleL), scale: scaleL, torso: polishing ? 22 : t > 100 && t < 112 ? -6 : 8, head: t > 100 && t < 112 ? Math.sin(f / 1.5) * 12 : 6,
        armF: polishing ? [78 + osc * 10, 20 + osc * 8] : t > 112 ? [lerp(40, 95, knocked), 0] : [20, 20], armB: [polishing ? 60 : -6, 30] };
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RigDefs />
      <Spotlight cx={270} top={455} ground={SBS_GROUND} id="l" spread={230} power={after ? 0.55 : 0.95} />
      <Spotlight cx={790} top={455} ground={SBS_GROUND} id="r" spread={250} power={after ? 1.3 : 1} />
      <line x1={540} y1={380} x2={540} y2={1690} stroke="#fff" strokeWidth={3} opacity={0.85} />
      <line x1={40} y1={GOAL_Y} x2={1040} y2={GOAL_Y} stroke="#fff" strokeWidth={3} strokeDasharray="16 14" opacity={0.45} />
      <Label text={video.left_label ?? "PERFECTIONISM"} x={270} y={410} size={30} />
      <Label text={video.right_label ?? "CONSISTENCY"} x={810} y={410} size={30} />
      <Ground y={SBS_GROUND} x1={30} x2={520} id="l" />
      <Ground y={SBS_GROUND} x1={560} x2={1050} id="r" />
      {/* left blocks */}
      <g opacity={1 - knocked}>
        {Array.from({ length: count }).map((_, i) => (
          <g key={i} transform={`translate(${knocked * 70 * (i + 1)} ${knocked * 30 * i}) rotate(${knocked * 50 * (i + 1)} 320 ${SBS_GROUND - (i + 0.5) * BLOCK_H})`}>
            <Block x={320} y={SBS_GROUND - (i + 1) * BLOCK_H} w={130} h={BLOCK_H - 2} rot={0} shade={1} polish={polishing && i === count - 1 ? 0.5 + 0.5 * Math.sin(f / 4) : 0} />
          </g>
        ))}
      </g>
      {polishing && !after && [0, 1, 2].map((i) => {
        const tw = (Math.sin(f / 5 + i * 2) + 1) / 2;
        return <path key={i} d="M 0 -10 L 3 -3 L 10 0 L 3 3 L 0 10 L -3 3 L -10 0 L -3 -3 Z" fill="#fff" opacity={tw}
          transform={`translate(${280 + i * 40} ${SBS_GROUND - count * BLOCK_H + 10 + i * 12}) scale(${0.6 + tw * 0.6})`} />;
      })}
      <Stickman pose={lPose} groundY={SBS_GROUND} />
      {/* right stack */}
      {stack}
      {flying}
      <Stickman pose={rPose} groundY={after ? top : SBS_GROUND} />
      {after && (
        <g opacity={Math.min(1, ta / 12)}>
          <line x1={STACK_X + 70} y1={top} x2={STACK_X + 70} y2={top - 150} stroke="#ddd" strokeWidth={5} />
          <path d={`M ${STACK_X + 72} ${top - 150} q 40 ${10 + 8 * Math.sin(f / 4)} 80 0 l 0 50 q -40 ${-10 + 8 * Math.sin(f / 4 + 1)} -80 0 Z`} fill="#F4C46A" />
        </g>
      )}
    </svg>
  );
};
