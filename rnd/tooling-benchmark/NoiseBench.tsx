import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { noise2D, noise3D } from "@remotion/noise";
import { Label } from "./Label";

// @remotion/noise check: rain, torch flicker, strain sparks and a wall-impact tremor — all deterministic per frame.
const DROPS = 140;
const SPARKS = 36;
const IMPACT = 90; // frame of the wall impact (1.5 s)

export const NoiseBench: React.FC = () => {
  const f = useCurrentFrame();
  // Tremor: noise-driven offset that decays over 18 frames after the impact.
  const k = f >= IMPACT ? Math.max(0, 1 - (f - IMPACT) / 18) : 0;
  const shakeX = noise2D("shake-x", f * 0.6, 0) * 10 * k;
  const shakeY = noise2D("shake-y", f * 0.6, 0) * 7 * k;
  // Torch flicker: two noise octaves on the glow radius and brightness.
  const flick = 0.75 + 0.18 * noise2D("torch", f * 0.12, 0) + 0.07 * noise2D("torch2", f * 0.5, 1);
  const torchX = 540;
  const torchY = 820;

  const drops = Array.from({ length: DROPS }, (_, i) => {
    const speed = 38 + 18 * (noise2D("rain-s", i, 0) + 1);
    const x = 100 + ((noise2D("rain-x", i, 0) + 1) / 2) * 780 + noise3D("rain-wind", i * 0.1, f * 0.02, 0) * 30;
    const y = 430 + ((((noise2D("rain-y", i, 0) + 1) / 2) * 1016 + f * speed) % 1016); // stays inside y 430–1480
    return <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 34} stroke="#9CC9FF" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />;
  });

  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const age = (f + i * 7) % 45;
    const ang = -Math.PI / 2 + noise2D("spark-a", i, Math.floor((f + i * 7) / 45)) * 1.3;
    const v = 7 + 4 * (noise2D("spark-v", i, 0) + 1);
    const x = torchX + Math.cos(ang) * v * age;
    const y = torchY - 60 + Math.sin(ang) * v * age + 0.18 * age * age;
    const o = Math.max(0, 1 - age / 45);
    return <circle key={i} cx={x} cy={y} r={5 * o + 1} fill="#FACC15" opacity={o} />;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0D12" }}>
      <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}>
        <svg width={1080} height={1920}>
          <defs>
            <radialGradient id="glow">
              <stop offset="0%" stopColor="#FFB347" stopOpacity={0.9 * flick} />
              <stop offset="100%" stopColor="#FFB347" stopOpacity={0} />
            </radialGradient>
          </defs>
          <rect x={60} y={430} width={960} height={1050} fill="#1A1F2B" />
          {Array.from({ length: 9 }, (_, r) => (
            <line key={r} x1={60} x2={1020} y1={430 + r * 120} y2={430 + r * 120} stroke="#252B3A" strokeWidth={4} />
          ))}
          <circle cx={torchX} cy={torchY} r={360 * flick} fill="url(#glow)" />
          <rect x={torchX - 14} y={torchY - 20} width={28} height={120} rx={6} fill="#5B3A1E" />
          <ellipse cx={torchX} cy={torchY - 40} rx={26 * flick} ry={48 * flick} fill="#FF8A1F" />
          {sparks}
          {drops}
          {f >= IMPACT && f < IMPACT + 18 ? (
            <circle cx={540} cy={1180} r={40 + (f - IMPACT) * 10} fill="none" stroke="#F4F4F6" strokeWidth={6} opacity={1 - (f - IMPACT) / 18} />
          ) : null}
        </svg>
      </AbsoluteFill>
      <Label title="@remotion/noise" sub="rain · torch flicker · sparks · impact tremor" />
    </AbsoluteFill>
  );
};
