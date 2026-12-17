import React, { useMemo, useEffect } from "react";
import { paint } from "../stickman/NightMaterials";
export const navy = "#12203a",
  gold = "#ffc35b",
  aqua = "#48e8db",
  red = "#fd5364",
  white = "#fff7dc";
export type XYZ = [number, number, number];
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const lin = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));
export function q(t: number, a: number, b: number) {
  const v = lin(t, a, b);
  return v * v * (3 - 2 * v);
}
export function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  r = 0,
) {
  return (
    <mesh position={[x, y, z]} rotation-z={r}>
      <boxGeometry args={[w, h, d]} />
      <meshPhongMaterial color={color} />
    </mesh>
  );
}
export function ball(at: XYZ, size: XYZ, color: string) {
  return (
    <mesh position={at} scale={size}>
      <sphereGeometry args={[1, 24, 14]} />
      <meshPhongMaterial color={color} />
    </mesh>
  );
}
function Digits({ value }: { value: string }) {
  const tex = useMemo(
    () =>
      paint(720, 280, (ctx) => {
        ctx.fillStyle = "#071327";
        ctx.fillRect(0, 0, 720, 280);
        ctx.fillStyle = "#63fff6";
        ctx.font = "900 246px monospace";
        ctx.textAlign = "center";
        ctx.shadowBlur = 19;
        ctx.shadowColor = "#009eff";
        ctx.fillText(value, 360, 219);
      }),
    [value],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position-z={0.11}>
      <planeGeometry args={[0.62, 0.24]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}
export function Clock({ value, t }: { value: string; t: number }) {
  return (
    <group rotation-z={Math.sin(t * 74) * 0.055 * (1 - q(t, 0.5, 1.6))}>
      {box(0, 0, 0, 0.69, 0.31, 0.21, navy)}
      {box(0, 0.171, 0, 0.25, 0.042, 0.13, gold)}
      <Digits value={value} />
      {[-1, 1].map((s) => (
        <group key={s}>
          {box(0.238 * s, -0.179, 0, 0.084, 0.05, 0.14, navy)}
        </group>
      ))}
    </group>
  );
}
export function Phone({ t }: { t: number }) {
  return (
    <group>
      {box(0, 0, 0, 0.19, 0.343, 0.034, navy)}
      {box(0, 0, 0.018, 0.167, 0.31, 0.005, "#60beff")}
      {seq(3).map((i) => (
        <group key={i} position-y={(((t * 1.6 + i + 60) % 3) - 1.5) * 0.082}>
          {box(0.022, 0, 0.024, 0.094, 0.042, 0.008, i % 2 ? white : "#c3edff")}
          {ball([-0.05, 0, 0.03], [0.021, 0.021, 0.007], i === 1 ? gold : red)}
        </group>
      ))}
      {box(0, 0.138, 0.03, 0.06, 0.011, 0.005, navy)}
      <pointLight
        position={[0, 0.02, -0.08]}
        color="#3baeff"
        intensity={0.22}
        distance={0.9}
      />
    </group>
  );
}
export function Shoe() {
  return (
    <group>
      {ball([0, 0.08, 0], [0.213, 0.088, 0.102], aqua)}
      {box(-0.104, 0.138, 0, 0.16, 0.11, 0.18, "#067497")}
      {ball([0, 0.032, 0], [0.227, 0.032, 0.109], white)}
      {box(0.01, 0.092, 0.099, 0.148, 0.025, 0.009, navy, 0.25)}
      {[0, 1, 2].map((i) => (
        <group key={i}>
          {box(
            0.008 + i * 0.041,
            0.172 - i * 0.009,
            0,
            0.017,
            0.014,
            0.13,
            white,
          )}
        </group>
      ))}
    </group>
  );
}
export function Room({ hero }: { hero: boolean }) {
  const tone = hero ? "#23698b" : "#77446c";
  return (
    <>
      {box(0, 1.24, -1.12, 5.5, 3.4, 0.1, tone)}
      {box(0, -0.09, 0, 5.5, 0.18, 2.6, "#775340")}
      {seq(11).map((i) => (
        <group key={i}>
          {box(i * 0.51 - 2.55, 0.001, 0, 0.015, 0.006, 2.5, "#48384a")}
        </group>
      ))}
      {box(-0.31, 1.94, -1, 1.89, 1.45, 0.1, navy)}
      {box(-0.31, 1.94, -0.93, 1.76, 1.32, 0.04, hero ? "#ffbc75" : "#828ddd")}
      {ball([-0.74, 1.85, -0.88], [0.24, 0.24, 0.026], white)}
      {seq(10).map((i) => (
        <group key={i}>
          {box(
            -1.105 + i * 0.176,
            1.29,
            -0.85,
            0.17,
            0.44 + 0.27 * Math.sin(i * 7),
            0.07,
            "#405181",
          )}
        </group>
      ))}
      {box(-0.31, 1.94, -0.789, 0.044, 1.4, 0.042, navy)}
      {box(-0.31, 2, -0.789, 1.8, 0.042, 0.042, navy)}
      {box(-0.25, 0.32, -0.02, 2.35, 0.32, 1.16, navy)}
      {box(-0.25, 0.55, -0.02, 2.32, 0.18, 1.13, "#ece0d8")}
      {box(-1.415, 0.68, 0, 0.08, 0.98, 1.14, "#442d40")}
      {ball([-1.04, 0.684, -0.09], [0.36, 0.102, 0.41], white)}
      {box(-1.84, 0.39, 0, 0.74, 0.78, 0.7, "#975e42")}
      {box(-1.84, 0.575, 0.36, 0.66, 0.292, 0.03, "#df9362")}
      {box(-1.84, 0.57, 0.39, 0.168, 0.032, 0.04, gold)}
      {box(1.66, 1.12, -0.45, 1.12, 2.24, 0.86, navy)}
      {[-1, 1].map((s) => (
        <group key={s}>
          {box(1.66 + 0.264 * s, 1.12, 0.01, 0.5, 2.13, 0.05, "#99654b")}
          {box(1.66 + 0.074 * s, 1.12, 0.06, 0.038, 0.22, 0.08, gold)}
        </group>
      ))}
      {!hero && (
        <>
          {box(1.66, 1.06, 0.145, 0.34, 0.069, 0.081, navy)}
          {box(1.66, 0.962, 0.2, 0.141, 0.14, 0.072, gold)}
          {[0, 1].map((i) => (
            <group key={i} position={[1.59 + i * 0.135, 0.22 + 0.44 * i, 0.38]}>
              {box(0, 0, 0, 0.88, 0.44, 0.55, "#d68b49")}
              {box(0, 0, 0.28, 0.12, 0.437, 0.012, "#f7c780")}
            </group>
          ))}
        </>
      )}
    </>
  );
}
