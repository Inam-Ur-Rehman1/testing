import React from "react";
import { sans } from "../../../src/fonts";
import { Glow } from "../stickman/NightMaterials";
import { mixHex, morph } from "./physics";

// (d) Label morph / glow transition: DISCIPLINE (crisp white) → OBSESSION (glowing crimson). The old word blurs out and
// rises while the new one sharpens in from below; the border, text tint and glow fade on one shared ease (`morph`).
// MorphKeyword = the #113 Keyword pill (HUD band, y 220–360); MorphTag = the small floating name tag that tracks an
// actor's head (pass its screen position); TintAura = the matching 3D aura / emissive light behind the actor.

type Words = { from: string; to: string; at: number; dur?: number };
const FROM = { text: "#ffffff", edge: "#506987", glow: "#9fe8ff" };
const TO = { text: "#ff3b4e", edge: "#ff2b3d", glow: "#ff2b3d" };

function Swap({ from, to, m, size, weight = 900 }: { from: string; to: string; m: ReturnType<typeof morph>; size: number; weight?: number }) {
  const word = (text: string, show: number, dir: number) => (
    <span style={{
      gridArea: "1 / 1", opacity: show, filter: `blur(${(1 - show) * 10}px)`,
      transform: `translateY(${(1 - show) * dir * 22}px) scale(${1 + (1 - show) * 0.08})`, whiteSpace: "nowrap",
    }}>{text}</span>
  );
  return <div style={{
    display: "grid", justifyItems: "center", fontFamily: sans, fontWeight: weight, fontSize: size, letterSpacing: 2,
    color: mixHex(FROM.text, TO.text, m.k),
    textShadow: `0 0 ${8 + 30 * m.glow}px ${mixHex(FROM.glow, TO.glow, m.k)}${Math.round(255 * Math.min(1, 0.35 + m.glow)).toString(16).padStart(2, "0")}, 0 3px 6px #000c`,
  }}>
    {m.out > 0 && word(from, m.out, -1)}
    {m.in > 0 && word(to, m.in, 1)}
  </div>;
}

export function MorphKeyword({ from, to, at, dur = 0.5, t, top = 236 }: Words & { t: number; top?: number }) {
  const m = morph(t, at, dur);
  return <div style={{
    position: "absolute", top, left: "50%", transform: `translateX(-50%) scale(${1 + 0.06 * m.glow * (1 - m.k * 0.6)})`,
    background: mixHex("#08162e", "#2a0710", m.k) + "f5", border: `3px solid ${mixHex(FROM.edge, TO.edge, m.k)}`,
    boxShadow: `0 0 ${40 * m.glow}px ${mixHex(FROM.glow, TO.glow, m.k)}aa`, borderRadius: 80, padding: "17px 48px",
  }}>
    <Swap from={from} to={to} m={m} size={Math.min(62, 1270 / Math.max(from.length, to.length))} />
  </div>;
}

export function MorphTag({ from, to, at, dur = 0.45, t, x, y }: Words & { t: number; x: number; y: number }) {
  const m = morph(t, at, dur);
  return <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -100%)" }}>
    <Swap from={from} to={to} m={m} size={34} weight={800} />
  </div>;
}

// 3D: a glow card + a point light behind the actor that tint from cool white to crimson with the same ease, and pulse
// once at the swap. Place it in the actor's group at chest height.
export function TintAura({ t, at, dur = 0.5, y = 1.0 }: { t: number; at: number; dur?: number; y?: number }) {
  const m = morph(t, at, dur);
  const color = mixHex("#bfeaff", "#ff2b3d", m.k);
  return <group position-y={y}>
    <Glow at={[0, 0, -0.25]} color={color} w={1.2 + 0.6 * m.glow} h={1.9 + 0.6 * m.glow} opacity={0.25 + 0.5 * m.glow} />
    <pointLight position={[0, 0.2, 0.6]} intensity={0.6 + 3 * m.glow} distance={3} color={color} />
  </group>;
}
