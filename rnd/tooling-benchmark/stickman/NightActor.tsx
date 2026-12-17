import React, { useEffect, useMemo, useState } from "react";
import { CatmullRomCurve3, DoubleSide, Quaternion, TubeGeometry, Vector3 } from "three";
import { solve, type Pose } from "./rig";
import { contrastLooks, type Finish, type Role } from "./contrast";
import { CoachFlowCrest, CoachFlowCuff } from "./CoachFlow";
import { amber, cyan, Glow, paint, pink, Satin } from "./NightMaterials";

import { Top, Trainer, cloth } from "./Wardrobe";

type Point = [number, number, number];
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

// A continuous contour around each bent chain avoids separate ball joints.
function Curve({ points, width, ivory, color, finish }: {
  points: Vector3[]; width: number; ivory?: boolean; color?: string; finish?: Finish;
}) {
  const shape = useMemo(() => {
    const path = new CatmullRomCurve3(points);
    const tube = new TubeGeometry(path, 24, width, 12, false);
    if (!color) {
      const pos = tube.attributes.position;
      for (let i = 0; i <= 24; i++) {
        const center = path.getPointAt(i / 24);
        const scale = 1 - 0.23 * Math.sin(Math.PI * i / 24);
        for (let j = 0; j <= 12; j++) {
          const k = i * 13 + j;
          const p = new Vector3().fromBufferAttribute(pos, k).lerp(center, 1 - scale);
          pos.setXYZ(k, p.x, p.y, p.z);
        }
      }
    }
    return tube;
  }, [points, width, color]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <mesh geometry={shape}>
      {color ? <meshStandardMaterial color={color} roughness={0.43} /> : <Satin ivory={ivory} finish={finish} />}
    </mesh>
  );
}

function Round({ at, scale, ivory, finish }: { at: Vector3; scale: Point; ivory?: boolean; finish?: Finish }) {
  return <mesh position={at} scale={scale}>
    <sphereGeometry args={[1, 32, 24]} />
    <Satin ivory={ivory} finish={finish} />
  </mesh>;
}

function Initials() {
  const [map] = useState(() => paint(384, 192, (ctx) => {
    ctx.textAlign = "center";
    ctx.font = "italic 900 164px sans-serif";
    ctx.fillStyle = amber;
    ctx.fillText("CF", 192, 156);
  }));
  useEffect(() => () => map.dispose(), [map]);
  return <mesh>
    <sphereGeometry args={[0.196, 28, 8, Math.PI / 2 - 0.29, 0.58, 0.855, 0.319]} />
    <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
  </mesh>;
}

function Headband({ accent, sign, seconds, crest }: {
  accent: string; sign: number; seconds: number; crest: boolean;
}) {
  return <group rotation-z={sign * 0.075}>
    <mesh>
      <sphereGeometry args={[0.195, 64, 10, 0, Math.PI * 2, 0.85, 0.345]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.18} roughness={0.32} />
    </mesh>
    {crest ? <CoachFlowCrest radius={0.197} compact /> : <Initials />}
    <group position={[sign * 0.145, 0.089, -0.063]}>
      {[0, 1].map((i) => {
        const wave = Math.sin(seconds * 6 + i) * 0.018;
        const tip = v(sign * (0.128 - i * 0.045), -0.138 - 0.044 * i + wave, -0.074);
        const mid = v(sign * (0.07 - i * 0.016), -0.045 - i * 0.015 - wave, -0.06);
        return <group key={i}>
          <Curve points={[v(0, 0, 0), mid, tip]} width={0.013} color={accent} />
          <Curve points={[mid.clone().lerp(tip, 0.79), tip.clone()]} width={0.014} color={amber} />
        </group>;
      })}
      <mesh><sphereGeometry args={[0.029, 16, 12]} /><meshStandardMaterial color={accent} /></mesh>
    </group>
  </group>;
}

