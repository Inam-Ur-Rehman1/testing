import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { Quaternion, Vector3, type OrthographicCamera } from "three";
import {
  AXE_FPS, AXE_FRAMES, axeChips, axeMotion, CUT, mix, ramp, smartWalk, type Lumberjack,
} from "../../src/templates/race/axeSharpeningTiming";

type Point = [number, number, number];
const UP = new Vector3(0, 1, 0);
const CYAN = "#34dbed";
const GOLD = "#ffad35";
const WHITE = "#e1edf3";
const AXE_EDGE = "#bde5ea";
const BARK = "#603b28";
const END_GRAIN = "#e6aa64";
const HALF_WIDTH = 3.95;
const HALF_HEIGHT = HALF_WIDTH * 1920 / 1080;

function blend(a: Point, b: Point, amount: number): Point {
  return [mix(a[0], b[0], amount), mix(a[1], b[1], amount), mix(a[2], b[2], amount)];
}

function Bar({ a, b, radius, color }: { a: Point; b: Point; radius: number; color: string }) {
  const delta = new Vector3(...b).sub(new Vector3(...a));
  const length = delta.length();
  const rotation = new Quaternion().setFromUnitVectors(UP, delta.normalize());
  return <mesh position={blend(a, b, 0.5)} quaternion={rotation}>
    <capsuleGeometry args={[radius, Math.max(0.005, length - 2 * radius), 3, 8]} />
    <meshStandardMaterial color={color} roughness={0.52} />
  </mesh>;
}

function Box({ p, size, color, rotation = [0, 0, 0] }: {
  p: Point; size: Point; color: string; rotation?: Point;
}) {
  return <mesh position={p} rotation={rotation}>
    <boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.83} />
  </mesh>;
}

function Log({ p, length = 0.76, radius = 0.18, vertical = false }: {
  p: Point; length?: number; radius?: number; vertical?: boolean;
}) {
  return <group position={p} rotation={vertical ? [0, 0, 0] : [Math.PI / 2, 0, 0]}>
    <mesh><cylinderGeometry args={[radius, radius * 1.06, length, 9]} />
      <meshStandardMaterial color={BARK} roughness={1} />
    </mesh>
    <mesh position={[0, length / 2 + 0.003, 0]}>
      <cylinderGeometry args={[radius * 0.91, radius * 0.91, 0.014, 12]} />
      <meshStandardMaterial color={END_GRAIN} roughness={0.82} />
    </mesh>
    <mesh position={[0, length / 2 + 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.47, radius * 0.51, 12]} />
      <meshStandardMaterial color="#b6794a" />
    </mesh>
  </group>;
}

function Axe({ grip, blade, sharp }: { grip: Point; blade: Point; sharp: boolean }) {
  const delta = new Vector3(...blade).sub(new Vector3(...grip)).normalize();
  const rotation = new Quaternion().setFromUnitVectors(UP, delta);
  return <>
    <Bar a={grip} b={blade} radius={0.04} color="#b87a43" />
    <group position={blade} quaternion={rotation}>
      <Box p={[0.03, 0, 0]} size={[0.27, 0.25, 0.115]} color={sharp ? "#aee2ed" : "#7f9298"} />
      <Box p={[0.174, 0, 0]} size={[0.039, 0.29, 0.071]} color={sharp ? "#ebfbff" : "#b4c3c5"} />
    </group>
  </>;
}

