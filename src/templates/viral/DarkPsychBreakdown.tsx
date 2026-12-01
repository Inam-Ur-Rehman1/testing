import React from "react";
import { useCurrentFrame } from "remotion";
import { Ground, Label, Spotlight } from "./stage";
import { ease, lerp } from "./parts";
import { RigDefs, Stickman, joints, standY, walk, type Pose } from "./rig";
import { viralBeats } from "./beats";
import { voFor } from "../../timing";
import type { VideoSpec } from "../../types";
import { sans } from "../../fonts";

const TOP_G = 800, BOT_G = 1650, BAR_T = 850, BAR_B = 1050;
export const tacticFor = (v: VideoSpec) =>
  v.tactic ?? (/silen|ignor|cold/i.test(v.title ?? "") ? "silence" : /urgen|rush|pressure|now|deadline|scarc/i.test(v.title ?? "") ? "pressure" : "loom");
// frame where the calm counter-move starts (55 % into the contrast beat)
export const counterFrame = (video: VideoSpec) => {
  const b = viralBeats(video); const vo = voFor(video, 1);
  return b.starts[1] + Math.round((vo ? vo.duration * 30 : b.fr[1]) * 0.55);
};

export const DarkPsychScene: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const b = viralBeats(video);
  const after = f >= b.payoffStart, ta = f - b.payoffStart;
  const cf = counterFrame(video), calmK = ease((f - cf) / 18);
  const tactic = tacticFor(video);
  const steps = ["THE TACTIC", "WHY IT WORKS", "THE COUNTER-MOVE"];
  const step = f >= cf ? 2 : f >= b.starts[1] ? 1 : 0;
  const shrink = after ? ease(ta / 20) : 0;
  // --- top: the manipulator (crimson light)
  const ts = (tactic === "loom" ? 1.12 : 1.0) * (1 - shrink * 0.22);
  const glanceBack = tactic === "silence" && f % 120 > 96;
  const osc = Math.sin(f / 3);
  const mPose: Pose =
    tactic === "silence"
      ? { x: 560, y: standY(TOP_G, ts), scale: ts, facing: glanceBack ? 1 : -1, torso: 4, head: 16, armF: [34, 128], armB: [30, 132] }
      : tactic === "pressure"
        ? { x: 520, y: standY(TOP_G, ts), scale: ts, facing: 1, torso: 18, head: -6, armF: [lerp(96, 104, (osc + 1) / 2), -4], armB: [40, 110 + osc * 6] }
        : { x: 540, y: standY(TOP_G, ts), scale: ts, facing: 1, torso: 22 + osc * 3, head: -4, armF: [118, -10], armB: [-118, 10] };
  // --- bottom: the calm response
  const cs = 0.95;
  const chasing = f < cf;
  const walkPh = (f - cf) / 7;
  const cPose: Pose = after
    ? { x: lerp(560, 600, shrink), y: standY(BOT_G, cs), scale: cs, facing: 1, torso: -3, head: -4, armF: [10, 10], armB: [-10, 10] }
    : chasing
      ? { x: 540, y: standY(BOT_G, cs), scale: cs, facing: -1, torso: 20 + osc * 2, head: -18, armF: [150 + osc * 6, 10], armB: [30, 30], legF: [18, 6], legB: [-14, 8] }
      : tactic === "pressure"
        ? { x: 560, y: standY(BOT_G, cs), scale: cs, facing: -1, torso: -2, head: -2, armF: [lerp(150, 98, calmK), -12], armB: [-6, 12] }
        : { x: 560, y: standY(BOT_G, cs), scale: cs, facing: 1, torso: 2, head: -2, ...walk(walkPh, 0.7) };
  const mj = joints(mPose), cj = joints(cPose);
  const lineSnap = f >= cf ? Math.min(1, (f - cf) / 14) : 0;
  const tension = !after && step < 2 ? 1 : 1 - lineSnap;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RigDefs />
      <defs>
        <radialGradient id="crim" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgb(200,20,50)" stopOpacity="0.28" /><stop offset="1" stopColor="rgb(200,20,50)" stopOpacity="0" /></radialGradient>
      </defs>
      {/* top: manipulator */}
      <ellipse cx={560} cy={560} rx={460} ry={330} fill="url(#crim)" opacity={after ? 0.4 : 0.9} />
      <Spotlight cx={560} top={265} ground={TOP_G} id="mt" spread={280} power={after ? 0.45 : 0.9} />
      <Ground y={TOP_G} id="mt" />
      {tactic === "pressure" && (
        <g opacity={after ? 0.35 : 0.85}>
          <circle cx={860} cy={520} r={92} fill="none" stroke="#e8e8e8" strokeWidth={6} />
          {Array.from({ length: 12 }).map((_, i) => { const a = (i / 12) * Math.PI * 2; return <line key={i} x1={860 + Math.cos(a) * 78} y1={520 + Math.sin(a) * 78} x2={860 + Math.cos(a) * 88} y2={520 + Math.sin(a) * 88} stroke="#ddd" strokeWidth={4} />; })}
          <line x1={860} y1={520} x2={860 + Math.sin(((after ? b.payoffStart + ta * 0.15 : f) / 30) * Math.PI * 2 * (after ? 0.2 : 1.6)) * 70}
            y2={520 - Math.cos(((after ? b.payoffStart + ta * 0.15 : f) / 30) * Math.PI * 2 * (after ? 0.2 : 1.6)) * 70} stroke="#ff4d6a" strokeWidth={5} strokeLinecap="round" />
          <circle cx={860} cy={520} r={8} fill="#fff" />
        </g>
      )}
      {tactic === "silence" && !after && (
        <g>
          {[0, 1, 2].map((i) => <circle key={i} cx={mj.head[0] - 60 + i * 26} cy={mj.head[1] - 70} r={7} fill="#fff" opacity={0.25 + 0.6 * Math.max(0, Math.sin(f / 8 - i * 0.9))} />)}
          <rect x={470} y={TOP_G - 8} width={46} height={8} rx={2} fill="#3d3f44" />
        </g>
      )}
      {tactic === "loom" && <ellipse cx={mj.hip[0] + 40} cy={TOP_G + 4} rx={220 * ts} ry={22} fill="#000" opacity={0.6} />}
      <Stickman pose={mPose} groundY={TOP_G} dim={after ? 0.55 : 1} />
      {/* tension line from the calm figure's reaching hand up to the manipulator */}
      {tension > 0.01 && (
        <g opacity={tension}>
          <path d={`M ${cj.aF.h[0]} ${cj.aF.h[1]} C ${cj.aF.h[0] - 40} ${BAR_B}, ${mj.hip[0] + 30} ${BAR_T}, ${mj.hip[0]} ${mj.hip[1] + 30}`}
            fill="none" stroke="#ff3355" strokeWidth={3} strokeDasharray="10 9" strokeDashoffset={-f * 2} opacity={0.75}
            transform={lineSnap > 0 ? `translate(0 ${lineSnap * 60})` : undefined} />
        </g>
      )}
      {/* centre bar: challenge + step */}
      <line x1={70} y1={BAR_T} x2={1010} y2={BAR_T} stroke="#fff" strokeWidth={3} opacity={0.9} />
      <line x1={70} y1={BAR_B} x2={1010} y2={BAR_B} stroke="#fff" strokeWidth={3} opacity={0.9} />
      <Label text={video.title ?? "THE TACTIC"} x={540} y={930} size={44} />
      <text x={540} y={1006} textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={40} letterSpacing={10}
        fill={step === 2 ? "#FFD9A0" : "#ff8095"}>{steps[step]}</text>
      {/* bottom: calm response */}
      <Label text={video.bottom_label ?? "CALM RESPONSE"} x={540} y={1128} size={38} opacity={0.85} />
      <Spotlight cx={560} top={1160} ground={BOT_G} id="cb" spread={320} power={after ? 1.35 : 0.75 + calmK * 0.3} />
      <Ground y={BOT_G} id="cb" />
      {!chasing && tactic !== "pressure" && !after && Array.from({ length: 8 }).map((_, i) => (
        <circle key={i} cx={((i * 140 - (f - cf) * 2.2) % 1120 + 1120) % 1120} cy={BOT_G + 10} r={3} fill="#fff" opacity={0.35} />
      ))}
      <Stickman pose={cPose} groundY={BOT_G} />
    </svg>
  );
};
