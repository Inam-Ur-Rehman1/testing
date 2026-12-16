import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { Stickman } from "../tooling-benchmark/stickman/Stickman";
import { sans } from "../../src/fonts";
import { motion, frames, breach, hits, ease } from "./motion";

type V = [number, number, number];
const Box = ({
  p,
  s,
  c,
  lit = false,
  roll = 0,
}: {
  p: V;
  s: V;
  c: string;
  lit?: boolean;
  roll?: number;
}) => (
  <mesh position={p} rotation-z={roll}>
    <boxGeometry args={s} />
    {lit ? (
      <meshBasicMaterial color={c} toneMapped={false} />
    ) : (
      <meshStandardMaterial color={c} roughness={0.51} metalness={0.23} />
    )}
  </mesh>
);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const color = (steady: boolean) => (steady ? "#50edff" : "#ffab56");

function Chamber({ steady, t }: { steady: boolean; t: number }) {
  const m = motion(t, steady);
  const tint = color(steady);
  const broken = !steady && t >= breach;
  const damage = steady ? 0 : hits.filter((h) => t >= h).length;
  const elapsed = t - breach;
  return (
    <group position={[0, steady ? 1.01 : -2.36, 0]}>
      <Box p={[0, 1.24, -0.91]} s={[6.8, 2.58, 0.15]} c="#172b40" />
      {seq(13).map((i) => (
        <group key={i} position={[(i - 6) * 0.54, 0, 0]}>
          <Box
            p={[0, 1.23, -0.8]}
            s={[0.51, 2.36, 0.06]}
            c={i % 2 ? "#263951" : "#21354b"}
          />
          <Box p={[0, 0.105, -0.76]} s={[0.41, 0.024, 0.03]} c={tint} lit />
          <Box p={[0, -0.085, 0]} s={[0.53, 0.17, 1.65]} c="#41566a" />
          <Box p={[0, -0.11, 0.84]} s={[0.49, 0.014, 0.025]} c={tint} lit />
        </group>
      ))}
      <Box p={[0, 2.41, -0.2]} s={[6.8, 0.12, 1.22]} c="#395169" />
      <Box p={[0, 2.34, -0.15]} s={[3.8, 0.027, 0.16]} c="#ccedff" lit />
      <Box p={[1.22, 1.1, -0.68]} s={[0.08, 2.2, 0.15]} c="#74f0c9" lit />
      <group position={[m.wall, 0, 0]}>
        <Box p={[-0.49, 1.13, 0]} s={[1, 2.26, 1.16]} c="#364560" />
        {seq(7).map((i) => (
          <group key={i} position={[0, 0.2 + i * 0.305, 0]}>
            <Box
              p={[-0.14, 0, 0.6]}
              s={[0.23, 0.105, 0.04]}
              c="#fcb64f"
              lit
              roll={-0.39}
            />
            <mesh position={[0.125, 0, 0]} rotation-z={-Math.PI / 2}>
              <coneGeometry args={[0.128, 0.27, 6]} />
              <meshStandardMaterial color="#bfccde" />
            </mesh>
          </group>
        ))}
      </group>
      <Box p={[0.57, 1.19, -0.64]} s={[0.54, 2.38, 0.16]} c="#0c1c2e" />
      <Box p={[0.52, 2.23, 0]} s={[0.52, 0.24, 1.4]} c="#60768e" />
      {seq(7).map((i) => {
        const v = i / 6;
        const fraction = broken ? ease(elapsed, 0, 0.52 + 0.45 * v) : 0;
        const dx = broken ? (0.45 + 0.44 * Math.sin(i * 3.7)) * fraction : 0;
        const y = 0.154 + 0.304 * i + m.lift;
        if (y > 2.23) return null;
        const dy = broken
          ? (0.06 + 0.065 * (i % 2) - y) * fraction +
            0.32 * Math.sin(Math.PI * fraction)
          : 0;
        return (
          <group
            key={i}
            position={[0.565 + dx, y + dy, broken ? -0.54 * fraction : 0]}
            rotation-z={fraction * (i % 2 ? 1 : -1) * 1.43}
            scale={1 - 0.67 * fraction}
          >
            <Box
              p={[0, 0, 0]}
              s={[0.267, 0.296, 1.06]}
              c={i % 2 ? "#75869c" : "#8fa4b7"}
            />
            <Box p={[0, 0, 0.54]} s={[0.214, 0.21, 0.03]} c="#3c5067" />
            <Box
              p={[0, 0, 0.566]}
              s={[0.092, 0.045, 0.024]}
              c={damage > i + 2 ? "#ffca73" : tint}
              lit
            />
            {damage > i + 1 && (
              <Box
                p={[0, 0.014, 0.59]}
                s={[0.025, 0.31, 0.01]}
                c="#111723"
                roll={i % 2 ? 0.52 : -0.49}
              />
            )}
          </group>
        );
      })}
      {steady && (
        <Box
          p={[0.383, 0.63 + m.lift * 0.64, 0]}
          s={[0.11, 0.07, 0.66]}
          c={tint}
          lit
        />
      )}
      {!steady &&
        hits.map((h, i) => {
          const a = t - h;
          if (a < 0 || a > 0.52) return null;
          return (
            <group key={i}>
              {seq(12).map((k) => (
                <Box
                  key={k}
                  p={[
                    0.38 - a * (0.24 + (k % 5) * 0.37),
                    1.18 + a * (k * 0.39 - 1.36) - 4.5 * a * a,
                    0.23 * Math.sin(k),
                  ]}
                  s={[0.066 * (1 - a / 0.52), 0.022, 0.02]}
                  c={k % 2 ? tint : "#ffebbb"}
                  lit
                  roll={k + a * 4}
                />
              ))}
            </group>
          );
        })}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[m.travel, 0.005, 0]}
        scale={[0.46, 0.26, 1]}
      >
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#091423" />
      </mesh>
      <pointLight
        position={[-0.44, 1.24, -0.22]}
        color={tint}
        intensity={0.38 + m.attack * 0.55}
      />
      <group position-x={m.travel} rotation-y={Math.PI / 2}>
        <Stickman
          role={steady ? "hero" : "rival"}
          pose={m.pose}
          seconds={t}
          knotSide={-1}
        />
      </group>
    </group>
  );
}

