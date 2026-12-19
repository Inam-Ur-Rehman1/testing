import React from "react";
import { Quaternion, Vector3 } from "three";

// (c) Round shield prop for the hero: a dished teal disc with an amber rim, a riveted boss and an inner grip bar.
// Attach it in actor-local space at the forearm: `hand` = the solved hand position, `elbow` = the solved elbow, so the
// shield's face points along the forearm's outward normal and it never floats or pops between poses. `flash` (0..1)
// brightens the rim on a block impact.

const up = new Vector3(0, 1, 0);

export function RoundShield({ hand, elbow, out, radius = 0.21, color = "#007b9e", rim = "#ffc856", flash = 0 }: {
  hand: Vector3; elbow: Vector3; out: Vector3; radius?: number; color?: string; rim?: string; flash?: number;
}) {
  // centre: two thirds down the forearm, pushed out of the arm by half the shield thickness
  const centre = elbow.clone().lerp(hand, 0.62).addScaledVector(out.clone().normalize(), 0.045);
  const q = new Quaternion().setFromUnitVectors(up, out.clone().normalize());
  return <group position={centre} quaternion={q}>
    <mesh>
      <cylinderGeometry args={[radius, radius * 0.96, 0.03, 48]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.25} />
    </mesh>
    <mesh rotation-x={Math.PI / 2}>
      <torusGeometry args={[radius, 0.016, 12, 64]} />
      <meshStandardMaterial color={rim} metalness={0.8} roughness={0.25} emissive={rim} emissiveIntensity={0.15 + 0.9 * flash} />
    </mesh>
    <mesh position-y={0.02} scale={[1, 0.45, 1]}>
      <sphereGeometry args={[radius * 0.28, 24, 16]} />
      <meshStandardMaterial color="#e9edf2" metalness={0.85} roughness={0.2} />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return <mesh key={i} position={[Math.cos(a) * radius * 0.8, 0.018, Math.sin(a) * radius * 0.8]}>
        <sphereGeometry args={[0.009, 8, 6]} /><meshStandardMaterial color={rim} metalness={0.8} roughness={0.3} />
      </mesh>;
    })}
    <mesh position-y={-0.03}><boxGeometry args={[radius * 0.9, 0.02, 0.03]} /><meshStandardMaterial color="#3a2a1e" roughness={0.9} /></mesh>
  </group>;
}
