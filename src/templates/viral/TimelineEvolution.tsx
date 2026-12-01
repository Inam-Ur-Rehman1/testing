import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Ground, Label, Spotlight } from "./stage";
import { RigDefs, Stickman, standY, walk, type Pose } from "./rig";
import { viralBeats } from "./beats";
import { voFor } from "../../timing";
import type { VideoSpec } from "../../types";

export const ROW_TOP = 330, ROW_H = 320;
const SIZE = 136, SPEED = [0.22, 0.9, 2.3, 5.4], ROUND = [0.0, 0.2, 0.38, 0.5];
// frame each row appears: row 0 from the start, rows 1–3 spread over the contrast beat (week → month → year)
export const rowRevealFrames = (video: VideoSpec) => {
  const b = viralBeats(video);
  const vo = voFor(video, 1);
  const L = vo ? vo.duration * 30 : b.fr[1];
  return [0, b.starts[1], b.starts[1] + Math.round(L * 0.33), b.starts[1] + Math.round(L * 0.62)];
};

const Shape: React.FC<{ cx: number; cy: number; k: number; rot: number; glow: boolean }> = ({ cx, cy, k, rot, glow }) => {
  const r = ROUND[k] * SIZE;
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`} style={{ filter: glow ? "drop-shadow(0 0 16px rgba(255,214,160,0.9))" : undefined }}>
      <defs>
        <radialGradient id={`tsh${k}`} cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#E3DDD1" /><stop offset="0.6" stopColor="#A49D91" /><stop offset="1" stopColor="#57524b" /></radialGradient>
      </defs>
      <rect x={cx - SIZE / 2} y={cy - SIZE / 2} width={SIZE} height={SIZE} rx={r} fill={`url(#tsh${k})`} stroke="#2b2925" strokeWidth={2} />
      {k === 3 && (
        <g stroke="#3a3732" strokeWidth={5} strokeLinecap="round">
          {Array.from({ length: 6 }).map((_, i) => { const a = (i / 6) * Math.PI * 2; return <line key={i} x1={cx + Math.cos(a) * 12} y1={cy + Math.sin(a) * 12} x2={cx + Math.cos(a) * 54} y2={cy + Math.sin(a) * 54} />; })}
          <circle cx={cx} cy={cy} r={12} fill="#2f2c28" />
        </g>
      )}
    </g>
  );
};

export const TimelineEvolutionScene: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const b = viralBeats(video);
  const after = f >= b.payoffStart;
  const reveals = rowRevealFrames(video);
  const labels = video.rows ?? ["TODAY", "IN A WEEK", "IN A MONTH", "IN A YEAR"];
  const span = 1080 + SIZE * 2 + 160;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RigDefs />
      {labels.slice(0, 4).map((lab, k) => {
        const top = ROW_TOP + k * ROW_H, ground = top + 270;
        const tr = f - reveals[k];
        if (tr < 0) return <line key={k} x1={60} y1={top} x2={1020} y2={top} stroke="#fff" strokeWidth={2} opacity={0.25} />;
        const inK = interpolate(tr, [0, 10], [0, 1], { extrapolateRight: "clamp" });
        const t = tr;
        let sx: number;
        if (k === 0) sx = 330 + 12 * Math.sin(t / 11) + Math.min(60, t * SPEED[0]);
        else sx = ((300 + t * SPEED[k] + SIZE) % span) - SIZE;
        const cy = ground - SIZE / 2;
        const rot = k >= 2 ? ((t * SPEED[k]) / (SIZE / 2)) * (180 / Math.PI) : k === 1 ? Math.sin(t / 9) * 4 : 0;
        const scale = 0.6;
        const strain = k === 0 ? Math.abs(Math.sin(t / 11)) : 0;
        const pose: Pose = {
          x: sx - SIZE / 2 - 58, y: standY(ground, scale) + 10 + strain * 6, scale, torso: 34 + strain * 10, head: -12,
          armF: [82, 8], armB: [76, 14], ...(k === 0 ? { legF: [26, 10], legB: [-30, 20] } : walk((t * SPEED[k]) / 26, Math.min(1.1, 0.5 + SPEED[k] / 6))),
        };
        if (k > 0) { pose.armF = [82, 8]; pose.armB = [76, 14]; }
        return (
          <g key={k} opacity={inK} transform={`translate(${(1 - inK) * 120} 0)`}>
            <line x1={60} y1={top} x2={1020} y2={top} stroke="#fff" strokeWidth={2} opacity={0.6} />
            <Spotlight cx={540} top={top + 18} ground={ground} id={`r${k}`} spread={420} power={0.55 + k * 0.12 + (after && k === 3 ? 0.5 : 0)} />
            <Ground y={ground} id={`r${k}`} x1={60} x2={1020} />
            <Label text={lab} x={70} y={top + 52} size={30} anchor="start" />
            {k === 3 && [0, 1, 2, 3].map((i) => (
              <line key={i} x1={sx - SIZE / 2 - 90 - i * 40} y1={cy - 40 + i * 26} x2={sx - SIZE / 2 - 150 - i * 40} y2={cy - 40 + i * 26} stroke="#fff" strokeWidth={4} opacity={0.35} strokeLinecap="round" />
            ))}
            <Shape cx={sx} cy={cy} k={k} rot={rot} glow={after && k === 3} />
            <Stickman pose={pose} groundY={ground} />
          </g>
        );
      })}
      <line x1={60} y1={ROW_TOP + 4 * ROW_H} x2={1020} y2={ROW_TOP + 4 * ROW_H} stroke="#fff" strokeWidth={2} opacity={0.6} />
    </svg>
  );
};
