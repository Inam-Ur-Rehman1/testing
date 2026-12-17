import React, { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

const navy = "#06192e";
export const gold = "#ffc849";

// Original letterforms. The C curves into the F, whose two cut bars recur
// on both wrists. Rasterize once per actor so no font or network can change it.
function makeCrest() {
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  canvas.height = 528;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(4, 4);
  const fill = (d: string, color: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };
  fill("M0 0 H220 L201 105 L170 132 H50 L19 105 Z", gold);
  fill("M7 0 H213 L195 102 L167 125 H53 L25 102 Z", navy);
  fill("M126 17 L110 39 H86 C58 39 47 78 75 78 H99 L88 101 H72 C12 101 30 17 88 17 Z", "#f4fbff");
  fill("M136 17 H198 L181 39 H144 L139 51 H175 L160 72 H131 L118 104 H94 L117 44 Z", gold);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function CoachFlowCrest({ radius, compact = false }: { radius: number; compact?: boolean }) {
  const [map] = useState(makeCrest);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh>
      <sphereGeometry args={compact
        ? [radius, 32, 16, Math.PI / 2 - 0.54, 1.08, 0.765, 0.499]
        : [radius, 32, 16, Math.PI / 2 - 0.65, 1.3, 0.752, 0.65]} />
      <meshBasicMaterial map={map} alphaTest={0.5} toneMapped={false} />
    </mesh>
  );
}

export function CoachFlowCuff({ color }: { color: string }) {
  return (
    <group rotation-z={-0.11}>
      <mesh>
        <cylinderGeometry args={[0.042, 0.042, 0.077, 24]} />
        <meshBasicMaterial color={navy} toneMapped={false} />
      </mesh>
      {[-1, 1].map((sign) => (
        <mesh key={sign} position-y={sign * 0.016}>
          <cylinderGeometry args={[0.044, 0.044, sign === 1 ? 0.016 : 0.026, 24, 1, true]} />
          <meshBasicMaterial color={sign === 1 ? gold : color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// Curved chest patch follows the front panel without projecting through the back.
export function ChestPatch() {
  const [map] = useState(makeCrest);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position-y={0.29} scale-z={0.76}>
    <cylinderGeometry args={[0.141, 0.132, 0.102, 32, 1, true, -0.65, 1.3]} />
    <meshBasicMaterial map={map} alphaTest={0.5} toneMapped={false} />
  </mesh>;
}
