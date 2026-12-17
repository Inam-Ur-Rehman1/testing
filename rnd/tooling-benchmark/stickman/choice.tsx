import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { caseShape, faceShape, heart } from "./Habits";
import { NightActor } from "./NightActor";
import { NightStreet } from "./NightAlley";
import { glowMap } from "./NightMaterials";
import { choiceCamera, choiceFrames, choicePose, contrastLooks, type Role } from "./contrast";

const roles: Role[] = ["hero", "rival"];

function Handset({ motion }: { motion: ReturnType<typeof choicePose> }) {
  const { phone, rotation, focus, scroll, rise, size, badge } = motion;
  const locked = focus > 0.5;
  const color = locked ? "#43edff" : scroll > 0.5 ? "#ff3457" : "#dfecff";
  return <>
    <group position={phone} rotation={rotation}>
      <mesh geometry={caseShape}><meshBasicMaterial color={color} /></mesh>
      {[-1, 1].map(side => <mesh key={side} geometry={faceShape} position-z={side * 0.017}>
        <meshBasicMaterial color="#13132c" />
      </mesh>)}
      <group position-z={-0.026} rotation-z={Math.PI}>
        <mesh position-y={0.023}>
          <torusGeometry args={[0.028, 0.008, 8, 24]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <mesh position-y={-0.014}>
          <boxGeometry args={[0.09, 0.065, 0.006]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
      <mesh position-z={0.026} scale={1.17}>
        <shapeGeometry args={[heart]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {[-0.045, 0].map(x => <mesh key={x} position={[x, 0.111, 0.026]}>
        <circleGeometry args={[0.015, 20]} />
        <meshBasicMaterial color="#91a5c1" />
      </mesh>)}
    </group>
    {size > 0 && <group position={badge}
      scale={size} rotation-z={0.22 * rise}>
      <mesh>
        <circleGeometry args={[0.067, 32]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position-z={0.004}>
        <shapeGeometry args={[heart]} />
        <meshBasicMaterial color="#fffaf3" />
      </mesh>
    </group>}
  </>;
}

function NightChoice() {
  const frame = useCurrentFrame();
  const { fov, x, y, z, tilt } = choiceCamera;
  return <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }}
      camera={{ fov, near: 0.05, far: 42, position: [x, y, z], rotation: [tilt, 0, 0] }}>
      <NightStreet frame={frame} />
      {roles.map(role => {
        const motion = choicePose(frame, role);
        const { pose } = motion;
        return <group key={role} position-x={motion.x} rotation-y={motion.yaw}>
          {[pose.left, pose.right].map(({ ankle }, i) =>
            <mesh key={i} position={[ankle.x, 0.003, ankle.z + 0.047]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[0.36, 0.51]} />
              <meshBasicMaterial color="#010411" map={glowMap()} transparent opacity={0.94} depthWrite={false} />
            </mesh>)}
          <NightActor look="contrast" pose={pose} role={role} hands="fist" seconds={frame / 60} />
          <Handset motion={motion} />
        </group>;
      })}
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#05091ef2, #05091ee0 15%, transparent 30%, transparent 76%, #030a1a80)" }}>
      {roles.map(role => {
        const color = contrastLooks[role].band;
        return <div key={role} style={{ position: "absolute", top: 234, width: 330,
          left: role === "hero" ? 145 : 505, textAlign: "center", color: "#fffafb",
          fontFamily: sans, fontWeight: 800, fontSize: 63, letterSpacing: 2, lineHeight: "96px",
          textShadow: "0 0 22px " + color }}>
          {role === "hero" ? "FOCUS" : "SCROLL"}
          <div style={{ width: 195, height: 7, background: color, margin: "0 auto", boxShadow: "0 0 14px " + color }} />
        </div>;
      })}
    </AbsoluteFill>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightChoice" width={1080} height={1920} fps={60}
    durationInFrames={choiceFrames} component={NightChoice} />;
}
registerRoot(Root);
