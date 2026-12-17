import React from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
import { NightActor } from "./NightActor";
import { stairClimb, rise, run } from "./climb";
import { crateLift } from "./lift";
import { pushPull } from "./pushPull";
import { collapseReset } from "./reset";
import { triumphCycle } from "./triumph";
import { digCycle } from "./dig";
import { kinetic, type Shot } from "./kinetic";
import { Callout, Keyword, Principle } from "./Explain";
const shots: [Shot, ...Shot[]] = [
  { frame: 0, x: 0, y: 1, zoom: 1 },
  { frame: 50, x: 0, y: 1.22, zoom: 1.1 },
  { frame: 61, x: 0.57, y: 1.8, zoom: 2.22, move: "snap" },
  { frame: 87, x: 0.57, y: 1.8, zoom: 2.28 },
  { frame: 101, x: -0.57, y: 2, zoom: 2.28, move: "whip" },
  { frame: 133, x: -0.57, y: 2.2, zoom: 2.32 },
  { frame: 167, x: 0, y: 1.55, zoom: 1 },
  { frame: 269, x: 0, y: 1.64, zoom: 1.04 },
];
const motions = [
  crateLift,
  stairClimb,
  pushPull,
  digCycle,
  collapseReset,
  triumphCycle,
];
function Study({ audit = false }: { audit?: boolean }) {
  const f = useCurrentFrame(),
    c = audit
      ? { x: 0, y: -1, zoom: 1 }
      : kinetic(
          f,
          shots,
          [
            { frame: 61, frames: 3, pixels: 11 },
            { frame: 101, frames: 4, pixels: 12 },
          ],
          365,
        );
  // Project the hero patch into the same pixel space as the DOM callout.
  const heroPose = stairClimb(Math.min(8, f / 28)).pose;
  const patchY =
    heroPose.hip.y +
    0.29 * Math.cos(heroPose.lean) -
    0.102 * Math.sin(heroPose.lean);
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 40% 40%,#324e79,#0b1531 65%,#050919)",
      }}
    >
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ position: [0, 0, 14], zoom: 365 }}
        gl={{ alpha: true, antialias: true }}
      >
        <hemisphereLight args={["#fffaff", "#91acff", 1.8]} />
        <directionalLight position={[-3, 4, 5]} intensity={2.2} />
        <directionalLight
          position={[3, 2, -4]}
          color="#6aeaff"
          intensity={3.1}
        />
        <group position={[c.x, c.y, 0]} scale={c.zoom}>
          {[true, false].map((hero) => {
            const progress = Math.min(hero ? 8 : 2, f / 28),
              role = hero ? "hero" : "rival";
            const pose = audit
              ? motions[Math.floor(f / 60)]((f % 60) / 60).pose
              : stairClimb(progress).pose;
            return (
              <group
                key={role}
                position-x={hero ? -0.57 : 0.57}
                rotation-y={audit ? 0.85 : 0}
              >
                {!audit &&
                  [1, -1].map((side) => (
                    <group key={side} position-x={side * 0.2675}>
                      {Array.from(
                        { length: Math.floor(progress + 0.07) + 6 },
                        (_, i) => i - 4,
                      ).map((i) => (
                        <group
                          key={i}
                          visible={
                            i <= Math.floor(progress + 0.07) ||
                            side === (i % 2 ? -1 : 1)
                          }
                          position={[0, i * rise, i * run]}
                        >
                          <mesh position-y={-0.078}>
                            <boxGeometry args={[0.535, 0.156, run]} />
                            <meshStandardMaterial
                              color={i % 2 ? "#1c3255" : "#142443"}
                            />
                          </mesh>
                          <mesh position={[0, -0.025, 0.138]}>
                            <boxGeometry args={[0.5, 0.014, 0.007]} />
                            <meshBasicMaterial
                              color={hero ? "#20dfef" : "#ff695e"}
                            />
                          </mesh>
                        </group>
                      ))}
                    </group>
                  ))}
                <NightActor
                  clothing
                  role={role}
                  pose={pose}
                  look="contrast"
                  seconds={f / 60}
                />
              </group>
            );
          })}
        </group>
      </ThreeCanvas>
      {!audit && (
        <>
          {f < 54 ? (
            <Keyword at={-10}>SAME START</Keyword>
          ) : f < 96 ? (
            <Keyword at={54}>STOPS AT TWO</Keyword>
          ) : f < 217 ? (
            <Keyword at={96}>KEEPS GOING</Keyword>
          ) : (
            <Keyword at={217}>EIGHT STEPS</Keyword>
          )}
          {f >= 62 && f < 88 && (
            <Callout kind="cross" x={810} y={820} at={62} size={127} />
          )}
          {f >= 102 && f < 134 && (
            <Callout
              kind="circle"
              x={540 + 365 * (c.x + c.zoom * (heroPose.hip.x - 0.57))}
              y={960 - 365 * (c.y + c.zoom * patchY)}
              at={102}
              size={242}
            />
          )}
          {f >= 220 && (
            <Callout kind="check" x={510} y={518} at={220} size={116} />
          )}
          <Principle at={224}>Small wins</Principle>
        </>
      )}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <>
    <Composition
      id="Wardrobe"
      component={Study}
      width={1080}
      height={1920}
      fps={60}
      durationInFrames={270}
    />
    <Composition
      id="Fit"
      component={Study}
      defaultProps={{ audit: true }}
      width={1080}
      height={1920}
      fps={60}
      durationInFrames={360}
    />
  </>
));