function Stickman({ who, t, x, z, direction, mode }: {
  who: Lumberjack; t: number; x: number; z: number; direction: number;
  mode: "chop" | "walk" | "talk" | "porch";
}) {
  const accent = who === "smart" ? CYAN : GOLD;
  const { raised, recoil, swing } = axeMotion(who, t);
  const seated = mode === "porch";
  const gait = mode === "walk" ? Math.sin(t * 13) : 0;
  const lean = mode === "chop" ? 0.16 - raised * 0.24 + recoil * 0.11 : 0.04;
  const height = seated ? 0.65 : 1.03 + Math.abs(gait) * 0.025;
  const hip: Point = [0, height, 0];
  const shoulder: Point = [lean, height + 0.53, 0];
  const head: Point = [lean + 0.047, height + 0.87, 0];
  const scrape = Math.sin((t - 33.91) * 2 * Math.PI / 0.57);
  const workingGrip: Point = [mix(0.61, -0.14, raised), mix(1.24, 2.04, raised), 0.15];
  const workingBlade: Point = [mix(0.85, -0.57, raised), mix(0.82, 2.54, raised), 0.15];
  const porchGrip: Point = [0.21, 0.9, 0.15];
  const porchBlade: Point = [0.78, 0.91, 0.15];
  const gesture = Math.sin(t * 3.4) * 0.065;
  return <group position={[x, 0, z]} scale={[direction, 1, 1]}>
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.74, 0.39, 1]}>
      <circleGeometry args={[1, 22]} /><meshBasicMaterial color="#0c1518" transparent opacity={0.3} depthWrite={false} />
    </mesh>
    <Bar a={hip} b={shoulder} radius={0.103} color={WHITE} />
    <Bar a={shoulder} b={head} radius={0.07} color={WHITE} />
    {([-1, 1] as const).map((side) => {
      const back = side === -1;
      const color = back ? "#a6bac9" : WHITE;
      const offset = side * 0.16;
      const foot: Point = [seated ? 0.55 : side * (0.22 + gait * 0.18), 0.078 + Math.max(0, gait * side) * 0.12, offset];
      const knee: Point = [seated ? 0.53 : 0.12 + side * gait * 0.19, seated ? 0.58 : 0.53, offset];
      const hand: Point = mode === "chop"
        ? blend(workingGrip, workingBlade, back ? 0.24 : 0.015)
        : seated
          ? back ? porchGrip : [0.7 + scrape * 0.11, 1.015, 0.24]
          : [mode === "talk" && !back ? 0.47 : 0.12 + side * gait * 0.3,
            mode === "talk" && !back ? 1.25 + gesture : 0.97, offset];
      const elbow: Point = [hand[0] * 0.63 - 0.14, mix(shoulder[1], hand[1], 0.63) - 0.12, offset * 1.25];
      return <React.Fragment key={side}>
        <Bar a={[hip[0], hip[1], side * 0.12]} b={knee} radius={0.071} color={color} />
        <Bar a={knee} b={foot} radius={0.067} color={color} />
        <Bar a={[foot[0] - 0.07, foot[1], foot[2]]} b={[foot[0] + 0.15, foot[1], foot[2]]} radius={0.071} color={color} />
        <Bar a={[foot[0] - 0.052, foot[1] - 0.035, foot[2] + 0.045]} b={[foot[0] + 0.11, foot[1] - 0.035, foot[2] + 0.045]} radius={0.033} color={accent} />
        <Bar a={[shoulder[0], shoulder[1], offset]} b={elbow} radius={0.059} color={color} />
        <Bar a={elbow} b={hand} radius={0.059} color={color} />
        <Bar a={blend(elbow, hand, 0.67)} b={blend(elbow, hand, 0.83)} radius={0.07} color={accent} />
      </React.Fragment>;
    })}
    <mesh position={head}>
      <sphereGeometry args={[0.215, 20, 14]} /><meshStandardMaterial color="#f0f7fa" roughness={0.38} />
    </mesh>
    <mesh position={[head[0], head[1] + 0.065, 0]} rotation={[Math.PI / 2, 0.04, 0.09]}>
      <torusGeometry args={[0.201, 0.036, 8, 22]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.2} />
    </mesh>
    <Bar a={[head[0] - 0.16, head[1] + 0.081, 0.1]} b={[head[0] - 0.35, head[1] + 0.05 + gait * 0.06, 0.13]} radius={0.028} color={accent} />
    <Bar a={[head[0] + 0.085, head[1] - 0.026, 0.193]} b={[head[0] + 0.19, head[1] - 0.027, 0.101]} radius={0.038} color="#182538" />
    {mode === "chop" && <Axe grip={workingGrip} blade={workingBlade} sharp={who === "smart" && t > CUT.payoff} />}
    {seated && <>
      <Axe grip={porchGrip} blade={porchBlade} sharp={t >= 36.3} />
      <Box p={[0.72 + scrape * 0.11, 0.988, 0.19]} size={[0.26, 0.075, 0.1]} color="#a9a998" rotation={[0, -0.34, -0.19]} />
    </>}
    {mode === "chop" && swing > 0.87 && raised > 0.05 && raised < 0.7 &&
      <Bar a={[workingBlade[0] - 0.09, workingBlade[1] + 0.29, 0.12]} b={workingBlade} radius={0.014} color={accent} />}
  </group>;
}

const trees = Array.from({ length: 25 }, (_, i) => ({
  x: (i % 13 - 6) * 1.52 + Math.sin(i * 8) * 0.52,
  z: i < 13 ? -5.5 : -9.2,
  height: 2.05 + (i * 19 % 9) * 0.23,
}));

