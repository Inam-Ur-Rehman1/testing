import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Label } from "./Label";

// @remotion/three R&D benchmark (WebGL through SwiftShader on CI): a lit, shadowed spinning blade over a floor,
// a gold block and a slow camera dolly — depth, lighting and a mechanical prop. Rotation comes from the frame only.
const TEETH = 12;

const Blade: React.FC<{ angle: number }> = ({ angle }) => (
  <group position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, angle]}>
    <mesh castShadow>
      <cylinderGeometry args={[1.1, 1.1, 0.12, 48]} />
      <meshStandardMaterial color="#B8C2D0" metalness={0.85} roughness={0.25} />
    </mesh>
    {Array.from({ length: TEETH }, (_, i) => {
      const a = (i / TEETH) * Math.PI * 2;
      return (
        <mesh key={i} castShadow position={[Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2]} rotation={[0, -a, 0]}>
          <boxGeometry args={[0.3, 0.1, 0.16]} />
          <meshStandardMaterial color="#EF4444" metalness={0.6} roughness={0.35} />
        </mesh>
      );
    })}
  </group>
);

// Frame-driven dolly: the camera is placed on every render, so any frame renders the same on its own.
const Dolly: React.FC<{ z: number }> = ({ z }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(0, 3.2, z);
  camera.lookAt(0, 1.1, 0);
  camera.updateMatrixWorld();
  return null;
};

export const ThreeBench: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const angle = (f / fps) * Math.PI * 2 * 1.5; // 1.5 turns / s
  const camZ = 10 - (f / 179) * 1.6;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0D12" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 45, position: [0, 3.2, camZ] }}>
        <Dolly z={camZ} />
        <color attach="background" args={["#0B0D12"]} />
        <ambientLight intensity={0.35} />
        <directionalLight castShadow position={[3, 6, 4]} intensity={2.2} shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2, 1.5, 2]} intensity={6} color="#38BDF8" />
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#1A1F2B" roughness={0.9} />
        </mesh>
        <Blade angle={angle} />
        <mesh castShadow position={[1.1, 0.45, -1.4]}>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshStandardMaterial color="#FACC15" roughness={0.5} />
        </mesh>
      </ThreeCanvas>
      <Label title="@remotion/three" sub="R&D only · WebGL (SwiftShader) depth + light + shadow" />
    </AbsoluteFill>
  );
};
