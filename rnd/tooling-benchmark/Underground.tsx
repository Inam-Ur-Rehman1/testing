import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { Vector3 } from "three";
import { Stickman } from "./stickman/Stickman";
import { readyTurn } from "./stickman/study";
import { sans } from "../../src/fonts";

function ramp(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
const cyan = "#50e7ff",
  amber = "#ffaf49";
function Block({
  x,
  y,
  z = -0.5,
  w,
  h,
  color,
  angle = 0,
}: {
  x: number;
  y: number;
  z?: number;
  w: number;
  h: number;
  color: string;
  angle?: number;
}) {
  return (
    <mesh position={[x, y, z]} rotation-z={angle}>
      <boxGeometry args={[w, h, 0.42]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function Escape() {
  const frame = useCurrentFrame();
  const t = frame / 60;
  const open = ramp(t, 12.5, 13.15);
  const climb = ramp(t, 13, 25);
  const cross = ramp(t, 25.3, 27);
  const down = ramp(t, 27, 31);
  const rescue = ramp(t, 31.9, 33.65);
  const heroX = -1.04 + 1.23 * cross - 0.62 * ramp(t, 33.4, 34.6);
  const heroY = -2.86 + 3.65 * climb - 3.03 * down + 3.03 * rescue;
  const otherY = -2.86 + 3.65 * rescue;
  const caption =
    t < 4
      ? "WHO GETS OUT?"
      : t < 9
        ? "ALL AT ONCE"
        : t < 13
          ? "WATCH THE CORNER"
          : t < 21
            ? "ONE HANDFUL AT A TIME"
            : t < 25
              ? "1% LEFT"
              : t < 27
                ? "HE MADE IT"
                : t < 32
                  ? "HE WENT BACK DOWN"
                  : t < 34
                    ? "HOLD ON"
                    : t < 36.5
                      ? "DISCIPLINE LIFTS MOTIVATION"
                      : "WHICH ONE ARE YOU?";
  const intro = readyTurn(Math.min(frame, 50));
  const actors = [true, false].map((hero) => {
    const sign = hero ? 1 : -1;
    const swing = hero ? Math.sin(t * Math.PI * 2) : Math.sin(t * Math.PI * 4);
    const work = hero
      ? ramp(t, 8, 10) * (1 - climb) + ramp(t, 26, 27) * (1 - down)
      : ramp(t, 2, 4) * (1 - ramp(t, 7, 12));
    const rest = hero ? 0 : ramp(t, 8, 14) * (1 - rescue);
    const pull = ramp(t, 30, 31.6) * (1 - ramp(t, 33.2, 34));
    const hip =
      0.87 -
      0.44 * rest +
      0.16 * pull * rest -
      0.1 * work * swing -
      0.14 * pull;
    const lean = 0.14 + 0.46 * rest + 0.18 * swing * work;
    const target = (side: number) => {
      const hand = new Vector3(
        side * 0.23,
        hip + 0.08 + work * (0.52 + 0.36 * swing),
        0.28 + 0.16 * work,
      );
      if (side === sign)
        hand.lerp(
          new Vector3(
            sign * (0.425 + 0.31 * ramp(t, 33.4, 34.6)),
            hero ? 0.74 + 0.3 * rescue : 1.36 - 0.32 * rescue,
            0.23,
          ),
          pull,
        );
      return { ankle: new Vector3(side * 0.19, 0.063, 0.06 * side), hand };
    };
    return (
      <group
        key={sign}
        position={[hero ? heroX : 1.04, hero ? heroY : otherY, 0]}
        rotation-y={sign * 0.22 * (1 - pull) * intro.yaw}
      >
        <Stickman
          role={hero ? "hero" : "rival"}
          knotSide={hero ? -1 : 1}
          seconds={t}
          pose={{
            hip: new Vector3(0, hip, 0),
            lean,
            left: target(1),
            right: target(-1),
            headPitch: rest * 0.6 - work * 0.35,
            headYaw: sign * 0.32 * cross,
            browAngle: work * 0.25,
            blink: Math.pow(Math.max(0, Math.cos(t * 3)), 70),
          }}
        />
      </group>
    );
  });
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(#12344c,#091629 47%,#110f1c)",
        fontFamily: sans,
        color: "white",
        textAlign: "center",
        fontWeight: 900,
      }}
    >
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ position: [0, 0, 10], zoom: 189 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#fffbef", "#8096c9", 1.8]} />
        <directionalLight position={[-4, 6, 5]} intensity={2.1} />
        <pointLight color={cyan} position={[-1, 1, 1]} intensity={4} />
        <pointLight color={amber} position={[1, -2, 1]} intensity={3} />
        {[-2.08, 0, 2.08].map((x) => (
          <Block key={x} x={x} y={-1.15} w={0.09} h={3.98} color="#84624e" />
        ))}
        {[-1, 1].map((lane) => {
          const progress = lane < 0 ? climb : down;
          const lid = lane < 0 ? open : ramp(t, 29.9, 30.6);
          return (
            <group key={lane} position-x={lane * 1.04}>
              <Block x={0} y={-2.98} w={2} h={0.22} color="#ac7852" />
              <Block
                x={0}
                y={0.72}
                w={2.06}
                h={0.12}
                color="#65ac92"
                z={-0.8}
              />
              {[-1, 1].map((s) => (
                <Block
                  key={s}
                  x={s * (0.48 + 0.43 * lid)}
                  y={-0.9 - 0.52 * lid}
                  angle={s * 1.47 * lid}
                  w={0.96}
                  h={0.11}
                  color="#d19b52"
                />
              ))}
              {Array.from({ length: 32 }, (_, n) => {
                const row = Math.floor(n / 4),
                  col = n % 4;
                const index = lane < 0 ? row : 7 - row;
                const fraction = ramp(progress, index / 9, (index + 1.8) / 9);
                const direction = col < 2 ? -1 : 1;
                return (
                  <Block
                    key={n}
                    x={
                      (col - 1.5) * 0.49 * (1 - fraction) +
                      direction * (0.93 + 0.015 * (col % 2)) * fraction
                    }
                    y={-0.73 + 0.19 * row}
                    w={0.475 - 0.39 * fraction}
                    h={0.18}
                    color={["#825243", "#976343", "#aa7753"][(n + row) % 3]}
                  />
                );
              })}
            </group>
          );
        })}
        <Block x={0.19} y={0.87} w={0.032} h={0.16} z={-0.3} color="#81b8cb" />
        {down > 0 && (
          <Block
            x={0.19}
            y={0.79 - 1.515 * (down - rescue)}
            w={0.045}
            h={3.03 * (down - rescue) + 0.01}
            z={-0.25}
            color={cyan}
          />
        )}
        {actors}
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 248,
          width: "100%",
          fontSize: caption.length > 21 ? 43 : 64,
        }}
      >
        {caption}
      </div>
      {["DISCIPLINE", "MOTIVATION"].map((name, i) => {
        const air = Math.round(
          i
            ? 99 - 98 * ramp(t, 1, 18) + 99 * rescue
            : 99 - 68 * ramp(t, 0, 23) + 69 * climb,
        );
        const color = i ? amber : cyan;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              top: 401,
              left: 173 + i * 388,
              width: 338,
              color,
              fontSize: 39,
            }}
          >
            {name}
            <div style={{ fontSize: 32, color: "white", margin: 10 }}>
              AIR {Math.min(100, air)}%
            </div>
            <div
              style={{
                background: "#35485f",
                height: 16,
                borderRadius: 8,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  background: color,
                  width: Math.min(100, air) + "%",
                  height: "100%",
                }}
              />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Underground"
    component={Escape}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={2310}
  />
));
