import React, { useEffect, useMemo, useState } from "react";
import { CatmullRomCurve3, Matrix4, Quaternion, TubeGeometry, Vector3 } from "three";
import { solve, type Pose } from "./rig";
import { makeCrest } from "./CoachFlow";

// Reusable clothing layer for NightActor (owner directive, Dec 17 2026, 5:14 PM PKT).
// Every panel follows the solved rig chain (hip → chest, shoulder → elbow → forearm),
// so sleeves bend with the elbow and never clip during crateLift, stairClimb,
// pushPull, digCycle or collapseReset. Render it in the same group as the actor.
//   hoodie  — hero: fitted hoodie, hood + drawstrings, kangaroo pocket, CF chest crest
//   sweater — foil: ribbed crew-neck sweater, no logo
export type GarmentKind = "hoodie" | "sweater";

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

function Tube({ points, r, color, rough = 0.78 }: { points: Vector3[]; r: number; color: string; rough?: number }) {
  const geo = useMemo(() => new TubeGeometry(new CatmullRomCurve3(points), 20, r, 14, false), [points, r]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}

function Ring({ at, axis, r, tube, color }: { at: Vector3; axis: Vector3; r: number; tube: number; color: string }) {
  const quat = new Quaternion().setFromUnitVectors(v(0, 0, 1), axis.clone().normalize());
  return (
    <mesh position={at} quaternion={quat}>
      <torusGeometry args={[r, tube, 10, 28]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

function Ball({ at, s, color }: { at: Vector3; s: [number, number, number]; color: string }) {
  return (
    <mesh position={at} scale={s}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

function Crest({ at, basis }: { at: Vector3; basis: Quaternion }) {
  const [map] = useState(makeCrest);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={at} quaternion={basis}>
      <planeGeometry args={[0.105, 0.063]} />
      <meshBasicMaterial map={map} alphaTest={0.5} toneMapped={false} />
    </mesh>
  );
}

export function Garment({ pose, kind, color, trim }: { pose: Pose; kind: GarmentKind; color: string; trim: string }) {
  const { hip, chest, sides } = solve(pose);
  const up = v(0, Math.cos(pose.lean), Math.sin(pose.lean));
  const fwd = v(0, -Math.sin(pose.lean), Math.cos(pose.lean));
  const right = new Vector3().crossVectors(up, fwd);
  const basis = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, fwd));
  const at = (base: Vector3, u: number, f: number) => base.clone().addScaledVector(up, u).addScaledVector(fwd, f);
  const hoodie = kind === "hoodie";
  const body = hoodie ? 0.079 : 0.074;
  const torso = [at(hip, -0.05, 0), at(hip, 0.2, 0.006), at(chest, -0.02, 0)];
  return (
    <group>
      <Tube points={torso} r={body} color={color} />
      <Ball at={at(chest, -0.025, 0)} s={[body * 1.25, body * 0.8, body * 0.95]} color={color} />
      {sides.map(({ arm }, i) => {
        const elbow = arm.joint;
        const cuffAt = elbow.clone().lerp(arm.end, 0.74);
        const sleeve = [arm.root.clone(), arm.root.clone().lerp(elbow, 0.5), elbow.clone(), elbow.clone().lerp(arm.end, 0.4), cuffAt];
        return (
          <group key={i}>
            <Ball at={arm.root} s={[0.05, 0.048, 0.05]} color={color} />
            <Tube points={sleeve} r={0.04} color={color} />
            <Ring at={cuffAt} axis={arm.end.clone().sub(elbow)} r={0.04} tube={0.011} color={trim} />
          </group>
        );
      })}
      {/* waistband */}
      <Ring at={at(hip, -0.045, 0)} axis={up} r={body} tube={0.013} color={trim} />
      {!hoodie && <Ring at={at(hip, -0.015, 0)} axis={up} r={body + 0.002} tube={0.007} color={trim} />}
      {hoodie ? (
        <group>
          {/* hood folded behind the neck, collar ring and two drawstrings */}
          <Ball at={at(chest, 0.07, -0.075)} s={[0.1, 0.085, 0.06]} color={color} />
          <Ring at={at(chest, 0.045, 0.004)} axis={up} r={0.062} tube={0.022} color={color} />
          {[-1, 1].map((s) => (
            <Tube key={s} points={[at(chest, 0.03, 0.07).addScaledVector(right, s * 0.025), at(chest, -0.07, 0.083).addScaledVector(right, s * 0.03)]} r={0.006} color={trim} rough={0.4} />
          ))}
          {/* kangaroo pocket */}
          <mesh position={at(hip, 0.13, body + 0.002)} quaternion={basis}>
            <boxGeometry args={[0.13, 0.065, 0.012]} />
            <meshStandardMaterial color={trim} roughness={0.7} transparent opacity={0.55} />
          </mesh>
          <Crest at={at(chest, -0.105, body + 0.012)} basis={basis} />
        </group>
      ) : (
        <Ring at={at(chest, 0.04, 0.004)} axis={up} r={0.058} tube={0.017} color={trim} />
      )}
    </group>
  );
}
