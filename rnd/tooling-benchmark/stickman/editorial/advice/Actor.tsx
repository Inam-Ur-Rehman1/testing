import React from 'react';
import * as THREE from 'three';
import { ramp } from '../lamp/timeline';

type P = [number, number, number];
export function Ball({ p, r, color, glow = false }: { p: P; r: P; color: string; glow?: boolean }) {
  return (
    <mesh position={p} scale={r}>
      <sphereGeometry args={[1, 28, 20]} />
      {glow ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.48} />
      )}
    </mesh>
  );
}
export function Block({ p, size, color }: { p: P; size: P; color: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Limb({ a, b, r, color }: { a: P; b: P; r: number; color: string }) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const mid = new THREE.Vector3(...a).addScaledVector(v, 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    v.clone().normalize(),
  );
  return (
    <mesh position={mid} quaternion={q}>
      <capsuleGeometry args={[r, v.length(), 5, 14]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
export function Actor({
  f,
  dad,
  open,
  lift,
  portrait = false,
  school = false,
  resolve = 0,
}: {
  f: number;
  dad: boolean;
  open: number;
  lift: number;
  portrait?: boolean;
  school?: boolean;
  resolve?: number;
}) {
  const color = dad ? '#292638' : '#fff3d6';
  const ink = dad ? '#fff2c4' : '#19172c';
  const rest = portrait ? 1 : ramp(f, 360, 485);
  const nod = portrait
    ? 0
    : dad
      ? Math.sin(f * 0.049) * 0.043
      : -0.22 + 0.2 * rest + 0.023 * Math.sin(f * 0.036);
  const blink = portrait ? 1 : Math.min(1, Math.abs(((f + (dad ? 70 : 0)) % 201) - 95) / 6);
  const smile = school ? resolve : dad ? 1 : ramp(f, 910, 1000);
  const hand: P = dad
    ? [114 - 56 * lift, -154 + 99 * lift, 107]
    : [108, -148 + open * 48 + rest * 15, 92];
  const tear = school ? 0 : ramp(f, 939, 1040);
  return (
    <group scale={[dad ? -1 : 1, 1, 1]}>
      <Limb a={[0, -207, 0]} b={[9, -76, 0]} r={22} color={color} />
      {[0, 1].map((i) => {
        const knee: P = [60 + i * 29, -213 - i * 8, i * 57 - 22];
        const foot: P = [42 + i * 50 + 12 * rest, -360, knee[2]];
        return (
          <group key={i}>
            <Limb a={[0, -207, 0]} b={knee} color={color} r={16} />
            <Limb a={knee} b={foot} color={color} r={15} />
            <Ball p={[foot[0] + 15, -367, foot[2]]} r={[35, 16, 23]} color={color} />
          </group>
        );
      })}
      <group position={[12, 0, 0]} rotation={[0, 0.29, nod]}>
        <Ball p={[0, 0, 0]} r={[106, 106, 106]} color={color} />
        {!dad && (
          <group>
            <mesh position={[0, 52, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[92, 10, 10, 48]} />
              <meshStandardMaterial color="#00cbdc" />
            </mesh>
            <Ball p={[0, 52, 94]} r={[13, 12, 6]} color="#ffb83e" />
          </group>
        )}
        {[-1, 1].map((i) => (
          <group key={i} position={[i * 33, 5, 99]}>
            <Ball
              p={[0, 0, 0]}
              r={[10, Math.max(2, 21 * blink), 5]}
              color={dad ? '#79efff' : ink}
              glow
            />
            <Limb
              a={[-13, 29 + i * (1 - rest) * 7, -6]}
              b={[13, 29 - i * (1 - rest) * 7, -6]}
              r={4}
              color={ink}
            />
          </group>
        ))}
        <Ball p={[0, -37, 99]} r={[19, 3 + open * 16, 4]} color={ink} glow />
        {[-1, 1].map((i) => (
          <Limb
            key={i}
            a={[i * 10, -37, 99]}
            b={[i * 23, -43 + smile * 13, 96]}
            r={3}
            color={ink}
          />
        ))}
        {!dad && tear > 0 && tear < 1 && (
          <Ball
            p={[-34, -17 - 63 * tear, 99 - 25 * tear]}
            r={[6, 10 * Math.sin(Math.PI * tear), 5]}
            color="#40cdff"
          />
        )}
      </group>
      <Limb a={[0, -106, 24]} b={[-18, -184, 74]} color={color} r={14} />
      <Limb a={[-18, -184, 74]} b={hand} color={color} r={14} />
      <Ball p={hand} r={[21, 18, 17]} color={color} />
      {dad && !portrait && (
        <group position={[hand[0] + 30, hand[1] + 8, 105]} rotation={[0, 0, lift * 0.49]}>
          <mesh>
            <cylinderGeometry args={[27, 22, 53, 28]} />
            <meshStandardMaterial color="#f8d8ac" />
          </mesh>
          <mesh position={[-26, 0, 0]}>
            <torusGeometry args={[14, 4, 8, 24]} />
            <meshStandardMaterial color="#f8d8ac" />
          </mesh>
        </group>
      )}
    </group>
  );
}
