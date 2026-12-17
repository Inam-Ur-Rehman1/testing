import React from "react";
import { useCurrentFrame } from "remotion";
import { sans } from "../../../src/fonts";
const enter = (age: number) =>
  1 - (1 - Math.min(1, Math.max(0, age / 10))) ** 3;
export function Keyword({
  children,
  at = 0,
}: {
  children: string;
  at?: number;
}) {
  const p = enter(useCurrentFrame() - at);
  return (
    <div
      style={{
        position: "absolute",
        top: 174,
        left: "50%",
        transform: "translate(-50%," + (p - 1) * 32 + "px)",
        opacity: p,
        background: "#08162ef5",
        border: "3px solid #506987",
        borderRadius: 80,
        padding: "17px 48px",
        fontFamily: sans,
        fontWeight: 900,
        fontSize: Math.min(62, 1270 / children.length),
        color: "white",
        whiteSpace: "nowrap",
        letterSpacing: 2,
      }}
    >
      {children}
    </div>
  );
}
export function Callout({
  kind,
  x,
  y,
  size = 170,
  at = 0,
}: {
  kind: "circle" | "cross" | "check";
  x: number;
  y: number;
  size?: number;
  at?: number;
}) {
  const age = useCurrentFrame() - at,
    p = enter(age);
  const paths = {
    circle: ["M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0-88"],
    cross: ["M18 18L82 82", "M82 18L18 82"],
    check: ["M12 53L39 80L90 21"],
  };
  return (
    <svg
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        opacity: p,
        filter: "drop-shadow(0 5px 5px #08162e)",
      }}
      width={size}
      height={size}
      viewBox="0 0 100 100"
    >
      {paths[kind].map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={
            { circle: "#ffda56", cross: "#ff3851", check: "#36fc9e" }[kind]
          }
          strokeWidth={kind === "circle" ? 5 : 11}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - enter(age - i * 4)}
        />
      ))}
    </svg>
  );
}
export function Principle({
  children,
  at = 0,
}: {
  children: string;
  at?: number;
}) {
  const p = enter(useCurrentFrame() - at);
  return (
    <div
      style={{
        position: "absolute",
        bottom: 322,
        left: 88,
        right: 88,
        opacity: p,
        transform: "translateY(" + (1 - p) * 58 + "px)",
        background: "#061532f7",
        borderLeft: "14px solid #ffca41",
        borderRadius: 18,
        padding: "34px 38px",
        color: "white",
        font: `900 ${Math.min(88, 1630 / children.length)}px/1.06 ${sans}`,
        textTransform: "uppercase",
      }}
    >
      <div
        style={{
          color: "#ffce52",
          fontSize: 33,
          letterSpacing: 5,
          marginBottom: 15,
        }}
      >
        Psychology principle
      </div>
      {children}
    </div>
  );
}