export function NightActor({ pose, role, seconds, hands = "open", look = "alley", clothing = false }: {
  clothing?: boolean; pose: Pose; role: Role; seconds: number; hands?: "open" | "fist"; look?: "alley" | "contrast";
}) {
  const ivory = role === "hero";
  const palette = look === "contrast" ? contrastLooks[role] : undefined;
  const accent = clothing && ivory ? "#fff6db" : palette?.band ?? (ivory ? cyan : pink);
  const { hip, head, chest, sides } = solve(pose);
  return <group>
    {clothing && <Top pose={pose} hero={ivory} />}
    <Curve points={[hip, chest, head]} width={0.033} ivory={ivory} finish={palette?.body} />
    <Round at={hip} scale={[0.042, 0.065, 0.037]} ivory={ivory} finish={palette?.body} />
    <group position={head} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, 0, "YXZ"]}>
      <Round at={v(0, 0, 0)} scale={[0.191, 0.195, 0.191]} finish={palette?.face} />
      {(!clothing || ivory) && <Headband sign={ivory ? -1 : 1} accent={accent} seconds={seconds} crest={clothing || !!palette} />}
      {[-1, 1].map((s) => (
        <group key={s} rotation-y={s * 0.323}>
          {clothing && <mesh position={[0,.041,.19]} rotation-z={s*(pose.browAngle ?? .18)}>
            <boxGeometry args={[.078,.011,.009]} />
            <meshBasicMaterial color={ivory?"#ffcb52":"#ff836e"} />
          </mesh>}
          <group position={[0, -0.013, 0.19]} scale-y={1 - (pose.blink ?? 0) * 0.91}>
            <mesh scale={[0.019, 0.05, 0.01]}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshBasicMaterial color={palette?.eye ?? (ivory ? "#49fbff" : "#ff49ae")} toneMapped={false} side={DoubleSide} />
            </mesh>
            <Glow at={[0, 0, 0.013]} color={accent} w={0.154} h={0.215} opacity={0.89} />
          </group>
        </group>
      ))}
    </group>
    {sides.map(({ arm, leg, footPitch, footYaw }, i) => {
      const sign = i ? -1 : 1;
      const tip = arm.end.clone().add(v(sign * 0.004, -0.073, 0.024));
      const thumb = arm.end.clone().add(v(-sign * 0.046, -0.042, 0.026));
      const path = [chest, arm.root.clone().lerp(arm.joint, 0.32), arm.joint, arm.end];
      if (hands === "open") path.push(arm.end.clone().add(v(sign * 0.009, -0.045, 0)), tip);
      // In a deep tuck the thighs travel up beside the torso. Route the
      // contour around the hem while leaving the knee and shoe targets fixed.
      const thigh = leg.root.clone().lerp(leg.joint, 0.43);
      if (clothing) {
        const fold = leg.joint.clone().sub(hip).applyAxisAngle(v(1, 0, 0), -pose.lean);
        const tuck = Math.min(1, Math.max(0, (fold.y - 0.04) / 0.24));
        thigh.lerp(hip.clone().add(v(sign * 0.19, -0.014, 0)), tuck * tuck * (3 - 2 * tuck));
      }
      return <group key={sign}>
        {clothing && <>
          <mesh position={arm.root}><sphereGeometry args={[.045, 16, 12]} /><meshStandardMaterial color={cloth(ivory)} /></mesh>
          <mesh position={arm.joint.clone().lerp(arm.end,.84)}
            quaternion={new Quaternion().setFromUnitVectors(v(0, 0, 1), arm.end.clone().sub(arm.joint).normalize())}>
            <ringGeometry args={[.024,.045,24]} />
            <meshStandardMaterial color={ivory?"#ffc849":"#731935"} side={DoubleSide} />
          </mesh>
          <Curve points={[arm.root, path[1], arm.joint, arm.joint.clone().lerp(arm.end,.78)]} width={.044} color={cloth(ivory)} />
          <Curve points={[arm.joint.clone().lerp(arm.end,.74), arm.joint.clone().lerp(arm.end,.84)]} width={.045} color={ivory?"#ffc849":"#731935"} />
        </>}
        <Curve points={path} width={0.027} ivory={ivory} finish={palette?.body} />
        <Curve points={[hip, thigh, leg.joint, leg.end]} width={0.034} ivory={ivory} finish={palette?.body} />
        {hands === "fist" ? (
          <group position={arm.end}
            quaternion={new Quaternion().setFromUnitVectors(v(0, 1, 0), arm.end.clone().sub(arm.joint).normalize())}>
            <Round at={v(0, 0, 0)} scale={[0.047, 0.053, 0.044]} ivory={ivory} finish={palette?.body} />
            <Round at={v(-sign * 0.034, -0.005, 0.01)} scale={[0.021, 0.031, 0.023]} ivory={ivory} finish={palette?.body} />
            {!clothing && <group position-y={-0.071} scale={0.78}><CoachFlowCuff color={accent} /></group>}
          </group>
        ) : <>
          <Round at={tip} scale={[0.026, 0.025, 0.026]} ivory={ivory} finish={palette?.body} />
          <Curve points={[arm.end, thumb]} width={0.016} ivory={ivory} finish={palette?.body} />
          <Round at={thumb} scale={[0.016, 0.019, 0.016]} ivory={ivory} finish={palette?.body} />
        </>}
        <group position={leg.end} rotation={[footPitch, footYaw, 0, "YXZ"]}>
          {clothing ? <Trainer hero={ivory} /> : <Round at={v(0, -0.001, 0.047)} scale={[0.059, 0.06, 0.125]} ivory={ivory} finish={palette?.body} />}
        </group>
      </group>;
    })}
  </group>;
}
