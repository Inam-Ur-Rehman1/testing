import React from "react";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Quaternion, Vector3, type OrthographicCamera } from "three";
import { PUSHUP_BEATS, PUSHUP_SECONDS, pushupPose, ramp, type AthleteId } from "../../src/templates/race/pushup500Timing";

type Point = [number, number, number];
const ZONES = {
  ego: { color: "#ff9a32", trim: "#ffe39a", y: 2.68 },
  discipline: { color: "#28ddef", trim: "#b0faff", y: -1.06 },
};
const UP = new Vector3(0, 1, 0);
const WHITE = "#dbeef7";
const FAR = "#92adc7";

const between = (a: Point, b: Point, s: number): Point => [
  a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s,
];

function Bar({ a, b, r, color }: { a: Point; b: Point; r: number; color: string }) {
  const delta = new Vector3(...b).sub(new Vector3(...a));
  const length = delta.length();
  const rotation = new Quaternion().setFromUnitVectors(UP, delta.normalize());
  return (
    <mesh position={between(a, b, 0.5)} quaternion={rotation}>
      <capsuleGeometry args={[r, Math.max(0.001, length), 4, 10]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.16} />
    </mesh>
  );
}

function Ball({ p, r, color, roughness = 0.43 }: { p: Point; r: number; color: string; roughness?: number }) {
  return (
    <mesh position={p}>
      <sphereGeometry args={[r, 18, 12]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

type Pose = ReturnType<typeof pushupPose>;
function Body({ athlete, second, pose }: { athlete: AthleteId; second: number; pose: Pose }) {
  const { color, trim } = ZONES[athlete];
  const { depth, fall, wrap, victory, wrapped, strain } = pose;
  const upright = Math.max(wrap, victory);
  const boast = athlete === "ego" ? ramp(second, 4.04, 4.25) * (1 - ramp(second, 4.66, 4.95)) : 0;
  const plankShoulder: Point = [1.04 + 0.33 * depth, 1.21 - 0.78 * depth, 0];
  const plankHip: Point = [-0.40 + 0.21 * depth, 0.91 - 0.63 * depth, 0];
  const shoulder = between(between(plankShoulder, [1.35, 0.20, 0], fall), [0.52, 1.65 + 0.65 * victory, 0], upright);
  const hip = between(between(plankHip, [-0.09, 0.16, 0], fall), [0.14, 0.63 + 0.69 * victory, 0], upright);
  const headOffset = between([0.51, 0.10 + 0.19 * (1 - depth), 0.01], [0.01, 0.51, 0.015], upright);
  const head: Point = [shoulder[0] + headOffset[0], shoulder[1] + Math.max(0.12, headOffset[1] - fall * 0.15), 0.01];
  const shoeL: Point = [-1.77 + (1.41 + victory * 0.16) * upright, 0.09, -0.29];
  const shoeR: Point = [-1.77 + (1.84 + victory * 0.32) * upright, 0.09, 0.30];
  return (
    <>
      <Bar a={hip} b={shoulder} r={0.115} color={WHITE} />
      <Bar a={shoulder} b={head} r={0.09} color={WHITE} />
      {([-1, 1] as const).map((side) => {
        const near = side === 1;
        const limbColor = near ? WHITE : FAR;
        const sh: Point = [shoulder[0], shoulder[1] - 0.012, side * 0.25];
        const h: Point = [hip[0], hip[1], side * 0.19];
        const foot = near ? shoeR : shoeL;
        const knee: Point = [
          (h[0] + foot[0]) / 2 + upright * 0.25,
          (h[1] + foot[1]) / 2 - wrap * (near ? 0.20 : 0.23) + (1 - upright) * 0.025,
          side * 0.31,
        ];
        const hand = between(
          [1.09 + (near ? 0.13 : -0.05), 0.082, side * 0.36],
          near ? [0.85, 1.07 + victory * 2.05, 0.40] : [1.05, 1.15 + victory * 0.24, 0.20],
          upright,
        );
        if (!near && wrap > 0) hand[1] += 0.08 * wrap * Math.sin((second - PUSHUP_BEATS.tapeContact) * 15);
        const elbow = between(
          [sh[0] - 0.57 * depth - 0.31 * fall, (sh[1] + hand[1]) * 0.48 + 0.08, side * (0.29 + 0.22 * depth)],
          [near ? 0.12 : 0.22, 1.15 + victory * (near ? 1.44 : 0.62), side * 0.49],
          upright,
        );
        const wrist = between(elbow, hand, 0.82);
        const wristColor = wrapped > 0.22 && near ? "#fff6d5" : color;
        return (
          <React.Fragment key={side}>
            <Bar a={h} b={knee} r={0.089} color={limbColor} />
            <Bar a={knee} b={foot} r={0.081} color={limbColor} />
            <Bar a={[foot[0] - 0.16, foot[1], foot[2]]} b={[foot[0] + 0.11, foot[1], foot[2]]} r={0.079} color={WHITE} />
            <Bar a={[foot[0] - 0.13, foot[1] - 0.035, foot[2] + 0.04]} b={[foot[0] + 0.12, foot[1] - 0.035, foot[2] + 0.04]} r={0.037} color={color} />
            <Bar a={sh} b={elbow} r={0.081} color={limbColor} />
            <Bar a={elbow} b={hand} r={0.076} color={limbColor} />
            <Bar a={wrist} b={between(wrist, hand, 0.59)} r={wrapped > 0.22 && near ? 0.107 : 0.092} color={wristColor} />
            <Ball p={hand} r={0.078} color={limbColor} />
            {!near && athlete === "ego" && wrap > 0.01 && (
              <>
                <mesh position={between([1.26, 0.085, 0.66], hand, wrap)} rotation={[Math.PI / 2 * (1 - wrap), 0, -0.18]}>
                  <torusGeometry args={[0.104, 0.042, 8, 20]} />
                  <meshStandardMaterial color="#fff5d3" roughness={0.9} />
                </mesh>
                {wrapped > 0.01 && <Bar a={hand} b={[hand[0] - 0.29, hand[1] - 0.086, 0.40]} r={0.022} color="#fff5d3" />}
              </>
            )}
            {!!(near && strain > 0.05) && Array.from({ length: 3 }, (_, i) => {
              const age = (second * 2.2 + i / 3) % 1;
              const x = wrist[0] + Math.sin(i * 9.7) * age * 0.34 * strain;
              return <Ball key={i} p={[x, wrist[1] + 0.09 + age * 0.36, wrist[2] + 0.06]} r={0.035 * (1 - age) + 0.008} color={trim} />;
            })}
          </React.Fragment>
        );
      })}
      <group position={head} rotation={[0, -0.64 * boast, upright * 0.11 - depth * 0.16 - fall * 0.18 + boast * 0.19]}>
        <Ball p={[0, 0, 0]} r={0.274} color="#edfaff" />
        <mesh position={[0, 0.076, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.255, 0.032, 8, 30]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.27} />
        </mesh>
        <Bar a={[0.016, 0.077, 0.255]} b={[0.164, 0.077, 0.209]} r={0.035} color={color} />
        <Ball p={[0.14, -0.006, 0.231]} r={0.035} color="#0b1626" />
        <Bar a={[0.121, -0.107, 0.220]} b={[0.195, -0.097, 0.171]} r={0.017} color="#202a39" />
        {athlete === "ego" && [-0.15, 0, 0.15].map((x, n) => (
          <mesh key={x} position={[x, 0.31, 0.04]} rotation={[0, 0, (1 - n) * 0.18]}>
            <coneGeometry args={[0.096, n === 1 ? 0.22 : 0.16, 4]} />
            <meshStandardMaterial color="#ffd176" metalness={0.37} roughness={0.36} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: 4 }, (_, i) => {
        const age = (second * (1.3 + i * 0.04) + i / 4) % 1;
        const height = Math.max(0.05, head[1] - age * 0.62);
        return <Ball key={i} p={[head[0] + 0.22 + age * 0.16, height, 0.15 + i * 0.05]} r={0.027 * (1 - age) + 0.006} color="#a4eaff" />;
      })}
    </>
  );
}

function Mat({ athlete, second }: { athlete: AthleteId; second: number }) {
  const { color, y } = ZONES[athlete];
  const pose = pushupPose(athlete, second);
  return (
    <group position={[0.02, y, 0]}>
      <mesh position={[0.1, -0.24, -0.14]}>
        <boxGeometry args={[6.56, 0.36, 2.95]} />
        <meshStandardMaterial color="#132337" roughness={0.70} />
      </mesh>
      <mesh position={[0.11, -0.053, 0.08]}>
        <boxGeometry args={[4.75, 0.105, 1.82]} />
        <meshStandardMaterial color="#23384f" roughness={0.94} />
      </mesh>
      {[-0.80, 0.96].map((z) => (
        <mesh key={z} position={[0.11, 0.003, z]}>
          <boxGeometry args={[4.72, 0.012, 0.033]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.42} />
        </mesh>
      ))}
      {[0.63, 0.90, 1.17, 1.44].map((x) => (
        <mesh key={x} position={[x, -0.34, 1.343]}>
          <boxGeometry args={[0.13, 0.02, 0.016]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, -0.006, 0.03]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.02, 0.45, 1]}>
        <circleGeometry args={[1, 36]} />
        <meshBasicMaterial color="#070e19" transparent opacity={0.57} depthWrite={false} />
      </mesh>
      {athlete === "ego" && pose.wrap <= 0.01 && (
        <mesh position={[1.26, 0.085, 0.66]} rotation={[Math.PI / 2, 0, -0.2]}>
          <torusGeometry args={[0.105, 0.049, 8, 22]} />
          <meshStandardMaterial color="#fff5d3" roughness={0.90} />
        </mesh>
      )}
      <Body athlete={athlete} second={second} pose={pose} />
    </group>
  );
}

function Shot({ second }: { second: number }) {
  const camera = useThree((state) => state.camera) as OrthographicCamera;
  const b = PUSHUP_BEATS;
  const lowerCut = second >= b.disciplineDrop && second < b.disciplineAgain;
  const upperCut = second >= b.egoContact && second < b.egoAgain;
  const centerY = lowerCut ? 1.16 : upperCut ? 1.73 : 1.48;
  camera.position.set(0.42, centerY + 4.1, 20);
  camera.lookAt(0.42, centerY, 0);
  camera.zoom = lowerCut || upperCut ? 1.11 : 1;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return null;
}

function Pushup3D() {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const second = frame / fps;
  const ending = ramp(second, PUSHUP_BEATS.verdict, PUSHUP_BEATS.verdict + 0.2);
  return (
    <AbsoluteFill>
      <ThreeCanvas
        orthographic width={width} height={height}
        camera={{ left: -3.7, right: 3.7, top: 6.58, bottom: -6.58, near: 0.1, far: 60 }}
        gl={{ antialias: true }}
      >
        <Shot second={second} />
        <color attach="background" args={["#091323"]} />
        <ambientLight intensity={0.72} />
        <directionalLight color="#b4defd" position={[-3, 9, 7]} intensity={2.1} />
        <directionalLight color="#4c83ae" position={[4, 4, -4]} intensity={2.4} />
        <pointLight position={[-1, 4.1, 2.2]} color="#ffb857" intensity={11} decay={2} />
        <pointLight position={[0, 0.4, 2.6]} color="#60dcff" intensity={12} decay={2} />
        <mesh position={[0, 1, -2.42]}>
          <boxGeometry args={[22, 22, 0.21]} />
          <meshStandardMaterial color="#111e33" roughness={0.83} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[-5.2 + i * 1.16, 1, -2.28]}>
            <boxGeometry args={[0.045, 22, 0.04]} />
            <meshStandardMaterial color="#35435a" roughness={0.91} />
          </mesh>
        ))}
        {[4.58, 0.84, -2.91].map((y, i) => (
          <mesh key={y} position={[0.34, y, -2.16]}>
            <boxGeometry args={[7.5, 0.059, 0.049]} />
            <meshStandardMaterial color={i === 0 ? "#bd9661" : "#4a86a9"} emissive={i === 0 ? "#6e4512" : "#146380"} emissiveIntensity={0.44} />
          </mesh>
        ))}
        <Mat athlete="ego" second={second} />
        <Mat athlete="discipline" second={second} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 52%, transparent 36%, #06101b99 100%)" }} />
      <AbsoluteFill style={{ background: "#060f1d", opacity: ending * 0.51 }} />
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="pushup-500-3d" component={Pushup3D} width={1080} height={1920} fps={60} durationInFrames={PUSHUP_SECONDS * 60} />;
}

registerRoot(Root);