function Clearing({ t, porch }: { t: number; porch: boolean }) {
  const night = t >= CUT.struggle && t < CUT.porch;
  const sunset = t >= CUT.return && t < CUT.struggle;
  const sky = night ? "#1c3152" : sunset ? "#a25b5c" : "#779db4";
  return <>
    <color attach="background" args={[sky]} />
    <fog attach="fog" args={[sky, 21, 45]} />
    <ambientLight intensity={night ? 0.7 : 1.05} color={night ? "#b6d7ff" : "#e1efff"} />
    <directionalLight position={[-4, 7, 5]} intensity={night ? 1.6 : 2.65} color={night ? "#a7caff" : "#ffe5be"} />
    <directionalLight position={[3, 4, -5]} intensity={1.4} color={sunset ? "#ffa158" : "#a3dcff"} />
    <Box p={[0, -0.19, -4]} size={[88, 0.35, 112]} color={night ? "#34494a" : "#627652"} />
    {[[-0.65, 0.15, 3.35, 1.65], [0.94, 0.64, 2.61, 1.40], [-1.10, 1.66, 2.0, 0.88]].map(([x, z, sx, sz], i) => (
      <mesh key={i} position={[x, 0.001 + i * 0.002, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[sx, sz, 1]}>
        <circleGeometry args={[1, 30]} />
        <meshStandardMaterial color={night ? "#5d4e44" : "#917852"} roughness={0.95} />
      </mesh>
    ))}
    {Array.from({ length: 23 }, (_, i) => {
      const angle = i * 2.39996;
      const radius = 3.42 + (i % 7) * 0.23;
      return <mesh key={i} position={[Math.cos(angle) * radius, 0.029, Math.sin(angle) * radius * 0.66 + 0.40]}
        rotation={[0, angle, 0]} scale={[0.15, 0.071, 0.099]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={i % 3 ? "#647264" : "#927b62"} roughness={1} />
      </mesh>;
    })}
    {[-14, -9, -4.5, 0.6, 6, 11.5, 16].map((x, i) => (
      <mesh key={x} position={[x, -0.5, -15 - (i % 3) * 1.8]} rotation={[0, i, (i % 2 ? -1 : 1) * 0.15]}>
        <coneGeometry args={[5.2 + (i % 3), 8.3 + (i % 4) * 0.7, 4]} />
        <meshStandardMaterial color={i % 2 ? "#596e87" : "#495d75"} roughness={1} />
      </mesh>
    ))}
    <mesh position={[0.35, night ? 6.25 : sunset ? 3.55 : 3.9 + ramp(t, 0, 4) * 0.85, -12]}>
      <sphereGeometry args={[night ? 0.31 : 0.55, 24, 16]} />
      <meshBasicMaterial color={night ? "#d9eaff" : "#ffdf8d"} />
    </mesh>
    {trees.map(({ x, z, height }, i) => <group key={i} position={[x, 0, z]}>
      <Box p={[0, height * 0.25, 0]} size={[0.15, height * 0.52, 0.15]} color="#453934" />
      {[0, 1].map((layer) => <mesh key={layer} position={[0, height * (0.56 + layer * 0.24), 0]}>
        <coneGeometry args={[height * (0.26 - layer * 0.06), height * 0.70, 6]} />
        <meshStandardMaterial color={i % 3 ? "#365751" : "#486b61"} roughness={0.95} />
      </mesh>)}
    </group>)}
    {porch && <group position={[0.5, 0, -0.9]}>
      <Box p={[0, 1.05, -0.55]} size={[5.4, 2.5, 0.53]} color="#824b35" />
      {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[0, i * 0.28, -0.265]} size={[5.42, 0.062, 0.08]} color="#633925" />)}
      <Box p={[1.08, 1.08, -0.17]} size={[0.85, 2.19, 0.1]} color="#563432" />
      <Box p={[-1.28, 1.38, -0.13]} size={[0.96, 0.7, 0.13]} color="#ffcd76" />
      <Box p={[-1.28, 1.38, -0.052]} size={[0.061, 0.70, 0.04]} color="#784c39" />
      <Box p={[0, 2.45, -0.04]} size={[5.85, 0.24, 2.7]} color="#483937" rotation={[0.15, 0, 0]} />
      <Box p={[0, 0.02, 0.75]} size={[5.82, 0.13, 2.6]} color="#745846" />
      <Box p={[-0.75, 0.55, 1.07]} size={[1.16, 0.14, 0.64]} color="#b58152" />
      <Box p={[-0.75, 0.27, 1.07]} size={[0.76, 0.48, 0.51]} color="#81573d" />
    </group>}
  </>;
}

