import React from "react";

// Fixed wall grain. Keep the noise field stationary from frame to frame.
const Grain = () => {
  let seed = 493;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return <pattern id="grain" width="277" height="283" patternUnits="userSpaceOnUse">
    {Array.from({length: 2}, (_, i) => <path key={i} opacity={0.09}
      stroke={i ? "#f0e3cd" : "#171510"} strokeWidth={1.35}
      d={Array.from({length: 940}, () =>
        "M" + Math.floor(random()*277) + " " + Math.floor(random()*283) + "h" + (1+Math.floor(random()*4))
      ).join("")} />)}
  </pattern>;
};

export const Room = React.memo(function Room() {
  return <svg width="1080" height="1920" style={{position: "absolute"}}>
    <defs>
      <Grain />
      <radialGradient id="plaster">
        <stop stopColor="#968572"/><stop offset=".53" stopColor="#48443f"/>
        <stop offset="1" stopColor="#101116"/>
      </radialGradient>
      <linearGradient id="beam" x2="0" y2="1">
        <stop stopColor="#ffdfa3" stopOpacity=".64"/>
        <stop offset="1" stopColor="#ffe4b0" stopOpacity=".09"/>
      </linearGradient>
      <radialGradient id="pool">
        <stop stopColor="#ffdfab" stopOpacity=".82"/>
        <stop offset=".65" stopColor="#d0ae83" stopOpacity=".47"/>
        <stop offset="1" stopColor="#8f6e50" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="shade" cx=".35" cy=".22" r=".78">
        <stop stopColor="#57504a"/><stop offset="1" stopColor="#100f10"/>
      </radialGradient>
      <linearGradient id="ground" x2="0" y2="1">
        <stop stopColor="#252423"/><stop offset=".33" stopColor="#151517"/>
        <stop offset="1" stopColor="#090a0e"/>
      </linearGradient>
      <filter id="soft" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="31" />
      </filter>
      <filter id="cast" x="-50%" y="-100%" width="200%" height="300%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
    </defs>
    <rect width="1080" height="1920" fill="#0c0d10"/>
    <ellipse cx="540" cy="775" rx="740" ry="830" fill="url(#plaster)"/>
    <path d="M125 0V1000M960 0V1000M0 454H1080" stroke="#15171c" opacity=".14" strokeWidth="3"/>
    {[155, 925].map(x => [419, 489, 943].map(y =>
      <circle key={x+y} cx={x} cy={y} r="6" fill="#121316" opacity=".24"/>))}
    <rect y="1000" width="1080" height="920" fill="url(#ground)"/>
    <path d="M454 334L-10 1110Q539 1235 1090 1110L626 334Z" fill="url(#beam)" filter="url(#soft)"/>
    <ellipse cx="539" cy="1102" rx="665" ry="149" fill="url(#pool)"/>
    <rect width="1080" height="1400" fill="url(#grain)" opacity=".6"/>
    <g filter="url(#cast)" fill="#080808" opacity=".65">
      <path d="M249 1116L-60 1206L-60 1243L356 1117Z"/>
      <path d="M728 1117L1130 1233L1130 1193L825 1116Z"/>
    </g>
    <path stroke="#100e0d" strokeWidth="8" d="M540 0V277"/>
    <rect x="512" y="249" width="56" height="49" rx="12" fill="url(#shade)"/>
    <ellipse cx="540" cy="352" rx="128" ry="41" fill="#ffc776" opacity=".8" filter="url(#soft)"/>
    <path fill="url(#shade)" d="M414 344 Q450 270 540 274 Q630 270 666 344Z"/>
    <ellipse cx="540" cy="344" rx="126" ry="14" fill="#ffcf85"/>
    <ellipse cx="540" cy="345" rx="108" ry="9" fill="#fff6cf"/>
    <circle cx="540" cy="346" r="22" fill="#fff9e0"/>
  </svg>;
});
