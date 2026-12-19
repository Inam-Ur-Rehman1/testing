import React, { useEffect, useState } from "react";
import { paint, sequence } from "../stickman/NightMaterials";
import { brickDrop, dustPuff, thrown, type BrickSlot, type Throw } from "./physics";

// (b) Modular stone-brick wall builder: bricks drop in row by row (wallPlan), land with a squash + small rebound, and
// each touchdown kicks a dust puff. Rows can carry a painted label (SLEEP / FOCUS / DEEP WORK) that appears on the
// row's face as its last brick seats. Every brick keeps its seat once landed; nothing un-builds.
// A thrown distraction block (ThrownBlock) bounces off the wall face harmlessly and stays where it comes to rest.

export const BRICK = { w: 0.3, h: 0.14, d: 0.2, gap: 0.012 };
const STONE = ["#8d8a84", "#9a958c", "#7f7c77", "#a29c91", "#878479"];

function Brick({ slot, t, seed }: { slot: BrickSlot; t: number; seed: number }) {
  const d = brickDrop(t, slot.start);
  const r = sequence(seed);
  const tone = STONE[Math.floor(r() * STONE.length)];
  const tilt = (r() - 0.5) * 0.02;
  const puff = dustPuff(d.snap);
  return <group position={[slot.x, slot.y + d.lift, 0]}>
    {d.alpha > 0 && (
      <mesh rotation-z={tilt} scale={[1 + d.squash * 0.5, 1 - d.squash, 1 + d.squash * 0.3]}>
        <boxGeometry args={[slot.w, BRICK.h, BRICK.d]} />
        <meshStandardMaterial color={tone} roughness={0.95} transparent={d.alpha < 1} opacity={d.alpha} />
      </mesh>
    )}
    {/* dust: a flat ring on the seat plus a soft rising cloud at each end of the brick */}
    {puff.opacity > 0 && <group position-y={-BRICK.h / 2 - d.lift}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, BRICK.d * 0.35]} scale={[1.6, 1, 1]}>
        <ringGeometry args={[puff.radius * 0.6, puff.radius, 32]} />
        <meshBasicMaterial color="#d8cfbf" transparent opacity={puff.opacity * 0.6} depthWrite={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (slot.w / 2 + puff.radius * 0.35), 0.03 + puff.rise, BRICK.d * 0.4]} scale={0.6 + puff.radius * 1.6}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshBasicMaterial color="#e4dccd" transparent opacity={puff.opacity * 0.55} depthWrite={false} />
        </mesh>
      ))}
    </group>}
  </group>;
}

function RowLabel({ text, y, width, show }: { text: string; y: number; width: number; show: number }) {
  const [map] = useState(() => paint(1024, 128, (ctx) => {
    ctx.fillStyle = "#fff4d8";
    ctx.font = "900 92px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#ffb84a";
    ctx.shadowBlur = 18;
    ctx.fillText(text, 512, 68);
  }));
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={[0, y, BRICK.d / 2 + 0.004]}>
    <planeGeometry args={[BRICK.h * 0.78 * 8, BRICK.h * 0.78]} />
    <meshBasicMaterial map={map} transparent opacity={show} depthWrite={false} toneMapped={false} />
  </mesh>;
}

export function BrickWall({ plan, t, labels = [], x = 0, y = 0, z = 0 }: {
  plan: BrickSlot[]; t: number; labels?: { row: number; text: string }[]; x?: number; y?: number; z?: number;
}) {
  const width = Math.max(...plan.map((s) => s.x + s.w / 2)) - Math.min(...plan.map((s) => s.x - s.w / 2));
  return <group position={[x, y, z]}>
    {plan.map((slot, i) => <Brick key={i} slot={slot} t={t} seed={101 + i * 17} />)}
    {labels.map(({ row, text }) => {
      const last = plan.filter((s) => s.row === row).slice(-1)[0];
      if (!last) return null;
      const seated = brickDrop(t, last.start).snap;
      return <RowLabel key={row} text={text} y={last.y} width={width} show={Math.min(1, Math.max(0, seated / 0.25))} />;
    })}
  </group>;
}

// Top of the wall (scene metres above its base) once the given rows are built.
export const wallTop = (rows: number) => rows * (BRICK.h + BRICK.gap);

// A lightweight foam "distraction" block with a label (e.g. PHONE). Held, then thrown; bounces off the barrier and rests.
export function ThrownBlock({ t, th, floor, barrier, held, label, color = "#ff5a6e", z = 0.15 }: {
  t: number; th: Throw; floor: number; barrier: Parameters<typeof thrown>[3]; held?: { x: number; y: number }; label?: string; color?: string; z?: number;
}) {
  const s = t < th.t0 && held ? { p: held, angle: 0 } : thrown(t, th, floor, barrier, { half: 0.05 });
  const [map] = useState(() => label ? paint(256, 128, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 68);
  }) : null);
  useEffect(() => () => map?.dispose(), [map]);
  return <group position={[s.p.x, s.p.y, z]} rotation-z={s.angle}>
    <mesh><boxGeometry args={[0.1, 0.1, 0.1]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh>
    {map && <mesh position-z={0.051}><planeGeometry args={[0.1, 0.05]} /><meshBasicMaterial map={map} transparent toneMapped={false} /></mesh>}
  </group>;
}