function Pile({ x, count }: { x: number; count: number }) {
  return <group position={[x, 0, 0.92]}>
    {Array.from({ length: count }, (_, i) => {
      const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : i < 11 ? 3 : 4;
      const index = i - [0, 4, 7, 9, 11][row];
      const width = [4, 3, 2, 2, 1][row];
      return <Log key={i} p={[(index - (width - 1) * 0.5) * 0.37, 0.19 + row * 0.31, i % 2 * 0.03]} />;
    })}
  </group>;
}

function Stump({ who, x, t, resting }: { who: Lumberjack; x: number; t: number; resting: boolean }) {
  const split = who === "smart" ? ramp(t, CUT.split, CUT.split + 0.28) : 0;
  const age = axeChips(who, t);
  return <group position={[x, 0, 0.15]}>
    <Log p={[0, 0.23, 0]} length={0.46} radius={0.38} vertical />
    {split === 0 ? <Log p={[0, 0.64, 0.05]} length={0.36} radius={0.18} vertical /> :
      [-1, 1].map((side) => <group key={side} position={[side * (0.095 + split * 0.43), 0.64 - split * 0.36, 0.05 + split * 0.29]} rotation={[split * 0.6, 0, side * split * 1.1]}>
        <Box p={[0, 0, 0]} size={[0.17, 0.36, 0.32]} color={BARK} />
        <Box p={[-0.088 * side, 0, 0]} size={[0.014, 0.35, 0.30]} color={END_GRAIN} />
      </group>)}
    {resting && <Axe grip={[-0.16, 0.50, 0.22]} blade={[0.42, 0.59, 0.38]} sharp={false} />}
    {age !== null && Array.from({ length: 8 }, (_, i) => (
      <Box key={i} p={[(i - 3.5) * age * 0.21, 0.83 + Math.sin(age * Math.PI) * (0.28 + i * 0.08), 0.16 + age * (i % 3) * 0.17]}
        size={[0.045 + i % 2 * 0.026, 0.035, 0.07]} color={i % 2 ? "#ffc983" : "#d6904b"}
        rotation={[i * age * 2, 0, i * 0.65]} />
    ))}
  </group>;
}

function Camera({ t }: { t: number }) {
  const camera = useThree((state) => state.camera) as OrthographicCamera;
  const close = t >= CUT.close && t < CUT.return;
  const piles = t >= CUT.piles && t < CUT.struggle;
  const porch = t >= CUT.porch && t < CUT.blade;
  const blade = t >= CUT.blade && t < CUT.payoff;
  const payoff = t >= CUT.payoff;
  const struggle = t >= CUT.struggle && t < CUT.nightPiles;
  const x = close || struggle ? 1.73 : piles ? mix(1.62, -1.58, ramp(t, 16.15, 19.20)) : porch ? 0.05 : blade ? 0 : payoff ? -0.36 : 0;
  const y = blade ? 1.00 : porch ? 1.55 : piles ? 1.17 : close || struggle ? 1.50 : 1.65;
  // Move farther along the same orthographic sight line so its lowest ray
  // still begins above the ground at wide zoom.
  camera.position.set(x + (porch ? -1.43 : 0), y + (blade ? 1.27 : 6.53), 19);
  camera.lookAt(x, y, 0);
  camera.zoom = blade ? 3.6 : close ? 1.92 : porch ? 1.58 : struggle ? 1.49 : piles ? 1.25 : payoff ? 1.06 : 1;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return null;
}

