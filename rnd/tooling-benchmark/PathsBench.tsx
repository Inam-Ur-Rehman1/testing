import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { evolvePath, getLength, getPointAtLength, getTangentAtLength } from "@remotion/paths";
import { Label } from "./Label";

// @remotion/paths check: a wall crack that grows (evolvePath) and a body following a tunnel spline (point + tangent).
const CRACK = "M 540 520 L 520 610 L 575 690 L 530 790 L 600 880 L 560 980 L 630 1070 M 575 690 L 680 720 L 760 700 M 530 790 L 430 830 L 360 900";
const SPLINE = "M 160 1450 C 300 1150, 780 1350, 760 1050 S 260 900, 400 600";

export const PathsBench: React.FC = () => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [10, 120], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const crack = evolvePath(grow, CRACK);
  const len = getLength(SPLINE);
  const at = interpolate(f, [0, 179], [0, len]);
  const p = getPointAtLength(SPLINE, at) ?? { x: 0, y: 0 };
  const t = getTangentAtLength(SPLINE, at) ?? { x: 1, y: 0 };
  const deg = (Math.atan2(t.y, t.x) * 180) / Math.PI;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0D12" }}>
      <svg width={1080} height={1920}>
        <rect x={100} y={430} width={880} height={1100} fill="#1A1F2B" />
        <path d={CRACK} fill="none" stroke="#F4F4F6" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={crack.strokeDasharray} strokeDashoffset={crack.strokeDashoffset} />
        <path d={SPLINE} fill="none" stroke="#38BDF8" strokeOpacity={0.35} strokeWidth={70} strokeLinecap="round" />
        <path d={SPLINE} fill="none" stroke="#38BDF8" strokeWidth={4} strokeDasharray="14 14" />
        <g transform={`translate(${p.x} ${p.y}) rotate(${deg})`}>
          <rect x={-40} y={-18} width={80} height={36} rx={18} fill="#FACC15" />
          <circle cx={30} cy={0} r={10} fill="#0B0D12" />
        </g>
      </svg>
      <Label title="@remotion/paths" sub="evolvePath crack · spline point + tangent" />
    </AbsoluteFill>
  );
};
