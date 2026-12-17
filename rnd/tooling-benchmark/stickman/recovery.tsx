import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
import { NightActor } from "./NightActor";
import { NightStreet } from "./NightAlley";
import { amber, cyan, glowMap, pink, sequence } from "./NightMaterials";
import { catchPhase, collapseReset, pushPhase, resetFov, resetFrames, resetStudy, resetYaw } from "./reset";

type Study = ReturnType<typeof resetStudy>;

function Follow({ camera: { x, y, z, tilt } }: Pick<Study, "camera">) {
  const camera = useThree(state => state.camera);
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.rotation.set(tilt, 0, 0);
    camera.updateMatrixWorld();
  }, [camera, x, y, z, tilt]);
  return null;
}

function Ripple({ age, tint }: { age: number; tint: string }) {
  if (age < 0 || age >= 1) return null;
  const random = sequence(719);
  const points = new Float32Array(36 * 3);
  for (let i = 0; i < points.length; i += 3) {
    const a = random() * Math.PI * 2;
    const r = 0.042 + (0.082 + 0.189 * random()) * age;
    const time = Math.min(1, age * (1.37 + random()));
    points.set([Math.sin(a) * r, 4 * time * (1 - time) * (0.036 + 0.118 * random()), Math.cos(a) * r], i);
  }
  return <>
    <mesh rotation-x={-Math.PI / 2} scale={0.049 + age * (0.41 - 0.13 * age)}>
      <ringGeometry args={[0.939, 1, 64]} />
      <meshBasicMaterial color={tint} toneMapped={false} transparent opacity={(1 - age) ** 2} depthWrite={false} />
    </mesh>
    <points>
      <bufferGeometry key={age}>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial color={tint} size={0.011} transparent opacity={1 - age} depthWrite={false} />
    </points>
  </>;
}

function Shadow({ w, h, opacity }: { w: number; h: number; opacity: number }) {
  return <mesh rotation-x={-Math.PI / 2}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial color="#010411" map={glowMap()} transparent opacity={opacity} depthWrite={false} />
  </mesh>;
}

const contact = collapseReset(catchPhase).pose;
const anchors = [contact.left.hand, contact.right.hand];

function Footing({ motion }: { motion: Study }) {
  const { pose, phase, down } = motion;
  return <>{[pose.left, pose.right].map(({ ankle, hand }, i) => <group key={i}>
    <group position={[ankle.x, 0.003, ankle.z + 0.047]}>
      <Shadow w={0.36} h={0.51} opacity={0.94} />
    </group>
    <group position={[hand.x, 0.004, hand.z]}>
      <Shadow w={0.21} h={0.21} opacity={0.96 * down ** 8} />
    </group>
    <group position={[anchors[i].x, 0.004, anchors[i].z]}>
      <Ripple age={(phase - catchPhase) * 7} tint={cyan} />
      <Ripple age={(phase - pushPhase) * 7} tint={amber} />
    </group>
  </group>)}</>;
}

function Reset() {
  const frame = useCurrentFrame();
  const motion = resetStudy(frame);
  const { pose, camera, cue, punch } = motion;
  const words = cue.split(" ");
  const accent = cue === "GET BACK UP" ? amber : cue === "BREATHE" ? cyan : pink;
  return <AbsoluteFill style={{ background: "#0c1a35" }}>
    <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }}
      camera={{ fov: resetFov, near: 0.05, far: 42 }}>
      <Follow camera={camera} />
      <NightStreet frame={frame} />
      <group rotation-y={resetYaw}>
        <Footing motion={motion} />
        <NightActor role="hero" pose={pose} hands="fist" seconds={frame * Math.PI / 180} />
      </group>
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "linear-gradient(#020519f2, #050b24bd 17%, transparent 32%, transparent 76%, #030618c7)" }} />
    <div style={{ position: "absolute", left: 105, top: 231, width: 770, textAlign: "center",
      font: `900 86px/108px "${sans}"`, letterSpacing: 1, whiteSpace: "nowrap", color: "#effaff",
      transform: `scale(${1 + 0.044 * punch})`, textShadow: "0 3px 14px #010415" }}>
      {words.slice(0, -1).join(" ")}{words.length > 1 && " "}
      <span style={{ color: accent, textShadow: `0 0 22px ${accent}55` }}>{words[words.length - 1]}</span>
    </div>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="NightReset" component={Reset} width={1080} height={1920} fps={60} durationInFrames={resetFrames} />;
}
registerRoot(Root);
