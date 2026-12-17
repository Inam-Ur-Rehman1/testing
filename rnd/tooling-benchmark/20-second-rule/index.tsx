import React from "react";
import {
  Composition,
  registerRoot,
  AbsoluteFill,
  useCurrentFrame,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { kinetic, type Shot } from "../stickman/kinetic";
import { Keyword, Principle, Callout } from "../stickman/Explain";
import { sans } from "../../../src/fonts";
import { Bedroom, Hall, Track, day, Guitar } from "./Story";
import { q, lin, aqua, gold, red } from "./Props";

function shot(
  t: number,
  x: number,
  y: number,
  zoom: number,
  move: Shot["move"] = "push",
): Shot {
  return { frame: Math.round(t * 60), x, y, zoom, move };
}
const wide = (t: number) => shot(t, 0, 0, 0.96);
const shots: [Shot, ...Shot[]] = [
  shot(0, -1.84, 1.375, 4.9),
  shot(0.2, -1.84, 1.375, 5, "snap"),
  shot(0.9, -1.84, 1.375, 4.85),
  wide(1.38),
  wide(4.32),
  shot(4.65, -0.98, -2.12, 2.45, "whip"),
  shot(7.95, -0.95, -2.12, 2.92),
  shot(8.45, 1.5, -1.91, 2.15, "whip"),
  shot(10.36, 1.66, -1.94, 3.15),
  shot(10.82, -0.81, -2, 1.96, "whip"),
  shot(12.55, -0.87, -1.85, 2.27),
  shot(13, -0.73, -1.75, 3.44, "snap"),
  shot(15.8, -0.73, -1.75, 3.7),
  shot(16.16, -0.87, -2.07, 2.28, "whip"),
  shot(17.24, -0.86, -2.14, 2.72),
  shot(17.25, 0, 1, 1.6),
  shot(19.73, 0.15, 1.08, 1.85),
  shot(20.1, 0.55, 1.05, 3.52, "snap"),
  shot(22.25, 0.55, 1, 3.86),
  shot(23.94, 0.32, 1.07, 2),
  shot(24, -0.12, 1.2, 1.72),
  shot(25.04, -0.05, 1.06, 1.8),
  shot(25.52, -0.06, 0.51, 3.33, "whip"),
  shot(27.67, -0.06, 0.51, 3.8),
  wide(28),
  wide(29),
  shot(29.42, 0.65, 1.43, 1.66, "snap"),
  shot(30.35, 1.33, 1.45, 1.65),
  shot(30.92, 1.54, 1.45, 1.65),
  shot(31.42, -0.81, -1.93, 1.86, "whip"),
  shot(32.28, -0.84, -1.94, 2.15),
  wide(32.6),
  wide(33.85),
  shot(34.17, -1.84, -1.995, 3.6, "snap"),
  wide(35),
  wide(36.2),
  shot(36.55, 0.62, 1.43, 1.65),
  wide(37.5),
  wide(38.52),
  shot(39, -0.83, -1.9, 1.81, "snap"),
  shot(41.16, -0.79, -1.9, 2.21),
  shot(41.18, 0, 0, 1.78),
  shot(44.39, 0, 0, 1.9),
  shot(44.4, 0, 1.35, 1.63),
  shot(45.78, 0.02, 1.61, 2.36),
  wide(46.27),
  wide(47.02),
  shot(47.32, -1.48, -1.93, 2.84, "whip"),
  shot(48.97, -1.52, -1.91, 3.1),
  wide(49.5),
  wide(52),
  shot(52.44, -0.06, 0.51, 3.14, "snap"),
  shot(53.43, -0.06, 0.51, 3.46),
  shot(54.03, -1.84, 1.375, 3.72, "whip"),
  shot(56, -1.84, 1.375, 4.9),
];
const hits = [
  0, 4.65, 8.45, 13, 20.1, 22.12, 26.58, 28, 32.6, 35, 42, 47.45, 54.03,
].map((t) => ({ frame: Math.round(t * 60), frames: 3 as const, pixels: 10 }));
function Film() {
  const f = useCurrentFrame(),
    t = f / 60,
    c = kinetic(f, shots, hits, 231),
    hall = t >= 17.25 && t < 24;
  const title =
    t < 4.5
      ? "SAME ALARM"
      : t < 8
        ? "ONE SECOND"
        : t < 10.68
          ? "SHOES · 20 SEC"
          : t < 16
            ? "JUST ONE MESSAGE"
            : t < 17.25
              ? "LAST NIGHT"
              : t < 24
                ? "DOWN THE HALL"
                : t < 28
                  ? "SHOES · 1 SEC"
                  : t < 38.7
                    ? "DAY " + day(t)
                    : t < 41.18
                      ? "SHAWN ACHOR"
                      : t < 44.4
                        ? "FEWER STEPS"
                        : t < 49.3
                          ? "DAY 90"
                          : t < 54
                            ? "USE THIS TODAY"
                            : "TOMORROW";
  const note =
    t < 4.4
      ? "5:00 AM"
      : t < 8
        ? "PHONE WITHIN REACH"
        : t < 10.7
          ? "TWO BOXES + A LATCH"
          : t < 16
            ? "ONE MORE SWIPE"
            : t < 17.25
              ? "PHONE ON THE PILLOW"
              : t < 24
                ? "ELAPSED   " +
                  String(Math.floor(lin(t, 17.25, 22.11) * 20)).padStart(
                    2,
                    "0",
                  ) +
                  " s"
                : t < 28
                  ? "READY BY THE BED"
                  : t < 31.1
                    ? "SHOES ON"
                    : t < 32.6
                      ? "STILL SCROLLING"
                      : t < 34
                        ? "OUT THE DOOR"
                        : t < 35
                          ? "6:15 AM"
                          : t < 38.7
                            ? "ONE STEP EASIER"
                            : t < 41.18
                              ? "THE HAPPINESS ADVANTAGE"
                              : t < 44.4
                                ? "GUITAR OUT OF THE CASE"
                                : t < 45.9
                                  ? "A NEW ROUTINE"
                                  : t < 49.3
                                    ? "RUNNING   /   SCROLLING"
                                    : t < 52.25
                                      ? "CHARGE IT DOWN THE HALL"
                                      : t < 54
                                        ? "SHOES BESIDE THE BED"
                                        : "";
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse,#233957,#081326)",
        fontFamily: sans,
      }}
    >
      <ThreeCanvas
        orthographic
        width={1080}
        height={1920}
        camera={{ position: [0, 0, 18], zoom: 231 }}
        gl={{ alpha: true, antialias: true }}
      >
        <hemisphereLight args={["#fffbef", "#94a8de", 1.32]} />
        <directionalLight position={[-3, 5, 4]} intensity={1.93} />
        <directionalLight position={[2, 3, -3]} color={aqua} intensity={1.25} />
        <group position={[c.x, c.y, 0]} scale={c.zoom}>
          {t >= 41.18 && t < 44.4 ? (
            <Guitar t={t} />
          ) : hall ? (
            <Hall t={t} />
          ) : (
            <>
              {t >= 42 && t < 52 ? <Track t={t} /> : <Bedroom hero t={t} />}
              <Bedroom hero={false} t={t} />
            </>
          )}
        </group>
      </ThreeCanvas>
      <Keyword at={-20}>{title}</Keyword>
      {t >= 5 && t < 7.9 && (
        <Callout kind="circle" at={300} x={490} y={965} size={304} />
      )}
      {t >= 8.5 && t < 10.55 && (
        <Callout kind="cross" at={510} x={810} y={913} size={144} />
      )}
      {t >= 22.13 && t < 23.8 && (
        <Callout kind="check" at={1328} x={784} y={725} size={146} />
      )}
      {t > 26.55 && t < 27.78 && (
        <Callout kind="circle" at={1593} x={540} y={995} size={487} />
      )}
      {t >= 38.7 && t < 41.18 && (
        <Principle at={2322}>The 20-second rule</Principle>
      )}
      {note && (
        <div
          style={{
            position: "absolute",
            textAlign: "center",
            width: "100%",
            bottom: t >= 38.7 && t < 41.18 ? 234 : 254,
            fontWeight: 900,
            fontSize: note.length > 20 ? 49 : 59,
            color: t >= 8 && t < 16 ? "#ff9c96" : hall ? gold : "white",
            letterSpacing: 1,
            textShadow: "0 4px 12px #000",
          }}
        >
          <span
            style={{
              background: "#06162eea",
              borderRadius: 18,
              padding: "12px 27px",
            }}
          >
            {note}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Friction"
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={3360}
    component={Film}
  />
));
