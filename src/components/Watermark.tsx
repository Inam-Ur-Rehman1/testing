import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, WATERMARK } from "../config";
import { sans } from "../fonts";

export const Watermark: React.FC = () => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150, pointerEvents: "none" }}>
    <div style={{ fontFamily: sans, fontSize: 30, letterSpacing: 2, color: COLORS.ink, opacity: 0.38 }}>{WATERMARK}</div>
  </AbsoluteFill>
);
