import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { Vector3 as V } from "three";
import { Stickman } from "./stickman/Stickman";
import { sans } from "../../src/fonts";

const cyan = "#47e7ff",
  gold = "#ffb446",
  steel = "#617a91",
  dark = "#172c40";
const steps = [2, 6, 9, 12, 15, 18, 22, 27];
const reps = [2, 7, 12, 17, 24, 31];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function q(t: number, a: number, b: number) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function B({
  x = 0,
  y = 0,
  z = 0,
  w,
  h,
  d = 0.15,
  c = steel,
  r = 0,
  lit = false,
}: {
  x?: number;
  y?: number;
  z?: number;
  w: number;
  h: number;
  d?: number;
  c?: string;
  r?: number;
  lit?: boolean;
}) {
  return (
    <mesh position={[x, y, z]} rotation-z={r}>
      <boxGeometry args={[w, h, d]} />
      {lit ? (
        <meshBasicMaterial color={c} toneMapped={false} />
      ) : (
        <meshLambertMaterial color={c} />
      )}
    </mesh>
  );
}
function Iron({
  y,
  x = 0,
  z = 0.47,
  width = 1.55,
  accent = cyan,
}: {
  y: number;
  x?: number;
  z?: number;
  width?: number;
  accent?: string;
}) {
  return (
    <group position={[x, y, z]}>
      <B w={width} h={0.16} d={0.19} c="#283b53" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <B y={s * 0.095} w={width + 0.04} h={0.04} d={0.28} c="#9db5c7" />
          <B
            x={s * (width / 2 - 0.13)}
            z={0.102}
            w={0.07}
            h={0.16}
            d={0.02}
            c={accent}
            lit
          />
        </group>
      ))}
    </group>
  );
}
function Box({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <group position={[x, y, 0]} rotation-z={r}>
      <B w={0.87} h={0.31} d={0.55} c="#693417" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <B w={0.9} h={0.046} y={0.137 * s} z={0.29} c="#edaa52" />
          <B x={0.412 * s} w={0.06} h={0.28} z={0.29} c="#cd7737" />
          <B w={0.81} h={0.037} r={s * 0.32} z={0.32} c="#f4bb6d" />
        </group>
      ))}
    </group>
  );
}
function Heavy() {
  const t = useCurrentFrame() / 60;
  const wave = (a: number, b: number, c: number, d: number) =>
    q(t, a, b) - q(t, c, d);
  const lift = reps.reduce(
    (v, a) => v + wave(a - 2.5, a, a + 0.72, a + 1.95),
    0,
  );
  const brace = wave(36, 39.9, 52, 54.4),
    load = wave(20, 21, 32, 33.8);
  const shock = wave(39.94, 40.15, 40.2, 40.85);
  const iron = 0.44 + lift * 0.86 + brace * 0.86 - shock * 0.09;
  const heights = steps.map((a) => q(t, a + 0.14, a + 0.83));
  const height = heights.reduce((a, b) => a + b, 0) * 0.32;
  const wobble =
    wave(19, 33, 39, 40) * (0.12 * Math.sin(t * 4) + 0.06 * Math.sin(t * 9));
  const jump = clamp((t - 38.84) / 1.16),
    land = wave(40.18, 40.39, 41, 42);
  const foot = height * (1 - jump * jump) + 0.62 * jump * (1 - jump);
  const reach = steps.reduce(
    (s, a) => s + wave(a - 1.6, a - 1, a, a + 0.55),
    0,
  );
  const panic = wave(34, 38, 40.1, 40.6),
    mock =
      wave(3, 3.6, 4.4, 5) +
      wave(13.65, 14, 14.5, 14.9) +
      wave(28, 28.5, 31, 32);
  const rivalX = 1 + wobble + 0.94 * q(t, 38.84, 40.0);
  const heroX = -1.15;
  const collapse = clamp((t - 40) / 1.38) ** 2;
  const press =
    5.02 -
    0.43 * q(t, 28, 38) -
    2.03 * clamp((t - 39.55) / 0.45) ** 2 -
    2.26 * collapse;
  const beam =
    5.02 -
    2.45 * q(t, 28, 38) -
    1.04 * clamp((t - 38) / 2) ** 2 -
    0.09 * shock -
    0.12 * q(t, 51, 52);
  const focus =
    wave(0, 4, 5, 10) * 0.18 +
    wave(20, 22, 23.6, 25) * 0.13 +
    wave(30, 32, 32.8, 34) * 0.1 +
    wave(34, 35, 36, 37) * 0.12 +
    wave(42, 50, 52, 56) * 0.045;
  const bump = Math.sin(67 * t) * 0.045 * wave(39.98, 40.05, 40.08, 40.7);
  const flash = t > 28 && t < 40 && Math.sin(t * 7) > 0;
  const actors = [true, false].map((hero) => {
    const hip = hero
      ? 0.52 + 0.36 * Math.max(lift, brace) - shock * 0.14
      : 0.88 - 0.38 * q(t, 40.15, 40.4) - land * 0.1;
    const target = (s: number) => {
      const hand = hero
        ? new V(s * 0.285, iron - 0.025, 0.64)
        : new V(s * 0.26, hip + 0.1, 0.2);
      if (!hero) {
        hand.lerp(new V(0.24 + s * 0.23, 1.23, 0.34), reach);
        if (s === -1)
          hand.lerp(new V(-0.73, 1.29 + 0.12 * Math.sin(t * 9), 0.16), mock);
        hand.lerp(
          new V(s * 0.59, 1.62 + 0.21 * Math.sin(12 * t + s), 0.19),
          panic,
        );
        hand.lerp(new V(s * 0.35, 0.14, 0.25), q(t, 40.18, 40.43));
      }
      const step = hero
        ? 0
        : steps.reduce(
            (v, a) =>
              v +
              0.14 *
                Math.sin(
                  Math.PI * clamp((t - a - 0.15 - (s + 1) * 0.09) / 0.51),
                ),
            0,
          );
      return {
        ankle: new V(s * (hero ? 0.245 : 0.17), 0.063 + step, 0.075 * s),
        hand,
      };
    };
    return (
      <group
        key={String(hero)}
        position={[hero ? heroX : rivalX, hero ? 0 : foot, hero ? 0 : 0.22]}
      >
        <Stickman
          role={hero ? "hero" : "rival"}
          knotSide={hero ? -1 : 1}
          seconds={t}
          pose={{
            hip: new V(0, hip, 0),
            lean: hero
              ? 0.55 * (1 - Math.max(lift, brace)) + 0.08
              : 0.12 + reach * 0.18 + wobble + land * 0.31,
            left: target(1),
            right: target(-1),
            headPitch: hero
              ? 0.24 * (1 - lift) - brace * 0.2
              : 0.3 * mock - 0.32 * panic - 0.25 * q(t, 42, 46),
            headYaw: hero
              ? 0.2 * wave(4, 5, 6, 7)
              : -0.52 * (mock + q(t, 41, 44)),
            browAngle: hero ? 0.3 : 0.25 * panic,
            blink: Math.max(0, Math.cos(t * 2.3)) ** 80,
          }}
        />
      </group>
    );
  });
  const title =
    t < 5
      ? "WHO’S GETTING STRONGER?"
      : t < 20
        ? "SAME REP. AGAIN."
        : t < 27
          ? "TWICE THE WEIGHT"
          : t < 34
            ? "EIGHT BOXES HIGH"
            : t < 40
              ? "WATCH THEIR FEET"
              : t < 52
                ? "THE BORING REP"
                : "ONE MORE.";
  return (
    <AbsoluteFill
      style={{
        background: "#091522",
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
        camera={{ position: [0, 0, 10], zoom: 207 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#fffbef", "#869ec7", 1.55]} />
        <directionalLight position={[-4, 6, 5]} intensity={2.1} />
        <group
          position={[
            focus + bump,
            -1.96 - 0.63 * wave(11, 24, 40, 42) + bump,
            0.1,
          ]}
          scale={1 + focus}
          rotation-x={0.09}
        >
          <pointLight
            position={[-1.3, 1.7, 1.1]}
            intensity={t > 40 ? 6 : 3}
            color={t > 40 ? gold : cyan}
          />
          <pointLight
            position={[1.3, 2.5, 1.5]}
            intensity={4 - 3 * collapse}
            color={gold}
          />
          <B w={8} h={10} y={2} z={-1.6} c="#101c2b" />
          <B w={8} h={0.2} d={7} y={-0.1} c="#394858" />
          {[-2.4, 0, 2.4].map((x) => (
            <group key={x}>
              <B x={x} y={2.7} z={-1} w={0.13} h={5.5} c={dark} />
              <B x={x} y={2.7} z={-0.91} w={0.022} h={5.5} />
            </group>
          ))}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 1.2, 0, 0]}>
              {Array.from({ length: 12 }, (_, i) => (
                <B
                  key={i}
                  y={i * 0.46}
                  z={-1.27}
                  w={2.28}
                  h={0.018}
                  c="#334257"
                />
              ))}
              <B
                y={2.64}
                z={-1.05}
                w={0.047}
                h={5.7}
                r={s * 0.39}
                c="#294055"
              />
              <B
                y={0.006}
                z={1.45}
                w={2.16}
                h={0.012}
                c={s < 0 ? cyan : gold}
                lit
              />
              <B y={5.34} w={2.4} h={0.2} z={-0.1} c={dark} />
              <B
                y={5.16}
                w={0.21}
                h={0.16}
                c={flash ? "#ff3824" : "#62272c"}
                lit
              />
            </group>
          ))}
          {[heroX, 1].map((x, k) => {
            const bottom = k ? press : beam - 0.115;
            return (
              <group key={x} position={[x, bottom, k ? 0 : -0.29]}>
                {[-1, 1].map((s) => (
                  <group key={s}>
                    <B
                      x={s * 0.54}
                      y={(5.77 - bottom) / 2}
                      w={0.033}
                      h={Math.max(0.01, 4.85 - bottom)}
                      c="#abbacc"
                    />
                    <B x={s * 0.54} y={0.44} w={0.118} h={0.18} c="#e6a83e" />
                  </group>
                ))}
                <B y={0.21} w={k ? 1.33 : 1.86} h={0.39} d={0.42} c="#344657" />
                {[0.04, 0.38].map((y) => (
                  <B key={y} w={k ? 1.4 : 1.92} y={y} h={0.074} d={0.54} />
                ))}
                {[-2, -1, 0, 1, 2].map((i) => (
                  <B
                    key={i}
                    x={i * 0.2}
                    y={0.21}
                    z={0.22}
                    w={0.094}
                    h={0.25}
                    r={-0.42}
                    c="#f8b842"
                    d={0.03}
                  />
                ))}
              </group>
            );
          })}
          <group position={[heroX, 0, 0]}>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.664, 0, 0.47]}>
                <B y={0.638} w={0.12} h={1.276} c={dark} />
                <B y={0.61} w={0.047} h={1.22} />
                <B y={0.77} z={-0.42} w={0.112} h={1.54} d={0.89} c={dark} />
                <B y={0.055} w={0.36} h={0.11} d={0.65} />
                <B y={1.14} w={0.19} h={0.09} d={0.38} c={gold} />
                <B y={0.29} w={0.19} h={0.07} d={0.38} c={gold} />
              </group>
            ))}
            <Iron y={iron} />
            <Iron
              y={0.115 + load * (iron - 0.23 - 0.115)}
              z={0.48}
              width={1.25}
              accent={gold}
            />
          </group>
          {steps.map((a, i) => {
            const u = clamp((t - a + 1.1) / 1.1),
              feed = q(t, a - 1.9, a - 1.09);
            const base = i * 0.32 + 0.16;
            const fall = clamp((t - 40 - (7 - i) * 0.045) / 1.05);
            const y = base + 1.05 * (1 - u * u) + 0.65 * u * (1 - u);
            const x =
              1 + (wobble * (i + 1)) / 8 + 3.1 * (1 - feed) + 0.31 * (1 - u);
            return t < a - 1.9 ? null : fall === 0 ? (
              <Box
                key={i}
                x={x}
                y={y}
                r={wobble * 0.23 + 0.16 * Math.sin(u * 3.14)}
              />
            ) : (
              <group key={i}>
                {[-1, 1].map((s) => (
                  <B
                    key={s}
                    w={0.43}
                    d={0.44}
                    h={0.105}
                    x={1 + s * (0.225 + (0.09 + i * 0.062) * fall)}
                    y={Math.max(
                      0.09 + 0.052 * (i % 3),
                      Math.min(press - 0.06, base - 3.8 * fall * fall),
                    )}
                    r={s * fall * (3.14 + 0.28 * Math.sin(i))}
                    c={i % 2 ? "#d98432" : "#f2bb67"}
                  />
                ))}
              </group>
            );
          })}
          {actors}
        </group>
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 0,
          height: 305,
          width: "100%",
          background: "linear-gradient(#091522 78%,transparent)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 145,
          width: "100%",
          fontSize: 27,
          letterSpacing: 6,
          color: cyan,
        }}
      >
        INVISIBLE MASTERY　/　01
      </div>
      <div
        style={{
          position: "absolute",
          top: 207,
          width: "100%",
          fontSize: 58,
          letterSpacing: -2,
        }}
      >
        {title}
      </div>
      {["PRACTICE", "SHORTCUT"].map((s, i) => (
        <div
          key={s}
          style={{
            position: "absolute",
            top: 1610,
            left: 83 + 480 * i,
            width: 420,
            color: i ? gold : cyan,
            fontSize: 42,
            letterSpacing: 3,
            borderTop: "4px solid",
            paddingTop: 22,
          }}
        >
          {s}
        </div>
      ))}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Heavy"
    component={Heavy}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={3360}
  />
));
