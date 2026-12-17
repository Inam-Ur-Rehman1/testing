import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { Vector3 as V } from "three";
import { NightActor } from "./stickman/NightActor";
import { DigShovel } from "./stickman/DigShovel";
import { digCycle, digSoil } from "./stickman/dig";
import { pushPull } from "./stickman/pushPull";
import { triumphCycle } from "./stickman/triumph";
import { sans } from "../../src/fonts";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const u = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));
function q(t: number, a: number, b: number) {
  const x = u(t, a, b);
  return x * x * (3 - 2 * x);
}
const blue = "#55edff",
  gold = "#ffaf36",
  steel = "#53667f";
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  r = 0,
) {
  return (
    <mesh position={[x, y, z]} rotation-z={r}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Foundation() {
  const f = useCurrentFrame(),
    time = f / 60,
    t = time >= 55.45 ? (56 - time) * 0.15 : time;
  const wind = q(t, 27, 32) - q(t, 43, 47),
    dawn = q(t, 44, 50),
    cycle = t / 2 + 0.18,
    m = digCycle(cycle);
  const floor = -0.43 - 1.67 * q(t, 0, 15) + 2.1 * q(t, 20, 23),
    wall = q(t, 22, 24);
  const tilt = 0.14 * q(t, 30, 40),
    slip = q(t, 34, 40),
    panic = pushPull(t * 1.4, { effort: 1 });
  const bracing = t >= 34 && t < 40,
    win = t >= 24 && t < 29;
  const standing = (hero: boolean) => {
    const mock = !hero && t < 23,
      reach = hero && t < 22,
      bow = hero ? 0.17 : t > 40 ? 0.28 : 0.06;
    function limb(s: number) {
      return {
        ankle: new V(0.18 * s, 0.063, s * 0.09),
        hand: new V(
          0.25 * s,
          hero
            ? reach
              ? 1 + 0.33 * Math.sin(t * 4 + s)
              : 0.82
            : mock && s === 1
              ? 1.22 + 0.21 * Math.sin(t * 4)
              : 0.78,
          hero ? 0.49 : mock && s === 1 ? 0.56 : 0.17,
        ),
      };
    }
    return {
      hip: new V(0, 0.87 + 0.012 * Math.sin(t * 4), 0),
      lean: bow,
      left: limb(1),
      right: limb(-1),
      headPitch: hero ? 0.12 : mock ? 0.25 : t < 34 ? -0.42 : 0.28,
      headYaw: 0.18 * Math.sin(t * 2),
      blink: Math.pow(Math.max(0, Math.sin(t * 2.7)), 100),
    };
  };
  const focus = q(t, 19, 20) - q(t, 21, 22) + q(t, 34, 35) - q(t, 36, 37);
  const sand = q(t, 22, 23) - q(t, 24, 25) + q(t, 37, 38) - q(t, 39, 40);
  const zoom =
    1 + 0.54 * (focus + sand) + 0.12 * q(t, 46, 51) * (1 - q(t, 52, 55));
  const climb = q(t, 10, 12) - q(t, 30, 33);
  const caption =
    t < 5
      ? "WHO’S AHEAD?"
      : t < 15
        ? "UP OR DOWN?"
        : t < 20
          ? "BEDROCK"
          : t < 27
            ? "FIVE TO ONE"
            : t < 34
              ? "THEN THE STORM"
              : t < 40
                ? "THE SAND SHIFTS"
                : t < 45
                  ? ""
                  : t < 52
                    ? "DEPTH HOLDS"
                    : "WHAT ARE YOU BUILDING?";
  return (
    <AbsoluteFill
      style={{ background: "linear-gradient(#18325d,#ffbb80 55%,#352d42)" }}
    >
      <AbsoluteFill
        style={{
          background: "linear-gradient(#0d1632,#547293 55%,#151828)",
          opacity: wind,
        }}
      />
      <AbsoluteFill
        style={{
          background: "linear-gradient(#477bbe,#ffcf70 48%,#d57b46)",
          opacity: dawn,
        }}
      />
      <ThreeCanvas
        orthographic
        width={1080}
        height={1920}
        camera={{ position: [0, 0, 14], zoom: 193 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#fff5ee", "#a09ac0", 1.52 - wind * 0.36]} />
        <directionalLight
          position={[-4, 6, 4]}
          intensity={2.2 - wind + 1.1 * dawn}
          color={wind > 0.6 ? "#bcdfff" : "#ffeac9"}
        />
        <directionalLight position={[2, 3, -4]} intensity={2} color={blue} />
        <group
          scale={zoom}
          position={[
            2 * focus - 1.65 * sand,
            -0.78 - 0.38 * climb + 0.55 * (focus + sand),
            0,
          ]}
          rotation-x={0.11}
        >
          <mesh position={[-1.45, 2.7 - dawn, -5]}>
            <sphereGeometry args={[0.77, 40, 32]} />
            <meshBasicMaterial color={wind > 0.5 ? "#aabdd2" : "#fff2c6"} />
          </mesh>
          {range(16).map((i) => (
            <group
              key={i}
              position={[-6 + i * 0.8, -0.5, -4 + (i % 3) * 0.38]}
              rotation-z={0.78}
            >
              {box(
                0,
                0,
                0,
                1 + (i % 4) * 0.67,
                1 + (i % 4) * 0.67,
                0.8,
                i % 3 ? "#596487" : "#414f70",
              )}
            </group>
          ))}
          {box(0, -4.15, 0, 16, 4, 2, "#222d47")}
          {range(24).map((i) => (
            <group key={i}>
              {box(
                (i % 12) * 0.77 - 4.3,
                -2.43 - Math.floor(i / 12) * 0.59,
                1,
                0.74,
                0.56,
                0.12,
                i % 3 ? steel : "#384761",
                0.04 * Math.sin(i),
              )}
            </group>
          ))}
          {box(-4.2, -1.075, 0, 3.4, 2.15, 2, "#895235")}
          {box(-1.34, (floor - 2.15) / 2, 0, 2.32, 2.15 + floor, 2, "#995532")}
          {box(3, -1.18, 0, 6.36, 1.94, 2, "#b67943")}
          {range(51).map((i) => (
            <group
              key={i}
              visible={
                -3 + ((i * 1.317) % 6) > -0.06 ||
                -0.31 - ((i * 0.41) % 1.79) < floor - 0.1
              }
            >
              {box(
                -3 + ((i * 1.317) % 6),
                -0.31 - ((i * 0.41) % 1.79),
                0.96,
                0.09 + (i % 4) * 0.04,
                0.067,
                0.13,
                i % 2 ? "#d89955" : "#784531",
                Math.sin(i),
              )}
            </group>
          ))}
          {range(24).map((i) => (
            <group key={i}>
              {box(
                -0.05 + i * 0.17 - 0.34 * slip * Math.sin(i * 0.13),
                -0.11 - slip * 0.16 * Math.max(0, 1 - i / 10),
                0,
                0.176,
                0.22,
                2,
                i % 3 ? "#f9c66c" : "#ffc05d",
                slip * 0.22,
              )}
            </group>
          ))}
          {[-1.96, -0.69].map((x, i) => {
            const drop = q(t, 15 + i * 1.6, 17 + i * 1.6);
            return (
              t >= 15 + i * 1.6 && (
                <group key={i} position={[x, 7 * (1 - drop), 1.15]}>
                  {box(0, -1.12, 0, 0.25, 2.28, 0.24, steel)}
                  {box(0, -1.13, 0.13, 0.1, 2.22, 0.03, blue)}
                  {[-2.19, -0.08].map((y) => (
                    <group key={y}>
                      {box(0, y, 0, 0.54, 0.16, 0.42, "#233654")}
                      {box(0, y, 0.22, 0.38, 0.055, 0.03, gold)}
                    </group>
                  ))}
                  {t < 17 + i * 1.6 && box(0, 4, 0, 0.03, 8, 0.03, steel)}
                  <pointLight
                    position={[0, -1.65, 0.5]}
                    intensity={dawn * 2}
                    color={blue}
                    distance={2.3}
                  />
                </group>
              )
            );
          })}
          <group
            position={[-1.66 + 0.29 * q(t, 15, 18), floor, 0]}
            rotation-y={0.92 - 0.88 * q(t, 15, 20)}
          >
            <NightActor
              role="hero"
              look="contrast"
              pose={t < 15 ? m.pose : standing(true)}
              seconds={t}
            />
            {t < 15 && (
              <>
                <DigShovel motion={m} />
                {digSoil(cycle).map(({ pos, radius, spin }, i) => (
                  <mesh key={i} position={pos} rotation-z={spin}>
                    <dodecahedronGeometry args={[radius]} />
                    <meshPhongMaterial color="#c47939" />
                  </mesh>
                ))}
              </>
            )}
          </group>
          {t >= 19 && (
            <group position={[-1.33, 6 * (1 - q(t, 19, 20)), 0.9]}>
              {box(0, 0, 0, 2, 0.15, 0.97, steel)}
              {t >= 22 && (
                <group position-y={5 * (1 - wall)}>
                  {box(0, 0.4, 0, 1.94, 0.7, 0.79, "#367594")}
                  {box(0, 0.73, 0, 2, 0.09, 0.87, blue)}
                  {[-0.7, 0.7].map((x) => (
                    <group key={x}>
                      {box(x, 0.4, 0.41, 0.12, 0.6, 0.04, "#21324b")}
                      {box(x, 0.4, 0.46, 0.09, 0.09, 0.05, blue, 0.78)}
                    </group>
                  ))}
                </group>
              )}
            </group>
          )}
          {[0, 2, 5.8, 21, 24].map((at, i) => {
            if (t < at - 1.4 && i !== 0) return null;
            const j = i,
              height = j * 0.53 + 0.265,
              fall = u(t, 40 + j * 0.16, 40.68 + j * 0.33),
              drop = i ? 1 - q(t, at - 1.4, at) : 0;
            const x = 0.76 - 0.22 * slip - tilt * height;
            return (
              <group
                key={j}
                position={[
                  x + fall * ([0.39, 1.43, 0.56, 1.16, 0.49][j] - x),
                  height +
                    drop * 6 -
                    0.13 * slip +
                    fall *
                      fall *
                      ([0.12, 0.61, 0.32, 0.42, 0.78][j] -
                        height +
                        0.13 * slip),
                  fall * [-0.35, -0.35, 0.74, 1.81, 0.74][j],
                ]}
                rotation-z={tilt + fall * [-0.13, 1.41, 0.02, -0.46, -0.19][j]}
              >
                {box(0, 0, 0, 1.38, 0.51, 0.96, j % 2 ? "#ff9f24" : "#ffc454")}
                {box(0, 0.17, 0.494, 1.28, 0.055, 0.03, "#fff1ad")}
                {[-0.51, 0.51].map((s) => (
                  <group key={s}>
                    {box(s, -0.03, 0.49, 0.096, 0.096, 0.03, "#935028", 0.78)}
                    {drop > 0 && box(s, 4, 0, 0.021, 8, 0.021, steel)}
                  </group>
                ))}
              </group>
            );
          })}
          {box(2.03, 0.52 * climb - 1, 0, 0.88, 2, 0.93, "#976044")}
          <group
            position={[
              bracing
                ? 1.45 - 0.22 * slip - tilt + panic.barZ
                : 2.05 + 0.27 * (q(t, 40, 41) - q(t, 43, 46)),
              0.52 * climb,
              0,
            ]}
            rotation-y={bracing ? -1.57 : win ? -0.22 : -0.92}
          >
            <NightActor
              role="rival"
              look="contrast"
              seconds={t}
              pose={
                bracing
                  ? panic.pose
                  : win
                    ? triumphCycle(t).pose
                    : standing(false)
              }
            />
          </group>
          {wind > 0 &&
            range(95).map((i) => (
              <group key={i}>
                {box(
                  ((i * 2.31 - t * 4 + 300) % 9) - 4.5,
                  5 - ((t * 8 + i * 0.93) % 8),
                  (i % 3) - 1,
                  0.012,
                  0.34 * wind,
                  0.014,
                  "#d4efff",
                  -0.48,
                )}
              </group>
            ))}
        </group>
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 188,
          width: "100%",
          textAlign: "center",
          fontFamily: sans,
          fontWeight: 900,
          fontSize: caption.length > 18 ? 65 : 83,
          color: "white",
          textShadow: "0 6px 12px #112545",
        }}
      >
        {caption}
      </div>
      <AbsoluteFill
        style={{
          background: "#fff4d4",
          opacity: q(time, 55, 55.45) - q(time, 55.45, 55.99),
        }}
      />
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Foundation"
    component={Foundation}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={3360}
  />
));