function Gate() {
  const t = useCurrentFrame() / 60;
  const verdict = t >= 32.7;
  return (
    <AbsoluteFill
      style={{ background: "#08121f", fontFamily: sans, color: "#f5faff" }}
    >
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        gl={{ antialias: true, alpha: true }}
        camera={{
          position: [0.24, 1.39, 12],
          rotation: [-0.115, 0, 0],
          zoom: 183,
        }}
      >
        <hemisphereLight args={["#eaf4ff", "#7390ac", 1.4]} />
        <directionalLight position={[-4, 6, 4]} intensity={2.02} />
        <directionalLight position={[3, 2, -4]} intensity={2.45} />
        <Chamber steady t={t} />
        <Chamber steady={false} t={t} />
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 216,
          left: 96,
          width: 798,
          textAlign: "center",
          fontWeight: 900,
          fontSize: 54,
          letterSpacing: -1,
        }}
      >
        {verdict ? "WHO PERFORMED BEST?" : "WHO CAN LIFT THE GATE?"}
      </div>
      {[true, false].map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 289 + i * 613,
            left: 105,
            width: 770,
            background: "#07111f",
            padding: "7px 12px",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            color: color(s),
            fontWeight: 900,
            fontSize: 33,
            letterSpacing: 2,
          }}
        >
          <span>{s ? "DISCIPLINE" : "OBSESSION"}</span>
          <span style={{ fontSize: 25, color: "#f7fbff" }}>
            {s
              ? t > 22.1
                ? "CLEAR"
                : t < 1.7
                  ? "GET A GRIP"
                  : "STEADY LIFT"
              : t < 2
                ? "READY"
                : t < breach + 0.8
                  ? "BREAK THROUGH"
                  : t < 24
                    ? "CLEAR"
                    : "EXHAUSTED"}
          </span>
        </div>
      ))}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition
    id="lift-the-gate-3d"
    component={Gate}
    width={1080}
    height={1920}
    durationInFrames={frames}
    fps={60}
  />
));
