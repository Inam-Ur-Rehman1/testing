import React from 'react';

const seams = [-66, 292, 656, 1014];
// Static set. Grain is a small tile so a full-screen turbulence pass isn't needed.
export function Room() {
  return (
    <>
      <defs>
        <linearGradient id="wall" x2="0" y2="1">
          <stop stopColor="#080a10" />
          <stop offset=".63" stopColor="#33313a" />
          <stop offset="1" stopColor="#10111b" />
        </linearGradient>
        <radialGradient id="pool">
          <stop stopColor="#ffdb9a" stopOpacity=".85" />
          <stop offset=".55" stopColor="#dc9e58" stopOpacity=".43" />
          <stop offset="1" stopColor="#d3894e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamp">
          <stop stopColor="#fffbe1" />
          <stop offset=".29" stopColor="#ffdc89" stopOpacity=".69" />
          <stop offset="1" stopColor="#ffac4d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cone" x2="0" y2="1">
          <stop stopColor="#ffdb86" stopOpacity=".41" />
          <stop offset="1" stopColor="#ffc270" stopOpacity=".04" />
        </linearGradient>
        <linearGradient id="metal" x2="1" y2="0">
          <stop stopColor="#080a0c" />
          <stop offset=".36" stopColor="#494342" />
          <stop offset=".68" stopColor="#1b1819" />
          <stop offset="1" stopColor="#080709" />
        </linearGradient>
        <radialGradient id="vignette">
          <stop offset=".46" stopOpacity="0" />
          <stop offset="1" stopColor="#03050c" stopOpacity=".83" />
        </radialGradient>
        <filter id="grain">
          <feTurbulence baseFrequency=".5" numOctaves="3" seed="12" stitchTiles="stitch" />
        </filter>
        <pattern id="paper" width="192" height="192" patternUnits="userSpaceOnUse">
          <rect width="192" height="192" filter="url(#grain)" opacity=".15" />
        </pattern>
        <filter id="soft" x="-30%" y="-120%" width="160%" height="340%">
          <feGaussianBlur stdDeviation="27" />
        </filter>
        <radialGradient id="contact">
          <stop stopOpacity=".85" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#wall)" />
      {seams.map((x) => (
        <g key={x} transform={`translate(${x} 0)`} opacity=".32">
          <path d="M0 0V1020M0 476H362" stroke="#06080a" strokeWidth="3" />
          {[104, 433, 526, 945].map((y) => (
            <g key={y}>
              <circle cx="34" cy={y} r="5" />
              <circle cx="322" cy={y} r="5" />
            </g>
          ))}
        </g>
      ))}
      <ellipse cx="490" cy="780" rx="530" ry="634" fill="url(#pool)" opacity=".67" />
      <rect y="1018" width="1080" height="902" fill="#181820" />
      <ellipse cx="490" cy="1110" rx="610" ry="186" fill="url(#pool)" />
      <path d="M415 340H565L1020 1120H-40Z" fill="url(#cone)" filter="url(#soft)" />
      <rect width="1080" height="1920" fill="url(#paper)" />
      <rect width="1080" height="1920" fill="url(#vignette)" />
      <g transform="translate(490 325)">
        <path d="M0 -325V-56" stroke="#030304" strokeWidth="9" />
        <rect x="-28" y="-84" width="56" height="61" rx="11" fill="url(#metal)" />
        <path d="M-110 10Q-77 -56 0 -61Q77 -56 110 10Z" fill="url(#metal)" stroke="#0c0b0c" strokeWidth="6" />
        <text
          y="-14"
          fill="#f2ca83"
          fontWeight="bold"
          fontSize="31"
          textAnchor="middle"
          fontFamily="DejaVu Sans"
        >
          CF
        </text>
        <ellipse cy="14" rx="109" ry="13" fill="#fff2bd" />
        <ellipse cy="31" rx="211" ry="110" fill="url(#lamp)" opacity=".78" />
        <ellipse cy="23" rx="27" ry="17" fill="#fff9dd" />
      </g>
      {[290, 690].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy="1124" rx="138" ry="19" fill="url(#contact)" />
          <path
            d={`M${x - 66} 1120h135l${i ? 254 : -254} 98h-163Z`}
            fill="#040408"
            opacity=".8"
            filter="url(#soft)"
          />
        </g>
      ))}
    </>
  );
}
