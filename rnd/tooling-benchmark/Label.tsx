import React from "react";

// HUD band y 220–360, x 100–880 (same safe zones as production).
export const Label: React.FC<{ title: string; sub: string }> = ({ title, sub }) => (
  <div
    style={{
      position: "absolute", left: 100, top: 220, width: 780, height: 140, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", gap: 10, fontFamily: "sans-serif", fontWeight: 800,
      color: "#F4F4F6", textAlign: "center", textShadow: "0 2px 8px rgba(0,0,0,0.8)",
    }}
  >
    <div style={{ fontSize: 56, letterSpacing: 2 }}>{title}</div>
    <div style={{ fontSize: 28, opacity: 0.85 }}>{sub}</div>
  </div>
);
