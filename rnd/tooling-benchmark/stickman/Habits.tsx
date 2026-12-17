import React from "react";
import { Shape } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { gold } from "./CoachFlow";
import type { StudyMotion } from "./study";

export const caseShape = new RoundedBoxGeometry(0.177, 0.316, 0.039, 3, 0.025);
export const faceShape = new RoundedBoxGeometry(0.158, 0.297, 0.012, 3, 0.016);
export const heart = new Shape();
heart.moveTo(0, -0.044);
heart.bezierCurveTo(-0.09, 0.012, -0.03, 0.07, 0, 0.027);
heart.bezierCurveTo(0.03, 0.07, 0.09, 0.012, 0, -0.044);

export function Book({ motion: { prop, flip, engaged } }: { motion: StudyMotion }) {
  // The book pivots about its spine. Lift the free edge of the turning leaf
  // above the page block, then lower it back into the opposite cover.
  const lift = Math.sin(flip * Math.PI);
  return (
    <group position={prop} rotation-x={0.32 + 0.19 * engaged}>
      {[-1, 1].map((side) => (
        <group key={side} rotation-y={side * 0.34}>
          <mesh position={[side * 0.113, 0, -0.024]}>
            <boxGeometry args={[0.224, 0.251, 0.044]} />
            <meshStandardMaterial color="#fff4cf" />
          </mesh>
          <mesh position={[side * 0.115, -0.008, 0]}>
            <boxGeometry args={[0.232, 0.249, 0.014]} />
            <meshStandardMaterial color="#086891" roughness={0.55} />
          </mesh>
          {[-1, 1].map((sign) => (
            <mesh key={sign} position={[side * 0.115, sign * 0.099 - 0.008, 0.008]}>
              <boxGeometry args={[0.194, 0.006, 0.003]} />
              <meshBasicMaterial color={gold} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, -0.007, 0]}>
        <boxGeometry args={[0.028, 0.25, 0.022]} />
        <meshStandardMaterial color="#063c62" />
      </mesh>
      <mesh position={[0.11, 0, -0.027]} rotation={[0, 0.34, Math.PI / 4]}>
        <boxGeometry args={[0.066, 0.066, 0.004]} />
        <meshBasicMaterial color={gold} toneMapped={false} />
      </mesh>
      <mesh position={[-0.038, -0.127, -0.028]}>
        <boxGeometry args={[0.032, 0.12, 0.006]} />
        <meshBasicMaterial color="#ffb62d" toneMapped={false} />
      </mesh>
      {engaged > 0 && flip > 0 && flip < 1 && (
        <group position-z={-0.049} rotation-y={0.34 + flip * (Math.PI - 0.68)}>
          <mesh position={[0.111, lift * 0.012, 0]} rotation-z={0.08 * lift}>
            <boxGeometry args={[0.222, 0.249, 0.004]} />
            <meshStandardMaterial color="#fff8dd" />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function Phone({ motion: { prop, flick, swipe, engaged } }: { motion: StudyMotion }) {
  const rise = swipe / 36;
  const size = engaged * Math.min(1, rise * 6, (1 - rise) * 4);
  return (
    <group position={prop}>
      <group rotation={[0.13 + 0.13 * engaged, -0.14, 0.075 - 0.14 * flick]}>
        <mesh geometry={caseShape}>
          <meshStandardMaterial color="#ff613b" emissive="#fa443c" emissiveIntensity={0.45} />
        </mesh>
        <mesh geometry={faceShape} position-z={0.017}>
          <meshStandardMaterial color="#341c43" />
        </mesh>
        {[-0.049, 0.001].map((x) => (
          <mesh key={x} position={[x, 0.108, 0.026]}>
            <circleGeometry args={[0.019, 20]} />
            <meshBasicMaterial color="#a6d3fc" />
          </mesh>
        ))}
        <mesh position-z={0.025} scale={0.7}>
          <shapeGeometry args={[heart]} />
          <meshBasicMaterial color="#ff546e" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.065, -0.07]} color="#ff6386" intensity={0.035 + 0.075 * flick} distance={0.58} />
      </group>
      {size > 0 && (
        <group position={[0.124 + 0.133 * Math.sin(rise * Math.PI / 2), 0.08 + rise * 0.298, 0.035]}
          scale={size} rotation-z={0.17 - 0.44 * rise}>
          <mesh>
            <circleGeometry args={[0.068, 32]} />
            <meshBasicMaterial color="#fe315f" toneMapped={false} />
          </mesh>
          <mesh position-z={0.003}>
            <shapeGeometry args={[heart]} />
            <meshBasicMaterial color="#fffbf6" toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}
