import React, { useEffect, useState } from "react";
import { Color, DataTexture, LinearFilter, PlaneGeometry, RepeatWrapping, ShaderMaterial } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { paint, sequence } from "../stickman/NightMaterials";

// (a) Night stadium track: a wet polyurethane surface with real mirror reflections (three's Reflector, low-res and
// rippled, like the shared WetPavement), painted lane lines, lane numbers and a start line. Lanes run along +X.
// Works under the orthographic production camera (the mirror copies whatever projection the camera has).

export const TRACK = { lane: 0.62, lanes: 4, length: 24 };

function grain() {
  const n = 256;
  const bytes = new Uint8Array(n * n * 4);
  const r = sequence(9127);
  for (let i = 0; i < bytes.length; i++) bytes[i] = r() * 256;
  const tex = new DataTexture(bytes, n, n);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function surface(width: number, length: number, flood: string) {
  const floor = new Reflector(new PlaneGeometry(length, width), {
    textureWidth: 540, textureHeight: 960, multisample: 0, clipBias: 0.001,
    shader: {
      uniforms: {
        tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null },
        grain: { value: null }, flood: { value: new Color(flood) }, lane: { value: TRACK.lane },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 reflected;
        varying vec2 p;
        void main() {
          reflected = textureMatrix * vec4(position, 1.);
          p = (modelMatrix * vec4(position, 1.)).xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse, grain;
        uniform vec3 flood;
        uniform float lane;
        varying vec4 reflected;
        varying vec2 p;
        void main() {
          vec4 fine = texture2D(grain, p * vec2(1.9, 1.3));
          vec4 mid = texture2D(grain, p * vec2(.11, .21));
          vec4 coarse = texture2D(grain, p * .023);
          // puddles: broad wet patches with a soft edge; between them the rubber is only damp
          float wet = smoothstep(.30, .72, coarse.x * .62 + mid.z * .26 + fine.x * .12);
          vec2 uv = reflected.xy / reflected.w;
          uv += vec2(.012, .03) * (mid.xy + .6 * fine.xy - .8) * (1.1 - .9 * wet);
          vec3 mirror = texture2D(tDiffuse, uv).rgb;
          // blue-grey polyurethane with fine rubber crumb
          vec3 rubber = vec3(.010, .014, .026) * (.75 + .5 * fine.y * mid.x);
          // long floodlight streaks along the lanes (stadium lights behind the camera)
          float streak = pow(max(0., sin(p.x * .21 + mid.y * .8)), 18.) * .5 + pow(fine.z, 26.) * .9;
          vec3 rgb = rubber + (.10 + .5 * wet) * mirror + flood * streak * (.05 + .22 * wet);
          gl_FragColor = vec4(rgb, 1.);
          #include <colorspace_fragment>
        }
      `,
    },
  });
  const map = grain();
  (floor.material as ShaderMaterial).uniforms.grain.value = map;
  floor.rotation.x = -Math.PI / 2;
  return { floor, map };
}

export function WetTrack({ x = 0, z = 0, flood = "#b9d4ff" }: { x?: number; z?: number; flood?: string }) {
  const width = TRACK.lane * TRACK.lanes + 8; // apron beyond the outer lanes so the mirror fills the frame
  const [{ floor, map }] = useState(() => surface(width, TRACK.length, flood));
  useEffect(() => () => {
    floor.geometry.dispose();
    floor.dispose();
    map.dispose();
  }, [floor, map]);
  return <group position={[x, 0, z]}><primitive object={floor} /></group>;
}

// Painted lane lines (white, slightly worn), a start line and big lane numbers that lie flat in front of it.
export function LaneMarks({ startX = 0, lanes = TRACK.lanes, numbers = true }: { startX?: number; lanes?: number; numbers?: boolean }) {
  const w = TRACK.lane;
  const [digits] = useState(() => Array.from({ length: lanes }, (_, i) => paint(256, 256, (ctx) => {
    ctx.translate(128, 128);
    ctx.rotate(Math.PI / 2); // reads from the camera side when the track runs along +X
    ctx.fillStyle = "#f4f6fb";
    ctx.font = "900 210px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), 0, 10);
  })));
  useEffect(() => () => digits.forEach((d) => d.dispose()), [digits]);
  const z0 = (-lanes * w) / 2;
  return <group position-y={0.003}>
    {Array.from({ length: lanes + 1 }, (_, i) => (
      <mesh key={i} position={[0, 0, z0 + i * w]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[TRACK.length, 0.028]} />
        <meshStandardMaterial color="#eef2f8" roughness={0.35} emissive="#ffffff" emissiveIntensity={0.08} transparent opacity={0.9} />
      </mesh>
    ))}
    <mesh position={[startX, 0.001, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.05, lanes * w]} />
      <meshStandardMaterial color="#ffffff" roughness={0.3} emissive="#ffffff" emissiveIntensity={0.15} />
    </mesh>
    {numbers && digits.map((map, i) => (
      <mesh key={i} position={[startX - 0.42, 0.002, z0 + (i + 0.5) * w]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.34, 0.34]} />
        <meshBasicMaterial map={map} transparent depthWrite={false} opacity={0.82} />
      </mesh>
    ))}
  </group>;
}

// Starting blocks: a steel rail along the lane, two angled pedals with rubber pads (front pedal steeper), anchor spikes.
// Placed with the front pedal `front` metres behind the start line; `kick` (0..1) shudders the blocks on the launch.
export function StartingBlocks({ x, z, accent = "#13efff", kick = 0 }: { x: number; z: number; accent?: string; kick?: number }) {
  const shake = 0.006 * Math.sin(kick * 40) * (1 - kick) * (kick > 0 ? 1 : 0);
  const pedal = (px: number, tilt: number, side: number) => (
    <group position={[px, 0.07, side * 0.085]} rotation-z={tilt}>
      <mesh><boxGeometry args={[0.035, 0.14, 0.12]} /><meshStandardMaterial color="#c9d1dc" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0.02, 0, 0]}><boxGeometry args={[0.01, 0.12, 0.105]} /><meshStandardMaterial color="#1b1f27" roughness={0.9} /></mesh>
      <mesh position={[0.026, 0.045, 0]}><boxGeometry args={[0.004, 0.012, 0.105]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} /></mesh>
    </group>
  );
  return <group position={[x + shake, 0, z]}>
    <mesh position={[-0.28, 0.018, 0]}><boxGeometry args={[0.72, 0.036, 0.06]} /><meshStandardMaterial color="#8f99a8" metalness={0.75} roughness={0.32} /></mesh>
    {[-0.6, 0.04].map((sx) => (
      <mesh key={sx} position={[sx, 0.006, 0]}><boxGeometry args={[0.05, 0.012, 0.16]} /><meshStandardMaterial color="#5d6675" metalness={0.6} roughness={0.4} /></mesh>
    ))}
    {pedal(-0.05, -0.85, 1)}
    {pedal(-0.42, -0.65, -1)}
  </group>;
}
