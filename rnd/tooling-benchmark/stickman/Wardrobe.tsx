import React from "react";
import { Vector2 } from "three";
import { ChestPatch, gold } from "./CoachFlow";
import type { Pose } from "./rig";

export const cloth = (hero: boolean) => (hero ? "#007b9e" : "#ce394c");
const ink = "#092442",
  cream = "#fff6da";
type XYZ = [number, number, number];
function Oval({ at, size, color }: { at: XYZ; size: XYZ; color: string }) {
  return (
    <mesh position={at} scale={size}>
      <sphereGeometry args={[1, 24, 14]} />
      <meshStandardMaterial color={color} roughness={0.76} />
    </mesh>
  );
}
function Ring({
  y,
  r,
  t,
  color,
}: {
  y: number;
  r: number;
  t: number;
  color: string;
}) {
  return (
    <mesh position-y={y} rotation-x={Math.PI / 2}>
      <torusGeometry args={[r, t, 10, 40]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
// Local y follows the solved spine, including the deepest fold of the reset.
const profile = [
  [0, 0.022],
  [0.114, 0.022],
  [0.124, 0.057],
  [0.116, 0.14],
  [0.131, 0.31],
  [0.139, 0.397],
  [0.115, 0.452],
  [0.064, 0.476],
  [0, 0.476],
].map(([r, y]) => new Vector2(r, y));
export function Top({ pose, hero }: { pose: Pose; hero: boolean }) {
  const trim = hero ? ink : "#631d3b";
  return (
    <group position={pose.hip} rotation-x={pose.lean}>
      <group scale-z={0.76}>
        <mesh>
          <latheGeometry args={[profile, 48]} />
          <meshStandardMaterial color={cloth(hero)} roughness={0.84} />
        </mesh>
        <Ring y={0.045} r={0.114} t={0.014} color={trim} />
        <Ring y={0.058} r={0.122} t={0.004} color={hero ? gold : "#ff9980"} />
        {!hero &&
          [0, 1, 2, 3].map((i) => (
            <Ring
              key={i}
              y={0.456 + i * 0.009}
              r={0.089 - i * 0.005}
              t={0.008}
              color={i % 2 ? trim : "#ff8068"}
            />
          ))}
      </group>
      {hero ? (
        <>
          <Oval
            at={[0, 0.418, -0.078]}
            size={[0.157, 0.09, 0.09]}
            color={ink}
          />
          <group
            position={[0, 0.456, -0.026]}
            rotation-x={-0.28}
            scale-z={0.76}
          >
            <Ring y={0} r={0.106} t={0.026} color={ink} />
          </group>
          <Oval
            at={[0, 0.135, 0.068]}
            size={[0.098, 0.06, 0.034]}
            color="#065675"
          />
          <ChestPatch />
          {[-1, 1].map((s) => (
            <group
              key={s}
              position={[s * 0.083, 0.368, 0.083]}
              rotation-z={s * 0.094}
            >
              <Oval at={[0, 0, 0]} size={[0.005, 0.072, 0.005]} color={cream} />
              <Oval
                at={[0, -0.067, 0]}
                size={[0.008, 0.014, 0.008]}
                color={gold}
              />
            </group>
          ))}
        </>
      ) : (
        <group scale-z={0.76}>
          {[0, 1, 2].map((i) => (
            <Ring
              key={i}
              y={0.26 + 0.024 * i}
              r={0.129 + i * 0.0015}
              t={0.006}
              color={i === 1 ? cream : trim}
            />
          ))}
        </group>
      )}
    </group>
  );
}
export function Trainer({ hero }: { hero: boolean }) {
  return (
    <>
      <Oval
        at={[0, -0.003, 0.047]}
        size={[0.059, 0.056, 0.124]}
        color={hero ? ink : "#531732"}
      />
      <Oval
        at={[0, -0.044, 0.047]}
        size={[0.061, 0.019, 0.125]}
        color={hero ? cream : "#ff9c83"}
      />
      <Oval
        at={[0, 0.003, 0.087]}
        size={[0.06, 0.021, 0.059]}
        color={hero ? gold : "#fb5367"}
      />
    </>
  );
}