function Caption({ t }: { t: number }) {
  const marker = t >= CUT.piles && t < CUT.struggle;
  const markerHard = t < 17.9;
  const showMarker = marker && (t <= 17.35 || t >= 18.42);
  const cameraX = mix(1.62, -1.58, ramp(t, 16.15, 19.20));
  const pileX = 540 + ((markerHard ? 2.62 : -2.62) - cameraX) * 1.25 * 1080 / 7.9;
  const barLeft = Math.max(120, Math.min(861, pileX + (markerHard ? 137 : -142)));
  const night = t >= CUT.nightPiles && t < CUT.question;
  const flash = t >= 29.75 && t < CUT.reply;
  const label = t < 5 ? "THE SHARPER AXE" : t >= 39.25 ? "A SHARPER TOOL CUTS MORE" :
    marker || night ? "SAME DAY. DIFFERENT STACKS." : "";
  return <AbsoluteFill style={{ pointerEvents: "none", color: "#fff4d9", fontFamily: "Arial, sans-serif" }}>
    {label && <div style={{ position: "absolute", top: 240, left: 112, width: 760, textAlign: "center",
      background: "#182333e8", border: "2px solid #edb66a", borderRadius: 20, padding: "19px 0",
      fontSize: 43, fontWeight: 900, letterSpacing: 1.0 }}>{label}</div>}
    {showMarker && <>
      <div style={{ position: "absolute", top: markerHard ? 941 : 802, left: Math.max(112, Math.min(648, pileX - 97)),
        width: 190, textAlign: "center", color: markerHard ? GOLD : CYAN,
        background: "#152132ef", borderRadius: 13, padding: "10px 0", fontWeight: 900, fontSize: 27 }}>
        {markerHard ? "HARD WORK" : "SMART"}</div>
      <div style={{ position: "absolute", left: barLeft, top: markerHard ? 1078 : 925, width: 14,
        height: markerHard ? 105 : 258, background: markerHard ? GOLD : CYAN,
        boxShadow: "0 0 0 4px #192536", borderRadius: 8 }} />
    </>}
    {flash && <>
      <div style={{ position: "absolute", left: 88, top: 410, width: 800, height: 980,
        border: "9px solid #e4edff", borderRadius: "48%", boxShadow: "0 0 0 300px #17273955" }} />
      <div style={{ position: "absolute", left: 665, top: 488, width: 134, height: 132,
        textAlign: "center", borderRadius: 80, background: "#f6eee1", color: "#a92525", fontSize: 104, fontWeight: 900 }}>?</div>
      <div style={{ position: "absolute", left: 136, top: 1370, width: 46, height: 46, background: "#e4edff", borderRadius: 50 }} />
    </>}
  </AbsoluteFill>;
}

function AxeSharpening() {
  const t = useCurrentFrame() / AXE_FPS;
  const { width, height } = useVideoConfig();
  const close = t >= CUT.close && t < CUT.return;
  const pileShot = t >= CUT.piles && t < CUT.struggle;
  const struggle = t >= CUT.struggle && t < CUT.nightPiles;
  const nightPiles = t >= CUT.nightPiles && t < CUT.question;
  const talk = t >= CUT.question && t < CUT.porch;
  const flash = t >= 29.75 && t < CUT.reply;
  const porch = t >= CUT.porch && t < CUT.blade;
  const blade = t >= CUT.blade && t < CUT.payoff;
  const walk = smartWalk(t);
  const walks = t >= 5.75 && t <= 12.06;
  const smartMode = talk && !flash ? "talk" : walks || flash ? "walk" : "chop";
  const smartX = flash ? mix(0.98, -1.6, ramp(t, 29.75, 31.99))
    : talk ? -0.98 : -1.94 - 2.76 * walk;
  const showSmart = !close && !pileShot && !struggle && !nightPiles && !porch && !blade && walk < 0.91;
  const showHard = !pileShot && !nightPiles && !porch && !blade && !flash;
  const smartPile = t < CUT.piles ? 3 + Math.floor(ramp(t, 0, 16) * 7) : nightPiles ? 12 : 11;
  const hardPile = t < CUT.piles ? 3 + Math.floor(ramp(t, 0, 16) * 2) : nightPiles ? 7 : 5;
  return <AbsoluteFill>
    <ThreeCanvas orthographic width={width} height={height}
      camera={{ left: -HALF_WIDTH, right: HALF_WIDTH, top: HALF_HEIGHT, bottom: -HALF_HEIGHT, near: 0.1, far: 70 }}
      gl={{ antialias: false }}>
      <Camera t={t} />
      <Clearing t={t} porch={porch} />
      {porch ? <Stickman who="smart" t={t} x={-0.27} z={0.16} direction={1} mode="porch" /> : blade ?
        <Axe grip={[-0.85, 0.79, 0.45]} blade={[0.05 + ramp(t, CUT.blade, CUT.payoff) * 0.15, 1.15, 0.58]} sharp /> :
        <>
          <Stump who="smart" x={-1.09} t={t} resting={t >= 5.75 && t < 12.06} />
          <Stump who="hard" x={1.11} t={t} resting={talk} />
          <Pile x={-2.62} count={smartPile} />
          <Pile x={2.62} count={hardPile} />
          {showSmart && <Stickman who="smart" t={t} x={smartX} z={0.00}
            direction={flash || (walks && t < CUT.return) ? -1 : 1} mode={smartMode} />}
          {showHard && <Stickman who="hard" t={t} x={talk ? 0.98 : 1.96} z={-0.07} direction={-1}
            mode={talk ? "talk" : "chop"} />}
        </>}
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 49%, transparent 42%, #0a142a78 100%)" }} />
    <Caption t={t} />
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="axe-sharpening-3d" component={AxeSharpening} width={1080} height={1920}
    fps={AXE_FPS} durationInFrames={AXE_FRAMES} />;
}
registerRoot(Root);
